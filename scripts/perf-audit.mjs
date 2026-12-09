#!/usr/bin/env node
/**
 * OpenSci performance audit — presentation engine.
 *
 * Contract: references/presentation-engine/README.md ("Performance Auditor").
 * The audit assumes a dev server is ALREADY running at BASE_URL; it never
 * spawns Vite. Start it with `npm run dev` (or reuse the Playwright webServer).
 *
 * Usage:
 *   BASE_URL=http://127.0.0.1:5173 node scripts/perf-audit.mjs [--deck <id>]
 *
 * Rubric:
 *   PASS               ready < 6000 ms, median slide switch < 1200 ms,
 *                      0 console/page errors, 0 failed requests,
 *                      mobile (390x844) horizontal overflow <= 2 px
 *   CONDITIONAL_PASS   thresholds exceeded but no errors / failed requests / overflow
 *   FAIL               errors, failed requests, or mobile overflow
 *   FPS is advisory only: >= 30 PASS, 15–30 note, < 15 warn. Headless Chromium
 *   may use software rendering (SwiftShader), so the environment is labelled.
 *
 * Exit: 0 = PASS/CONDITIONAL_PASS, 1 = FAIL, 2 = server/usage error.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const OUT = process.env.PERF_OUT || 'qa/perf';
const READY_BUDGET = 6000;
const SWITCH_BUDGET = 1200;
const OVERFLOW_BUDGET = 2;
const FPS_WINDOW_MS = 1500;
const DESKTOP = { width: 1600, height: 900 };
const MOBILE = { width: 390, height: 844 };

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
    console.log('usage: node scripts/perf-audit.mjs [--deck scientific|robotics|journal|signals|east-climate]');
    process.exit(0);
  } else {
    console.error(`perf-audit: unknown argument ${argv[i]}`);
    process.exit(2);
  }
}
const decks = requested.length
  ? DECK_DEFS.filter((deck) => requested.includes(deck.id))
  : DECK_DEFS;
if (!decks.length) {
  console.error(`perf-audit: no known deck in ${requested.join(', ')}`);
  process.exit(2);
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const round = (value, digits = 1) => Math.round(value * 10 ** digits) / 10 ** digits;

async function reachable(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function readMemory(page) {
  return page.evaluate(() => {
    const memory = performance.memory;
    if (!memory) return null;
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    };
  });
}

if (!(await reachable(`${BASE}/`))) {
  console.error(
    `perf-audit: nothing is listening at ${BASE}. Start Vite first; this audit never spawns it.`,
  );
  process.exit(2);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
const environment = {
  baseUrl: BASE,
  generatedAt: new Date().toISOString(),
  headless: true,
  chromium: browser.version(),
  platform: `${process.platform} ${process.arch}`,
  desktopViewport: DESKTOP,
  mobileViewport: MOBILE,
  gpuNote: 'Headless Chromium may render with SwiftShader/software GPU; fps is advisory only.',
};

const results = [];

for (const deck of decks) {
  const url = `${BASE}${deck.path}`;
  const context = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    window.__PERF_WEBGL_CONTEXTS__ = 0;
    const proto = HTMLCanvasElement.prototype;
    const original = proto.getContext;
    proto.getContext = function (type, ...args) {
      const rendered = original.call(this, type, ...args);
      if (
        rendered &&
        (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')
      ) {
        window.__PERF_WEBGL_CONTEXTS__ += 1;
      }
      return rendered;
    };
  });

  const page = await context.newPage();
  const consoleErrors = [];
  const failedRequests = [];
  let phase = 'boot';

  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    if (message.text().includes('favicon')) return;
    consoleErrors.push({ phase, text: message.text() });
  });
  page.on('pageerror', (error) => {
    consoleErrors.push({ phase, text: `PAGEERROR ${error.message}` });
  });
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText || '';
    if (reason.includes('ERR_ABORTED') && request.url().includes('/node_modules/.vite/deps/')) return;
    failedRequests.push({ phase, url: request.url(), reason });
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().includes('favicon')) {
      failedRequests.push({ phase, url: response.url(), reason: `HTTP ${response.status()}` });
    }
  });

  console.log(`perf-audit: ${deck.id} — ${url}`);
  const startedAt = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30_000 });
  const readyMs = Date.now() - startedAt;
  await page.waitForTimeout(250);

  const slides = await page.evaluate(
    () =>
      window.__OPENSCI_DECK__?.options.slides.map((slide) => ({
        id: slide.id,
        title: slide.title,
      })) ?? [],
  );

  const memoryBefore = await readMemory(page);
  const goTimes = [];
  const fpsSamples = [];
  // Real switch for every slide: start from slide 0, walk forward, come back to 0.
  const order = slides.map((_, index) => index).slice(1);
  if (slides.length) order.push(0);

  for (const index of order) {
    const slide = slides[index];
    phase = slide.id;
    const duration = await page.evaluate(async (target) => {
      const t0 = performance.now();
      await window.__OPENSCI_DECK__?.go(target);
      return performance.now() - t0;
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

    const hasCanvas = await page.evaluate(() =>
      Boolean(document.querySelector('.deck-layer.is-current canvas')),
    );
    let fps = null;
    if (hasCanvas) {
      await page.waitForTimeout(200);
      fps = await page.evaluate(async (windowMs) => {
        let frames = 0;
        const start = performance.now();
        await new Promise((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          const tick = () => {
            frames += 1;
            if (performance.now() - start >= windowMs) {
              finish();
              return;
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          setTimeout(finish, windowMs + 800);
        });
        const elapsed = performance.now() - start;
        return { frames, elapsedMs: elapsed, fps: frames / (elapsed / 1000) };
      }, FPS_WINDOW_MS);
    }

    goTimes.push({ index, id: slide.id, ms: round(duration) });
    if (fps) {
      fpsSamples.push({
        index,
        id: slide.id,
        frames: fps.frames,
        elapsedMs: round(fps.elapsedMs),
        fps: round(fps.fps),
      });
    }
  }

  const memoryAfter = await readMemory(page);
  const webglContexts = await page.evaluate(() => window.__PERF_WEBGL_CONTEXTS__ ?? 0);

  // Mobile overflow: fresh 390x844 context, same deck, no desktop resize leakage.
  phase = 'mobile';
  const mobileContext = await browser.newContext({
    viewport: MOBILE,
    deviceScaleFactor: 1,
    hasTouch: true,
  });
  const mobile = await mobileContext.newPage();
  await mobile.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await mobile.waitForSelector('.deck[data-ready="true"]', { timeout: 30_000 });
  await mobile.waitForTimeout(400);
  const mobileOverflow = await mobile.evaluate(() => {
    const doc = document.documentElement;
    const deckRoot = document.querySelector('.deck');
    return {
      documentPx: doc.scrollWidth - doc.clientWidth,
      bodyPx: document.body.scrollWidth - document.body.clientWidth,
      deckPx: deckRoot ? deckRoot.scrollWidth - deckRoot.clientWidth : 0,
    };
  });
  await mobileContext.close();

  const switchMedian = median(goTimes.map((sample) => sample.ms));
  const switchMax = goTimes.length ? Math.max(...goTimes.map((sample) => sample.ms)) : null;
  const fpsMedian = median(fpsSamples.map((sample) => sample.fps));
  const fpsAdvisory =
    fpsMedian === null ? 'not-applicable' : fpsMedian >= 30 ? 'PASS' : fpsMedian >= 15 ? 'note' : 'warn';
  const overflowPx = Math.max(0, mobileOverflow.documentPx);

  const reasons = [];
  const budgetFailures = [];
  if (!(readyMs < READY_BUDGET)) {
    reasons.push(`ready ${readyMs} ms >= ${READY_BUDGET} ms`);
    budgetFailures.push('ready');
  }
  if (switchMedian === null || !(switchMedian < SWITCH_BUDGET)) {
    reasons.push(`median switch ${switchMedian ?? 'n/a'} ms >= ${SWITCH_BUDGET} ms`);
    budgetFailures.push('switch');
  }
  const hardFailures = [];
  if (consoleErrors.length) {
    reasons.push(`${consoleErrors.length} console/page error(s)`);
    hardFailures.push('errors');
  }
  if (failedRequests.length) {
    reasons.push(`${failedRequests.length} failed request(s)`);
    hardFailures.push('requests');
  }
  if (overflowPx > OVERFLOW_BUDGET) {
    reasons.push(`mobile overflow ${overflowPx} px > ${OVERFLOW_BUDGET} px`);
    hardFailures.push('overflow');
  }

  let verdict = 'PASS';
  if (hardFailures.length) verdict = 'FAIL';
  else if (budgetFailures.length) verdict = 'CONDITIONAL_PASS';

  const result = {
    deck: deck.id,
    url,
    environment,
    generatedAt: new Date().toISOString(),
    rubric: {
      readyBudgetMs: READY_BUDGET,
      switchBudgetMs: SWITCH_BUDGET,
      overflowBudgetPx: OVERFLOW_BUDGET,
      fpsAdvisory: '>=30 PASS, 15–30 note, <15 warn; never changes the verdict',
    },
    raw: {
      readyMs,
      slideCount: slides.length,
      slides,
      goTimes,
      switchMedianMs: switchMedian === null ? null : round(switchMedian),
      switchMaxMs: switchMax === null ? null : round(switchMax),
      fpsSamples,
      fpsMedian: fpsMedian === null ? null : round(fpsMedian),
      webglContexts,
      memory: {
        before: memoryBefore,
        after: memoryAfter,
        usedDeltaBytes:
          memoryBefore && memoryAfter
            ? memoryAfter.usedJSHeapSize - memoryBefore.usedJSHeapSize
            : null,
      },
      consoleErrors,
      failedRequests,
      mobile: { viewport: MOBILE, overflow: mobileOverflow, overflowPx },
    },
    verdict: {
      value: verdict,
      reasons,
      budgetFailures,
      hardFailures,
      fpsAdvisory,
      environmentNote: environment.gpuNote,
    },
  };

  await writeFile(join(OUT, `${deck.id}.json`), `${JSON.stringify(result, null, 2)}\n`);
  results.push(result);

  const fpsText = fpsMedian === null ? 'fps n/a' : `fps ${round(fpsMedian)} (${fpsAdvisory})`;
  const memText =
    result.raw.memory.usedDeltaBytes === null
      ? 'memory n/a'
      : `heap ${(result.raw.memory.usedDeltaBytes / 1024 / 1024).toFixed(1)} MiB`;
  console.log(
    `  ${verdict.padEnd(16)} ready=${readyMs}ms switch~${switchMedian === null ? 'n/a' : round(switchMedian)}ms ` +
      `errors=${consoleErrors.length} requests=${failedRequests.length} mobile=${overflowPx}px ` +
      `${fpsText} webgl=${webglContexts} ${memText}`,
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
    readyMs: result.raw.readyMs,
    switchMedianMs: result.raw.switchMedianMs,
    errors: result.raw.consoleErrors.length,
    failedRequests: result.raw.failedRequests.length,
    mobileOverflowPx: result.raw.mobile.overflowPx,
    fpsMedian: result.raw.fpsMedian,
    fpsAdvisory: result.verdict.fpsAdvisory,
    webglContexts: result.raw.webglContexts,
  })),
  verdict: results.some((result) => result.verdict.value === 'FAIL')
    ? 'FAIL'
    : results.some((result) => result.verdict.value === 'CONDITIONAL_PASS')
      ? 'CONDITIONAL_PASS'
      : 'PASS',
};
await writeFile(join(OUT, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

console.log('');
console.log(`PERF VERDICT: ${summary.verdict}`);
for (const deck of summary.decks) {
  console.log(
    `  ${deck.verdict.padEnd(16)} ${deck.deck} ready=${deck.readyMs}ms switch~${deck.switchMedianMs}ms ` +
      `errors=${deck.errors} requests=${deck.failedRequests} mobile=${deck.mobileOverflowPx}px ` +
      `fps=${deck.fpsMedian ?? 'n/a'}(${deck.fpsAdvisory})`,
  );
}
console.log(`  evidence: ${OUT}/*.json · environment: ${environment.platform}, Chromium ${environment.chromium}`);

process.exitCode = summary.verdict === 'FAIL' ? 1 : 0;
