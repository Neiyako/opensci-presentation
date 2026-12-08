import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const BASE = 'http://127.0.0.1:5173';
const out = {};
const browser = await chromium.launch();

/* A. clean harness for orchestrator rAF loop counting (deck with motion=off => its own loop stopped) */
{
  const page = await browser.newPage();
  await page.goto(`${BASE}/examples/robotics/?motion=off#cover`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const result = await page.evaluate(async () => {
    const { MotionOrchestrator } = await import('/engine/src/motion/orchestrator.ts');
    const raf = window.requestAnimationFrame.bind(window);
    let calls = 0;
    window.requestAnimationFrame = (cb) =>
      raf((t) => {
        calls += 1;
        cb(t);
      });
    const measure = async (fn) => {
      calls = 0;
      await fn();
      const start = calls;
      await new Promise((r) => setTimeout(r, 1000));
      return calls - start;
    };
    // control: one plain ticker
    const m1 = new MotionOrchestrator({ enabled: true });
    let updates1 = 0;
    m1.add('a', () => { updates1 += 1; });
    const controlRaf = await measure(() => new Promise((r) => setTimeout(r, 50)));
    const controlUpdates = updates1;
    m1.dispose();
    await new Promise((r) => setTimeout(r, 100));

    // repro: self-dispose inside own update, re-add before the stale frame fires
    const m2 = new MotionOrchestrator({ enabled: true });
    let selfUpdates = 0;
    let afterUpdates = 0;
    const handle = m2.add('self', () => {
      selfUpdates += 1;
      if (selfUpdates === 3) {
        handle.dispose(); // last record -> orchestrator.stop() mid-loop
        setTimeout(() => m2.add('after', () => { afterUpdates += 1; }), 0);
      }
    });
    const reproRaf = await measure(() => new Promise((r) => setTimeout(r, 50)));
    const reproSelf = selfUpdates;
    const reproAfter = afterUpdates;
    m2.dispose();
    window.requestAnimationFrame = raf;
    return { controlRaf, controlUpdates, reproRaf, reproSelf, reproAfter };
  });
  out.loopHarness = result;
  await page.close();
}

/* B. gallery param sweep + tier switch + play/pause/reset */
{
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  await page.goto(`${BASE}/gallery.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const cardCount = await page.evaluate(() => document.querySelectorAll('.mg-card').length);
  // play all cards
  await page.evaluate(() => {
    for (const btn of document.querySelectorAll('.mg-card [data-act="play"]')) btn.click();
  });
  await page.waitForTimeout(800);
  // wiggle every range input, select and button param
  await page.evaluate(() => {
    for (const input of document.querySelectorAll('.mg-params input[type="range"]')) {
      const min = Number(input.min);
      const max = Number(input.max);
      for (const v of [min, max, (min + max) / 2]) {
        input.value = String(v);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    for (const select of document.querySelectorAll('.mg-params select')) {
      const options = Array.from(select.options);
      for (const opt of options) {
        select.value = opt.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    for (const card of document.querySelectorAll('.mg-card')) {
      const groups = card.querySelectorAll('.mg-params span > span');
      // click every param button
      for (const btn of card.querySelectorAll('.mg-params button')) btn.click();
    }
  });
  await page.waitForTimeout(1200);
  const afterParams = errors.slice();
  // tier switch to lite then back to high
  await page.selectOption('.mg-toolbar select', 'lite');
  await page.waitForTimeout(700);
  await page.selectOption('.mg-toolbar select', 'high');
  await page.waitForTimeout(700);
  // pause / reset / play all
  await page.evaluate(() => {
    for (const btn of document.querySelectorAll('.mg-card [data-act="pause"]')) btn.click();
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    for (const btn of document.querySelectorAll('.mg-card [data-act="reset"]')) btn.click();
  });
  await page.waitForTimeout(500);
  const stats = await page.evaluate(() => {
    const chips = Array.from(document.querySelectorAll('.mg-chip')).map((c) => c.textContent);
    return { chips, cards: document.querySelectorAll('.mg-card').length };
  });
  out.gallery = { cardCount, afterParams: afterParams.slice(0, 20), errors: errors.slice(0, 30), stats };
  await page.close();
}

/* C. deck motion OFF -> tutorial: 3D slides blank (pixel check on perception + cover) */
{
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${BASE}/examples/robotics/?motion=off#cover`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const shot = await page.screenshot({ path: 'qa/motion/verify/cover-off-full.png' });
  const stageBox = await page.evaluate(() => {
    const el = document.querySelector('.deck-layer.is-current .rb-cover__canvas');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  out.coverOff = { stageBox, errors };
  await page.close();
}

writeFileSync('qa/motion/verify/review-probe2.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
await browser.close();
