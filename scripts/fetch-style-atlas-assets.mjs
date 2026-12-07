#!/usr/bin/env node
/**
 * Fetch public-domain / CC reference images for the 30 style recipes.
 *
 *   node scripts/fetch-style-atlas-assets.mjs --dry-run
 *   node scripts/fetch-style-atlas-assets.mjs
 *   node scripts/fetch-style-atlas-assets.mjs --check
 *
 * Source: Wikimedia Commons API, restricted to public domain, CC0, CC BY and
 * CC BY-SA. Each downloaded image is resized to 900px wide and encoded as WebP.
 * Attribution is written to references/style-atlas/assets/manifest.json and
 * LICENSES.md. The network is reached through the local system proxy because
 * curl does not read the macOS proxy settings by default.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'references/style-atlas/assets');
const TMP_DIR = join(OUT_DIR, '.tmp');
const MANIFEST = join(OUT_DIR, 'manifest.json');
const LICENSES = join(OUT_DIR, 'LICENSES.md');
const CHOICES = join(OUT_DIR, 'choices.json');
const PROXY = process.env.OPENSCI_PROXY || 'http://127.0.0.1:65532';
const UA = 'OpenSciStyleAtlas/1.0 (offline design reference; local use)';
const DRY = process.argv.includes('--dry-run');
const CHECK = process.argv.includes('--check');
const FORCE = process.argv.includes('--force');
const ONLY = (process.argv.find((arg) => arg.startsWith('--only='))?.split('=')[1] ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
const DELAY_MS = Number(process.env.OPENSCI_ASSET_DELAY_MS || 8000);
const BATCH_SIZE = Number(process.env.OPENSCI_ASSET_BATCH || 8);
const BATCH_PAUSE_MS = Number(process.env.OPENSCI_ASSET_BATCH_PAUSE_MS || 65000);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CONFIG = [
  { id: 'monet-waterlily', query: 'Monet water lilies painting', aspect: 'landscape' },
  { id: 'ukiyo-e-woodblock', query: 'ukiyo-e woodblock print landscape', aspect: 'portrait' },
  { id: 'botanical-herbarium', query: 'herbarium specimen sheet botanical', aspect: 'portrait' },
  { id: 'bauhaus-geometric', query: 'Bauhaus building', category: 'Category:Bauhaus', aspect: 'landscape' },
  { id: 'french-cafe-screenprint', query: 'café concert poster', aspect: 'portrait' },
  { id: 'analog-film-editorial', query: 'Polaroid instant photo camera film', aspect: 'landscape' },
  { id: 'risograph-zine', query: 'risograph print', aspect: 'landscape' },
  { id: 'cyanotype-field', query: 'cyanotype photogram botanical', aspect: 'portrait' },
  { id: 'letterpress-chapbook', query: 'letterpress printing type', category: 'Category:Letterpress printing', aspect: 'landscape' },
  { id: 'polish-poster-school', query: 'Co mi zrobisz jak mnie zlapiesz poster', aspect: 'portrait' },
  { id: 'swiss-punk', query: 'punk zine', aspect: 'portrait' },
  { id: 'art-nouveau-botanical', query: 'Alphonse Mucha poster', aspect: 'portrait' },
  { id: 'art-deco-metropolis', query: 'Art Deco poster', category: 'Category:Art Deco posters', aspect: 'portrait' },
  { id: 'chinese-ink-wash', query: 'Chinese landscape painting ink', aspect: 'landscape' },
  { id: 'islamic-geometric', query: 'Islamic geometric pattern tile', aspect: 'square' },
  { id: 'byzantine-mosaic', query: 'Ravenna San Vitale mosaic', aspect: 'landscape' },
  { id: 'scientific-engraving', query: 'botanical engraving plate', category: 'Category:Botanical illustrations', aspect: 'portrait' },
  { id: 'anatomical-atlas', query: 'muscles of the back Wellcome anatomical', aspect: 'portrait' },
  { id: 'celestial-chart', query: 'celestial map star chart', category: 'Category:Celestial maps', aspect: 'square' },
  { id: 'cartographic-survey', query: 'topographic survey map contour', category: 'Category:Topographic maps', aspect: 'landscape' },
  { id: 'field-notebook', query: 'notebook pencil notes', category: 'Category:Notebooks', aspect: 'landscape' },
  { id: 'constructivist-agitprop', query: 'Soviet constructivist poster', aspect: 'portrait' },
  { id: 'midcentury-travel', query: 'Pan Am travel poster', aspect: 'portrait' },
  { id: 'wpa-poster', query: 'WPA poster', aspect: 'portrait' },
  { id: 'memphis-postmodern', query: 'Memphis Milano furniture', aspect: 'landscape' },
  { id: 'solarpunk', query: 'solarpunk', category: 'Category:Solarpunk', aspect: 'landscape' },
  { id: 'film-noir-title', query: 'venetian blinds shadow', aspect: 'landscape' },
  { id: 'terminal-mainframe', query: 'computer terminal 1970s', aspect: 'landscape' },
  { id: 'scandinavian-folk', query: 'kurbits', aspect: 'portrait' },
  { id: 'mingei-craft', query: 'Japanese folk pottery', aspect: 'landscape' },
];

function curl(args) {
  return execFileSync('curl', ['-sS', '-L', '--max-time', '60', '-x', PROXY, '-A', UA, ...args], {
    maxBuffer: 30 * 1024 * 1024,
    encoding: 'utf8',
  });
}

function stripHtml(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function licenseRank(license) {
  if (/public domain|pd-|pd\b|cc0/i.test(license)) return 3;
  if (/cc by-sa|cc-by-sa/i.test(license)) return 1;
  if (/cc by|cc-by/i.test(license)) return 2;
  return 0;
}

function aspectScore(width, height, preference) {
  if (!width || !height) return 0;
  const ratio = width / height;
  const target = preference === 'portrait' ? 0.72 : preference === 'square' ? 1 : 1.5;
  return Math.max(0, 10 - Math.abs(ratio - target) * 6);
}

async function search(config) {
  const params = new URLSearchParams(
    config.category
      ? {
          action: 'query',
          format: 'json',
          generator: 'categorymembers',
          gcmtitle: config.category,
          gcmtype: 'file',
          gcmlimit: '20',
          prop: 'imageinfo',
          iiprop: 'url|extmetadata|size|mime',
          iiurlwidth: '1000',
        }
      : {
          action: 'query',
          format: 'json',
          generator: 'search',
          gsrsearch: `${config.query} filetype:bitmap`,
          gsrnamespace: '6',
          gsrlimit: '14',
          prop: 'imageinfo',
          iiprop: 'url|extmetadata|size|mime',
          iiurlwidth: '1000',
        },
  );
  const raw = curl([`https://commons.wikimedia.org/w/api.php?${params.toString()}`]);
  if (/too many requests/i.test(raw)) {
    const error = new Error('Wikimedia API rate limit');
    error.rateLimit = true;
    throw error;
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const pages = Object.values(data.query?.pages ?? {});
  return pages
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info) return null;
      const meta = info.extmetadata ?? {};
      const license = stripHtml(meta.LicenseShortName?.value);
      const mime = info.mime ?? '';
      if (!/^image\/(jpeg|png|webp)$/.test(mime)) return null;
      if (!info.thumburl || !info.descriptionurl) return null;
      if ((info.width ?? 0) < 400) return null;
      const rank = licenseRank(license);
      if (!rank) return null;
      const artist = stripHtml(meta.Artist?.value);
      const credit = stripHtml(meta.Credit?.value);
      const title = stripHtml(page.title?.replace(/^File:/, ''));
      const score =
        rank * 100 +
        aspectScore(info.width, info.height, config.aspect) * 4 +
        Math.min(info.width ?? 0, 1600) / 100;
      return {
        title,
        license,
        artist,
        credit,
        page: info.descriptionurl,
        thumb: info.thumburl,
        width: info.width,
        height: info.height,
        mime,
        rank,
        score,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
}

async function download(url, target) {
  curl(['-o', target, url]);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(TMP_DIR, { recursive: true });

  if (CHECK) {
    if (!existsSync(MANIFEST)) {
      console.error('asset-check: manifest missing; run the fetch script first');
      process.exit(1);
    }
    const manifest = JSON.parse(await readFile(MANIFEST, 'utf8'));
    const failures = [];
    for (const config of CONFIG) {
      const item = manifest.items?.[config.id];
      if (!item) {
        failures.push(`${config.id}: missing from manifest`);
        continue;
      }
      if (!existsSync(join(OUT_DIR, item.file))) failures.push(`${config.id}: ${item.file} missing`);
      if (!licenseRank(item.license)) failures.push(`${config.id}: license "${item.license}" not allowed`);
      if (!item.source) failures.push(`${config.id}: source page missing`);
    }
    if (failures.length) {
      console.error(`asset-check: FAIL (${failures.length})`);
      for (const failure of failures) console.error(`  - ${failure}`);
      process.exit(1);
    }
    console.log(`asset-check: PASS (${Object.keys(manifest.items).length} assets)`);
    return;
  }

  let choices = {};
  if (existsSync(CHOICES)) {
    choices = JSON.parse(await readFile(CHOICES, 'utf8'));
  } else if (existsSync(MANIFEST)) {
    const old = JSON.parse(await readFile(MANIFEST, 'utf8'));
    for (const [id, item] of Object.entries(old.items ?? {})) choices[id] = item.title;
  }

  const items = {};
  if (existsSync(MANIFEST)) {
    const old = JSON.parse(await readFile(MANIFEST, 'utf8'));
    Object.assign(items, old.items ?? {});
  }
  const report = [];
  const pending = CONFIG.filter(
    (config) =>
      (!ONLY.length || ONLY.includes(config.id)) &&
      (FORCE || !existsSync(join(OUT_DIR, `${config.id}.webp`))),
  );
  if (ONLY.length) console.log(`only: ${ONLY.join(', ')}`);
  if (!pending.length) console.log('all requested assets already exist; use --force to replace');

  for (const [index, config] of pending.entries()) {
    if (index > 0) {
      if (index % BATCH_SIZE === 0) {
        process.stdout.write(`\n— batch pause ${Math.round(BATCH_PAUSE_MS / 1000)}s —\n`);
        await sleep(BATCH_PAUSE_MS);
      } else {
        await sleep(DELAY_MS);
      }
    }
    process.stdout.write(`${config.id} … `);
    let candidates = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        candidates = await search(config);
        break;
      } catch (error) {
        if (error.rateLimit && attempt < 2) {
          process.stdout.write(`rate-limited, waiting 20s … `);
          await sleep(20000);
          continue;
        }
        console.log(`API error (${error.message})`);
        break;
      }
    }
    if (!candidates.length) {
      console.log('no licensed candidates');
      continue;
    }
    const chosen =
      candidates.find((candidate) => candidate.title === choices[config.id]) ?? candidates[0];
    report.push({ id: config.id, query: config.query, candidates: candidates.slice(0, 6), chosen: chosen.title });
    if (DRY) {
      console.log(`${chosen.license} · ${chosen.title}`);
      continue;
    }

    const ext = chosen.mime === 'image/png' ? 'png' : chosen.mime === 'image/webp' ? 'webp' : 'jpg';
    const tmp = join(TMP_DIR, `${config.id}.${ext}`);
    const out = join(OUT_DIR, `${config.id}.webp`);
    try {
      await download(chosen.thumb, tmp);
      execFileSync('cwebp', ['-quiet', '-q', '80', '-resize', String(Math.min(900, chosen.width || 900)), '0', tmp, '-o', out], {
        stdio: 'pipe',
      });
    } catch (error) {
      console.log(`download/convert failed (${error.message})`);
      continue;
    }
    items[config.id] = {
      file: `${config.id}.webp`,
      title: chosen.title,
      license: chosen.license,
      artist: chosen.artist || 'Unknown',
      credit: chosen.credit || '',
      source: chosen.page,
      width: chosen.width,
      height: chosen.height,
      query: config.query,
    };
    console.log(`${chosen.license} · ${chosen.title}`);
  }

  if (DRY) {
    await writeFile(join(OUT_DIR, 'candidates.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(`\nwrote ${join(OUT_DIR, 'candidates.json')}`);
    return;
  }

  const manifest = {
    version: '1.0.0',
    generated: '2026-12-07',
    source: 'Wikimedia Commons',
    licensePolicy: 'public domain, CC0, CC BY, CC BY-SA only; attribution retained in this manifest',
    items,
  };
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

  const rows = Object.entries(items)
    .map(
      ([id, item]) =>
        `| \`${id}\` | ${item.title.replace(/\|/g, '\\|')} | ${item.license} | ${item.artist.replace(/\|/g, '\\|')} | [Commons](${item.source}) |`,
    )
    .join('\n');
  const md = `# Style Atlas Assets — Licenses

All images are downloaded from Wikimedia Commons and restricted by the fetch script to **public domain, CC0, CC BY, or CC BY-SA**. Images are resized to at most 900 px wide and re-encoded as WebP for offline use. Attribution and the source page are recorded below and in \`manifest.json\`.

If an image is CC BY or CC BY-SA, keep the attribution and license notice when redistributing this repository. The style recipes themselves are original design guidance and are not derivative works of these reference images.

| Style | File / work | License | Author | Source |
|---|---|---|---|---|
${rows}

Regenerate: \`node scripts/fetch-style-atlas-assets.mjs\` · Verify: \`node scripts/fetch-style-atlas-assets.mjs --check\`
`;
  await writeFile(LICENSES, md);
  console.log(`\nwrote ${MANIFEST}`);
  console.log(`wrote ${LICENSES}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
