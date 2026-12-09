#!/usr/bin/env node
/**
 * OpenSci deck audit — per-slide screenshots and composition signals.
 *
 * Contract: references/presentation-engine/README.md ("Screenshot Critic").
 * The audit assumes a dev server is ALREADY running at BASE_URL; it never
 * spawns Vite. Do not restart the server for this script.
 *
 * For every slide it:
 *   - captures the .deck-canvas element (no HUD chrome),
 *   - hashes the exact PNG bytes and flags duplicate screenshots,
 *   - counts distinct computed background-image values,
 *   - finds visible, non-scrollable elements whose text overflows their box,
 *   - finds visible elements still at opacity 0 after the slide settles
 *     (pending [data-step] fragments and aria-hidden decorations are exempt).
 *
 * Verdict:
 *   FAIL               duplicate screenshots, clipped text, or zero-opacity content
 *   CONDITIONAL_PASS   only soft overflow warnings (visible, non-clipped bleed)
 *   PASS               none of the above
 *
 * Usage: BASE_URL=http://127.0.0.1:5173 node scripts/deck-audit.mjs [--deck <id>]
 * Exit: 0 = PASS/CONDITIONAL_PASS, 1 = FAIL, 2 = server/usage error.
 */
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const OUT = process.env.DECK_AUDIT_OUT || 'qa/deck-audit';
const VIEWPORT = { width: 1600, height: 900 };
const MAX_ROWS = 20;

const DECK_DEFS = [
  { id: 'scientific', path: '/examples/scientific/' },
  { id: 'robotics', path: '/examples/robotics/' },
  { id: 'journal', path: '/examples/journal/' },
  { id: 'signals', path: '/examples/signals/' },
  { id: 'east-climate', path: '/examples/east-climate/' },
];

const argv = process.argv.slice(2);
const requested = [];
for (let i = 0; i < argv.length; i += 1) {
  if (argv[i] === '--deck') requested.push(argv[++i]);
  else if (argv[i] === '--help' || argv[i] === '-h') {
    console.log('usage: node scripts/deck-audit.mjs [--deck scientific|robotics|journal|signals]');
    process.exit(0);
  } else {
    console.error(`deck-audit: unknown argument ${argv[i]}`);
    process.exit(2);
  }
}
const decks = requested.length
  ? DECK_DEFS.filter((deck) => requested.includes(deck.id))
  : DECK_DEFS;
if (!decks.length) {
  console.error(`deck-audit: no known deck in ${requested.join(', ')}`);
  process.exit(2);
}

async function reachable(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return response.ok;
  } catch {
    return false;
  }
}

if (!(await reachable(`${BASE}/`))) {
  console.error(
    `deck-audit: nothing is listening at ${BASE}. Start Vite first; this audit never spawns it.`,
  );
  process.exit(2);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const environment = {
  baseUrl: BASE,
  generatedAt: new Date().toISOString(),
  headless: true,
  chromium: browser.version(),
  platform: `${process.platform} ${process.arch}`,
  viewport: VIEWPORT,
  reducedMotion: 'reduce',
};

const results = [];

for (const deck of decks) {
  const url = `${BASE}${deck.path}`;
  const deckDir = join(OUT, deck.id);
  await mkdir(deckDir, { recursive: true });

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`PAGEERROR ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) {
      errors.push(message.text());
    }
  });

  console.log(`deck-audit: ${deck.id} — ${url}`);
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30_000 });
  await page.waitForTimeout(400);

  const slides = await page.evaluate(
    () =>
      window.__OPENSCI_DECK__?.options.slides.map((slide) => ({
        id: slide.id,
        title: slide.title,
      })) ?? [],
  );

  const slideRows = [];
  for (let index = 0; index < slides.length; index += 1) {
    const slide = slides[index];
    await page.evaluate(async (target) => {
      await window.__OPENSCI_DECK__?.go(target);
    }, index);
    await page.waitForFunction(
      (id) => document.querySelector('.deck-canvas')?.getAttribute('data-slide') === id,
      slide.id,
      { timeout: 15_000 },
    );
    await page.waitForFunction(
      () => document.querySelector('.deck-canvas')?.getAttribute('data-animating') === 'false',
      undefined,
      { timeout: 15_000 },
    );
    // Audit the delivered final state, not the first fragment step. Pending
    // fragments are part of the slide the audience will see by the end.
    await page.evaluate(() => window.__OPENSCI_DECK__?.finishSteps());
    await page.waitForFunction(
      () => document.querySelector('.deck-canvas')?.getAttribute('data-animating') === 'false',
      undefined,
      { timeout: 15_000 },
    );
    await page.waitForTimeout(450);

    const file = join(
      deckDir,
      `${String(index + 1).padStart(2, '0')}-${slide.id}.png`,
    );
    await page.locator('.deck-canvas').screenshot({ path: file, animations: 'disabled' });
    const hash = createHash('sha256').update(await readFile(file)).digest('hex');

    const audit = await page.evaluate(() => {
      const layer = document.querySelector('.deck-layer.is-current');
      const slideEl = layer?.querySelector('.slide');
      if (!slideEl) return { error: 'missing current slide' };

      const rootStyle = getComputedStyle(slideEl);
      const rootBackgrounds = [];
      if (rootStyle.backgroundImage && rootStyle.backgroundImage !== 'none') {
        rootBackgrounds.push(rootStyle.backgroundImage);
      }
      const elementBackgrounds = new Set(rootBackgrounds);

      const doc = document.documentElement;
      const splitAttr = (name) =>
        (doc.getAttribute(name) || '')
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
      const declared = {
        bgSystems: splitAttr('data-bg-systems'),
        typeSystems: splitAttr('data-type-systems'),
        fontCount: doc.getAttribute('data-font-count')
          ? Number(doc.getAttribute('data-font-count'))
          : null,
      };
      const fonts = new Set();
      const typeSystems = new Set();
      const bgSystems = new Set();
      const cards = [];
      const assetIds = new Set();
      let brokenImages = 0;
      if (slideEl.getAttribute('data-bg-system')) {
        bgSystems.add(slideEl.getAttribute('data-bg-system'));
      }

      const visible = (el) => {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        if (style.opacity === '0') return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 1 && rect.height > 1;
      };
      const pendingStep = (el) => Boolean(el.closest('.is-step-pending'));
      const excerpt = (text) => text.replace(/\s+/g, ' ').trim().slice(0, 80);

      const overflow = [];
      const zeroOpacity = [];

      for (const el of slideEl.querySelectorAll('*')) {
        const style = getComputedStyle(el);
        if (style.backgroundImage && style.backgroundImage !== 'none') {
          elementBackgrounds.add(style.backgroundImage);
        }

        const rect = el.getBoundingClientRect();
        const visibleRaw =
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          rect.width > 1 &&
          rect.height > 1;
        const visibleNow = visible(el);
        // Pending [data-step] content is part of the work even while the
        // audience cannot see it yet; count it for fonts/types/cards/assets,
        // but not for broken-image or zero-opacity checks.
        const auditVisible = visibleNow || (pendingStep(el) && rect.width > 1 && rect.height > 1);

        if (auditVisible) {
          if (el.hasAttribute('data-bg-system')) bgSystems.add(el.getAttribute('data-bg-system'));
          if (el.hasAttribute('data-type-system')) typeSystems.add(el.getAttribute('data-type-system'));
          if (el.hasAttribute('data-asset-id')) assetIds.add(el.getAttribute('data-asset-id'));
          if (el.hasAttribute('data-card')) {
            cards.push({
              kind: el.getAttribute('data-card-kind') || '',
              shape: el.getAttribute('data-shape') || '',
              grid: el.getAttribute('data-grid') || '',
              repeat: Boolean(el.getAttribute('data-card-repeat')),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            });
          }
          const ownText = Array.from(el.childNodes).some(
            (node) => node.nodeType === 3 && (node.textContent || '').trim().length > 0,
          );
          if (ownText && style.fontFamily) {
            fonts.add(
              style.fontFamily
                .split(',')[0]
                .trim()
                .replace(/^["']|["']$/g, ''),
            );
          }
          if (el.tagName === 'IMG' && el.complete && el.currentSrc && el.naturalWidth === 0) {
            brokenImages += 1;
          }
        }

        if (visibleRaw && style.opacity === '0' && !pendingStep(el)) {
          if (!el.closest('[aria-hidden="true"]') && !el.hasAttribute('aria-hidden')) {
            zeroOpacity.push({
              tag: el.tagName.toLowerCase(),
              cls: el.className?.toString().slice(0, 80) || '',
              text: excerpt(el.textContent || ''),
            });
          }
        }

        if (!visible(el)) continue;
        if (style.display === 'inline') continue;
        // SVG text has no meaningful scrollWidth/scrollHeight client box.
        if (el.ownerSVGElement) continue;

        const hasOwnText = Array.from(el.childNodes).some(
          (node) => node.nodeType === 3 && (node.textContent || '').trim().length > 0,
        );
        if (!hasOwnText) continue;

        const scrollable = /(auto|scroll)/.test(`${style.overflowX} ${style.overflowY}`);
        if (scrollable) continue;

        const dx = el.scrollWidth - el.clientWidth;
        const dy = el.scrollHeight - el.clientHeight;
        if (dx > 2 || dy > 2) {
          const clipping = /(hidden|clip)/.test(`${style.overflowX} ${style.overflowY}`);
          overflow.push({
            tag: el.tagName.toLowerCase(),
            cls: el.className?.toString().slice(0, 80) || '',
            text: excerpt(el.textContent || ''),
            delta: [dx, dy],
            scroll: [el.scrollWidth, el.scrollHeight],
            client: [el.clientWidth, el.clientHeight],
            overflow: `${style.overflowX}/${style.overflowY}`,
            clipped: clipping,
          });
        }
      }

      const cardSizes = new Map();
      for (const card of cards) {
        if (card.repeat) continue;
        const key = `${card.width}x${card.height}`;
        cardSizes.set(key, (cardSizes.get(key) ?? 0) + 1);
      }
      const duplicateCardRects = [...cardSizes.values()]
        .filter((count) => count > 1)
        .reduce((sum, count) => sum + count, 0);

      return {
        rootBackgrounds: [...new Set(rootBackgrounds)],
        elementBackgrounds: [...elementBackgrounds],
        declared,
        fonts: [...fonts],
        typeSystems: [...typeSystems],
        bgSystems: [...bgSystems],
        cards,
        duplicateCardRects,
        assetIds: [...assetIds],
        brokenImages,
        overflow,
        zeroOpacity,
      };
    });

    if (audit.error) {
      slideRows.push({ index, id: slide.id, file, hash, error: audit.error });
      continue;
    }

    slideRows.push({
      index,
      id: slide.id,
      title: slide.title,
      screenshot: file,
      hash,
      backgrounds: {
        root: audit.rootBackgrounds,
        elementCount: audit.elementBackgrounds.length,
        elementValues: audit.elementBackgrounds.slice(0, MAX_ROWS),
        truncated: audit.elementBackgrounds.length > MAX_ROWS,
      },
      textOverflow: audit.overflow.slice(0, MAX_ROWS),
      textOverflowCount: audit.overflow.length,
      clippedTextCount: audit.overflow.filter((row) => row.clipped).length,
      zeroOpacity: audit.zeroOpacity.slice(0, MAX_ROWS),
      zeroOpacityCount: audit.zeroOpacity.length,
      fonts: audit.fonts,
      typeSystems: audit.typeSystems,
      bgSystems: audit.bgSystems,
      cards: audit.cards,
      duplicateCardRects: audit.duplicateCardRects,
      assetIds: audit.assetIds,
      brokenImages: audit.brokenImages,
      declared: audit.declared,
    });
    console.log(
      `  ${String(index + 1).padStart(2, '0')}/${slides.length} ${slide.id} ` +
        `bg=${audit.elementBackgrounds.length} overflow=${audit.overflow.length} ` +
        `zero=${audit.zeroOpacity.length}`,
    );
  }

  // Exact duplicate screenshots: same PNG bytes across different slides.
  const byHash = new Map();
  for (const row of slideRows) {
    if (!row.hash) continue;
    const list = byHash.get(row.hash) ?? [];
    list.push(row.id);
    byHash.set(row.hash, list);
  }
  const duplicateHashes = [...byHash.entries()]
    .filter(([, ids]) => ids.length > 1)
    .map(([hash, ids]) => ({ hash, slides: ids }));

  const distinctRootBackgrounds = new Set(
    slideRows.flatMap((row) => row.backgrounds?.root ?? []),
  ).size;
  const distinctElementBackgrounds = new Set(
    slideRows.flatMap((row) => row.backgrounds?.elementValues ?? []),
  ).size;
  const clippedTextCount = slideRows.reduce(
    (sum, row) => sum + (row.clippedTextCount ?? 0),
    0,
  );
  const visibleOverflowCount = slideRows.reduce(
    (sum, row) => sum + ((row.textOverflowCount ?? 0) - (row.clippedTextCount ?? 0)),
    0,
  );
  const zeroOpacityCount = slideRows.reduce((sum, row) => sum + (row.zeroOpacityCount ?? 0), 0);
  const declared = slideRows.find((row) => row.declared)?.declared ?? {
    bgSystems: [],
    typeSystems: [],
    fontCount: null,
  };
  const renderedFonts = new Set(slideRows.flatMap((row) => row.fonts ?? []));
  const renderedTypeSystems = new Set(slideRows.flatMap((row) => row.typeSystems ?? []));
  const renderedBgSystems = new Set(slideRows.flatMap((row) => row.bgSystems ?? []));
  const allCards = slideRows.flatMap((row) => row.cards ?? []);
  const cardGrids = new Set(allCards.map((card) => card.grid).filter(Boolean));
  const cardShapes = new Set(allCards.map((card) => card.shape).filter(Boolean));
  const duplicateCardRects = slideRows.reduce((sum, row) => sum + (row.duplicateCardRects ?? 0), 0);
  const brokenImages = slideRows.reduce((sum, row) => sum + (row.brokenImages ?? 0), 0);
  const renderedAssets = new Set(slideRows.flatMap((row) => row.assetIds ?? []));

  const reasons = [];
  const hardFailures = [];
  if (duplicateHashes.length) {
    reasons.push(
      `${duplicateHashes.length} duplicate screenshot hash(es): ` +
        duplicateHashes.map((entry) => entry.slides.join('=')).join(', '),
    );
    hardFailures.push('duplicates');
  }
  if (clippedTextCount) {
    reasons.push(`${clippedTextCount} clipped text element(s)`);
    hardFailures.push('clipped-text');
  }
  if (zeroOpacityCount) {
    reasons.push(`${zeroOpacityCount} visible element(s) at opacity 0 after settle`);
    hardFailures.push('zero-opacity');
  }
  if (brokenImages) {
    reasons.push(`${brokenImages} broken image(s)`);
    hardFailures.push('broken-images');
  }
  if (declared.bgSystems.length) {
    const missing = declared.bgSystems.filter((id) => !renderedBgSystems.has(id));
    const extra = [...renderedBgSystems].filter((id) => !declared.bgSystems.includes(id));
    if (missing.length || extra.length) {
      reasons.push(
        `background system mismatch: declared-not-rendered [${missing.join(', ')}] · rendered-not-declared [${extra.join(', ')}]`,
      );
      hardFailures.push('backgrounds');
    }
  }
  if (declared.fontCount) {
    if (renderedFonts.size !== declared.fontCount) {
      reasons.push(`data-font-count="${declared.fontCount}" but ${renderedFonts.size} distinct families rendered`);
      hardFailures.push('fonts');
    }
    if (renderedFonts.size < 5 || renderedFonts.size > 15) {
      reasons.push(`${renderedFonts.size} rendered families outside 5–15`);
      hardFailures.push('font-count');
    }
  }
  if (declared.typeSystems.length) {
    const missing = declared.typeSystems.filter((id) => !renderedTypeSystems.has(id));
    const extra = [...renderedTypeSystems].filter((id) => !declared.typeSystems.includes(id));
    if (missing.length || extra.length) {
      reasons.push(
        `type system mismatch: declared-not-rendered [${missing.join(', ')}] · rendered-not-declared [${extra.join(', ')}]`,
      );
      hardFailures.push('type-systems');
    }
  }
  if (allCards.length) {
    if (duplicateCardRects) {
      reasons.push(`${duplicateCardRects} card(s) share a width×height pair on the same slide`);
      hardFailures.push('duplicate-cards');
    }
    if (cardGrids.size < 2) {
      reasons.push(`${cardGrids.size} distinct data-grid value(s) across the deck; ≥2 required`);
      hardFailures.push('card-grids');
    }
    if (cardShapes.size < 3) {
      reasons.push(`${cardShapes.size} distinct data-shape value(s) across the deck; ≥3 required`);
      hardFailures.push('card-shapes');
    }
  } else {
    reasons.push('no [data-card] elements; card variance is signed by the visual critic');
  }
  if (visibleOverflowCount) {
    reasons.push(`${visibleOverflowCount} soft text overflow warning(s)`);
  }
  if (errors.length) {
    reasons.push(`${errors.length} console/page error(s)`);
    hardFailures.push('errors');
  }

  let verdict = 'PASS';
  if (hardFailures.length) verdict = 'FAIL';
  else if (visibleOverflowCount) verdict = 'CONDITIONAL_PASS';

  const result = {
    deck: deck.id,
    url,
    environment,
    generatedAt: new Date().toISOString(),
    slides: slideRows,
    checks: {
      screenshotCount: slideRows.filter((row) => row.hash).length,
      duplicateHashes,
      distinctRootBackgrounds,
      distinctElementBackgrounds,
      clippedTextCount,
      visibleOverflowCount,
      zeroOpacityCount,
      fontsDetected: renderedFonts.size,
      declaredFontCount: declared.fontCount,
      typeSystems: [...renderedTypeSystems],
      declaredTypeSystems: declared.typeSystems,
      bgSystems: [...renderedBgSystems],
      declaredBgSystems: declared.bgSystems,
      cardCount: allCards.length,
      duplicateCardRects,
      distinctCardGrids: cardGrids.size,
      distinctCardShapes: cardShapes.size,
      brokenImages,
      assetIds: [...renderedAssets],
      consoleErrors: errors,
    },
    verdict: {
      value: verdict,
      reasons,
      hardFailures,
    },
  };

  await writeFile(join(OUT, `${deck.id}.json`), `${JSON.stringify(result, null, 2)}\n`);
  results.push(result);
  console.log(
    `  ${verdict.padEnd(16)} slides=${slideRows.length} backgrounds=${distinctElementBackgrounds} ` +
      `fonts=${renderedFonts.size} cards=${allCards.length} duplicates=${duplicateHashes.length} ` +
      `clipped=${clippedTextCount} softOverflow=${visibleOverflowCount} zeroOpacity=${zeroOpacityCount} ` +
      `errors=${errors.length}`,
  );
  if (reasons.length) console.log(`  reasons: ${reasons.join('; ')}`);

  await context.close();
}

await browser.close();

const summary = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  environment,
  decks: results.map((result) => ({
    deck: result.deck,
    verdict: result.verdict.value,
    slides: result.slides.length,
    distinctBackgrounds: result.checks.distinctElementBackgrounds,
    duplicateHashes: result.checks.duplicateHashes.length,
    clippedText: result.checks.clippedTextCount,
    softOverflow: result.checks.visibleOverflowCount,
    zeroOpacity: result.checks.zeroOpacityCount,
    fonts: result.checks.fontsDetected,
    cards: result.checks.cardCount,
    duplicateCards: result.checks.duplicateCardRects,
    errors: result.checks.consoleErrors.length,
  })),
  verdict: results.some((result) => result.verdict.value === 'FAIL')
    ? 'FAIL'
    : results.some((result) => result.verdict.value === 'CONDITIONAL_PASS')
      ? 'CONDITIONAL_PASS'
      : 'PASS',
};
await writeFile(join(OUT, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

console.log('');
console.log(`DECK AUDIT VERDICT: ${summary.verdict}`);
for (const deck of summary.decks) {
  console.log(
    `  ${deck.verdict.padEnd(16)} ${deck.deck} slides=${deck.slides} ` +
      `backgrounds=${deck.distinctBackgrounds} duplicates=${deck.duplicateHashes} ` +
      `clipped=${deck.clippedText} softOverflow=${deck.softOverflow} ` +
      `zeroOpacity=${deck.zeroOpacity} errors=${deck.errors}`,
  );
}
console.log(`  evidence: ${OUT}/<deck>.json + ${OUT}/<deck>/*.png`);

process.exitCode = summary.verdict === 'FAIL' ? 1 : 0;
