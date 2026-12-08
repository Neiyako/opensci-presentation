import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
await page.goto('http://127.0.0.1:5173/examples/robotics/?motion=off#planning', { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
const before = await page.evaluate(() => ({
  progressText: document.querySelector('.rb-plan__pct')?.textContent,
  playText: document.querySelector('.rb-plan__controls button, .rb-btn')?.textContent,
  inkPixels: null,
}));
// click the play/pause button if present and see if progress changes
const clicked = await page.evaluate(() => {
  const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent === '暂停' || b.textContent === '播放');
  const text = btn?.textContent ?? null;
  btn?.click();
  return { text };
});
await page.waitForTimeout(1500);
const after = await page.evaluate(() => ({
  progressText: document.querySelector('.rb-plan__pct')?.textContent,
  mapRect: (() => { const el = document.querySelector('.rb-plan__map'); if (!el) return null; const r = el.getBoundingClientRect(); return { x:r.x,y:r.y,width:r.width,height:r.height }; })(),
}));
await page.screenshot({ path: 'qa/motion/verify/planning-motion-off.png' });
console.log(JSON.stringify({ before, clicked, after, errors }, null, 2));
await browser.close();
