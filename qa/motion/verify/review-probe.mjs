import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const BASE = 'http://127.0.0.1:5173';
const out = {};

function watch(page, sink) {
  page.on('pageerror', (e) => sink.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') sink.push(`console: ${m.text()}`);
  });
}

async function varianceOfClip(page, clip) {
  const shot = await page.screenshot({ clip });
  const b64 = shot.toString('base64');
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    let sum2 = 0;
    let n = 0;
    const colors = new Set();
    for (let i = 0; i < px.length; i += 16) {
      const l = (px[i] + px[i + 1] + px[i + 2]) / 3;
      sum += l;
      sum2 += l * l;
      n += 1;
      colors.add((px[i] >> 4) * 256 + (px[i + 1] >> 4) * 16 + (px[i + 2] >> 4));
    }
    const mean = sum / n;
    return {
      size: `${img.width}x${img.height}`,
      mean: Math.round(mean * 10) / 10,
      std: Math.round(Math.sqrt(sum2 / n - mean * mean) * 10) / 10,
      distinctColors: colors.size,
    };
  }, b64);
}

const browser = await chromium.launch();

/* 1. Cover WebGL with motion on vs off */
for (const motionParam of ['on', 'off']) {
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page, errors);
  await page.goto(`${BASE}/examples/robotics/?motion=${motionParam}#cover`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500);
  const info = await page.evaluate(() => {
    const deck = window.__OPENSCI_DECK__;
    const canvas = document.querySelector('.deck-layer.is-current .rb-cover__canvas');
    const stage = document.querySelector('.deck-layer.is-current .rb-cover__stage');
    return {
      motionEnabled: deck?.motionEnabled,
      enabled: deck?.motion.enabled,
      stats: deck?.motion.stats(),
      canvas: canvas ? { w: canvas.width, h: canvas.height, cssW: canvas.clientWidth } : null,
      fallbackClass: stage?.classList.contains('is-fallback') ?? null,
    };
  });
  const box = await page.evaluate(() => {
    const el = document.querySelector('.deck-layer.is-current .rb-cover__canvas');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  const variance = box ? await varianceOfClip(page, box) : null;
  await page.screenshot({ path: `qa/motion/verify/cover-motion-${motionParam}.png` });
  out[`cover-${motionParam}`] = { info, variance, errors: errors.slice(0, 10) };
  await page.close();
}

/* 2. Deck navigation under rapid input + motion toggle */
{
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page, errors);
  await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 6; i += 1) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(2500);
  const state = await page.evaluate(() => {
    const deck = window.__OPENSCI_DECK__;
    return {
      index: deck?.index,
      hash: location.hash,
      transitioning: deck?.transitioning,
      stats: deck?.motion.stats(),
    };
  });
  // toggle motion off/on through the public API
  await page.evaluate(() => window.__OPENSCI_DECK__.setMotion(false));
  await page.waitForTimeout(300);
  const off = await page.evaluate(() => ({ enabled: window.__OPENSCI_DECK__.motion.enabled, stats: window.__OPENSCI_DECK__.motion.stats() }));
  await page.evaluate(() => window.__OPENSCI_DECK__.setMotion(true));
  await page.waitForTimeout(300);
  const on = await page.evaluate(() => ({ enabled: window.__OPENSCI_DECK__.motion.enabled, stats: window.__OPENSCI_DECK__.motion.stats() }));
  out.navigation = { state, off, on, errors: errors.slice(0, 20) };
  await page.close();
}

/* 3. Orchestrator double-loop repro (self-dispose inside update, then re-add in timer) */
{
  const page = await browser.newPage();
  await page.goto(`${BASE}/gallery.html`, { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { MotionOrchestrator } = await import('/engine/src/motion/orchestrator.ts');
    window.__rafCalls = 0;
    const orig = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      orig((t) => {
        window.__rafCalls += 1;
        cb(t);
      });
    const motion = new MotionOrchestrator({ enabled: true });
    let selfUpdates = 0;
    const selfHandle = { dispose: null };
    selfHandle.dispose = motion.add(
      'self',
      () => {
        selfUpdates += 1;
        if (selfUpdates === 3) {
          // dispose the only record from inside its own update
          motion.removeForTest?.() ?? selfHandle.dispose();
          setTimeout(() => {
            motion.add('after', () => {});
          }, 0);
        }
      },
      { layer: 'primary' },
    );
    await new Promise((r) => setTimeout(r, 1200));
    const calls = window.__rafCalls;
    motion.dispose();
    window.requestAnimationFrame = orig;
    return { rafCallsOver1200ms: calls, selfUpdates };
  });
  out.orchestratorDoubleLoop = result;
  await page.close();
}

/* 4. Duplicate-id handle invalidation */
{
  const page = await browser.newPage();
  await page.goto(`${BASE}/gallery.html`, { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async () => {
    const { MotionOrchestrator } = await import('/engine/src/motion/orchestrator.ts');
    const motion = new MotionOrchestrator({ enabled: true });
    let a = 0;
    let b = 0;
    const handleA = motion.add('same', () => { a += 1; });
    const handleB = motion.add('same', () => { b += 1; });
    await new Promise((r) => setTimeout(r, 300));
    handleA.dispose(); // old handle removes the shared id
    const aAtDispose = a;
    const bAtDispose = b;
    const statsAfter = motion.stats();
    await new Promise((r) => setTimeout(r, 300));
    const statsLater = motion.stats();
    motion.dispose();
    return { aAtDispose, bAtDispose, aAfter: a, bAfter: b, statsAfter, statsLater };
  });
  out.duplicateId = result;
  await page.close();
}

writeFileSync('qa/motion/verify/review-probe.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
