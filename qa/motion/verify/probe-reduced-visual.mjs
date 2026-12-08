import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport:{width:1440,height:900} });
await page.goto('http://127.0.0.1:5173/examples/robotics/#cover', { waitUntil:'networkidle' });
await page.waitForTimeout(1800);
const box = await page.evaluate(() => {
  const el = document.querySelector('.deck-layer.is-current .rb-cover__canvas');
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
});
await page.emulateMedia({ reducedMotion: 'reduce' });
await page.waitForTimeout(1000);
const shotA = (await page.screenshot({ clip: box })).toString('base64');
await page.waitForTimeout(900);
const shotB = (await page.screenshot({ clip: box })).toString('base64');
const diff = await page.evaluate(async ([a, b]) => {
  const load = async (data) => { const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0); return ctx.getImageData(0, 0, c.width, c.height).data; };
  const pa = await load(a); const pb = await load(b);
  let changed = 0; let total = 0;
  for (let i = 0; i < pa.length; i += 16) { total += 1; if (Math.abs(pa[i] - pb[i]) > 6 || Math.abs(pa[i+1] - pb[i+1]) > 6 || Math.abs(pa[i+2] - pb[i+2]) > 6) changed += 1; }
  return { changed, total, ratio: +(changed / total).toFixed(4) };
}, [shotA, shotB]);
const state = await page.evaluate(() => ({ reduced: window.__OPENSCI_DECK__.motion.reduced, stats: window.__OPENSCI_DECK__.motion.stats() }));
console.log(JSON.stringify({ state, diff }, null, 2));
await browser.close();
