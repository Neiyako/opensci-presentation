import { BASE, launch, waitDeck, deckState } from './helpers.mjs';

const { browser, page, errors } = await launch();
await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(2200);
const deck = await deckState(page);
const detail = await page.evaluate(() => ({
  status: window.__OPENSCI_DECK__?.status?.() ?? null,
  slideIds: window.__OPENSCI_DECK__?.options?.slides?.map((s) => ({ id: s.id, transition: s.transition })) ?? [],
  canvasRect: (() => {
    const r = document.querySelector('.deck-canvas')?.getBoundingClientRect();
    return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
  })(),
  coverFallback: document.querySelector('.deck-layer.is-current .rb-cover__stage')?.className ?? null,
  canvases: document.querySelectorAll('.deck-layer.is-current canvas').length,
  staticPause: document.querySelector('.deck-canvas')?.getAttribute('data-animating'),
}));
console.log('DECK', JSON.stringify({ deck, detail, errors }, null, 2));

// gallery probe
const g = await launch();
await g.page.goto(`${BASE}/gallery.html`, { waitUntil: 'load' });
await g.page.waitForSelector('.mg-card', { timeout: 30000 });
await g.page.waitForTimeout(1200);
const gallery = await g.page.evaluate(() => {
  const cards = [...document.querySelectorAll('.mg-card')];
  return cards.map((card) => {
    const host = card.querySelector('.mg-demo');
    const buttons = [...card.querySelectorAll('.mg-controls .mg-btn')].map((b) => b.dataset.act);
    const params = card.querySelectorAll('.mg-params .mg-param').length;
    const sim = card.querySelectorAll('.mg-stage__sim').length;
    const stage = card.querySelector('.mg-stage');
    const status = card.querySelector('.mg-status')?.textContent;
    return {
      id: card.id,
      tag: card.querySelector('.mg-tag')?.textContent,
      hostChildren: host ? host.children.length : 0,
      descendants: host ? host.querySelectorAll('*').length : 0,
      canvas: host ? host.querySelectorAll('canvas').length : 0,
      svg: host ? host.querySelectorAll('svg').length : 0,
      buttons,
      params,
      simulatedLabel: sim,
      status,
      stageRect: stage ? { w: Math.round(stage.getBoundingClientRect().width), h: Math.round(stage.getBoundingClientRect().height) } : null,
    };
  });
});
const chips = await g.page.evaluate(() => [...document.querySelectorAll('.mg-chip')].map((c) => c.textContent));
console.log('GALLERY', JSON.stringify({ count: gallery.length, chips, gallery, errors: g.errors }, null, 2));
await browser.close();
await g.browser.close();
