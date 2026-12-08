import { BASE, launch, waitDeck, waitAnimating, deckState } from './helpers.mjs';

const { browser, page, errors } = await launch();
await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1600);
await waitAnimating(page);

// Precise in-page cadence: real KeyboardEvent objects dispatched to body at 90ms.
const precise = await page.evaluate(async () => {
  const state = () => ({
    index: window.__OPENSCI_DECK__?.index,
    slide: document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
    animating: document.querySelector('.deck-canvas')?.getAttribute('data-animating'),
    currentLayer: document.querySelector('.deck-layer.is-current')?.getAttribute('data-slide'),
  });
  const t0 = performance.now();
  const fire = () =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  for (let i = 0; i < 10; i += 1) {
    fire();
    await new Promise((r) => setTimeout(r, 90));
  }
  const pressEndMs = performance.now() - t0;
  await new Promise((r) => setTimeout(r, Math.max(0, 1600 - (performance.now() - t0))));
  const at1600 = { tMs: performance.now() - t0, ...state() };
  const samples = [];
  const settleStart = performance.now();
  while (performance.now() - settleStart < 12000) {
    const s = state();
    if (s.animating === 'false') {
      samples.push({ tMs: performance.now() - t0, ...s });
      break;
    }
    await new Promise((r) => setTimeout(r, 60));
  }
  return { pressEndMs, at1600, settled: samples.at(-1) ?? null };
});

console.log('B2 RESULT', JSON.stringify({ precise, errors }, null, 2));
await browser.close();
