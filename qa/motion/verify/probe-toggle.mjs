import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:5173/examples/robotics/#cover', { waitUntil: 'networkidle' });
await page.evaluate(() => localStorage.setItem('opensci:motion-enabled', 'off'));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
const state = await page.evaluate(() => {
  const deck = window.__OPENSCI_DECK__;
  const btn = document.querySelector('.deck-motion-toggle');
  return {
    motionEnabled: deck?.motionEnabled,
    rootMotion: deck?.root?.dataset?.motion ?? document.querySelector('.deck')?.dataset?.motion,
    btnText: btn?.textContent,
    btnAriaPressed: btn?.getAttribute('aria-pressed'),
    btnAriaLabel: btn?.getAttribute('aria-label'),
    stats: deck?.motion.stats(),
  };
});
console.log(JSON.stringify(state, null, 2));
await page.evaluate(() => localStorage.removeItem('opensci:motion-enabled'));
await browser.close();
