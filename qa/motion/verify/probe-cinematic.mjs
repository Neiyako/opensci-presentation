import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors=[]; page.on('pageerror',e=>errors.push('pageerror '+String(e)));
page.on('console',m=>{ if(m.type()==='error') errors.push('console '+m.text()); });
await page.goto('http://127.0.0.1:5173/examples/robotics/#cover', { waitUntil:'networkidle' });
await page.waitForTimeout(1500);
// go to mission directly (curtain) then hammer forward during the transition
await page.keyboard.press('End'); await page.waitForTimeout(1200);
await page.keyboard.press('Home'); await page.waitForTimeout(1200);
const goMission = page.evaluate(async () => { await window.__OPENSCI_DECK__.goTo('mission'); });
await page.waitForTimeout(120);
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('ArrowRight');
await goMission;
await page.waitForTimeout(2600);
const state = await page.evaluate(() => ({
  index: window.__OPENSCI_DECK__.index,
  hash: location.hash,
  animating: document.querySelector('.deck-canvas').dataset.animating,
  overlays: document.querySelectorAll('.motion-transition').length,
  layers: document.querySelectorAll('.deck-layer').length,
  stats: window.__OPENSCI_DECK__.motion.stats(),
}));
console.log(JSON.stringify({state, errors}, null, 2));
await browser.close();
