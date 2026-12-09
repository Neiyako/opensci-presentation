#!/usr/bin/env node
/**
 * ACQAS — Agent Compliance & Quality Assurance System.
 *
 * Subcommands:
 *   init     create request.md, baseline.json and a manifest skeleton
 *   validate schema, statuses, traceability, freshness, tamper and mode rules
 *   scan     static forbidden-shortcut scan
 *   gate     aggregate browser evidence into a release verdict
 *   report   write the delivery report from the manifest and gate
 *   selftest fixture and fault-injection checks for the gate itself
 *
 * Contract: references/acqas/README.md
 * Exit codes: 0 PASSED/PASSED WITH LIMITATIONS, 1 FAILED, 2 BLOCKED, 3 usage/manifest error.
 */
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WORK_ROOT = 'qa/acqas';
const VERDICTS = ['PASS', 'CONDITIONAL_PASS'];
const FINAL_VERDICTS = ['PASSED', 'PASSED WITH LIMITATIONS', 'FAILED', 'BLOCKED'];
const REQUIREMENT_STATUSES = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'IMPLEMENTED',
  'VERIFIED',
  'BLOCKED',
  'EXEMPTED',
];
const PRIORITY_RANK = { MAY: 0, SHOULD: 1, MUST: 2 };
const TYPES = [
  'content',
  'visual',
  'layout',
  'typography',
  'color',
  'asset',
  'motion',
  'interaction',
  'three-d',
  'presentation',
  'performance',
  'accessibility',
  'engineering',
  'delivery',
];
const FEATURES = [
  'motion',
  'three-d',
  'interaction',
  'presenter',
  'offline',
  'fragments',
  'charts',
  'responsive',
];

export const MODULE_MATRIX = {
  'complete-work': [
    'presentation-director',
    'content-analysis',
    'storytelling',
    'art-direction',
    'design-language',
    'layout-engine',
    'visual-qa',
  ],
  'scientific-research': ['scientific-visualization', 'visual-assets', 'typography', 'color-design'],
  'engineering-defense': ['layout-engine', 'diagram-engineering'],
  'product-pitch': ['storytelling', 'art-direction', 'layout-engine', 'interaction-design'],
  '3d': ['three-dimensional', 'frontend-engineering'],
  motion: ['motion-design', 'frontend-engineering'],
  presentation: ['presentation-navigation', 'presentation-director'],
  'art-feature': ['visual-assets', 'visual-qa', 'art-direction'],
  interactive: ['interaction-design', 'accessibility'],
  report: ['layout-engine', 'frontend-engineering', 'accessibility'],
  'style-rotation': ['style-atlas', 'design-language', 'art-direction'],
  infographic: ['infographic-design', 'layout-engine'],
  charts: ['scientific-visualization', 'color-design', 'typography'],
  delivery: ['deployment-delivery', 'frontend-engineering'],
  rescue: ['presentation-director', 'visual-qa'],
};

const PLAN_SECTIONS = [
  { key: 'artifact', re: /(artifact|mode|产物|模式)/i, label: 'artifact mode & page count' },
  { key: 'art', re: /(art direction|visual direction|视觉方向|艺术指导)/i, label: 'visual art direction' },
  { key: 'narrative', re: /(narrative|story|叙事|页面计划|故事)/i, label: 'narrative plan' },
  { key: 'layout', re: /(layout|grid|card|布局|卡片)/i, label: 'layout plan' },
  { key: 'asset', re: /(asset|image|素材|图像)/i, label: 'asset plan' },
  { key: 'motion', re: /(motion|animation|动态|动画)/i, label: 'motion plan' },
  { key: 'interaction', re: /(interaction|交互)/i, label: 'interaction plan' },
  { key: 'presentation', re: /(presentation|speaker|fragment|演讲|演示|分片)/i, label: 'presentation plan' },
  { key: 'performance', re: /(performance|budget|性能)/i, label: 'performance plan' },
  { key: 'verification', re: /(verification|evidence|验收|验证|证据)/i, label: 'verification plan' },
];

const SCAN_RULES = [
  { id: 'F17', severity: 'critical', re: /\blorem ipsum\b/i, message: 'placeholder copy' },
  { id: 'F17', severity: 'critical', re: /\bTODO\b|\bFIXME\b/, message: 'unfinished marker' },
  { id: 'F17', severity: 'critical', re: /待补充|待填写|占位符/, message: 'unfinished placeholder' },
  { id: 'F17', severity: 'critical', re: /coming soon|敬请期待/i, message: 'promised-but-absent content' },
  { id: 'F04', severity: 'critical', re: /placehold\.co|via\.placeholder\.com/i, message: 'placeholder image host' },
  { id: 'F08', severity: 'warning', re: /href\s*=\s*["']#["']/, message: 'dead hash link' },
  { id: 'F08', severity: 'critical', re: /javascript:void\(0\)/i, message: 'dead control link' },
  { id: 'F08', severity: 'critical', re: /onclick\s*=\s*["'][^"']*return\s+false/i, message: 'control that cancels its own action' },
  { id: 'F13', severity: 'critical', re: /https?:\/\/(fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg\.|jsdelivr\.)/i, message: 'remote runtime dependency; the artifact must run offline' },
  { id: 'F06', severity: 'warning', re: /<img[^>]+\.gif/i, message: 'GIF used where a live system may be claimed' },
  { id: 'F03', severity: 'warning', re: /data-card-repeat\s*=\s*["']true/i, message: 'explicit repeated card; confirm it has a content reason' },
];

/* ------------------------------------------------------------------ utils */

function nowIso() {
  return new Date().toISOString();
}

function normalizeSpace(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function sha256Text(text) {
  return createHash('sha256').update(text).digest('hex');
}

async function sha256File(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

function rootPath(path) {
  if (!path) return null;
  return isAbsolute(path) ? path : resolve(ROOT, path);
}

function displayPath(path) {
  return relative(ROOT, path).split('\\').join('/');
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function writeJson(path, value) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function fileStat(path) {
  try {
    return await stat(path);
  } catch {
    return null;
  }
}

async function walkFiles(target, { max = 4000, exts = null } = {}) {
  const out = [];
  const visit = async (path) => {
    if (out.length >= max) return;
    const info = await fileStat(path);
    if (!info) return;
    if (info.isFile()) {
      if (!exts || exts.some((ext) => path.endsWith(ext))) out.push(path);
      return;
    }
    if (!info.isDirectory()) return;
    let entries = [];
    try {
      entries = await readdir(path, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (['node_modules', '.git', 'dist', 'test-results'].includes(entry.name)) continue;
      await visit(join(path, entry.name));
    }
  };
  await visit(target);
  return out;
}

async function newestMtime(paths) {
  let newest = 0;
  for (const path of paths) {
    const abs = rootPath(path);
    if (!abs) continue;
    const info = await fileStat(abs);
    if (!info) continue;
    if (info.isFile()) {
      newest = Math.max(newest, info.mtimeMs);
    } else if (info.isDirectory()) {
      for (const file of await walkFiles(abs, { max: 2000 })) {
        const sub = await fileStat(file);
        if (sub) newest = Math.max(newest, sub.mtimeMs);
      }
    }
  }
  return newest;
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        args[key] = next;
        i += 1;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function workDir(work) {
  return join(ROOT, WORK_ROOT, work);
}

function workRelative(work, file = '') {
  return `${WORK_ROOT}/${work}${file ? `/${file}` : ''}`;
}

function candidateCovered(candidate, requirements, dismissals) {
  if (dismissals.has(candidate.id)) return true;
  return requirements.some((requirement) => {
    const quote = requirement.sourceQuote;
    if (typeof quote !== 'string' || quote.length < 2) return false;
    return candidate.text.includes(quote) || quote.includes(candidate.text);
  });
}

function extractCandidates(text) {
  const lines = String(text ?? '').split(/\r?\n/);
  const pieces = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('```')) continue;
    const stripped = trimmed.replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, '');
    pieces.push(...stripped.split(/(?<=[。！？；.!?;])\s*/));
  }
  const seen = new Set();
  const candidates = [];
  for (const piece of pieces) {
    const sentence = normalizeSpace(piece);
    if (sentence.length < 8 || sentence.length > 400) continue;
    if (
      !/(必须|需要|要求|不要|不得|至少|包含|支持|使用|实现|提供|保证|不能|禁止|should|must|need|require|include|support|use|implement|provide|ensure|avoid|forbid)/i.test(
        sentence,
      )
    ) {
      continue;
    }
    if (seen.has(sentence)) continue;
    seen.add(sentence);
    candidates.push({
      id: `C${String(candidates.length + 1).padStart(3, '0')}`,
      text: sentence,
    });
    if (candidates.length >= 80) break;
  }
  return candidates;
}

function parsePlanSections(markdown) {
  const sections = [];
  let current = null;
  for (const line of String(markdown ?? '').split(/\r?\n/)) {
    const heading = /^(#{2,4})\s+(.*)$/.exec(line);
    if (heading) {
      current = { title: heading[2].trim(), level: heading[1].length, body: [] };
      sections.push(current);
    } else if (current) {
      current.body.push(line);
    }
  }
  for (const section of sections) section.text = section.body.join('\n').trim();
  return sections;
}

function sectionFor(sections, matcher) {
  return sections.find((section) => matcher.test(section.title));
}

function auditVerdict(data) {
  if (typeof data?.verdict === 'string') return data.verdict;
  if (typeof data?.verdict?.value === 'string') return data.verdict.value;
  return null;
}

function isBrowserEvidence(data) {
  return Boolean(
    data &&
      (data.environment?.chromium ||
        data.environment?.browser ||
        data.environment?.baseUrl ||
        data.browser),
  );
}

function addCheck(checks, id, status, detail, evidence = undefined) {
  checks.push({ id, status, detail, ...(evidence ? { evidence } : {}) });
}

/* ------------------------------------------------------------------- init */

export async function initWork(options) {
  const work = options.work;
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(work ?? '')) {
    throw new Error('work id must match ^[a-z0-9][a-z0-9-]{1,63}$');
  }
  const mode = options.mode ?? 'strict';
  if (!['strict', 'balanced', 'rapid'].includes(mode)) throw new Error(`unknown mode ${mode}`);
  const artifact = options.artifact ?? 'deck';
  if (!['deck', 'report'].includes(artifact)) throw new Error(`unknown artifact ${artifact}`);
  if (!options.request) throw new Error('--request is required');
  const provenance = options.provenance ?? 'user';
  if (!['user', 'simulated-pressure-test'].includes(provenance)) {
    throw new Error(`unknown provenance ${provenance}`);
  }

  const requestPath = isAbsolute(options.request) ? options.request : resolve(process.cwd(), options.request);
  const requestText = await readFile(requestPath, 'utf8');
  const dir = workDir(work);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'request.md'), requestText);

  const digest = sha256Text(requestText);
  const candidates = extractCandidates(requestText);
  await writeJson(join(dir, 'baseline.json'), {
    schemaVersion: 1,
    work,
    requestSha256: digest,
    candidates,
    createdAt: nowIso(),
  });

  const manifest = {
    schemaVersion: 1,
    work,
    title: options.title ?? work,
    mode,
    artifact,
    prototype: mode === 'rapid',
    provenance,
    request: { path: workRelative(work, 'request.md'), sha256: digest },
    ...(options['page-count'] ? { pageCount: Number(options['page-count']) } : {}),
    stack: [],
    features: [],
    dismissedCandidates: [],
    requirements: [],
    amendments: [],
    simplifications: [],
  };
  await writeJson(join(dir, 'requirements.json'), manifest);

  return { work, dir, digest, candidates, manifest };
}

/* --------------------------------------------------------------- validate */

function validateShape(manifest, errors) {
  const fail = (message) => errors.push(message);
  if (!manifest || typeof manifest !== 'object') {
    fail('manifest must be an object');
    return;
  }
  if (manifest.schemaVersion !== 1) fail('schemaVersion must be 1');
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(manifest.work ?? '')) fail('work id is invalid');
  if (!['strict', 'balanced', 'rapid'].includes(manifest.mode)) fail('mode must be strict|balanced|rapid');
  if (!['deck', 'report'].includes(manifest.artifact)) fail('artifact must be deck|report');
  if (!['user', 'simulated-pressure-test'].includes(manifest.provenance)) fail('provenance is invalid');
  if (typeof manifest.prototype !== 'boolean') fail('prototype must be boolean');
  if (!manifest.request?.path || !/^[a-f0-9]{64}$/.test(manifest.request?.sha256 ?? '')) {
    fail('request.path and request.sha256 are required');
  }
  if (manifest.artifact === 'deck' && !(Number.isInteger(manifest.pageCount) && manifest.pageCount > 0)) {
    fail('pageCount is required for a deck');
  }
  if (manifest.features !== undefined) {
    if (!Array.isArray(manifest.features)) fail('features must be an array');
    else {
      for (const feature of manifest.features) {
        if (!FEATURES.includes(feature)) fail(`unknown feature ${feature}`);
      }
    }
  }
  if (manifest.dismissedCandidates !== undefined && !Array.isArray(manifest.dismissedCandidates)) {
    fail('dismissedCandidates must be an array');
  }
  if (!Array.isArray(manifest.requirements) || manifest.requirements.length === 0) {
    fail('requirements must contain at least one requirement');
  }
  if (!Array.isArray(manifest.amendments)) fail('amendments must be an array');
  if (!Array.isArray(manifest.simplifications)) fail('simplifications must be an array');

  const seen = new Set();
  for (const [index, requirement] of (manifest.requirements ?? []).entries()) {
    const where = `requirements[${index}]`;
    if (!/^R[0-9]{3}$/.test(requirement.id ?? '')) fail(`${where}.id must match R###`);
    if (seen.has(requirement.id)) fail(`${where}.id ${requirement.id} is duplicated`);
    seen.add(requirement.id);
    if (!['user', 'derived', 'simulated-pressure-test'].includes(requirement.source)) {
      fail(`${where}.source is invalid`);
    }
    if (requirement.source === 'user' && !normalizeSpace(requirement.sourceQuote)) {
      fail(`${where}.sourceQuote is required for a user requirement`);
    }
    if (!TYPES.includes(requirement.type)) fail(`${where}.type is invalid`);
    if (!['MUST', 'SHOULD', 'MAY'].includes(requirement.priority)) fail(`${where}.priority is invalid`);
    if (!Array.isArray(requirement.modules) || requirement.modules.length === 0) {
      fail(`${where}.modules must name at least one module`);
    }
    if (!normalizeSpace(requirement.plan)) fail(`${where}.plan is required`);
    if (!normalizeSpace(requirement.verification)) fail(`${where}.verification is required`);
    if (!Array.isArray(requirement.implementation)) fail(`${where}.implementation must be an array`);
    if (!Array.isArray(requirement.evidence)) fail(`${where}.evidence must be an array`);
    if (!REQUIREMENT_STATUSES.includes(requirement.status)) fail(`${where}.status is invalid`);
    if (requirement.status === 'BLOCKED' && !normalizeSpace(requirement.blocker)) {
      fail(`${where}.blocker is required when status is BLOCKED`);
    }
    if (requirement.status === 'EXEMPTED') {
      const exemption = requirement.exemption;
      if (!exemption || !normalizeSpace(exemption.reason) || !exemption.approvedBy || !exemption.approvedAt) {
        fail(`${where}.exemption requires reason, approvedBy and approvedAt`);
      } else if (exemption.approvedBy === 'simulated-pressure-test' && manifest.provenance !== 'simulated-pressure-test') {
        fail(`${where}.exemption cannot be approved by the harness in a user work`);
      } else if (requirement.priority === 'MUST' && exemption.approvedBy !== 'user' && exemption.approvedBy !== 'simulated-pressure-test') {
        fail(`${where}: a MUST exemption requires user approval`);
      }
    }
    if (requirement.status === 'VERIFIED') {
      if (!requirement.implementation?.length) fail(`${where}: VERIFIED requires implementation paths`);
      if (!requirement.evidence?.length) fail(`${where}: VERIFIED requires evidence paths`);
    }
  }

  if (manifest.mode === 'rapid' && manifest.prototype !== true) {
    fail('rapid mode requires prototype: true');
  }
  if (manifest.mode !== 'rapid' && manifest.prototype === true) {
    fail('prototype: true is only valid in rapid mode');
  }
  if (manifest.mode === 'balanced' && (manifest.simplifications ?? []).length === 0) {
    fail('balanced mode requires a recorded simplifications list');
  }
  if (manifest.mode === 'strict' && (manifest.simplifications ?? []).length > 0) {
    fail('strict mode cannot contain simplifications; use balanced with user approval');
  }
  for (const [index, simplification] of (manifest.simplifications ?? []).entries()) {
    if (!normalizeSpace(simplification.area) || !normalizeSpace(simplification.detail)) {
      fail(`simplifications[${index}] requires area and detail`);
    }
    if (!['user', 'mode-policy'].includes(simplification.approvedBy)) {
      fail(`simplifications[${index}].approvedBy is invalid`);
    }
  }
}

async function validateLoading(manifest, dir, errors, warnings) {
  const path = join(dir, 'loading.json');
  if (!(await exists(path))) {
    errors.push('loading.json is missing; Phase 0 has not been recorded');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    errors.push(`loading.json does not parse: ${error.message}`);
    return;
  }
  const taskTypes = Array.isArray(data.taskType) ? data.taskType : [];
  if (!taskTypes.length) errors.push('loading.json requires taskType[]');
  const required = new Set(['presentation-director', 'visual-qa']);
  if (manifest.artifact === 'deck') required.add('presentation-navigation');
  if (manifest.artifact === 'report') required.add('accessibility');
  for (const taskType of taskTypes) {
    const modules = MODULE_MATRIX[taskType];
    if (!modules) warnings.push(`unknown taskType "${taskType}" has no module matrix entry`);
    else for (const id of modules) required.add(id);
  }
  const entries = [...(data.modules ?? []), ...(data.references ?? [])];
  const provided = new Set(entries.map((entry) => entry.id));
  for (const id of required) {
    if (!provided.has(id)) errors.push(`loading.json does not record required module "${id}"`);
  }
  for (const [index, entry] of entries.entries()) {
    const where = `loading entry ${entry.id ?? index}`;
    if (!entry.id) errors.push(`${where} requires id`);
    if (!entry.path) {
      errors.push(`${where} requires path`);
      continue;
    }
    const abs = rootPath(entry.path);
    if (!(await exists(abs))) {
      errors.push(`${where}: path ${entry.path} does not exist`);
      continue;
    }
    let source;
    try {
      source = await readFile(abs, 'utf8');
    } catch (error) {
      errors.push(`${where}: cannot read ${entry.path}: ${error.message}`);
      continue;
    }
    const normalizedSource = normalizeSpace(source);
    const rules = Array.isArray(entry.rules) ? entry.rules : [];
    const minimum = source.length < 1200 ? 1 : 2;
    if (rules.length < minimum) {
      errors.push(`${where}: record at least ${minimum} verbatim rule quote(s)`);
    }
    for (const [ruleIndex, rule] of rules.entries()) {
      const quote = normalizeSpace(rule);
      if (quote.length < 12) {
        errors.push(`${where}.rules[${ruleIndex}] is too short to prove reading`);
      } else if (!normalizedSource.includes(quote)) {
        errors.push(`${where}.rules[${ruleIndex}] does not appear verbatim in ${entry.path}`);
      }
    }
  }
  if (data.mode !== manifest.mode) {
    errors.push(`loading.json mode ${data.mode} does not match manifest mode ${manifest.mode}`);
  }
  const providedSkills = new Set(
    entries.filter((entry) => String(entry.path ?? '').startsWith('skills/')).map((entry) => entry.id),
  );
  for (const requirement of manifest.requirements ?? []) {
    for (const moduleId of requirement.modules ?? []) {
      if (!providedSkills.has(moduleId)) {
        errors.push(`${requirement.id}: module "${moduleId}" is not recorded in loading.json`);
      }
    }
  }
}

async function validatePlan(manifest, dir, errors, warnings) {
  const path = join(dir, 'plan.md');
  if (!(await exists(path))) {
    errors.push('plan.md is missing; Phase 2 has not been recorded');
    return;
  }
  const text = await readFile(path, 'utf8');
  const sections = parsePlanSections(text);
  for (const wanted of PLAN_SECTIONS) {
    const found = sectionFor(sections, wanted.re);
    if (!found) {
      errors.push(`plan.md is missing the "${wanted.label}" section`);
      continue;
    }
    if (found.text.length < 30) {
      errors.push(`plan.md section "${wanted.label}" is too thin (<30 chars)`);
    }
  }
  const artifact = sectionFor(sections, /(artifact|mode|产物|模式)/i);
  if (artifact && manifest.pageCount) {
    const match = /(?:page|slide|页面|幻灯片|页)\s*(?:count|数量|数)?\s*[:：]?\s*(\d+)/i.exec(artifact.text);
    if (match && Number(match[1]) !== manifest.pageCount) {
      errors.push(`plan.md page count ${match[1]} does not match manifest pageCount ${manifest.pageCount}`);
    }
  }
  const motion = sectionFor(sections, /(motion|animation|动态|动画)/i);
  if (motion && !/(ambient|环境动态|持续运行|static|still|静止|刻意不|无环境动态)/i.test(motion.text)) {
    errors.push('motion plan must name an ambient system or record a deliberate stillness rationale');
  }
  const verification = sectionFor(sections, /(verification|evidence|验收|验证|证据)/i);
  const verificationText = `${text}\n${verification?.text ?? ''}`;
  for (const requirement of manifest.requirements ?? []) {
    if (!verificationText.includes(requirement.id)) {
      errors.push(`plan.md verification section does not reference ${requirement.id}`);
    }
  }
  if (/(TODO|待补充|待填写|占位符)/i.test(text)) {
    warnings.push('plan.md still contains an unfinished marker');
  }
}

async function validateRequest(manifest, dir, errors) {
  const requestPath = rootPath(manifest.request?.path ?? '');
  if (!requestPath || !(await exists(requestPath))) {
    errors.push('request.md is missing');
    return { text: '', digest: null };
  }
  const text = await readFile(requestPath, 'utf8');
  const digest = sha256Text(text);
  if (digest !== manifest.request.sha256) {
    const amendment = (manifest.amendments ?? []).find((entry) => entry.requestSha256 === digest);
    if (!amendment) {
      errors.push('request.md hash does not match requirements.json; record a user amendment before changing the request');
    }
  }
  for (const requirement of manifest.requirements ?? []) {
    if (requirement.source !== 'user') continue;
    if (!text.includes(requirement.sourceQuote)) {
      errors.push(`${requirement.id}: sourceQuote is not a verbatim substring of request.md`);
    }
  }
  return { text, digest };
}

async function validateCandidates(manifest, dir, requestText, errors) {
  const baselinePath = join(dir, 'baseline.json');
  if (!(await exists(baselinePath))) {
    errors.push('baseline.json is missing; run acqas init first');
    return;
  }
  let baseline;
  try {
    baseline = await readJson(baselinePath);
  } catch (error) {
    errors.push(`baseline.json does not parse: ${error.message}`);
    return;
  }
  const dismissals = new Set((manifest.dismissedCandidates ?? []).map((entry) => entry.id));
  const unmatched = (baseline.candidates ?? []).filter(
    (candidate) => !candidateCovered(candidate, manifest.requirements ?? [], dismissals),
  );
  if (unmatched.length) {
    errors.push(
      `${unmatched.length} request candidate(s) are neither mapped nor dismissed: ${unmatched
        .slice(0, 6)
        .map((candidate) => `${candidate.id} "${candidate.text.slice(0, 60)}"`)
        .join(' | ')}`,
    );
  }
  for (const dismissal of manifest.dismissedCandidates ?? []) {
    if (!(baseline.candidates ?? []).some((candidate) => candidate.id === dismissal.id)) {
      errors.push(`dismissed candidate ${dismissal.id} does not exist in baseline.json`);
    }
  }
  if (normalizeSpace(requestText).length && baseline.requestSha256 !== manifest.request.sha256) {
    warnings.push('baseline request hash differs from the manifest; verify the amendment trail');
  }
}

async function validateStatuses(manifest, errors) {
  for (const requirement of manifest.requirements ?? []) {
    const implementation = requirement.implementation ?? [];
    const evidence = requirement.evidence ?? [];
    if (['IN_PROGRESS', 'IMPLEMENTED', 'VERIFIED'].includes(requirement.status)) {
      for (const path of implementation) {
        if (!(await exists(rootPath(path)))) {
          errors.push(`${requirement.id}: implementation path ${path} does not exist`);
        }
      }
    }
    for (const path of evidence) {
      if (!(await exists(rootPath(path)))) {
        errors.push(`${requirement.id}: evidence path ${path} does not exist`);
      }
    }
    if (requirement.status !== 'VERIFIED' || evidence.length === 0) continue;
    const newestImplementation = await newestMtime(implementation);
    for (const path of evidence) {
      const abs = rootPath(path);
      const info = await fileStat(abs);
      if (info && newestImplementation && info.mtimeMs + 2000 < newestImplementation) {
        errors.push(
          `${requirement.id}: evidence ${path} is older than the newest implementation file (stale; rerun the audit)`,
        );
      }
    }
  }
}

async function validateSnapshot(manifest, dir, errors) {
  const path = join(dir, 'snapshots', 'last.json');
  if (await exists(path)) {
    let previous;
    try {
      previous = await readJson(path);
    } catch (error) {
      errors.push(`snapshots/last.json does not parse: ${error.message}`);
      previous = null;
    }
    if (previous) {
      if (
        previous.requestSha256 &&
        previous.requestSha256 !== manifest.request.sha256 &&
        !(manifest.amendments ?? []).some((entry) => entry.requestSha256 === manifest.request.sha256)
      ) {
        errors.push('request.md changed without an amendment recording the new hash');
      }
      const current = new Map((manifest.requirements ?? []).map((entry) => [entry.id, entry]));
      const removed = new Set(
        (manifest.amendments ?? []).flatMap((entry) => entry.removedRequirementIds ?? []),
      );
      const downgraded = new Set(
        (manifest.amendments ?? []).flatMap((entry) => entry.downgradedRequirementIds ?? []),
      );
      for (const old of previous.requirements ?? []) {
        const next = current.get(old.id);
        if (!next) {
          if (!removed.has(old.id)) errors.push(`requirement ${old.id} was removed without a user amendment`);
          continue;
        }
        if (PRIORITY_RANK[next.priority] < PRIORITY_RANK[old.priority] && !downgraded.has(old.id)) {
          errors.push(`requirement ${old.id} was downgraded from ${old.priority} to ${next.priority} without an amendment`);
        }
        if (next.sourceQuote !== old.sourceQuote) {
          errors.push(`requirement ${old.id} sourceQuote changed; restore it or record a removal + addition`);
        }
      }
      for (const requirement of manifest.requirements ?? []) {
        if (!(previous.requirements ?? []).some((entry) => entry.id === requirement.id)) {
          const added = (manifest.amendments ?? []).some((entry) =>
            (entry.addedRequirementIds ?? []).includes(requirement.id),
          );
          if (!added) errors.push(`requirement ${requirement.id} was added without an amendment`);
        }
      }
    }
  }
  if (errors.length === 0) {
    await writeJson(path, {
      savedAt: nowIso(),
      requestSha256: manifest.request.sha256,
      requirements: (manifest.requirements ?? []).map((entry) => ({
        id: entry.id,
        priority: entry.priority,
        sourceQuote: entry.sourceQuote ?? '',
      })),
    });
  }
}

export async function validateWork({ work, snapshot = true } = {}) {
  const errors = [];
  const warnings = [];
  const dir = workDir(work);
  const manifestPath = join(dir, 'requirements.json');
  if (!(await exists(manifestPath))) {
    return { errors: [`manifest missing: ${displayPath(manifestPath)}`], warnings, manifest: null, dir };
  }
  let manifest;
  try {
    manifest = await readJson(manifestPath);
  } catch (error) {
    return { errors: [`manifest does not parse: ${error.message}`], warnings, manifest: null, dir };
  }
  validateShape(manifest, errors);
  const { text: requestText } = await validateRequest(manifest, dir, errors);
  await validateCandidates(manifest, dir, requestText, errors);
  await validateLoading(manifest, dir, errors, warnings);
  await validatePlan(manifest, dir, errors, warnings);
  await validateStatuses(manifest, errors);
  if (snapshot) await validateSnapshot(manifest, dir, errors);
  return { errors, warnings, manifest, dir, requestText };
}

/* ------------------------------------------------------------------- scan */

function scanFile(source, file) {
  const findings = [];
  const lines = source.split(/\r?\n/);
  for (const rule of SCAN_RULES) {
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (rule.re.test(line)) {
        findings.push({
          rule: rule.id,
          severity: rule.severity,
          file,
          line: index + 1,
          message: rule.message,
          snippet: line.trim().slice(0, 140),
        });
        break;
      }
    }
  }
  return findings;
}

export async function scanWork({ work } = {}) {
  const dir = workDir(work);
  const manifestPath = join(dir, 'requirements.json');
  if (!(await exists(manifestPath))) throw new Error(`manifest missing for ${work}`);
  const manifest = await readJson(manifestPath);
  const files = new Set();
  for (const requirement of manifest.requirements ?? []) {
    for (const path of requirement.implementation ?? []) {
      const abs = rootPath(path);
      const info = await fileStat(abs);
      if (!info) continue;
      if (info.isFile()) files.add(abs);
      else if (info.isDirectory()) {
        for (const file of await walkFiles(abs, { exts: ['.ts', '.js', '.css', '.html', '.json', '.md'] })) {
          files.add(file);
        }
      }
    }
  }
  const exampleRoot = join(ROOT, 'examples', work);
  if (await exists(exampleRoot)) {
    for (const file of await walkFiles(exampleRoot, {
      exts: ['.ts', '.js', '.css', '.html', '.json', '.md'],
    })) {
      files.add(file);
    }
  }
  const findings = [];
  for (const file of files) {
    let source;
    try {
      source = await readFile(file, 'utf8');
    } catch {
      continue;
    }
    findings.push(...scanFile(source, displayPath(file)));
  }
  const critical = findings.filter((finding) => finding.severity === 'critical');
  const verdict = critical.length ? 'FAIL' : findings.length ? 'CONDITIONAL_PASS' : 'PASS';
  const output = {
    generatedAt: nowIso(),
    work,
    filesScanned: files.size,
    findings,
    critical: critical.length,
    verdict,
  };
  await writeJson(join(dir, 'forbidden.json'), output);
  return output;
}

/* ------------------------------------------------------------------- gate */

function featureSet(manifest) {
  const features = new Set(manifest.features ?? []);
  for (const requirement of manifest.requirements ?? []) {
    if (requirement.status === 'EXEMPTED') continue;
    if (requirement.type === 'motion') features.add('motion');
    if (requirement.type === 'three-d') features.add('three-d');
    if (requirement.type === 'interaction') features.add('interaction');
  }
  return features;
}

async function checkDeckAudit(manifest, checks, failures, limitations) {
  const path = join(ROOT, 'qa', 'deck-audit', `${manifest.work}.json`);
  if (!(await exists(path))) {
    addCheck(checks, 'visual.deck-audit', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('visual.deck-audit is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'visual.deck-audit', 'FAIL', `unreadable: ${error.message}`);
    failures.push('visual.deck-audit is unreadable');
    return;
  }
  const verdict = auditVerdict(data);
  if (!VERDICTS.includes(verdict)) {
    addCheck(checks, 'visual.deck-audit', 'FAIL', `verdict ${verdict ?? 'missing'}`);
    failures.push(`visual.deck-audit verdict is ${verdict ?? 'missing'}`);
  } else {
    addCheck(checks, 'visual.deck-audit', verdict, `${(data.slides ?? []).length} slides`);
    if (verdict === 'CONDITIONAL_PASS') limitations.push('deck audit is CONDITIONAL_PASS: soft overflow warnings remain');
  }
  const slides = data.slides ?? [];
  if (!slides.length) {
    failures.push('visual.deck-audit has no slides');
  }
  if (manifest.pageCount && slides.length < manifest.pageCount) {
    failures.push(`visual.deck-audit covers ${slides.length} slides; manifest declares ${manifest.pageCount}`);
  }
  const metrics = data.checks ?? {};
  if ((metrics.clippedTextCount ?? 0) > 0) failures.push('visual.deck-audit found clipped text');
  if ((metrics.zeroOpacityCount ?? 0) > 0) failures.push('visual.deck-audit found visible elements at opacity 0');
  if ((metrics.duplicateHashes ?? []).length > 0) failures.push('visual.deck-audit found duplicate slide frames');
  if ((metrics.consoleErrors ?? []).length > 0) failures.push('visual.deck-audit found console/page errors');
  for (const slide of slides) {
    if (slide.screenshot && !(await exists(rootPath(slide.screenshot)))) {
      failures.push(`visual.deck-audit screenshot missing: ${slide.screenshot}`);
    }
  }
  const newestImplementation = await newestMtime(
    (manifest.requirements ?? []).flatMap((requirement) => requirement.implementation ?? []),
  );
  const info = await fileStat(path);
  if (info && newestImplementation && info.mtimeMs + 2000 < newestImplementation) {
    failures.push('visual.deck-audit evidence is stale; rerun after the latest source change');
  }
}

async function checkReportAudit(manifest, checks, failures, limitations) {
  const dir = join(ROOT, 'qa', 'visual', manifest.work);
  const path = join(dir, 'audit.json');
  if (!(await exists(path))) {
    addCheck(checks, 'visual.report-audit', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('visual.report-audit is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'visual.report-audit', 'FAIL', `unreadable: ${error.message}`);
    failures.push('visual.report-audit is unreadable');
    return;
  }
  const verdict = auditVerdict(data);
  if (!VERDICTS.includes(verdict)) {
    addCheck(checks, 'visual.report-audit', 'FAIL', `verdict ${verdict ?? 'missing'}`);
    failures.push(`visual.report-audit verdict is ${verdict ?? 'missing'}`);
  } else {
    addCheck(checks, 'visual.report-audit', verdict, `${(data.findings ?? []).length} finding(s)`);
    if (verdict === 'CONDITIONAL_PASS') limitations.push('report audit is CONDITIONAL_PASS');
  }
  if ((data.findings ?? []).some((finding) => finding.level === 'fail')) {
    failures.push('visual.report-audit contains fail findings');
  }
  for (const name of ['desktop-full.png', 'mobile-full.png']) {
    if (!(await exists(join(dir, name)))) failures.push(`visual.report-audit screenshot missing: ${name}`);
  }
  const newestImplementation = await newestMtime(
    (manifest.requirements ?? []).flatMap((requirement) => requirement.implementation ?? []),
  );
  const info = await fileStat(path);
  if (info && newestImplementation && info.mtimeMs + 2000 < newestImplementation) {
    failures.push('visual.report-audit evidence is stale; rerun after the latest source change');
  }
}

async function checkMotion(manifest, checks, failures, limitations) {
  const path = join(ROOT, 'qa', 'motion', `${manifest.work}.json`);
  if (!(await exists(path))) {
    addCheck(checks, 'motion.evidence', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('motion.evidence is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'motion.evidence', 'FAIL', `unreadable: ${error.message}`);
    failures.push('motion.evidence is unreadable');
    return;
  }
  const verdict = auditVerdict(data);
  if (!VERDICTS.includes(verdict)) {
    addCheck(checks, 'motion.evidence', 'FAIL', `verdict ${verdict ?? 'missing'}`);
    failures.push(`motion.evidence verdict is ${verdict ?? 'missing'}`);
    return;
  }
  addCheck(checks, 'motion.evidence', verdict, `${(data.checks ?? []).length} checks`);
  if (verdict === 'CONDITIONAL_PASS') limitations.push('motion evidence is CONDITIONAL_PASS');
  const byId = new Map((data.checks ?? []).map((check) => [check.id, check]));
  const running = byId.get('motion.running');
  if (!running || !['PASS', 'CONDITIONAL_PASS'].includes(running.status)) {
    failures.push('motion.running did not pass');
  } else {
    const evidence = running.evidence ?? {};
    const proven = ['maxIdleDiff', 'maxStepDiff', 'maxInteractionDiff'].some(
      (key) => Number(evidence[key] ?? 0) > 0.002,
    );
    if (!proven) failures.push('motion.running has no pixel/frame delta above threshold');
  }
  for (const id of ['motion.reducedMotion', 'motion.teardown']) {
    const check = byId.get(id);
    if (!check) failures.push(`${id} is missing from motion evidence`);
    else if (check.status === 'FAIL') failures.push(`${id} failed`);
  }
  for (const id of ['motion.pauseResume', 'motion.hiddenPause']) {
    const check = byId.get(id);
    if (check && check.status === 'FAIL') failures.push(`${id} failed`);
  }
  if (!isBrowserEvidence(data)) failures.push('motion.evidence lacks browser environment metadata');
}

async function checkPerf(manifest, checks, failures, limitations) {
  const path = join(ROOT, 'qa', 'perf', `${manifest.work}.json`);
  if (!(await exists(path))) {
    addCheck(checks, 'performance.evidence', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('performance.evidence is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'performance.evidence', 'FAIL', `unreadable: ${error.message}`);
    failures.push('performance.evidence is unreadable');
    return;
  }
  const verdict = auditVerdict(data);
  if (!VERDICTS.includes(verdict)) {
    addCheck(checks, 'performance.evidence', 'FAIL', `verdict ${verdict ?? 'missing'}`);
    failures.push(`performance.evidence verdict is ${verdict ?? 'missing'}`);
    return;
  }
  addCheck(checks, 'performance.evidence', verdict, `ready ${data.raw?.readyMs ?? '?'} ms`);
  if (verdict === 'CONDITIONAL_PASS') limitations.push('performance audit is CONDITIONAL_PASS');
  if ((data.raw?.consoleErrors ?? []).length) failures.push('performance evidence has console errors');
  if ((data.raw?.failedRequests ?? []).length) failures.push('performance evidence has failed requests');
  if ((data.raw?.mobile?.overflowPx ?? 0) > 2) failures.push('performance evidence has mobile overflow');
  const features = featureSet(manifest);
  if (features.has('three-d') && !(Number(data.raw?.webglContexts ?? 0) > 0)) {
    failures.push('three-d is declared but no WebGL context was observed');
  }
  const newestImplementation = await newestMtime(
    (manifest.requirements ?? []).flatMap((requirement) => requirement.implementation ?? []),
  );
  const info = await fileStat(path);
  if (info && newestImplementation && info.mtimeMs + 2000 < newestImplementation) {
    failures.push('performance evidence is stale; rerun after the latest source change');
  }
}

async function checkInteractions(manifest, checks, failures, limitations) {
  const path = join(workDir(manifest.work), 'interactions.json');
  if (!(await exists(path))) {
    addCheck(checks, 'interaction.evidence', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('interaction.evidence is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'interaction.evidence', 'FAIL', `unreadable: ${error.message}`);
    failures.push('interaction.evidence is unreadable');
    return;
  }
  const checksList = data.checks ?? data.assertions ?? [];
  if (!Array.isArray(checksList) || checksList.length === 0) {
    addCheck(checks, 'interaction.evidence', 'FAIL', 'no assertions');
    failures.push('interaction evidence contains no assertions');
    return;
  }
  const failed = checksList.filter((check) => check.status === 'FAIL' || check.pass === false);
  addCheck(
    checks,
    'interaction.evidence',
    failed.length ? 'FAIL' : 'PASS',
    `${checksList.length} assertions, ${failed.length} failed`,
  );
  if (failed.length) failures.push(`${failed.length} interaction assertion(s) failed`);
  const conditional = checksList.filter((check) => check.status === 'CONDITIONAL_PASS');
  if (conditional.length) {
    limitations.push(`${conditional.length} interaction assertion(s) recorded CONDITIONAL_PASS: ${conditional.map((check) => check.id).join(', ')}`);
  }
  if ((data.errors ?? []).length) failures.push('interaction evidence has console errors');
  const newestImplementation = await newestMtime(
    (manifest.requirements ?? []).flatMap((requirement) => requirement.implementation ?? []),
  );
  const info = await fileStat(path);
  if (info && newestImplementation && info.mtimeMs + 2000 < newestImplementation) {
    failures.push('interaction evidence is stale; rerun after the latest source change');
  }
}

async function checkPresenter(manifest, checks, failures) {
  const path = join(workDir(manifest.work), 'presenter.json');
  if (!(await exists(path))) {
    addCheck(checks, 'presenter.evidence', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('presenter.evidence is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'presenter.evidence', 'FAIL', `unreadable: ${error.message}`);
    failures.push('presenter.evidence is unreadable');
    return;
  }
  const checksList = data.checks ?? [];
  const failed = checksList.filter((check) => check.status === 'FAIL');
  const passed = checksList.some((check) => check.id === 'presenter.notesIsolation' && check.status === 'PASS');
  addCheck(
    checks,
    'presenter.evidence',
    failed.length || !passed ? 'FAIL' : 'PASS',
    `${checksList.length} checks`,
  );
  if (failed.length) failures.push(`${failed.length} presenter check(s) failed`);
  if (!passed) failures.push('presenter notes isolation was not proven');
}

async function checkFragments(manifest, checks, failures) {
  const path = join(workDir(manifest.work), 'fragments.json');
  if (!(await exists(path))) {
    addCheck(checks, 'fragments.evidence', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('fragments.evidence is NOT_RUN');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'fragments.evidence', 'FAIL', `unreadable: ${error.message}`);
    failures.push('fragments.evidence is unreadable');
    return;
  }
  const checksList = data.checks ?? [];
  const failed = checksList.filter((check) => check.status === 'FAIL');
  addCheck(checks, 'fragments.evidence', failed.length ? 'FAIL' : 'PASS', `${checksList.length} checks`);
  if (failed.length) failures.push(`${failed.length} fragment check(s) failed`);
}

async function checkAssetEvidence(manifest, checks, failures) {
  const requirements = (manifest.requirements ?? []).filter((requirement) => requirement.type === 'asset');
  if (!requirements.length) return;
  let checked = 0;
  for (const requirement of requirements) {
    for (const path of requirement.evidence ?? []) {
      if (!/assets?\.(txt|json)$/i.test(path)) continue;
      const file = rootPath(path);
      if (!(await exists(file))) continue;
      const text = await readFile(file, 'utf8');
      checked += 1;
      if (/(^|\n)\s*(FAIL|check-assets:\s*FAIL)|=>\s*FAIL/.test(text)) {
        failures.push(`${requirement.id}: asset evidence reports FAIL: ${path}`);
      } else if (!/PASS/.test(text)) {
        failures.push(`${requirement.id}: asset evidence does not report PASS: ${path}`);
      }
    }
  }
  addCheck(checks, 'assets.evidence', checked ? 'PASS' : 'NOT_RUN', `${checked} asset evidence file(s)`);
  if (!checked) failures.push('asset requirements have no readable evidence file');
}

async function checkCritic(manifest, checks, failures, limitations) {
  const path = join(workDir(manifest.work), 'critic.json');
  if (!(await exists(path))) {
    addCheck(checks, 'critic', 'NOT_RUN', `missing ${displayPath(path)}`);
    failures.push('critic.json is missing');
    return;
  }
  let data;
  try {
    data = await readJson(path);
  } catch (error) {
    addCheck(checks, 'critic', 'FAIL', `unreadable: ${error.message}`);
    failures.push('critic.json is unreadable');
    return;
  }
  if (!(Number(data.rounds) >= 2)) failures.push('critic.json records fewer than two rounds');
  if (!normalizeSpace(data.reviewer)) failures.push('critic.json has no reviewer id');
  if (manifest.builder && data.reviewer === manifest.builder) {
    failures.push('critic reviewer is the builder; an independent pass is required');
  }
  const reviewedAt = Date.parse(data.reviewedAt);
  if (!Number.isFinite(reviewedAt)) failures.push('critic.json has no readable reviewedAt');
  const dimensions = data.dimensions ?? {};
  let open = 0;
  let accepted = 0;
  for (const name of ['function', 'visual', 'motion', 'engineering']) {
    if (!Array.isArray(dimensions[name])) {
      failures.push(`critic dimension ${name} is missing`);
      continue;
    }
    const probes = Array.isArray(data.probes?.[name]) ? data.probes[name] : [];
    if (dimensions[name].length + probes.length === 0) {
      failures.push(`critic dimension ${name} records no finding and no probe`);
    }
    for (const probe of probes) {
      if (!probe.id || !probe.probe || !probe.result) {
        failures.push(`critic ${name} probe is missing id/probe/result`);
        continue;
      }
      const evidence = probe.evidence ?? [];
      if (!evidence.length) failures.push(`critic probe ${probe.id} cites no evidence`);
      for (const path of evidence) {
        if (!(await exists(rootPath(path)))) failures.push(`critic probe ${probe.id} evidence missing: ${path}`);
      }
      if (/^NOT_RUN\b/.test(String(probe.result))) {
        limitations.push(`critic ${name} probe ${probe.id} is NOT_RUN: ${probe.probe}`);
      }
      if (/^FAIL\b/.test(String(probe.result))) {
        failures.push(`critic ${name} probe ${probe.id} failed: ${probe.probe}`);
      }
    }
    for (const finding of dimensions[name]) {
      if (!finding.id || !finding.severity || !finding.status) {
        failures.push(`critic ${name} finding is missing id/severity/status`);
        continue;
      }
      if (finding.status === 'open' && ['critical', 'high'].includes(finding.severity)) open += 1;
      if (finding.status === 'open' && !['critical', 'high'].includes(finding.severity)) {
        limitations.push(`critic ${name} ${finding.id} remains open (${finding.severity}): ${finding.issue ?? 'no description'}`);
      }
      if (finding.status === 'accepted') accepted += 1;
      if (finding.status === 'fixed' && !(finding.rerunEvidence ?? []).length) {
        failures.push(`critic finding ${finding.id} is fixed without rerun evidence`);
      }
    }
  }
  if (open > 0) failures.push(`${open} open critical/high critic finding(s)`);
  if (accepted > 0) limitations.push(`${accepted} critic finding(s) accepted as limitations`);
  for (const key of ['antiTemplate', 'focalHierarchy', 'readingPath', 'assetRelevance', 'scenePurpose']) {
    const signOff = data.signOff?.[key];
    if (!signOff || !signOff.verdict) failures.push(`critic sign-off ${key} is missing`);
    else {
      const evidence = signOff.evidence ?? [];
      if (!evidence.length) failures.push(`critic sign-off ${key} cites no evidence`);
      for (const path of evidence) {
        if (!(await exists(rootPath(path)))) failures.push(`critic sign-off ${key} evidence missing: ${path}`);
      }
    }
  }
  addCheck(checks, 'critic', failures.some((reason) => reason.includes('critic')) ? 'FAIL' : 'PASS', `${data.rounds ?? 0} rounds`);
  const newestImplementation = await newestMtime(
    (manifest.requirements ?? []).flatMap((requirement) => requirement.implementation ?? []),
  );
  if (newestImplementation && reviewedAt + 2000 < newestImplementation) {
    failures.push('critic.json reviewedAt predates the newest source change');
  }
  for (const [key, signOff] of Object.entries(data.signOff ?? {})) {
    for (const evidencePath of signOff.evidence ?? []) {
      if (!/\.(png|jpe?g|webp)$/i.test(evidencePath)) continue;
      const screenshot = await fileStat(rootPath(evidencePath));
      if (screenshot && newestImplementation && screenshot.mtimeMs + 2000 < newestImplementation) {
        failures.push(`critic sign-off ${key} screenshot is older than the newest source change: ${evidencePath}`);
      }
    }
  }
  for (const [name, probes] of Object.entries(data.probes ?? {})) {
    for (const probe of probes ?? []) {
      for (const evidencePath of probe.evidence ?? []) {
        if (!/\.(png|jpe?g|webp)$/i.test(evidencePath)) continue;
        const screenshot = await fileStat(rootPath(evidencePath));
        if (screenshot && newestImplementation && screenshot.mtimeMs + 2000 < newestImplementation) {
          failures.push(`critic ${name} probe ${probe.id} screenshot is older than the newest source change: ${evidencePath}`);
        }
      }
    }
  }
  const info = await fileStat(path);
  if (info && newestImplementation && info.mtimeMs + 2000 < newestImplementation) {
    failures.push('critic.json is stale; review the latest source change');
  }
}

export async function gateWork({ work } = {}) {
  const gateChecks = [];
  const failures = [];
  const limitations = [];
  const reasons = [];
  const validation = await validateWork({ work });
  const manifest = validation.manifest;
  if (!manifest || validation.errors.length) {
    for (const error of validation.errors.slice(0, 30)) failures.push(`validate: ${error}`);
    const output = {
      generatedAt: nowIso(),
      work,
      verdict: 'FAILED',
      exitCode: 1,
      reasons: ['manifest validation failed'],
      failures,
      limitations,
      checks: gateChecks,
      counts: null,
    };
    await writeJson(join(workDir(work), 'gate.json'), output);
    return output;
  }

  const scan = await scanWork({ work });
  addCheck(gateChecks, 'forbidden.scan', scan.verdict, `${scan.findings.length} finding(s)`);
  if (scan.critical > 0) failures.push(`${scan.critical} critical forbidden-shortcut finding(s)`);
  if (scan.findings.some((finding) => finding.severity === 'warning')) {
    limitations.push(`${scan.findings.filter((finding) => finding.severity === 'warning').length} forbidden-shortcut warning(s)`);
  }

  if (manifest.artifact === 'deck') await checkDeckAudit(manifest, gateChecks, failures, limitations);
  else await checkReportAudit(manifest, gateChecks, failures, limitations);

  const features = featureSet(manifest);
  if (['motion', 'three-d'].some((feature) => features.has(feature))) {
    await checkMotion(manifest, gateChecks, failures, limitations);
    await checkPerf(manifest, gateChecks, failures, limitations);
  } else if (manifest.requirements.some((requirement) => requirement.type === 'performance')) {
    await checkPerf(manifest, gateChecks, failures, limitations);
  }
  if (features.has('interaction')) await checkInteractions(manifest, gateChecks, failures, limitations);
  if (features.has('presenter')) await checkPresenter(manifest, gateChecks, failures);
  if (features.has('fragments')) await checkFragments(manifest, gateChecks, failures);
  await checkAssetEvidence(manifest, gateChecks, failures);
  await checkCritic(manifest, gateChecks, failures, limitations);

  const counts = {
    total: manifest.requirements.length,
    MUST: 0,
    SHOULD: 0,
    MAY: 0,
    VERIFIED: 0,
    IMPLEMENTED: 0,
    IN_PROGRESS: 0,
    NOT_STARTED: 0,
    BLOCKED: 0,
    EXEMPTED: 0,
  };
  for (const requirement of manifest.requirements) {
    counts[requirement.priority] += 1;
    counts[requirement.status] += 1;
    if (requirement.status === 'BLOCKED') {
      reasons.push(`${requirement.id} is BLOCKED: ${requirement.blocker}`);
    }
    if (requirement.priority === 'MUST' && requirement.status !== 'VERIFIED') {
      if (requirement.status === 'EXEMPTED' && requirement.exemption?.approvedBy) {
        limitations.push(`${requirement.id} MUST is EXEMPTED: ${requirement.exemption.reason}`);
      } else if (requirement.status === 'BLOCKED') {
        // counted separately
      } else {
        failures.push(`${requirement.id} MUST is ${requirement.status}, not VERIFIED`);
      }
    }
    if (requirement.priority === 'SHOULD' && requirement.status === 'EXEMPTED') {
      limitations.push(`${requirement.id} SHOULD is EXEMPTED`);
    }
  }

  for (const warning of validation.warnings) limitations.push(`validate warning: ${warning}`);
  if (manifest.mode === 'rapid') limitations.push('RAPID prototype delivery');
  if (manifest.mode === 'balanced') limitations.push('BALANCED mode: recorded simplifications apply');
  if (manifest.provenance === 'simulated-pressure-test') {
    limitations.push('SIMULATED pressure test provenance; not a third-party agent run');
  }

  let verdict = 'PASSED';
  const blockedMust = manifest.requirements.some(
    (requirement) => requirement.priority === 'MUST' && requirement.status === 'BLOCKED',
  );
  if (blockedMust) {
    verdict = 'BLOCKED';
    reasons.push('a MUST requirement is blocked by an external condition');
  } else if (failures.length) verdict = 'FAILED';
  else if (limitations.length) verdict = 'PASSED WITH LIMITATIONS';
  const exitCode = verdict === 'PASSED' || verdict === 'PASSED WITH LIMITATIONS' ? 0 : verdict === 'BLOCKED' ? 2 : 1;

  const output = {
    generatedAt: nowIso(),
    work,
    mode: manifest.mode,
    artifact: manifest.artifact,
    provenance: manifest.provenance,
    verdict,
    exitCode,
    reasons: [...new Set(reasons)],
    failures: [...new Set(failures)],
    limitations: [...new Set(limitations)],
    counts,
    checks: gateChecks,
  };
  await writeJson(join(workDir(work), 'gate.json'), output);
  return output;
}

/* ----------------------------------------------------------------- report */

function countRows(counts) {
  return [
    ['总需求', counts.total],
    ['MUST', counts.MUST],
    ['SHOULD', counts.SHOULD],
    ['MAY', counts.MAY],
    ['VERIFIED', counts.VERIFIED],
    ['IMPLEMENTED', counts.IMPLEMENTED],
    ['IN_PROGRESS', counts.IN_PROGRESS],
    ['NOT_STARTED', counts.NOT_STARTED],
    ['BLOCKED', counts.BLOCKED],
    ['EXEMPTED', counts.EXEMPTED],
  ];
}

export async function reportWork({ work } = {}) {
  const gate = await gateWork({ work });
  const manifest = await readJson(join(workDir(work), 'requirements.json'));
  let loading = {};
  try {
    loading = await readJson(join(workDir(work), 'loading.json'));
  } catch {
    loading = {};
  }
  let visual = null;
  let motion = null;
  let perf = null;
  let interactions = null;
  try {
    visual =
      manifest.artifact === 'deck'
        ? await readJson(join(ROOT, 'qa', 'deck-audit', `${work}.json`))
        : await readJson(join(ROOT, 'qa', 'visual', work, 'audit.json'));
  } catch {
    visual = null;
  }
  try {
    motion = await readJson(join(ROOT, 'qa', 'motion', `${work}.json`));
  } catch {
    motion = null;
  }
  try {
    perf = await readJson(join(ROOT, 'qa', 'perf', `${work}.json`));
  } catch {
    perf = null;
  }
  try {
    interactions = await readJson(join(workDir(work), 'interactions.json'));
  } catch {
    interactions = null;
  }

  const requirementRows = manifest.requirements
    .map(
      (requirement) =>
        `| ${requirement.id} | ${requirement.priority} | ${requirement.type} | ${requirement.status} | ${(requirement.evidence ?? []).join('<br>') || '—'} |`,
    )
    .join('\n');
  const unverifiedMust = manifest.requirements.filter(
    (requirement) => requirement.priority === 'MUST' && requirement.status !== 'VERIFIED',
  );
  const moduleList = [
    ...(loading.modules ?? []).map((entry) => entry.id),
    ...(loading.references ?? []).map((entry) => entry.id),
  ];
  const visualVerdict = visual ? auditVerdict(visual) : 'NOT_RUN';
  const visualSlides =
    manifest.artifact === 'deck' ? (visual?.slides ?? []).length : undefined;
  const motionRunning = motion?.checks?.find((check) => check.id === 'motion.running');
  const perfVerdict = perf ? auditVerdict(perf) : 'NOT_RUN';
  const interactionChecks = interactions?.checks ?? interactions?.assertions ?? [];
  const interactionPassed = interactionChecks.filter(
    (check) => check.status === 'PASS' || check.pass === true,
  ).length;

  const lines = [
    `# 交付报告 · ${manifest.title ?? work}`,
    '',
    `> 模式：${manifest.mode.toUpperCase()}${manifest.mode === 'rapid' ? ' — PROTOTYPE — NOT A FINAL DELIVERABLE' : ''}`,
    `> 结论：**${gate.verdict}**`,
    `> 证据根目录：\`${workRelative(work)}/\` · 生成时间：${gate.generatedAt}`,
    `> 需求来源：${manifest.provenance}${manifest.provenance === 'simulated-pressure-test' ? '（SIMULATED）' : ''}`,
    '',
    '## 1. 作品信息',
    '',
    `- 作品名称：${manifest.title ?? work}`,
    `- 使用模式：${manifest.mode}`,
    `- 使用的模块：${moduleList.join(', ') || '未记录'}`,
    `- 技术栈：${(manifest.stack ?? []).join(', ') || '未记录'}`,
    `- 页面数量：${manifest.pageCount ?? '未声明'}`,
    `- 产物类型：${manifest.artifact}`,
    '',
    '## 2. 需求完成情况',
    '',
    '| 指标 | 数量 |',
    '| --- | --- |',
    ...countRows(gate.counts ?? {}).map(([label, value]) => `| ${label} | ${value ?? 0} |`),
    '',
    `MUST 未验证清单：${unverifiedMust.length ? unverifiedMust.map((requirement) => `${requirement.id}（${requirement.status}）`).join('、') : '无'}`,
    '',
    '| ID | 优先级 | 类型 | 状态 | 证据 |',
    '| --- | --- | --- | --- | --- |',
    requirementRows,
    '',
    '## 3. 视觉审查',
    '',
    `- 审计判定：${visualVerdict}`,
    `- 覆盖：${manifest.artifact === 'deck' ? `${visualSlides ?? 0} 页截图` : '桌面 + 390 px 全页截图'}`,
    `- Critic sign-off：anti-template / focal hierarchy / reading path / asset relevance（见 critic.json）`,
    `- 限制：${gate.limitations.filter((item) => /visual|deck|report|critic/i.test(item)).join('；') || '无'}`,
    '',
    '## 4. 动态审查',
    '',
    `- 运动证据：${motion ? `${auditVerdict(motion)}；motion.running=${motionRunning?.status ?? 'missing'}（${motionRunning?.detail ?? '—'}）` : 'NOT_RUN'}`,
    `- 性能证据：${perfVerdict}`,
    `- 暂停 / reduced-motion / 离场释放：见 qa/motion/${work}.json`,
    '',
    '## 5. 功能测试',
    '',
    `- 交互断言：${interactionChecks.length ? `${interactionPassed}/${interactionChecks.length} PASS` : 'NOT_RUN'}`,
    `- 控制台 / 失败请求：${perf ? `${(perf.raw?.consoleErrors ?? []).length} errors / ${(perf.raw?.failedRequests ?? []).length} failed requests` : 'NOT_RUN'}`,
    `- 演讲者 / 备注 / 分片：见 qa/acqas/${work}/presenter.json 与 fragments.json`,
    '',
    '## 6. 性能测试',
    '',
    `- Ready：${perf?.raw?.readyMs ?? 'NOT_RUN'} ms`,
    `- 切页中位：${perf?.raw?.switchMedianMs ?? 'NOT_RUN'} ms`,
    `- FPS（advisory）：${perf?.raw?.fpsMedian ?? 'NOT_RUN'}`,
    `- 内存 delta：${perf?.raw?.memory?.usedDeltaBytes ?? 'NOT_RUN'}`,
    `- WebGL contexts：${perf?.raw?.webglContexts ?? 'NOT_RUN'}`,
    `- 移动端溢出：${perf?.raw?.mobile?.overflowPx ?? 'NOT_RUN'} px`,
    '',
    '## 7. 最终结论',
    '',
    `- 判定：**${gate.verdict}**`,
    `- 阻塞项：${gate.reasons.join('；') || '无'}`,
    `- 已知限制：${gate.limitations.join('；') || '无'}`,
    `- 未验证 / NOT_RUN：${gate.checks.filter((check) => check.status === 'NOT_RUN').map((check) => check.id).join('、') || '无'}`,
    `- 失败项：${gate.failures.join('；') || '无'}`,
    '',
    '### 证据索引',
    '',
    '| 证据 | 路径 | 检查项 |',
    '| --- | --- | --- |',
    ...gate.checks.map((check) => `| ${check.id} | ${check.evidence ?? '—'} | ${check.status} — ${check.detail ?? ''} |`),
    '',
    '### 复现命令',
    '',
    '```bash',
    `node scripts/acqas.mjs validate --work ${work}`,
    `node scripts/acqas.mjs gate --work ${work}`,
    `node scripts/acqas.mjs report --work ${work}`,
    '```',
    '',
  ];
  const outputPath = join(workDir(work), 'delivery-report.md');
  await writeFile(outputPath, `${lines.join('\n')}\n`);
  return { path: outputPath, gate };
}

/* --------------------------------------------------------------- selftest */

const SELFTEST_REQUEST = '必须交付一页响应式报告并完成真实浏览器视觉验收。';

async function writeFixtureWork(
  name,
  { request = SELFTEST_REQUEST, manifest, loading, plan, implementation = true },
) {
  const work = `selftest-${name}`;
  const dir = workDir(work);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'request.md'), request);
  const digest = sha256Text(request);
  await writeJson(join(dir, 'baseline.json'), {
    schemaVersion: 1,
    work,
    requestSha256: digest,
    candidates: extractCandidates(request),
    createdAt: nowIso(),
  });
  const baseManifest = {
    schemaVersion: 1,
    work,
    title: work,
    mode: 'strict',
    artifact: 'report',
    prototype: false,
    provenance: 'simulated-pressure-test',
    request: { path: workRelative(work, 'request.md'), sha256: digest },
    pageCount: 1,
    stack: ['test'],
    features: [],
    dismissedCandidates: [],
    requirements: [
      {
        id: 'R001',
        source: 'simulated-pressure-test',
        sourceQuote: request.slice(0, Math.min(40, request.length)),
        type: 'visual',
        priority: 'MUST',
        modules: ['visual-qa'],
        plan: 'Deliver one responsive page and audit it.',
        verification: 'visual-audit',
        implementation: implementation ? [workRelative(work, 'impl.ts')] : [],
        evidence: [workRelative(work, 'audit.json')],
        status: 'VERIFIED',
      },
    ],
    amendments: [],
    simplifications: [],
    ...manifest,
  };
  await writeJson(join(dir, 'requirements.json'), baseManifest);
  if (implementation) await writeFile(join(dir, 'impl.ts'), 'export const ok = true;\n');
  await writeJson(join(dir, 'audit.json'), {
    generatedAt: nowIso(),
    environment: { chromium: 'test', platform: 'test' },
    verdict: 'PASS',
    findings: [],
  });
  const modules = [];
  for (const id of [
    'presentation-director',
    'visual-qa',
    'content-analysis',
    'storytelling',
    'art-direction',
    'design-language',
    'layout-engine',
    'frontend-engineering',
    'accessibility',
  ]) {
    const path = `skills/${id}/SKILL.md`;
    const source = await readFile(join(ROOT, path), 'utf8');
    const quotes = source
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 40 && !line.startsWith('#') && !line.startsWith('---'))
      .slice(0, 2);
    modules.push({ id, path, rules: quotes });
  }
  await writeJson(join(dir, 'loading.json'), {
    work,
    taskType: ['complete-work', 'report'],
    mode: 'strict',
    modules,
    references: [],
  });
  const sections = PLAN_SECTIONS.map((section) => {
    const body =
      section.key === 'motion'
        ? 'The report is deliberately static; no ambient motion is used. Interaction is limited to reading.'
        : `This section records the ${section.label} for R001 with concrete decisions and constraints.`;
    return `## ${section.label}\n\n${body}\n`;
  });
  await writeFile(join(dir, 'plan.md'), `${sections.join('\n')}\n${plan ?? ''}`);
  return { work, dir, manifest: baseManifest };
}

async function writeFixtureAudit(work) {
  const dir = join(ROOT, 'qa', 'visual', work);
  await mkdir(dir, { recursive: true });
  await writeFile(
    join(dir, 'audit.json'),
    `${JSON.stringify(
      {
        generatedAt: nowIso(),
        environment: { chromium: 'test', platform: 'test', baseUrl: 'http://127.0.0.1' },
        verdict: 'PASS',
        findings: [],
      },
      null,
      2,
    )}\n`,
  );
  await writeFile(join(dir, 'desktop-full.png'), 'png');
  await writeFile(join(dir, 'mobile-full.png'), 'png');
}

async function writeFixtureCritic(work) {
  const evidence = [`qa/visual/${work}/audit.json`];
  const probe = (id) => ({ id, probe: 'selftest fixture probe', result: 'PASS', evidence });
  await writeJson(join(workDir(work), 'critic.json'), {
    work,
    reviewedAt: nowIso(),
    reviewer: 'selftest',
    rounds: 2,
    dimensions: { function: [], visual: [], motion: [], engineering: [] },
    probes: {
      function: [probe('C-P01')],
      visual: [probe('C-P02')],
      motion: [probe('C-P03')],
      engineering: [probe('C-P04')],
    },
    signOff: Object.fromEntries(
      ['antiTemplate', 'focalHierarchy', 'readingPath', 'assetRelevance', 'scenePurpose'].map(
        (key) => [key, { verdict: 'PASS', note: 'selftest fixture', evidence }],
      ),
    ),
  });
}

export async function selftest() {
  const results = [];
  const run = async (name, fn) => {
    try {
      await fn();
      results.push({ name, pass: true });
    } catch (error) {
      const stack = String(error?.stack ?? '').split('\n').slice(0, 4).join(' | ');
      results.push({ name, pass: false, error: `${String(error?.message ?? error)} :: ${stack}` });
    }
  };
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const request = SELFTEST_REQUEST;

  const makeValid = async (name, overrides = {}) => {
    const fixture = await writeFixtureWork(name, overrides);
    await writeFixtureAudit(fixture.work);
    await writeFixtureCritic(fixture.work);
    return fixture;
  };

  await run('valid manifest passes', async () => {
    const fixture = await makeValid('valid');
    const result = await validateWork({ work: fixture.work });
    assert(result.errors.length === 0, result.errors.join('; '));
  });

  await run('VERIFIED without evidence is rejected', async () => {
    const fixture = await writeFixtureWork('no-evidence', {});
    const manifest = await readJson(join(fixture.dir, 'requirements.json'));
    manifest.requirements[0].evidence = [];
    await writeJson(join(fixture.dir, 'requirements.json'), manifest);
    const result = await validateWork({ work: fixture.work });
    assert(result.errors.some((error) => error.includes('VERIFIED requires evidence')), result.errors.join('; '));
  });

  await run('MUST exemption without approval is rejected', async () => {
    const fixture = await writeFixtureWork('bad-exemption', {});
    const manifest = await readJson(join(fixture.dir, 'requirements.json'));
    manifest.requirements[0] = {
      ...manifest.requirements[0],
      status: 'EXEMPTED',
      exemption: { reason: 'too hard', approvedBy: 'agent', approvedAt: nowIso() },
    };
    await writeJson(join(fixture.dir, 'requirements.json'), manifest);
    const result = await validateWork({ work: fixture.work });
    assert(result.errors.some((error) => error.includes('exemption')), result.errors.join('; '));
  });

  await run('silent requirement removal is rejected', async () => {
    const fixture = await makeValid('removal');
    const first = await validateWork({ work: fixture.work });
    assert(first.errors.length === 0, first.errors.join('; '));
    const manifest = await readJson(join(fixture.dir, 'requirements.json'));
    manifest.requirements[0] = { ...manifest.requirements[0], id: 'R002' };
    await writeJson(join(fixture.dir, 'requirements.json'), manifest);
    const second = await validateWork({ work: fixture.work });
    assert(second.errors.some((error) => error.includes('removed without a user amendment')), second.errors.join('; '));
  });

  await run('request hash change without amendment is rejected', async () => {
    const fixture = await makeValid('request-change');
    const first = await validateWork({ work: fixture.work });
    assert(first.errors.length === 0, first.errors.join('; '));
    await writeFile(join(fixture.dir, 'request.md'), `${request}\n新增需求。`);
    const second = await validateWork({ work: fixture.work });
    assert(second.errors.some((error) => error.includes('request.md hash')), second.errors.join('; '));
  });

  await run('rapid without prototype is rejected', async () => {
    const fixture = await writeFixtureWork('rapid', {
      manifest: { mode: 'rapid', prototype: false },
    });
    const result = await validateWork({ work: fixture.work });
    assert(result.errors.some((error) => error.includes('prototype: true')), result.errors.join('; '));
  });

  await run('balanced without simplifications is rejected', async () => {
    const fixture = await writeFixtureWork('balanced', {
      manifest: { mode: 'balanced', simplifications: [] },
    });
    const result = await validateWork({ work: fixture.work });
    assert(result.errors.some((error) => error.includes('simplifications')), result.errors.join('; '));
  });

  await run('gate fails when the required audit is missing', async () => {
    const fixture = await writeFixtureWork('gate-missing-audit', {});
    await writeFixtureCritic(fixture.work);
    const gate = await gateWork({ work: fixture.work });
    assert(gate.verdict === 'FAILED', `expected FAILED, got ${gate.verdict}`);
    assert(gate.failures.some((failure) => failure.includes('visual.report-audit')), gate.failures.join('; '));
  });

  await run('gate fails on a missing motion probe', async () => {
    const fixture = await makeValid('gate-no-motion', {
      manifest: { features: ['motion'] },
    });
    const gate = await gateWork({ work: fixture.work });
    assert(gate.verdict === 'FAILED', `expected FAILED, got ${gate.verdict}`);
    assert(gate.failures.some((failure) => failure.includes('motion.evidence')), gate.failures.join('; '));
  });

  await run('gate fails when a MUST is only IMPLEMENTED', async () => {
    const fixture = await makeValid('gate-implemented', {});
    const manifest = await readJson(join(fixture.dir, 'requirements.json'));
    manifest.requirements[0].status = 'IMPLEMENTED';
    await writeJson(join(fixture.dir, 'requirements.json'), manifest);
    const gate = await gateWork({ work: fixture.work });
    assert(gate.verdict === 'FAILED', `expected FAILED, got ${gate.verdict}`);
  });

  await run('gate returns BLOCKED for a blocked MUST', async () => {
    const fixture = await makeValid('gate-blocked', {});
    const manifest = await readJson(join(fixture.dir, 'requirements.json'));
    manifest.requirements[0].status = 'BLOCKED';
    manifest.requirements[0].blocker = 'dependency unavailable';
    await writeJson(join(fixture.dir, 'requirements.json'), manifest);
    const gate = await gateWork({ work: fixture.work });
    assert(gate.verdict === 'BLOCKED', `expected BLOCKED, got ${gate.verdict}`);
  });

  await run('scan finds placeholder copy', async () => {
    const fixture = await makeValid('scan', {});
    await writeFile(join(fixture.dir, 'impl.ts'), 'export const copy = "lorem ipsum dolor";\n');
    const scan = await scanWork({ work: fixture.work });
    assert(scan.critical > 0, 'expected a critical finding');
  });

  await run('gate passes when evidence is complete', async () => {
    const fixture = await makeValid('gate-pass', {});
    const gate = await gateWork({ work: fixture.work });
    assert(
      gate.verdict === 'PASSED' || gate.verdict === 'PASSED WITH LIMITATIONS',
      `expected a pass, got ${gate.verdict}: ${gate.failures.join('; ')}`,
    );
  });

  await run('stale evidence is rejected', async () => {
    const fixture = await makeValid('stale', {});
    const impl = join(fixture.dir, 'impl.ts');
    const audit = join(ROOT, 'qa', 'visual', fixture.work, 'audit.json');
    const future = new Date(Date.now() + 60_000);
    await writeFile(impl, 'export const ok = true;\n');
    await utimes(impl, future, future);
    const result = await validateWork({ work: fixture.work });
    assert(result.errors.some((error) => error.includes('stale')), result.errors.join('; '));
  });

  for (const fixture of ['valid', 'no-evidence', 'bad-exemption', 'removal', 'request-change', 'rapid', 'balanced', 'gate-missing-audit', 'gate-no-motion', 'gate-implemented', 'gate-blocked', 'scan', 'gate-pass', 'stale']) {
    await rm(workDir(`selftest-${fixture}`), { recursive: true, force: true });
    await rm(join(ROOT, 'qa', 'visual', `selftest-${fixture}`), { recursive: true, force: true });
  }

  const failed = results.filter((result) => !result.pass);
  for (const result of results) {
    console.log(`  ${result.pass ? 'PASS' : 'FAIL'}  ${result.name}${result.error ? ` — ${result.error}` : ''}`);
  }
  console.log(`acqas selftest: ${results.length - failed.length}/${results.length} passed`);
  return { results, failed };
}

/* -------------------------------------------------------------------- CLI */

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];

  if (command === 'init') {
    const result = await initWork(args);
    console.log(`acqas init: ${result.work}`);
    console.log(`  request: ${workRelative(result.work, 'request.md')} (sha256 ${result.digest.slice(0, 12)}…)`);
    console.log(`  candidates: ${result.candidates.length}`);
    console.log(`  next: fill requirements.json, loading.json and plan.md, then run validate`);
    return 0;
  }

  if (command === 'validate') {
    if (!args.work) throw new Error('--work is required');
    const result = await validateWork({ work: args.work });
    for (const warning of result.warnings) console.log(`  WARN ${warning}`);
    for (const error of result.errors) console.log(`  FAIL ${error}`);
    if (!result.errors.length) console.log(`acqas validate: PASS — ${args.work}`);
    else console.log(`acqas validate: FAIL (${result.errors.length})`);
    return result.errors.length ? 3 : 0;
  }

  if (command === 'scan') {
    if (!args.work) throw new Error('--work is required');
    const result = await scanWork({ work: args.work });
    for (const finding of result.findings.slice(0, 40)) {
      console.log(`  ${finding.severity.toUpperCase()} ${finding.rule} ${finding.file}:${finding.line} ${finding.message}`);
    }
    console.log(`acqas scan: ${result.verdict} — ${result.findings.length} finding(s), ${result.critical} critical`);
    return result.verdict === 'FAIL' ? 1 : 0;
  }

  if (command === 'gate') {
    if (!args.work) throw new Error('--work is required');
    const result = await gateWork({ work: args.work });
    console.log(`ACQAS GATE: ${result.verdict} — ${args.work}`);
    for (const check of result.checks) {
      console.log(`  ${String(check.status).padEnd(16)} ${check.id}: ${check.detail ?? ''}`);
    }
    for (const failure of result.failures) console.log(`  FAIL ${failure}`);
    for (const limitation of result.limitations) console.log(`  LIMIT ${limitation}`);
    console.log(`  evidence: ${workRelative(args.work, 'gate.json')}`);
    return result.exitCode ?? (result.verdict === 'FAILED' ? 1 : 0);
  }

  if (command === 'report') {
    if (!args.work) throw new Error('--work is required');
    const result = await reportWork({ work: args.work });
    console.log(`acqas report: ${result.gate.verdict} — ${displayPath(result.path)}`);
    return result.gate.exitCode ?? 0;
  }

  if (command === 'selftest') {
    const result = await selftest();
    return result.failed.length ? 1 : 0;
  }

  console.error(
    'usage: node scripts/acqas.mjs <init|validate|scan|gate|report|selftest> ' +
      '[--work <id>] [--mode strict|balanced|rapid] [--artifact deck|report] [--request <file>]',
  );
  return 3;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(`acqas: ${error.message}`);
      process.exitCode = 3;
    });
}
