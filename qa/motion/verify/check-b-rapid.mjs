import { BASE, launch, waitDeck, waitAnimating, deckState } from './helpers.mjs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const { browser, page, errors } = await launch();
await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1600);
await waitAnimating(page);

const start = Date.now();
for (let i = 0; i < 10; i += 1) {
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(90);
}
const pressDoneAt = Date.now() - start;
const samples = [];
while (Date.now() - start < 1650) {
  const s = await page.evaluate(() => ({
    index: window.__OPENSCI_DECK__?.index,
    slide: document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
    animating: document.querySelector('.deck-canvas')?.getAttribute('data-animating'),
  }));
  samples.push({ t: Date.now() - start, ...s });
  await page.waitForTimeout(100);
}
const at = await deckState(page);
const at1600 = { t: Date.now() - start, index: at.index, slide: at.slide, animating: at.animating };
await page.screenshot({ path: `${OUT}/b-rapid-1600ms.png` });
await waitAnimating(page, 20000);
await page.waitForTimeout(300);
const settled = await deckState(page);
await page.screenshot({ path: `${OUT}/b-rapid-settled.png` });

console.log(
  'B RESULT',
  JSON.stringify(
    { pressDoneAt, at1600, samples, settled: { index: settled.index, slide: settled.slide, animating: settled.animating }, errors },
    null,
    2,
  ),
);
await browser.close();
