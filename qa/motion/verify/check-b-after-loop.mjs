import { BASE, launch, waitDeck, waitAnimating } from './helpers.mjs';

const { browser, page, errors } = await launch();
await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1600);
await waitAnimating(page);

const state = () =>
  page.evaluate(() => ({
    index: window.__OPENSCI_DECK__?.index,
    slide: document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
    animating: document.querySelector('.deck-canvas')?.getAttribute('data-animating'),
    currentLayer: document.querySelector('.deck-layer.is-current')?.getAttribute('data-slide'),
  }));

const start = Date.now();
for (let i = 0; i < 10; i += 1) {
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(90);
}
const burstMs = Date.now() - start;
const atBurstEnd = await state();
await page.waitForTimeout(1600);
const atCheck = await state();
const checkAtMs = Date.now() - start;
await page.screenshot({ path: '/Users/apple/Desktop/opensci/qa/motion/verify/b-after-loop-1600ms.png' });
console.log('B AFTER LOOP', JSON.stringify({ burstMs, atBurstEnd, checkAtMs, atCheck, errors }, null, 2));
await browser.close();
