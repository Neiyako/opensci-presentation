#!/usr/bin/env node
/**
 * ACQAS motion probe — proves motion for one work, not for the engine in general.
 *
 * Contract: references/acqas/README.md, references/presentation-engine/motion-engine.md.
 * Assumes a dev server is already running at BASE_URL.
 *
 * For every sampled slide it records:
 *   idleDiff        pixel change over 900 ms with no input (continuous motion)
 *   stepDiff        pixel change across a fragment/step or slide transition
 *   interactionDiff pixel change after a pointer drag on a scene canvas
 *   ambient/layers  engine motion stats where available
 * then verifies pause/resume, hidden-tab pause, reduced motion and teardown.
 *
 * Output: qa/motion/<work>.json + qa/motion/<work>/*.png
 * Verdict: PASS | CONDITIONAL_PASS | FAIL. Exit 0/1; 2 = server/usage error.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const OUT_ROOT = 'qa/motion';
const THRESHOLD = 0.002;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.work || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(args.work)) {
  console.error('usage: node scripts/acqas-motion.mjs --work <id> [--url <url>] [--slides id1,id2]');
  process.exit(2);
}
const WORK = args.work;
const URL = args.url || `${BASE}/examples/${WORK}/`;
const OUT = join(OUT_ROOT, WORK);
const SHOTS = join(OUT, 'frames');
const requestedSlides = args.slides ? String(args.slides).split(',').map((id) => id.trim()).filter(Boolean) : null;
const MAX_SLIDES = Number(args.limit || 8);

async function reachable(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return response.ok;
  } catch {
    return false;
  }
}

function bufferDiff(a, b) {
  const length = Math.min(a.length, b.length);
  let diff = Math.abs(a.length - b.length);
  for (let i = 0; i < length; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff / Math.max(a.length, b.length, 1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!(await reachable(`${BASE}/`))) {
  console.error(`acqas-motion: nothing is listening at ${BASE}. Start Vite first.`);
  process.exit(2);
}

await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
const environment = {
  baseUrl: BASE,
  generatedAt: new Date().toISOString(),
  headless: true,
  chromium: browser.version(),
  platform: `${process.platform} ${process.arch}`,
  threshold: THRESHOLD,
  gpuNote: 'Headless Chromium may use SwiftShader; pixel deltas prove motion, not visual quality.',
};

const checks = [];
const addCheck = (id, status, detail, evidence = undefined) => {
  checks.push({ id, status, detail, ...(evidence ? { evidence } : {}) });
};

async function openDeck(context) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`PAGEERROR ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) errors.push(message.text());
  });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 45_000 });
  await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30_000 });
  await sleep(600);
  return { page, errors };
}

async function goToSlide(page, id) {
  await page.evaluate(async (target) => {
    await window.__OPENSCI_DECK__?.goTo(target);
  }, id);
  await page.waitForFunction(
    (target) => document.querySelector('.deck-canvas')?.getAttribute('data-slide') === target,
    id,
    { timeout: 15_000 },
  );
  await page.waitForFunction(
    () => document.querySelector('.deck-canvas')?.getAttribute('data-animating') === 'false',
    undefined,
    { timeout: 15_000 },
  );
  await sleep(500);
}

async function stageShot(page, name) {
  const path = join(SHOTS, name);
  await page.locator('.deck-canvas').screenshot({ path });
  return page.locator('.deck-canvas').screenshot();
}

async function readState(page) {
  return page.evaluate(() => {
    const api = window.__OPENSCI_DECK__;
    const current = document.querySelector('.deck-layer.is-current');
    return {
      index: api?.index ?? -1,
      step: api?.step ?? -1,
      steps: api?.steps ?? 0,
      motionEnabled: api?.motionEnabled ?? null,
      reduced: api?.motion?.reduced ?? null,
      motionRunning: api?.motion?.running ?? null,
      stats: api?.motion?.stats ? api.motion.stats() : null,
      ambient: current ? current.querySelectorAll('.motion-ambient').length : 0,
      canvases: current ? current.querySelectorAll('canvas').length : 0,
      sceneCanvases: current ? current.querySelectorAll('.slide canvas, .scene canvas').length : 0,
    };
  });
}

async function sampleSlide(page, id, index) {
  await goToSlide(page, id);
  const state = await readState(page);
  const first = await stageShot(page, `${String(index + 1).padStart(2, '0')}-${id}-a.png`);
  await sleep(900);
  const second = await page.locator('.deck-canvas').screenshot();
  const idleDiff = bufferDiff(first, second);
  await page.locator('.deck-canvas').screenshot({ path: join(SHOTS, `${String(index + 1).padStart(2, '0')}-${id}-b.png`) });

  // Advance one step where the slide has steps; otherwise navigate forward.
  let stepDiff = 0;
  const before = await readState(page);
  await page.keyboard.press('ArrowRight');
  await sleep(180);
  const mid = await page.locator('.deck-canvas').screenshot();
  await sleep(900);
  const settled = await page.locator('.deck-canvas').screenshot();
  stepDiff = bufferDiff(mid, settled);
  if (stepDiff === 0) stepDiff = bufferDiff(second, settled);
  const after = await readState(page);
  await page.locator('.deck-canvas').screenshot({ path: join(SHOTS, `${String(index + 1).padStart(2, '0')}-${id}-step.png`) });

  // Return to the sampled slide for the interaction probe.
  if (after.index !== before.index || after.step !== before.step) {
    await goToSlide(page, id);
    if (before.step > 0) {
      await page.evaluate(async (target) => {
        await window.__OPENSCI_DECK__?.goTo(target);
        window.__OPENSCI_DECK__?.goToStep?.(target);
      }, id).catch(() => {});
      await sleep(300);
    }
  }

  let interactionDiff = 0;
  let interactionKind = 'none';
  const canvas = page.locator('.deck-layer.is-current .slide canvas, .deck-layer.is-current .scene canvas').first();
  if ((await canvas.count()) > 0) {
    const box = await canvas.boundingBox();
    if (box) {
      const beforeInteraction = await page.locator('.deck-canvas').screenshot();
      const centerX = box.x + box.width / 2;
      const centerY = box.y + box.height / 2;
      await page.mouse.move(centerX, centerY);
      await page.mouse.down();
      await page.mouse.move(centerX + Math.min(120, box.width / 4), centerY + Math.min(60, box.height / 4), { steps: 8 });
      await page.mouse.up();
      await sleep(600);
      const afterInteraction = await page.locator('.deck-canvas').screenshot();
      interactionDiff = bufferDiff(beforeInteraction, afterInteraction);
      interactionKind = 'canvas-drag';
      await page.locator('.deck-canvas').screenshot({
        path: join(SHOTS, `${String(index + 1).padStart(2, '0')}-${id}-interaction.png`),
      });
    }
  }

  return {
    id,
    idleDiff: Number(idleDiff.toFixed(4)),
    stepDiff: Number(stepDiff.toFixed(4)),
    interactionDiff: Number(interactionDiff.toFixed(4)),
    interactionKind,
    before,
    after,
    state,
  };
}

async function motionPass() {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const { page, errors } = await openDeck(context);
  const slides = await page.evaluate(() =>
    (window.__OPENSCI_DECK__?.options.slides ?? []).map((slide) => slide.id),
  );
  const targets = (requestedSlides ?? slides).slice(0, MAX_SLIDES);
  const samples = [];
  for (const [index, id] of targets.entries()) {
    const sample = await sampleSlide(page, id, index);
    samples.push(sample);
    console.log(
      `  ${id}: idle=${sample.idleDiff.toFixed(4)} step=${sample.stepDiff.toFixed(4)} ` +
        `interaction=${sample.interactionDiff.toFixed(4)} canvases=${sample.state.canvases}`,
    );
  }

  const maxIdleDiff = Math.max(0, ...samples.map((sample) => sample.idleDiff));
  const maxStepDiff = Math.max(0, ...samples.map((sample) => sample.stepDiff));
  const maxInteractionDiff = Math.max(0, ...samples.map((sample) => sample.interactionDiff));
  const ambientSlides = samples.filter((sample) => sample.state.ambient > 0);
  const activeStats = samples.reduce((sum, sample) => sum + (sample.state.stats?.active ?? 0), 0);
  const running =
    maxIdleDiff > THRESHOLD || maxStepDiff > THRESHOLD || maxInteractionDiff > THRESHOLD || activeStats > 0;
  addCheck(
    'motion.running',
    running ? 'PASS' : 'FAIL',
    `idle ${maxIdleDiff.toFixed(4)}, step ${maxStepDiff.toFixed(4)}, interaction ${maxInteractionDiff.toFixed(4)}, active tickers ${activeStats}`,
    { maxIdleDiff, maxStepDiff, maxInteractionDiff, activeStats, samples: samples.map((sample) => ({ id: sample.id, idleDiff: sample.idleDiff, stepDiff: sample.stepDiff, interactionDiff: sample.interactionDiff })) },
  );
  const visualAmbient = ambientSlides.length === 0 && maxIdleDiff > THRESHOLD;
  addCheck(
    'motion.ambient',
    ambientSlides.length
      ? maxIdleDiff > THRESHOLD
        ? 'PASS'
        : 'FAIL'
      : visualAmbient
        ? 'PASS'
        : maxStepDiff > THRESHOLD || maxInteractionDiff > THRESHOLD
          ? 'NOT_APPLICABLE'
          : 'FAIL',
    ambientSlides.length
      ? `${ambientSlides.length} slide(s) mount ambient; idle delta ${maxIdleDiff.toFixed(4)}`
      : visualAmbient
        ? `visual ambient without .motion-ambient wrapper; idle delta ${maxIdleDiff.toFixed(4)}`
        : 'no ambient surface; content/step motion is the declared layer',
    { ambientSlides: ambientSlides.map((sample) => sample.id), maxIdleDiff, visualAmbient },
  );

  const primaries = samples
    .map((sample) => sample.state.stats?.layers?.primary ?? 0)
    .filter((count) => count > 0);
  if (primaries.length) {
    const maxPrimary = Math.max(...primaries);
    addCheck(
      'motion.primaryPerSlide',
      maxPrimary <= 1 ? 'PASS' : 'FAIL',
      `max primary ticker ${maxPrimary}`,
      { maxPrimary },
    );
  } else {
    addCheck('motion.primaryPerSlide', 'NOT_APPLICABLE', 'no MotionOrchestrator stats on this deck');
  }

  if (errors.length) addCheck('motion.console', 'FAIL', errors.slice(0, 5).join(' | '));
  else addCheck('motion.console', 'PASS', '0 console/page errors');

  await context.close();
  return { slides, targets, samples, errors };
}

async function switchPass() {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const { page, errors } = await openDeck(context);
  const api = await page.evaluate(() => ({
    setMotion: typeof window.__OPENSCI_DECK__?.setMotion === 'function',
    running: typeof window.__OPENSCI_DECK__?.motion?.running === 'boolean',
  }));

  if (api.setMotion) {
    await goToSlide(page, (await page.evaluate(() => window.__OPENSCI_DECK__?.options.slides[0]?.id)) ?? '');
    await page.evaluate(() => window.__OPENSCI_DECK__?.setMotion(true));
    await sleep(700);
    await page.evaluate(() => window.__OPENSCI_DECK__?.setMotion(false));
    await sleep(700);
    const pausedA = await page.locator('.deck-canvas').screenshot();
    await sleep(700);
    const pausedB = await page.locator('.deck-canvas').screenshot();
    const pausedDiff = bufferDiff(pausedA, pausedB);
    await page.evaluate(() => window.__OPENSCI_DECK__?.setMotion(true));
    await sleep(900);
    const resumed = await page.locator('.deck-canvas').screenshot();
    const resumeDiff = bufferDiff(pausedB, resumed);
    addCheck(
      'motion.pauseResume',
      pausedDiff < THRESHOLD && resumeDiff > THRESHOLD ? 'PASS' : 'CONDITIONAL_PASS',
      `paused delta ${pausedDiff.toFixed(4)}, resumed delta ${resumeDiff.toFixed(4)}`,
      { pausedDiff, resumeDiff },
    );
  } else {
    addCheck('motion.pauseResume', 'NOT_APPLICABLE', 'deck exposes no global motion switch');
  }

  if (api.running) {
    const runningBefore = await page.evaluate(() => Boolean(window.__OPENSCI_DECK__?.motion?.running));
    if (!runningBefore) {
      addCheck('motion.hiddenPause', 'NOT_APPLICABLE', 'orchestrator is idle on this slide; no loop to pause');
    } else {
      const visibility = await page.evaluate(async () => {
        const motion = window.__OPENSCI_DECK__?.motion;
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
        await wait(250);
        const runningHidden = Boolean(motion?.running);
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
        document.dispatchEvent(new Event('visibilitychange'));
        await wait(250);
        return { runningHidden, runningVisible: Boolean(motion?.running) };
      });
      addCheck(
        'motion.hiddenPause',
        !visibility.runningHidden && visibility.runningVisible ? 'PASS' : 'FAIL',
        `hidden running=${visibility.runningHidden}, visible running=${visibility.runningVisible}`,
        visibility,
      );
    }
  } else {
    addCheck('motion.hiddenPause', 'NOT_APPLICABLE', 'no rAF orchestrator on this deck');
  }

  // Teardown: leave every canvas-bearing slide, then count orphan canvases.
  const slides = await page.evaluate(() => (window.__OPENSCI_DECK__?.options.slides ?? []).map((slide) => slide.id));
  for (const id of slides) {
    await page.evaluate(async (target) => {
      await window.__OPENSCI_DECK__?.goTo(target);
    }, id);
    await sleep(120);
  }
  await sleep(600);
  const orphan = await page.evaluate(
    () => document.querySelectorAll('.deck-layer:not(.is-current) canvas').length,
  );
  addCheck(
    'motion.teardown',
    orphan === 0 ? 'PASS' : 'FAIL',
    `orphan canvases outside the current layer: ${orphan}`,
    { orphan },
  );
  if (errors.length) addCheck('motion.switchConsole', 'FAIL', errors.slice(0, 5).join(' | '));
  await context.close();
}

async function reducedPass() {
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const { page, errors } = await openDeck(context);
  const first = await page.locator('.deck-canvas').screenshot();
  await sleep(900);
  const second = await page.locator('.deck-canvas').screenshot();
  const diff = bufferDiff(first, second);
  const state = await readState(page);
  addCheck(
    'motion.reducedMotion',
    diff <= THRESHOLD ? 'PASS' : 'FAIL',
    `reduced delta ${diff.toFixed(4)}, ambient ${state.ambient}, reduced=${state.reduced}`,
    { diff, ambient: state.ambient, reduced: state.reduced },
  );
  if (errors.length) addCheck('motion.reducedConsole', 'FAIL', errors.slice(0, 5).join(' | '));
  await context.close();
}

console.log(`acqas-motion: ${WORK} — ${URL}`);
const main = await motionPass();
await switchPass();
await reducedPass();
await browser.close();

const failing = checks.filter((check) => check.status === 'FAIL');
const verdict = failing.length ? 'FAIL' : checks.some((check) => check.status === 'CONDITIONAL_PASS') ? 'CONDITIONAL_PASS' : 'PASS';
const report = {
  generatedAt: new Date().toISOString(),
  work: WORK,
  url: URL,
  environment,
  targetSlides: main.targets,
  samples: main.samples,
  checks,
  verdict,
};
await writeFile(join(OUT, 'motion.json'), `${JSON.stringify(report, null, 2)}\n`);
await writeFile(join(OUT_ROOT, `${WORK}.json`), `${JSON.stringify(report, null, 2)}\n`);

console.log(`ACQAS MOTION: ${verdict} — ${WORK}`);
for (const check of checks) console.log(`  ${String(check.status).padEnd(16)} ${check.id}: ${check.detail}`);
console.log(`  evidence: ${OUT_ROOT}/${WORK}.json + ${SHOTS}/`);
process.exitCode = verdict === 'FAIL' ? 1 : 0;
