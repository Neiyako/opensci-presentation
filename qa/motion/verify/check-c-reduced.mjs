import { BASE, launch, waitDeck, deckState, diffOver } from './helpers.mjs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const { browser, page, errors } = await launch({ width: 1440, height: 900 }, { reducedMotion: 'reduce' });
await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1500);
const media = await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const state = await deckState(page);
const extra = await page.evaluate(() => ({
  ambientAnywhere: document.querySelectorAll('.motion-ambient').length,
  ambientCurrent: document.querySelectorAll('.deck-layer.is-current .motion-ambient').length,
  canvasesCurrent: document.querySelectorAll('.deck-layer.is-current canvas').length,
  coverFallback: document.querySelector('.deck-layer.is-current .rb-cover__stage')?.classList.contains('is-fallback') ?? null,
  cssAnimations: document.getAnimations().map((a) => a.animationName ?? a.transitionProperty ?? a.constructor.name).slice(0, 20),
}));
const diff = await diffOver(page, page.locator('.deck-canvas'), 800);
await page.screenshot({ path: `${OUT}/c-reduced-cover.png` });
console.log(
  'C RESULT',
  JSON.stringify(
    {
      mediaReduce: media,
      reduced: state.reduced,
      tier: state.tier,
      ambientAll: state.ambientAll,
      ambientCurrent: state.ambientCurrent,
      stats: state.stats,
      frameDiff800ms: diff,
      extra,
      errors,
    },
    null,
    2,
  ),
);
await browser.close();
