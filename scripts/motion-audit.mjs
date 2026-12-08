#!/usr/bin/env node
/**
 * Motion Engine audit — real browser evidence, not self-reported claims.
 *
 * Assumes a dev server at BASE_URL (default 127.0.0.1:5173).
 * Output: qa/motion/metrics.json + qa/motion/REPORT.md
 *
 * Rubric per check: PASS | CONDITIONAL_PASS | FAIL | NOT_RUN.
 * Headless Chromium may use SwiftShader; GPU/FPS numbers are labelled.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const OUT = 'qa/motion';
const DECK = '/examples/robotics/';
const GALLERY = '/gallery.html';
const TARGETS = ['cover', 'architecture', 'slam', 'planning', 'perception', 'roadmap'];
const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'stage-1920x1080', width: 1920, height: 1080 },
  { name: 'mobile-390x844', width: 390, height: 844, isMobile: true },
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const report = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  environment: 'headless chromium; GPU may be SwiftShader',
  checks: [],
  viewports: [],
  gallery: null,
  memory: null,
};

const check = (name, status, detail, evidence = {}) => {
  report.checks.push({ name, status, detail, evidence });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadDeck(page, query = '') {
  await page.goto(`${BASE}${DECK}${query}`, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30000 });
  await page.waitForTimeout(700);
}

async function fpsSample(page, ms = 1200) {
  return page.evaluate(
    (windowMs) =>
      new Promise((resolve) => {
        let frames = 0;
        const start = performance.now();
        const tick = (now) => {
          frames += 1;
          if (now - start >= windowMs) resolve(Math.round((frames * 1000) / (now - start)));
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

async function stageFrame(page) {
  return page.locator('.deck-canvas').first().screenshot();
}

function bufferDiff(a, b) {
  const length = Math.min(a.length, b.length);
  let diff = Math.abs(a.length - b.length);
  for (let i = 0; i < length; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff / Math.max(a.length, b.length, 1);
}

async function deckPass(viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    isMobile: Boolean(viewport.isMobile),
    hasTouch: Boolean(viewport.isMobile),
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`PAGEERROR ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) {
      errors.push(message.text());
    }
  });
  const result = { ...viewport, slides: [], errors };
  try {
    await loadDeck(page);
    const slides = await page.evaluate(() =>
      window.__OPENSCI_DECK__?.options.slides.map((slide) => slide.id) ?? [],
    );
    result.slideIds = slides;

    for (const id of TARGETS) {
      if (!slides.includes(id)) {
        result.slides.push({ id, skipped: true });
        continue;
      }
      await page.evaluate(async (target) => {
        await window.__OPENSCI_DECK__?.goTo(target);
      }, id);
      await sleep(1500);
      const fps = await fpsSample(page);
      const first = await stageFrame(page);
      await sleep(700);
      const second = await stageFrame(page);
      const diff = bufferDiff(first, second);
      const stats = await page.evaluate(() => window.__OPENSCI_DECK__?.motion.stats() ?? null);
      const state = await page.evaluate(() => ({
        index: window.__OPENSCI_DECK__?.index,
        step: window.__OPENSCI_DECK__?.step,
        stepTotal: window.__OPENSCI_DECK__?.steps,
        ambient: document.querySelectorAll('.deck-layer.is-current .motion-ambient').length,
        canvases: document.querySelectorAll('.deck-layer.is-current canvas').length,
        motionEnabled: window.__OPENSCI_DECK__?.motionEnabled,
      }));
      await page.screenshot({ path: `${OUT}/after-${viewport.name}-${id}.png` });
      result.slides.push({ id, fps, diff: Number(diff.toFixed(4)), stats, state });
    }

    if (viewport.name === 'desktop-1440x900') {
      // Rapid navigation: must skip/queue without sticking.
      await page.evaluate(async () => {
        await window.__OPENSCI_DECK__?.go(0);
      });
      await sleep(300);
      const t0 = Date.now();
      for (let i = 0; i < 10; i += 1) {
        await page.keyboard.press('ArrowRight');
        await sleep(90);
      }
      await sleep(1600);
      const after = await page.evaluate(() => ({
        index: window.__OPENSCI_DECK__?.index,
        transitioning: document.querySelector('.deck-canvas')?.dataset.animating,
        stats: window.__OPENSCI_DECK__?.motion.stats(),
      }));
      const elapsed = Date.now() - t0;
      result.rapidNav = { ...after, elapsed };
      check(
        '快速连续翻页不卡死',
        after.index >= 4 && after.transitioning !== 'true' ? 'PASS' : 'FAIL',
        `10 次快速方向键后 index=${after.index}, animating=${after.transitioning}, motion.total=${after.stats?.total}`,
      );

      // Switch latency, measured through the public API.
      const switches = [];
      for (const target of ['architecture', 'slam', 'planning', 'perception']) {
        const ms = await page.evaluate(async (id) => {
          const start = performance.now();
          await window.__OPENSCI_DECK__?.goTo(id);
          return performance.now() - start;
        }, target);
        switches.push({ target, ms: Math.round(ms) });
      }
      result.switchLatency = switches;
      const median = [...switches].sort((a, b) => a.ms - b.ms)[Math.floor(switches.length / 2)].ms;
      check(
        '翻页响应（中位）',
        median < 1600 ? 'PASS' : median < 2400 ? 'CONDITIONAL_PASS' : 'FAIL',
        `中位 ${median} ms（含转场与页面入场）`,
        { switches },
      );

      // Memory growth across repeated slide cycles.
      const cdp = await context.newCDPSession(page);
      await cdp.send('Performance.enable');
      const heap = async () => {
        const metrics = await cdp.send('Performance.getMetrics');
        return metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0;
      };
      const before = await heap();
      for (let i = 0; i < 3; i += 1) {
        for (const id of ['architecture', 'slam', 'planning', 'roadmap', 'cover']) {
          await page.evaluate(async (target) => {
            await window.__OPENSCI_DECK__?.goTo(target);
          }, id);
          await sleep(160);
        }
      }
      await sleep(1200);
      const afterHeap = await heap();
      const growth = (afterHeap - before) / 1024 / 1024;
      report.memory = { beforeMB: before / 1024 / 1024, afterMB: afterHeap / 1024 / 1024, growthMB: growth };
      check(
        '循环切页后内存增长',
        growth < 12 ? 'PASS' : growth < 24 ? 'CONDITIONAL_PASS' : 'FAIL',
        `15 次切页后 JS 堆增长 ${growth.toFixed(2)} MB（headless，advisory）`,
      );

      // Old scene teardown: after leaving cover, its WebGL canvas must be gone.
      await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('roadmap'));
      await sleep(900);
      const orphan = await page.evaluate(
        () => document.querySelectorAll('.deck-layer canvas.scene__canvas, .deck-layer canvas.rb-cover__canvas').length,
      );
      check('离场场景释放', orphan === 0 ? 'PASS' : 'FAIL', `非当前层残留 3D canvas: ${orphan}`);
    }
  } catch (error) {
    result.error = String(error);
    check(`视口 ${viewport.name}`, 'FAIL', String(error));
  } finally {
    if (errors.length) {
      check(`控制台错误 ${viewport.name}`, 'FAIL', errors.slice(0, 5).join(' | '));
    }
    await context.close();
  }
  report.viewports.push(result);
}

async function reducedPass() {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  try {
    await loadDeck(page);
    await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('cover'));
    await sleep(1200);
    const state = await page.evaluate(() => ({
      reduced: window.__OPENSCI_DECK__?.motion.reduced,
      ambient: document.querySelectorAll('.motion-ambient').length,
      stats: window.__OPENSCI_DECK__?.motion.stats(),
    }));
    const first = await stageFrame(page);
    await sleep(800);
    const second = await stageFrame(page);
    const diff = bufferDiff(first, second);
    report.reducedMotion = { ...state, diff };
    check(
      'reduced-motion 生效',
      state.reduced && state.ambient === 0 && diff < 0.002 ? 'PASS' : 'CONDITIONAL_PASS',
      `reduced=${state.reduced}, ambient=${state.ambient}, 画面差异=${diff.toFixed(4)}, active=${state.stats?.active}`,
    );
    await page.screenshot({ path: `${OUT}/reduced-cover.png` });
  } catch (error) {
    check('reduced-motion 生效', 'FAIL', String(error));
  } finally {
    await context.close();
  }
}

async function litePass() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await loadDeck(page, '?motion=lite');
    await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('planning'));
    await sleep(1200);
    const state = await page.evaluate(() => ({
      tier: window.__OPENSCI_DECK__?.motion.tier,
      ambient: document.querySelectorAll('.motion-ambient').length,
      canvases: document.querySelectorAll('.deck-layer.is-current canvas').length,
      stats: window.__OPENSCI_DECK__?.motion.stats(),
    }));
    const fps = await fpsSample(page);
    report.lite = { ...state, fps };
    check(
      'Lite 档位降级',
      state.tier === 'lite' && state.ambient === 0 ? 'PASS' : 'FAIL',
      `tier=${state.tier}, ambient=${state.ambient}, canvases=${state.canvases}, fps=${fps}`,
    );
    await page.screenshot({ path: `${OUT}/lite-planning.png` });
  } catch (error) {
    check('Lite 档位降级', 'FAIL', String(error));
  } finally {
    await context.close();
  }
}

async function balancedPass() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await loadDeck(page, '?motion=balanced');
    await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('architecture'));
    await sleep(1400);
    const state = await page.evaluate(() => ({
      tier: window.__OPENSCI_DECK__?.motion.tier,
      ambient: document.querySelectorAll('.deck-layer.is-current .motion-ambient').length,
      canvases: document.querySelectorAll('.deck-layer.is-current canvas').length,
      stats: window.__OPENSCI_DECK__?.motion.stats(),
    }));
    const fps = await fpsSample(page);
    const first = await stageFrame(page);
    await sleep(700);
    const second = await stageFrame(page);
    const diff = bufferDiff(first, second);
    report.balanced = { ...state, fps, diff };
    check(
      'Balanced 档位',
      state.tier === 'balanced' && state.ambient > 0 && state.stats?.active > 0 && diff > 0.002
        ? 'PASS'
        : 'CONDITIONAL_PASS',
      `tier=${state.tier}, ambient=${state.ambient}, active=${state.stats?.active}, fps=${fps}, 画面差异=${diff.toFixed(4)}`,
    );
    await page.screenshot({ path: `${OUT}/balanced-architecture.png` });
  } catch (error) {
    check('Balanced 档位', 'FAIL', String(error));
  } finally {
    await context.close();
  }
}

async function motionSwitchPass() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  try {
    await loadDeck(page);
    await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('cover'));
    await sleep(1200);
    const before = await stageFrame(page);
    await page.evaluate(() => window.__OPENSCI_DECK__?.setMotion(false));
    await sleep(900);
    const paused1 = await stageFrame(page);
    await sleep(700);
    const paused2 = await stageFrame(page);
    const pausedDiff = bufferDiff(paused1, paused2);
    const state = await page.evaluate(() => ({
      enabled: window.__OPENSCI_DECK__?.motionEnabled,
      active: window.__OPENSCI_DECK__?.motion.stats().active,
      dataset: document.querySelector('.deck')?.getAttribute('data-motion'),
    }));
    await page.evaluate(() => window.__OPENSCI_DECK__?.setMotion(true));
    await sleep(900);
    const resumed = await stageFrame(page);
    const resumeDiff = bufferDiff(paused2, resumed);
    report.motionSwitch = { pausedDiff, resumeDiff, state };
    check(
      '全局动态开关',
      state.enabled === false && pausedDiff < 0.002 && resumeDiff > 0.002 ? 'PASS' : 'CONDITIONAL_PASS',
      `关闭后 active=${state.active}, 静止差异=${pausedDiff.toFixed(4)}, 恢复差异=${resumeDiff.toFixed(4)}`,
    );

    // Hidden tab: the orchestrator must stop its rAF loop, then resume.
    const visibility = await page.evaluate(async () => {
      const motion = window.__OPENSCI_DECK__?.motion;
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      await wait(200);
      const runningHidden = Boolean(motion?.running);
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
      await wait(200);
      return { runningHidden, runningVisible: Boolean(motion?.running) };
    });
    report.visibility = visibility;
    check(
      '页面隐藏时暂停',
      !visibility.runningHidden && visibility.runningVisible ? 'PASS' : 'FAIL',
      `hidden 时 running=${visibility.runningHidden}，恢复后 running=${visibility.runningVisible}`,
    );
  } catch (error) {
    check('全局动态开关', 'FAIL', String(error));
  } finally {
    await context.close();
  }
}

async function galleryPass() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) errors.push(message.text());
  });
  try {
    await page.goto(`${BASE}${GALLERY}`, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForSelector('.mg-card', { timeout: 20000 });
    await sleep(1800);
    const cards = await page.locator('.mg-card').count();
    const fps = await fpsSample(page);
    await page.screenshot({ path: `${OUT}/gallery-top.png` });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await sleep(1600);
    await page.screenshot({ path: `${OUT}/gallery-mid.png`, fullPage: false });
    const controls = await page.evaluate(() => ({
      play: document.querySelectorAll('.mg-btn[data-act="play"]').length,
      pause: document.querySelectorAll('.mg-btn[data-act="pause"]').length,
      reset: document.querySelectorAll('.mg-btn[data-act="reset"]').length,
      params: document.querySelectorAll('.mg-param').length,
      details: document.querySelectorAll('.mg-details').length,
      live: document.querySelectorAll('.mg-status[data-state="live"]').length,
      sim: document.querySelectorAll('.mg-stage__sim').length,
    }));
    report.gallery = { cards, fps, controls, errors };
    check(
      'Motion Gallery 组件库',
      cards >= 15 && controls.play >= 15 ? 'PASS' : 'FAIL',
      `${cards} 个可运行 demo，play/pause/reset 控件 ${controls.play}/${controls.pause}/${controls.reset}，fps=${fps}`,
      { errors: errors.slice(0, 5) },
    );
    check(
      'Gallery 参数与实现说明',
      controls.params >= 10 && controls.details >= cards ? 'PASS' : 'CONDITIONAL_PASS',
      `可调参数 ${controls.params} 个，实现说明 ${controls.details}/${cards}，SIMULATED 标记 ${controls.sim}`,
    );

    // Real pause / resume on the first card: a PAUSE must freeze the pixels,
    // and PLAY/RESET must restart them.
    const firstCard = page.locator('.mg-card').first();
    const firstStage = firstCard.locator('.mg-stage');
    try {
      await firstCard.scrollIntoViewIfNeeded();
      await sleep(900);
      await firstCard.locator('.mg-btn[data-act="pause"]').click();
      await sleep(500);
      const pausedA = await firstStage.screenshot();
      await sleep(700);
      const pausedB = await firstStage.screenshot();
      const pausedDiff = bufferDiff(pausedA, pausedB);
      await firstCard.locator('.mg-btn[data-act="play"]').click();
      await sleep(900);
      const played = await firstStage.screenshot();
      const resumeDiff = bufferDiff(pausedB, played);
      const state = await firstCard.locator('.mg-status').getAttribute('data-state');
      report.galleryPause = { pausedDiff, resumeDiff, state };
      check(
        'Gallery 暂停 / 恢复',
        pausedDiff < 0.002 && resumeDiff > 0.002 ? 'PASS' : 'CONDITIONAL_PASS',
        `暂停后差异=${pausedDiff.toFixed(4)}，恢复后差异=${resumeDiff.toFixed(4)}，状态=${state}`,
      );
      check(
        'Gallery 视口内自动播放',
        controls.live >= 1 ? 'PASS' : 'CONDITIONAL_PASS',
        `进入视口后处于 LIVE 的卡片 ${controls.live} 个`,
      );
    } catch (error) {
      check('Gallery 暂停 / 恢复', 'FAIL', String(error));
    }
    if (errors.length) check('Gallery 控制台错误', 'FAIL', errors.slice(0, 5).join(' | '));
  } catch (error) {
    report.gallery = { error: String(error), errors };
    check('Motion Gallery 组件库', 'FAIL', String(error));
  } finally {
    await context.close();
  }
}

for (const viewport of VIEWPORTS) await deckPass(viewport);

const primaryCounts = report.viewports.flatMap((viewport) =>
  (viewport.slides ?? [])
    .filter((slide) => !slide.skipped)
    .map((slide) => ({ viewport: viewport.name, id: slide.id, count: slide.stats?.layers?.primary ?? 0 })),
);
const maxPrimary = primaryCounts.reduce((max, item) => Math.max(max, item.count), 0);
const overPrimary = primaryCounts.filter((item) => item.count > 1);
check(
  '每页 Primary Motion ≤ 1',
  primaryCounts.length > 0 && overPrimary.length === 0 ? 'PASS' : 'FAIL',
  `采样 ${primaryCounts.length} 页，最大 primary ticker=${maxPrimary}${
    overPrimary.length ? `，超限：${overPrimary.map((item) => `${item.id}@${item.viewport}`).join(', ')}` : ''
  }`,
);

await reducedPass();
await litePass();
await balancedPass();
await motionSwitchPass();
await galleryPass();

await browser.close();

const statusRank = { FAIL: 0, CONDITIONAL_PASS: 1, NOT_RUN: 2, PASS: 3 };
const worst = report.checks.reduce(
  (acc, item) => (statusRank[item.status] < statusRank[acc] ? item.status : acc),
  'PASS',
);
report.verdict = worst;

const lines = [
  '# Motion Engine 验收报告',
  '',
  `生成时间：${report.generatedAt}`,
  `环境：${report.environment}`,
  `结论：**${report.verdict}**`,
  '',
  '> NOT_RUN ≠ PASS。以下判定来自真实 Chromium 运行，而非组件自述。',
  '',
  '## 检查项',
  '',
  '| 检查 | 结论 | 证据 |',
  '| --- | --- | --- |',
  ...report.checks.map(
    (item) => `| ${item.name} | ${item.status} | ${String(item.detail).replace(/\|/g, '\\|')} |`,
  ),
  '',
  '## 视口 / FPS',
  '',
  '| 视口 | 幻灯片 | FPS | 画面变化率 | 画布 | ticker |',
  '| --- | --- | --- | --- | --- | --- |',
  ...report.viewports.flatMap((viewport) =>
    (viewport.slides ?? []).map((slide) =>
      slide.skipped
        ? `| ${viewport.name} | ${slide.id} | — | — | — | skipped |`
        : `| ${viewport.name} | ${slide.id} | ${slide.fps} | ${slide.diff} | ${slide.state?.canvases ?? '—'} | ${slide.stats?.active ?? '—'}/${slide.stats?.total ?? '—'} |`,
    ),
  ),
  '',
  '## 内存与开关',
  '',
  `- 内存：${report.memory ? `${report.memory.growthMB.toFixed(2)} MB / 15 次切页（${report.memory.beforeMB.toFixed(1)} → ${report.memory.afterMB.toFixed(1)} MB）` : 'NOT_RUN'}`,
  `- 全局开关：${report.motionSwitch ? `关闭后差异 ${report.motionSwitch.pausedDiff.toFixed(4)}，恢复后差异 ${report.motionSwitch.resumeDiff.toFixed(4)}` : 'NOT_RUN'}`,
  `- reduced-motion：${report.reducedMotion ? `ambient=${report.reducedMotion.ambient}, 差异=${report.reducedMotion.diff.toFixed(4)}` : 'NOT_RUN'}`,
  `- Lite 档位：${report.lite ? `tier=${report.lite.tier}, ambient=${report.lite.ambient}, fps=${report.lite.fps}` : 'NOT_RUN'}`,
  `- Balanced 档位：${report.balanced ? `tier=${report.balanced.tier}, ambient=${report.balanced.ambient}, fps=${report.balanced.fps}, 差异=${report.balanced.diff.toFixed(4)}` : 'NOT_RUN'}`,
  '',
  '## 未覆盖 / 限制',
  '',
  '- headless Chromium 可能使用 SwiftShader，FPS 只作相对参考。',
  '- 3D 交互的真实 GPU 帧率需在目标演示机复测。',
  '- 截图对比基于 PNG 字节差异，用于判定“是否在动”，不用于视觉回归评分。',
  '',
];

await writeFile(`${OUT}/metrics.json`, JSON.stringify(report, null, 2));
await writeFile(`${OUT}/REPORT.md`, lines.join('\n'));
console.log(`motion-audit: ${report.verdict} — ${report.checks.length} checks`);
for (const item of report.checks) console.log(`  ${item.status.padEnd(18)} ${item.name}: ${item.detail}`);
process.exitCode = report.verdict === 'FAIL' ? 1 : 0;
