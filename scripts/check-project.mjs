#!/usr/bin/env node
/**
 * Project checks that type-checking cannot cover: skill frontmatter, complete
 * file set, reference catalogue sizes, placeholder strings, and remote assets
 * (the deck must run offline).
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const failures = [];
const checks = [];

function ok(label, detail = '') {
  checks.push({ label, detail, pass: true });
}

function fail(label, detail) {
  checks.push({ label, detail, pass: false });
  failures.push(`${label}: ${detail}`);
}

async function mustExist(path, label = path) {
  if (existsSync(path)) ok(label);
  else fail(label, 'missing');
}

async function readIf(path) {
  try {
    return await readFile(path, 'utf8');
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ files */

const required = [
  'index.html',
  'SKILL.md',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'CONTRIBUTING.md',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'presenter.html',
  'scripts/qa.mjs',
  'scripts/shots.mjs',
  'scripts/install-skills.sh',
  'tests/smoke.spec.ts',
  'playwright.config.ts',
  'docs/install.md',
  'docs/usage.md',
  'docs/skills-index.md',
  'docs/architecture.md',
  'docs/qa-results.md',
  'docs/attributions.md',
  'docs/README.md',
  'docs/zh-CN/install.md',
  'docs/zh-CN/usage.md',
  'docs/zh-CN/skills-index.md',
  'docs/zh-CN/architecture.md',
  'docs/zh-CN/qa-results.md',
  'docs/zh-CN/attributions.md',
  'references/README.md',
  'references/layout-patterns/catalog.md',
  'references/motion-patterns/catalog.md',
  'references/interaction-patterns/catalog.md',
  'references/color-palettes/catalog.md',
  'references/typography/catalog.md',
  'references/visualization/catalog.md',
  'references/diagram-engineering/catalog.md',
  'references/3d/catalog.md',
  'references/pptx-export/README.md',
  'references/visual-engine/README.md',
  'references/visual-engine/art-direction.md',
  'references/visual-engine/background-systems.md',
  'references/visual-engine/type-system.md',
  'references/visual-engine/card-grammar.md',
  'references/visual-engine/asset-curation.md',
  'references/visual-engine/generation-workflow.md',
  'references/visual-engine/asset-manifest.schema.json',
  'design-system/backgrounds/backgrounds.css',
  'design-system/cards/cards.css',
  'scripts/check-assets.mjs',
  'scripts/audit-visual.mjs',
  'scripts/export-pptx.mjs',
  'scripts/acqas.mjs',
  'scripts/acqas-motion.mjs',
  'scripts/acqas-probes.mjs',
  'scripts/acqas-pressure.mjs',
  'references/acqas/README.md',
  'references/acqas/execution-protocol.md',
  'references/acqas/requirement-manifest.md',
  'references/acqas/requirement-manifest.schema.json',
  'references/acqas/compliance-modes.md',
  'references/acqas/forbidden-shortcuts.md',
  'references/acqas/module-loading.md',
  'references/acqas/pre-delivery-critic.md',
  'references/acqas/delivery-report.md',
  'references/acqas/audit-2026-12.md',
  'examples/editorial/index.html',
  'examples/editorial/assets.manifest.json',
  'examples/editorial/assets/ATTRIBUTION.md',
  'examples/editorial/DESIGN-NOTES.md',
  'examples/scientific/index.html',
  'examples/robotics/index.html',
  'examples/product/index.html',
];

for (const path of required) await mustExist(path);

/* ----------------------------------------------------------------- skills */

function frontmatter(source) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(source);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split('\n')) {
    const m = /^([a-zA-Z_]+):\s*(.*)$/.exec(line);
    if (m) fields[m[1]] = m[2].trim();
  }
  return fields;
}

const rootSkill = await readIf('SKILL.md');
if (rootSkill) {
  const fm = frontmatter(rootSkill);
  if (!fm?.name) fail('SKILL.md', 'missing name in frontmatter');
  else if (fm.name !== 'opensci-presentation') fail('SKILL.md', `name is "${fm.name}"`);
  else ok('SKILL.md frontmatter');
  if (!fm?.description) fail('SKILL.md', 'missing description');
  if (rootSkill.length < 2500) fail('SKILL.md', 'body too short to be usable');
}

let skillDirs = [];
try {
  skillDirs = (await readdir('skills', { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
} catch {
  fail('skills/', 'directory missing');
}

if (skillDirs.length !== 22) {
  fail('skills/', `expected 22 sub-skills, found ${skillDirs.length}`);
} else {
  ok('skills count', '22 sub-skills');
}

for (const dir of skillDirs) {
  const path = join('skills', dir, 'SKILL.md');
  const source = await readIf(path);
  if (!source) {
    fail(`skills/${dir}`, 'SKILL.md missing');
    continue;
  }
  const fm = frontmatter(source);
  if (!fm) {
    fail(`skills/${dir}`, 'no frontmatter');
    continue;
  }
  if (fm.name !== dir) fail(`skills/${dir}`, `frontmatter name "${fm.name}" does not match folder`);
  if (!fm.description || fm.description.length < 60) fail(`skills/${dir}`, 'description missing or too short');
  if (!fm.license) fail(`skills/${dir}`, 'license missing');
  const body = source.replace(/^---[\s\S]*?---/, '');
  if (body.length < 1200) fail(`skills/${dir}`, `body too short (${body.length})`);
}

/* ------------------------------------------------------------- references */

async function countMatches(path, regex) {
  const source = await readIf(path);
  if (!source) return 0;
  const matches = source.match(regex);
  return matches ? matches.length : 0;
}

const catalogTargets = [
  ['references/layout-patterns/catalog.md', /^\|\s*\d+\s*\|/gm, 30, 'layout patterns'],
  ['references/color-palettes/catalog.md', /^\|\s*\d+\s*\|/gm, 20, 'palettes'],
  ['references/typography/catalog.md', /^## \d+\./gm, 15, 'font pairings'],
  ['references/visualization/catalog.md', /^## \d+\./gm, 20, 'chart cases'],
  ['references/motion-patterns/catalog.md', /^## \d+\./gm, 25, 'motion patterns'],
  ['references/interaction-patterns/catalog.md', /^## \d+\./gm, 25, 'interaction patterns'],
  ['references/diagram-engineering/catalog.md', /^## \d+\./gm, 12, 'diagram patterns'],
  ['references/3d/catalog.md', /^## \d+\./gm, 10, '3D patterns'],
];

for (const [path, regex, target, label] of catalogTargets) {
  const count = await countMatches(path, regex);
  if (count < target) fail(path, `${count} ${label}, expected >= ${target}`);
  else ok(`${label}`, `${count}`);
}

let styleFiles = [];
try {
  styleFiles = (await readdir('references/visual-styles')).filter((f) => f.endsWith('.md'));
} catch {
  /* already reported */
}
if (styleFiles.length < 15) fail('references/visual-styles', `${styleFiles.length} styles, expected 15`);
else ok('visual styles', `${styleFiles.length}`);

/* ------------------------------------------------------- source integrity */

const sourceRoots = ['examples', 'engine', 'src', 'components', 'design-system', 'layouts'];
const sourceFiles = [];

async function walk(dir) {
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(ts|css|html)$/.test(entry.name)) sourceFiles.push(path);
  }
}
for (const root of sourceRoots) await walk(root);

const placeholderPatterns = [/lorem ipsum/i, /\bTODO:/, /\bFIXME\b/, /待补充/, /待填写/, /占位符/];
for (const path of sourceFiles) {
  const source = await readIf(path);
  if (!source) continue;
  for (const pattern of placeholderPatterns) {
    if (pattern.test(source)) fail(path, `placeholder text ${pattern}`);
  }
  if (/https?:\/\/fonts\.googleapis\.com/.test(source)) fail(path, 'remote Google Fonts');
  // Remote scripts, images and embedded media would break the offline build.
  for (const match of source.matchAll(
    /<(script|img|iframe|source|video|audio)\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi,
  )) {
    fail(path, `remote ${match[1]}: ${match[2]}`);
  }
  // <link> may point to the canonical URL or an hreflang alternate; other
  // remote <link> targets (styles, preloads, icons) would still break offline.
  for (const match of source.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    if (!/\bhref=["']https?:\/\//i.test(tag)) continue;
    if (/\brel=["'](?:canonical|alternate)["']/i.test(tag)) continue;
    fail(path, `remote link: ${tag}`);
  }
  if (/url\(\s*['"]?https?:\/\//.test(source)) fail(path, 'remote CSS asset');
  if (/@import\s+(?:url\()?['"]https?:\/\//.test(source)) fail(path, 'remote CSS import');
}

/* ------------------------------------------------------------------ data */

const demoDataFiles = ['examples/scientific/data.ts', 'examples/robotics/data.ts', 'examples/product/data.ts'];
for (const path of demoDataFiles) {
  const source = await readIf(path);
  if (!source) {
    fail(path, 'data file missing');
    continue;
  }
  if (!/(合成|演示|示例|synthetic|demo)/i.test(source.slice(0, 2400))) {
    fail(path, 'demo data is not labelled as synthetic near the top');
  }
}

/* ---------------------------------------------------------------- assets */

const previewDir = 'assets/previews';
let previews = [];
try {
  previews = await readdir(previewDir);
} catch {
  fail(previewDir, 'missing');
}
if (previews.length && previews.every((file) => !file.endsWith('.webp'))) {
  fail(previewDir, 'no webp previews');
}

/* --------------------------------------------------------------- summary */

const passed = checks.filter((c) => c.pass).length;
console.log(`check-project: ${passed}/${checks.length} checks passed`);
for (const c of checks) {
  if (!c.pass) console.log(`  FAIL ${c.label} — ${c.detail}`);
}
if (failures.length) {
  console.error(`\ncheck-project: FAIL (${failures.length})`);
  process.exit(1);
}
console.log('check-project: PASS');
