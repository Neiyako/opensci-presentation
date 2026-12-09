#!/usr/bin/env node
/**
 * Static asset-manifest validation for the Editorial Visual Engine.
 * Contract: references/visual-engine/README.md sections 5-6.
 *
 * Checks manifest structure, vendored files, sha256 hashes, score gates,
 * license policy, per-work uniqueness, and static data-asset-id references.
 *
 * Usage:
 *   node scripts/check-assets.mjs
 *     scan examples/* /assets.manifest.json and assets/manifest.json
 *   node scripts/check-assets.mjs --all
 *     also scan examples/* /assets/manifest.json (deck manifests)
 *   node scripts/check-assets.mjs --work <dir>
 *     validate one work directory only
 *   node scripts/check-assets.mjs --fix-hashes
 *     recompute sha256 hashes from the local files and rewrite the manifest
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const VERSION = /^\d+\.\d+\.\d+$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const HASH = /^sha256:[0-9a-f]{64}$/;
const REFERENCE = /data-asset-id\s*=\s*["']([^"']+)["']|['"]data-asset-id['"]\s*:\s*['"]([^'"]+)['"]/g;
const SOURCE_FILE = /\.(?:html|ts|tsx|css|js)$/;

const ALLOWED_LICENSES = [
  'Public domain',
  'CC0',
  'CC0 1.0',
  'CC BY 1.0',
  'CC BY 2.0',
  'CC BY 2.5',
  'CC BY 3.0',
  'CC BY 4.0',
  'CC BY-SA 1.0',
  'CC BY-SA 2.0',
  'CC BY-SA 2.5',
  'CC BY-SA 3.0',
  'CC BY-SA 4.0',
  'NASA',
  'NOAA',
];
const LICENSE_HINT = 'Public domain, CC0, CC BY 1.0-4.0, CC BY-SA 1.0-4.0, NASA, NOAA';

const SCORE_WEIGHTS = [
  ['relevance', 30],
  ['style', 25],
  ['color', 20],
  ['composition', 15],
  ['quality', 10],
];

const STYLE_PROFILE_FIELDS = [
  'primaryStyle',
  'secondaryStyle',
  'palette',
  'material',
  'light',
  'imageLanguage',
  'composition',
  'rules',
];

/* ------------------------------------------------------------------- args */

let workArg = null;
let scanAll = false;
let fixHashes = false;

const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i];
  if (arg === '--work') {
    workArg = argv[i + 1];
    i += 1;
    if (!workArg) {
      console.error('check-assets: --work needs a directory');
      process.exit(2);
    }
  } else if (arg === '--all') {
    scanAll = true;
  } else if (arg === '--fix-hashes') {
    fixHashes = true;
  } else if (arg === '--help' || arg === '-h') {
    console.log('usage: node scripts/check-assets.mjs [--work <dir>] [--all] [--fix-hashes]');
    process.exit(0);
  } else {
    console.error(`check-assets: unknown option ${arg}`);
    console.log('usage: node scripts/check-assets.mjs [--work <dir>] [--all] [--fix-hashes]');
    process.exit(2);
  }
}

/* ---------------------------------------------------------------- helpers */

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const nonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

function displayPath(path) {
  const rel = relative(ROOT, path);
  return rel.startsWith('..') ? path : rel;
}

function labelFor(item, index) {
  const id = isObject(item) && nonEmptyString(item.id) ? item.id : '(no id)';
  return `#${index + 1} ${id}`;
}

function summarize(problems) {
  const shown = problems.slice(0, 8);
  const extra = problems.length - shown.length;
  return `${shown.join('; ')}${extra > 0 ? `; (+${extra} more)` : ''}`;
}

function formatValue(value) {
  if (typeof value === 'string') return JSON.stringify(value);
  return String(value);
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function workDirFor(manifestPath) {
  const dir = dirname(manifestPath);
  return dir.split(/[\\/]/).pop() === 'assets' ? dirname(dir) : dir;
}

/* ------------------------------------------------------------- discovery */

async function findManifests() {
  if (workArg) {
    const dir = resolve(workArg);
    return ['assets.manifest.json', join('assets', 'manifest.json')]
      .map((name) => join(dir, name))
      .filter((path) => existsSync(path));
  }

  const found = [];
  const rootDeck = join(ROOT, 'assets', 'manifest.json');
  if (existsSync(rootDeck)) found.push(rootDeck);

  let exampleDirs = [];
  try {
    exampleDirs = (await readdir(join(ROOT, 'examples'), { withFileTypes: true }))
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch {
    /* no examples directory: treat as no manifests */
  }

  for (const name of exampleDirs) {
    const report = join(ROOT, 'examples', name, 'assets.manifest.json');
    if (existsSync(report)) found.push(report);
    if (scanAll) {
      const deck = join(ROOT, 'examples', name, 'assets', 'manifest.json');
      if (existsSync(deck)) found.push(deck);
    }
  }
  return found;
}

/* ------------------------------------------------------------- reference */

async function collectSourceFiles(dir, out = []) {
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await collectSourceFiles(path, out);
    else if (SOURCE_FILE.test(entry.name)) out.push(path);
  }
  return out;
}

async function countReferences(workDir) {
  const counts = new Map();
  const files = await collectSourceFiles(workDir);
  for (const file of files) {
    let source = '';
    try {
      source = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    for (const match of source.matchAll(REFERENCE)) {
      const id = (match[1] ?? match[2]).trim();
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return { counts, files: files.length };
}

/* ------------------------------------------------------------ validation */

function rootProblems(manifest) {
  const problems = [];
  if (typeof manifest.version !== 'string' || !VERSION.test(manifest.version)) {
    problems.push(`version must be a semver string (got ${formatValue(manifest.version)})`);
  }
  if (!nonEmptyString(manifest.work)) problems.push('work must be a non-empty string');

  const profile = manifest.styleProfile;
  if (!isObject(profile)) {
    problems.push('styleProfile must be an object');
  } else {
    for (const field of STYLE_PROFILE_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(profile, field)) problems.push(`styleProfile.${field} missing`);
    }
    for (const field of ['primaryStyle', 'secondaryStyle', 'material', 'light', 'imageLanguage', 'composition']) {
      if (Object.prototype.hasOwnProperty.call(profile, field) && !nonEmptyString(profile[field])) {
        problems.push(`styleProfile.${field} must be a non-empty string`);
      }
    }
    if (Object.prototype.hasOwnProperty.call(profile, 'palette')) {
      const palette = profile.palette;
      if (!Array.isArray(palette) || palette.length < 2 || !palette.every((color) => typeof color === 'string' && HEX_COLOR.test(color))) {
        problems.push('styleProfile.palette must be an array of >= 2 hex colors');
      }
    }
    if (Object.prototype.hasOwnProperty.call(profile, 'rules')) {
      const rules = profile.rules;
      if (!Array.isArray(rules) || rules.length < 1 || !rules.every(nonEmptyString)) {
        problems.push('styleProfile.rules must be an array of >= 1 non-empty strings');
      }
    }
  }

  if (!Array.isArray(manifest.items)) problems.push('items must be an array');
  return problems;
}

function rootDetail(manifest) {
  const profile = manifest.styleProfile;
  const profileCount = isObject(profile)
    ? STYLE_PROFILE_FIELDS.filter((field) => Object.prototype.hasOwnProperty.call(profile, field)).length
    : 0;
  const items = Array.isArray(manifest.items) ? manifest.items.length : 'missing';
  return `version ${formatValue(manifest.version)}; work ${formatValue(manifest.work)}; styleProfile ${profileCount}/${STYLE_PROFILE_FIELDS.length}; items ${items}`;
}

function itemFieldProblems(item, index) {
  const label = labelFor(item, index);
  if (!isObject(item)) return [`${label}: item must be an object`];

  const problems = [];
  const check = (name, predicate, expectation) => {
    if (!predicate(item[name])) problems.push(`${label}: ${name} must be ${expectation}`);
  };

  check('id', (value) => typeof value === 'string' && SLUG.test(value), 'a slug (a-z, 0-9, hyphen)');
  check('file', nonEmptyString, 'a non-empty string');
  check('sourceUrl', (value) => typeof value === 'string' && isHttpUrl(value), 'an absolute http(s) URL');
  check('originalName', nonEmptyString, 'a non-empty string');
  check('topic', nonEmptyString, 'a non-empty string');
  check('style', nonEmptyString, 'a non-empty string');
  check('dominantColor', (value) => typeof value === 'string' && HEX_COLOR.test(value), 'a hex color (#rgb or #rrggbb)');
  check('width', (value) => Number.isInteger(value) && value > 0, 'a positive integer');
  check('height', (value) => Number.isInteger(value) && value > 0, 'a positive integer');
  check('license', nonEmptyString, 'a non-empty string');
  check('author', nonEmptyString, 'a non-empty string');
  check('credit', nonEmptyString, 'a non-empty string');
  check('hash', (value) => typeof value === 'string' && HASH.test(value), 'sha256:<64 lowercase hex>');
  check('score', isObject, 'an object');
  check('usage', isObject, 'an object');
  check('alt', (value) => typeof value === 'string', 'a string ("" only for decorative images)');
  return problems;
}

function duplicateProblems(entries) {
  const byKey = new Map();
  for (const { key, label } of entries) {
    byKey.set(key, [...(byKey.get(key) ?? []), label]);
  }
  const problems = [];
  for (const [key, labels] of byKey) {
    if (labels.length > 1) problems.push(`${formatValue(key)} shared by ${labels.join(', ')}`);
  }
  return problems;
}

function coversReuse(from, to) {
  const reuse = from.item?.approvedReuse;
  return isObject(reuse)
    && Array.isArray(reuse.with)
    && nonEmptyString(to.item?.id)
    && reuse.with.includes(to.item.id);
}

async function validateManifest(manifestPath) {
  const rows = [];
  const fixes = [];
  let itemCount = 0;
  let work = null;

  const addRow = (label, problems, detail = '') => {
    rows.push({
      label,
      pass: problems.length === 0,
      detail: problems.length ? summarize(problems) : detail,
    });
  };

  let manifest;
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    addRow('manifest json', [`cannot read or parse: ${error.message}`]);
    return { rows, itemCount, work, fixes };
  }
  if (!isObject(manifest)) {
    addRow('manifest json', ['root must be a JSON object']);
    return { rows, itemCount, work, fixes };
  }

  work = nonEmptyString(manifest.work) ? manifest.work : null;
  addRow('root', rootProblems(manifest), rootDetail(manifest));

  if (!Array.isArray(manifest.items)) return { rows, itemCount, work, fixes };

  const items = manifest.items;
  itemCount = items.length;

  if (fixHashes) {
    let changed = 0;
    let unreadable = 0;
    for (const item of items) {
      if (!isObject(item) || !nonEmptyString(item.file)) continue;
      const filePath = resolve(dirname(manifestPath), item.file);
      try {
        const digest = createHash('sha256').update(await readFile(filePath)).digest('hex');
        const next = `sha256:${digest}`;
        if (item.hash !== next) {
          item.hash = next;
          changed += 1;
        }
      } catch {
        unreadable += 1;
      }
    }
    if (changed > 0) {
      try {
        await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
        fixes.push(`updated ${changed} hash(es)`);
      } catch (error) {
        addRow('fix hashes', [`cannot write manifest: ${error.message}`]);
      }
    } else {
      fixes.push('hashes already current');
    }
    if (unreadable > 0) fixes.push(`${unreadable} file(s) unreadable, not fixed`);
  }

  const fieldProblems = [];
  const fileProblems = [];
  const hashProblems = [];
  const scoreProblems = [];
  const licenseProblems = [];
  const usageProblems = [];
  const reuseProblems = [];
  const idEntries = [];
  const urlEntries = [];
  const hashEntries = [];
  const locations = new Map();
  const idSet = new Set();
  let checkedFiles = 0;
  let verifiedHashes = 0;

  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    const label = labelFor(item, index);
    fieldProblems.push(...itemFieldProblems(item, index));
    if (!isObject(item)) continue;

    if (typeof item.id === 'string' && SLUG.test(item.id)) {
      idSet.add(item.id);
      idEntries.push({ key: item.id, label });
    }
    if (nonEmptyString(item.sourceUrl)) {
      urlEntries.push({ key: item.sourceUrl.trim(), label });
    }
    if (typeof item.hash === 'string' && HASH.test(item.hash)) {
      hashEntries.push({ key: item.hash, label });
    }

    let computed = null;
    if (nonEmptyString(item.file)) {
      const filePath = resolve(dirname(manifestPath), item.file);
      let info = null;
      try {
        info = await stat(filePath);
      } catch {
        /* missing */
      }
      if (!info?.isFile()) {
        fileProblems.push(`${label}: ${item.file} missing`);
      } else {
        checkedFiles += 1;
        try {
          computed = createHash('sha256').update(await readFile(filePath)).digest('hex');
        } catch (error) {
          fileProblems.push(`${label}: ${item.file} unreadable (${error.message})`);
        }
      }
    }

    if (typeof item.hash !== 'string' || !HASH.test(item.hash)) {
      hashProblems.push(`${label}: hash missing or not sha256:<64 lowercase hex>`);
    } else if (computed) {
      if (item.hash === `sha256:${computed}`) verifiedHashes += 1;
      else hashProblems.push(`${label}: hash mismatch (manifest ${item.hash}, file sha256:${computed})`);
    }

    const score = item.score;
    if (isObject(score)) {
      let sum = 0;
      let componentsOk = true;
      for (const [key, max] of SCORE_WEIGHTS) {
        const value = score[key];
        if (!Number.isInteger(value) || value < 0 || value > max) {
          scoreProblems.push(`${label}: ${key} must be an integer 0-${max} (got ${formatValue(value)})`);
          componentsOk = false;
        } else {
          sum += value;
        }
      }
      if (!Number.isInteger(score.total)) {
        scoreProblems.push(`${label}: total must be an integer (got ${formatValue(score.total)})`);
        componentsOk = false;
      } else {
        if (componentsOk && score.total !== sum) {
          scoreProblems.push(`${label}: total ${score.total} != component sum ${sum}`);
        }
        if (score.total < 80) scoreProblems.push(`${label}: total ${score.total} < 80`);
      }
      if (Number.isInteger(score.relevance) && score.relevance < 24) {
        scoreProblems.push(`${label}: relevance ${score.relevance} < 24`);
      }
    } else {
      scoreProblems.push(`${label}: score missing`);
    }

    if (typeof item.license === 'string') {
      const license = item.license.trim();
      if (!ALLOWED_LICENSES.includes(license)) {
        const canonical = ALLOWED_LICENSES.find((entry) => entry.toLowerCase() === license.toLowerCase());
        if (license.toUpperCase() === 'UNVERIFIED') {
          licenseProblems.push(`${label}: license UNVERIFIED (confirm the source before shipping)`);
        } else if (canonical) {
          licenseProblems.push(`${label}: license "${license}" must be written exactly "${canonical}"`);
        } else {
          licenseProblems.push(`${label}: license "${license}" not allowed (use ${LICENSE_HINT})`);
        }
      }
    } else {
      licenseProblems.push(`${label}: license missing`);
    }

    const usage = item.usage;
    if (isObject(usage)) {
      for (const key of ['location', 'purpose', 'role', 'status']) {
        if (!nonEmptyString(usage[key])) usageProblems.push(`${label}: usage.${key} missing`);
      }
      if (nonEmptyString(usage.location)) {
        const location = usage.location.trim();
        locations.set(location, [...(locations.get(location) ?? []), { item, index, label }]);
      }
      if (item.alt === '' && !/decorat|texture|background|ornament/i.test(String(usage.role ?? ''))) {
        usageProblems.push(`${label}: alt is empty but usage.role ${formatValue(usage.role ?? '?')} is not decorative/texture/background`);
      }
    } else {
      usageProblems.push(`${label}: usage missing`);
    }
  }

  for (const [location, group] of locations) {
    if (group.length < 2) continue;
    let covered = false;
    if (group.length === 2) {
      covered = coversReuse(group[0], group[1]) || coversReuse(group[1], group[0]);
    }
    if (!covered) {
      usageProblems.push(
        `usage.location "${location}" shared by ${group.map((entry) => entry.label).join(', ')} (needs approvedReuse naming the pair)`,
      );
    }
  }

  const exemptIds = new Set();
  for (let index = 0; index < items.length; index += 1) {
    const item = items[index];
    if (!isObject(item) || item.approvedReuse === undefined) continue;
    const label = labelFor(item, index);
    const reuse = item.approvedReuse;
    if (!isObject(reuse)) {
      reuseProblems.push(`${label}: approvedReuse must be an object`);
      continue;
    }
    if (nonEmptyString(item.id)) exemptIds.add(item.id);
    if (!nonEmptyString(reuse.reason)) reuseProblems.push(`${label}: approvedReuse.reason missing`);
    if (!Array.isArray(reuse.with) || reuse.with.length === 0) {
      reuseProblems.push(`${label}: approvedReuse.with must be a non-empty array of ids`);
      continue;
    }
    let valid = true;
    for (const other of reuse.with) {
      if (!nonEmptyString(other) || !idSet.has(other)) {
        reuseProblems.push(`${label}: approvedReuse names unknown id ${formatValue(other)}`);
        valid = false;
      } else if (other === item.id) {
        reuseProblems.push(`${label}: approvedReuse names itself`);
        valid = false;
      }
    }
    if (valid) for (const other of reuse.with) exemptIds.add(other);
  }

  const workDir = workDirFor(manifestPath);
  const referenceProblems = [];
  let referenceDetail = '';
  if (!existsSync(workDir)) {
    referenceProblems.push(`work directory ${displayPath(workDir)} not found`);
  } else {
    const { counts, files } = await countReferences(workDir);
    const unknown = [...counts.keys()].filter((id) => !idSet.has(id));
    if (unknown.length > 0) {
      referenceProblems.push(`unknown data-asset-id: ${unknown.join(', ')}`);
    }
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!isObject(item) || !nonEmptyString(item.id)) continue;
      const label = labelFor(item, index);
      const count = counts.get(item.id) ?? 0;
      if (count === 0) {
        referenceProblems.push(`${label}: not referenced by any data-asset-id`);
      } else if (count > 1 && !exemptIds.has(item.id)) {
        referenceProblems.push(`${label}: referenced ${count} times (expected 1; add approvedReuse for narrative reuse)`);
      }
    }
    const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
    referenceDetail = `${total} reference(s) across ${files} source file(s)`;
  }

  addRow('item fields', fieldProblems, `all ${items.length} item(s) have required fields`);
  addRow('files', fileProblems, `${checkedFiles} vendored file(s) found`);
  addRow('sha256', hashProblems, `${verifiedHashes} hash(es) match the local files`);
  addRow('hash unique', duplicateProblems(hashEntries), 'no duplicate hashes');
  addRow('sourceUrl unique', duplicateProblems(urlEntries), 'no duplicate sourceUrls');
  addRow('id unique', duplicateProblems(idEntries), 'no duplicate ids');
  addRow('scores', scoreProblems, 'totals >= 80 and relevance >= 24, totals equal component sums');
  addRow('licenses', licenseProblems, 'all licenses in the allowed set');
  addRow('usage', usageProblems, `${locations.size} unique usage.location value(s)`);
  addRow('approvedReuse', reuseProblems, exemptIds.size > 0 ? `exceptions cover ${exemptIds.size} id(s)` : 'no reuse exceptions');
  addRow('references', referenceProblems, referenceDetail);

  return { rows, itemCount, work, fixes };
}

/* ------------------------------------------------------------------ table */

function printTable(rows) {
  const labelWidth = Math.max(5, ...rows.map((row) => row.label.length));
  console.log(`  ${'CHECK'.padEnd(labelWidth)}  RESULT  DETAIL`);
  for (const row of rows) {
    const result = row.pass ? 'PASS' : 'FAIL';
    console.log(`  ${row.label.padEnd(labelWidth)}  ${result.padEnd(6)}  ${row.detail}`);
  }
}

/* ------------------------------------------------------------------- main */

const manifests = await findManifests();
if (manifests.length === 0) {
  console.log('check-assets: no manifests found');
  process.exit(0);
}

console.log(`check-assets: ${manifests.length} manifest(s)`);

let totalChecks = 0;
let failedChecks = 0;
let totalItems = 0;

for (const path of manifests) {
  const result = await validateManifest(path);
  const failedHere = result.rows.filter((row) => !row.pass).length;
  totalChecks += result.rows.length;
  totalItems += result.itemCount;
  failedChecks += failedHere;

  console.log('');
  console.log(`${displayPath(path)} (work ${formatValue(result.work ?? '?')}, ${result.itemCount} item(s))`);
  if (result.fixes.length > 0) console.log(`  --fix-hashes: ${result.fixes.join('; ')}`);
  printTable(result.rows);
  console.log(`  => ${failedHere === 0 ? 'PASS' : `FAIL (${failedHere} check(s))`}`);
}

console.log('');
if (failedChecks > 0) {
  console.log(`check-assets: FAIL (${failedChecks} check(s) in ${manifests.length} manifest(s))`);
  process.exit(1);
}
console.log(`check-assets: PASS (${manifests.length} manifest(s), ${totalItems} item(s), ${totalChecks} checks)`);
