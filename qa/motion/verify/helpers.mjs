import { chromium } from '@playwright/test';

export const BASE = 'http://127.0.0.1:5173';

export async function launch(viewport = { width: 1440, height: 900 }, contextOptions = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport, ...contextOptions });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      const text = message.text();
      if (!/favicon/i.test(text)) errors.push(`console: ${text}`);
    }
  });
  return { browser, context, page, errors };
}

export async function waitDeck(page) {
  await page.waitForFunction(() => Boolean(window.__OPENSCI_DECK__), null, { timeout: 30000 });
}

export async function waitAnimating(page, timeout = 15000) {
  await page.waitForFunction(
    () => document.querySelector('.deck-canvas')?.getAttribute('data-animating') === 'false',
    null,
    { timeout },
  );
}

export async function deckState(page) {
  return page.evaluate(() => {
    const deck = window.__OPENSCI_DECK__;
    return {
      index: deck?.index,
      slide: document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
      animating: document.querySelector('.deck-canvas')?.getAttribute('data-animating'),
      currentLayerSlide: document.querySelector('.deck-layer.is-current')?.getAttribute('data-slide'),
      total: deck?.total,
      tier: deck?.motion?.tier,
      reduced: deck?.motion?.reduced,
      enabled: deck?.motion?.enabled,
      stats: deck?.motion?.stats?.() ?? null,
      ambientAll: document.querySelectorAll('.motion-ambient').length,
      ambientCurrent: document.querySelectorAll('.deck-layer.is-current .motion-ambient').length,
      layers: document.querySelectorAll('.deck-layer').length,
    };
  });
}

/** Mean absolute per-channel difference of two PNG base64 shots, 0..1. */
export async function meanDiff(page, aB64, bB64) {
  return page.evaluate(async ([a, b]) => {
    const load = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('image decode failed'));
        img.src = `data:image/png;base64,${src}`;
      });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = Math.min(ia.width, ib.width);
    const h = Math.min(ia.height, ib.height);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(ia, 0, 0, w, h);
    const da = ctx.getImageData(0, 0, w, h).data;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(ib, 0, 0, w, h);
    const db = ctx.getImageData(0, 0, w, h).data;
    let sum = 0;
    const pixels = w * h;
    for (let i = 0; i < da.length; i += 4) {
      sum += (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2])) / 3;
    }
    return sum / pixels / 255;
  }, [aB64, bB64]);
}

export async function diffOver(page, locator, gapMs) {
  const a = (await locator.screenshot()).toString('base64');
  await page.waitForTimeout(gapMs);
  const b = (await locator.screenshot()).toString('base64');
  return meanDiff(page, a, b);
}

export function summarize(name, data) {
  console.log(`### ${name}\n${JSON.stringify(data, null, 2)}`);
}
