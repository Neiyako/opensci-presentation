import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.goto('http://127.0.0.1:5173/examples/robotics/#cover', { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);

const analyze = async () => {
  const box = await page.evaluate(() => {
    const el = document.querySelector('.deck-layer.is-current .rb-cover__canvas');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
  if (!box) return { present: false };
  const data = (await page.screenshot({ clip: box })).toString('base64');
  const lit = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let hit = 0;
    let total = 0;
    for (let i = 0; i < px.length; i += 16) {
      total += 1;
      if (px[i + 3] > 16 && px[i] + px[i + 1] + px[i + 2] > 90) hit += 1;
    }
    return { litRatio: +(hit / total).toFixed(4), size: [img.width, img.height] };
  }, data);
  const state = await page.evaluate(() => ({
    reduced: window.__OPENSCI_DECK__.motion.reduced,
    stats: window.__OPENSCI_DECK__.motion.stats(),
  }));
  return { present: true, ...lit, ...state };
};

const before = await analyze();
await page.setViewportSize({ width: 1100, height: 700 });
await page.waitForTimeout(700);
const afterResize = await analyze();
console.log(JSON.stringify({ before, afterResize, errors }, null, 2));
await browser.close();
