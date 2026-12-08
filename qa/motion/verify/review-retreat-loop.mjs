import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});

await page.goto('http://127.0.0.1:5173/examples/robotics/?motion=off#architecture', {
  waitUntil: 'networkidle',
});
await page.waitForTimeout(1800);

const state = () =>
  page.evaluate(() => ({
    index: window.__OPENSCI_DECK__.index,
    id: window.__OPENSCI_DECK__.current?.id,
    step: window.__OPENSCI_DECK__.step,
    steps: window.__OPENSCI_DECK__.steps,
  }));

const before = await state();
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(1400);
const afterBack1 = await state();
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(1400);
const afterBack2 = await state();

// advance one build step, then retreat should hide it, then get stuck at autoStep
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(1200);
const afterForward = await state();
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(900);
const afterHide = await state();
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(1400);
const afterStuck = await state();

// Orchestrator: self-dispose inside update, then synchronous re-add in a timer.
const loop = await page.evaluate(async () => {
  const { MotionOrchestrator } = await import('/engine/src/motion/orchestrator.ts');
  const raf = window.requestAnimationFrame.bind(window);
  let rafCalls = 0;
  window.requestAnimationFrame = (cb) => raf((t) => { rafCalls += 1; cb(t); });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const baseline = await (async () => { rafCalls = 0; await wait(500); return rafCalls; })();

  const m1 = new MotionOrchestrator({ enabled: true });
  let controlUpdates = 0;
  m1.add('c', () => { controlUpdates += 1; });
  rafCalls = 0;
  await wait(500);
  const control = { rafCalls, controlUpdates };
  m1.dispose();
  await wait(100);

  const m2 = new MotionOrchestrator({ enabled: true });
  let selfUpdates = 0;
  let afterUpdates = 0;
  const handle = m2.add('self', () => {
    selfUpdates += 1;
    if (selfUpdates === 3) {
      handle.dispose();
      setTimeout(() => m2.add('after', () => { afterUpdates += 1; }), 0);
    }
  });
  rafCalls = 0;
  afterUpdates = 0;
  await wait(500);
  const repro = { rafCalls, selfUpdates, afterUpdates };
  m2.dispose();
  window.requestAnimationFrame = raf;
  return { baseline, control, repro };
});

console.log(JSON.stringify({ before, afterBack1, afterBack2, afterForward, afterHide, afterStuck, loop, errors: errors.slice(0, 10) }, null, 2));
await browser.close();
