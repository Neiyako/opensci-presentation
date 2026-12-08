import { BASE, launch, waitDeck, waitAnimating, deckState, diffOver } from './helpers.mjs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const { browser, page, errors } = await launch(
  { width: 390, height: 844 },
  { isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
);
await page.goto(`${BASE}/examples/robotics/#slam`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1800);
await waitAnimating(page);
const state = await deckState(page);
const layout = await page.evaluate(() => {
  const de = document.documentElement;
  const body = document.body;
  const wide = [...document.querySelectorAll('body *')]
    .map((el) => {
      const rect = el.getBoundingClientRect();
      return { tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 60), left: Math.round(rect.left), right: Math.round(rect.right), w: Math.round(rect.width) };
    })
    .filter((item) => item.right > window.innerWidth + 1 && item.w > 8)
    .slice(0, 12);
  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    docScrollWidth: de.scrollWidth,
    bodyScrollWidth: body.scrollWidth,
    docOverflowX: de.scrollWidth - window.innerWidth,
    bodyOverflowX: body.scrollWidth - window.innerWidth,
    wideElements: wide,
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    userAgent: navigator.userAgent,
  };
});
const diff = await diffOver(page, page.locator('.deck-canvas'), 600);
const extra = await page.evaluate(() => {
  const layer = document.querySelector('.deck-layer.is-current');
  return {
    canvasCount: layer?.querySelectorAll('canvas').length ?? 0,
    ambient: layer?.querySelectorAll('.motion-ambient').length ?? 0,
    heading: layer?.querySelector('h1, h2')?.textContent?.trim().slice(0, 80) ?? null,
  };
});
await page.screenshot({ path: `${OUT}/g-mobile-slam.png`, fullPage: false });
console.log(
  'G RESULT',
  JSON.stringify(
    {
      viewport: { width: 390, height: 844 },
      tier: state.tier,
      reduced: state.reduced,
      index: state.index,
      slide: state.slide,
      stats: state.stats,
      ambientCurrent: state.ambientCurrent,
      frameDiff600ms: diff,
      layout,
      extra,
      errors,
    },
    null,
    2,
  ),
);
await browser.close();
