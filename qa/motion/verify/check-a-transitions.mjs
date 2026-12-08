import { BASE, launch, waitDeck, waitAnimating, deckState } from './helpers.mjs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const TARGETS = [
  { id: 'mission', index: 1, transition: 'curtain', marker: 'a-mission-curtain-mid.png' },
  { id: 'validation', index: 10, transition: 'dissolve', marker: 'a-validation-dissolve-mid.png' },
  { id: 'planning', index: 7, transition: 'lines', marker: 'a-planning-lines-mid.png' },
  { id: 'perception', index: 5, transition: 'wipe', marker: 'a-perception-wipe-mid.png' },
];

const { browser, page, errors } = await launch();
await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1600);
await waitAnimating(page);

const results = [];
for (const target of TARGETS) {
  const before = await deckState(page);
  const started = Date.now();
  await page.evaluate((hash) => {
    window.location.hash = hash;
  }, `#${target.id}`);
  let appeared = false;
  try {
    await page.waitForSelector('.motion-transition', { state: 'attached', timeout: 10000 });
    appeared = true;
  } catch {
    appeared = false;
  }
  const foundMs = Date.now() - started;
  const overlay = appeared
    ? await page.evaluate(() => {
        const el = document.querySelector('.motion-transition');
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return {
          className: el.className,
          ariaHidden: el.getAttribute('aria-hidden'),
          bars: el.querySelectorAll('.motion-transition__bar').length,
          seam: el.querySelectorAll('.motion-transition__seam').length,
          wipe: el.querySelectorAll('.motion-transition__wipe').length,
          edge: el.querySelectorAll('.motion-transition__edge').length,
          canvases: el.querySelectorAll('canvas').length,
          svgPaths: el.querySelectorAll('svg path').length,
          svg: el.querySelectorAll('svg').length,
          childCount: el.children.length,
          rect: { w: Math.round(rect.width), h: Math.round(rect.height) },
        };
      })
    : null;
  if (appeared) {
    await page.screenshot({ path: `${OUT}/${target.marker}` });
  }
  await waitAnimating(page, 20000);
  await page.waitForTimeout(250);
  const after = await deckState(page);
  const overlayAfter = await page.evaluate(() => document.querySelectorAll('.motion-transition').length);
  const title = await page.evaluate(() => {
    const layer = document.querySelector('.deck-layer.is-current');
    return layer?.querySelector('h1, h2, .slide-title, header')?.textContent?.trim().slice(0, 80) ?? null;
  });
  const signatureOk =
    target.transition === 'curtain'
      ? Boolean(overlay && overlay.bars === 2 && overlay.seam === 1)
      : target.transition === 'dissolve'
        ? Boolean(overlay && overlay.canvases >= 1)
        : target.transition === 'lines'
          ? Boolean(overlay && overlay.svgPaths >= 12)
          : Boolean(overlay && overlay.wipe === 1 && overlay.edge === 1);
  results.push({
    target: target.id,
    expectedTransition: target.transition,
    beforeIndex: before.index,
    foundMs,
    overlay,
    signatureOk,
    afterIndex: after.index,
    afterSlide: after.slide,
    afterCurrentLayer: after.currentLayerSlide,
    animating: after.animating,
    overlayAfter,
    title,
  });
  console.log('A step', JSON.stringify(results.at(-1)));
}

await page.screenshot({ path: `${OUT}/a-final-perception.png` });
console.log('A RESULT', JSON.stringify({ results, errors }, null, 2));
await browser.close();
