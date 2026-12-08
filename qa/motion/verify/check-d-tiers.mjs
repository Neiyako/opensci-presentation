import { BASE, launch, waitDeck, waitAnimating, deckState } from './helpers.mjs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';

async function run(query, name) {
  const { browser, page, errors } = await launch();
  await page.goto(`${BASE}/examples/robotics/${query}#cover`, { waitUntil: 'load' });
  await waitDeck(page);
  await page.waitForTimeout(1600);
  await waitAnimating(page);
  const state = await deckState(page);
  const dom = await page.evaluate(() => {
    const stage = document.querySelector('.deck-layer.is-current .rb-cover__stage');
    const fallback = document.querySelector('.deck-layer.is-current .rb-fallback');
    const rect = fallback?.getBoundingClientRect();
    return {
      stageClass: stage?.className ?? null,
      stageIsFallback: stage?.classList.contains('is-fallback') ?? null,
      fallbackCount: document.querySelectorAll('.deck-layer.is-current .rb-fallback').length,
      fallbackVisible: rect ? rect.width > 0 && rect.height > 0 : false,
      canvasesCurrent: document.querySelectorAll('.deck-layer.is-current canvas').length,
      ambientCurrent: document.querySelectorAll('.deck-layer.is-current .motion-ambient').length,
      ambientAnywhere: document.querySelectorAll('.motion-ambient').length,
    };
  });
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await browser.close();
  return { query, state, dom, errors };
}

const lite = await run('?motion=lite', 'd-lite-cover');
const balanced = await run('?motion=balanced', 'd-balanced-cover');
console.log('D RESULT', JSON.stringify({ lite, balanced }, null, 2));
