import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://127.0.0.1:5173/examples/robotics/?motion=off#architecture', {
  waitUntil: 'networkidle',
});
await page.waitForTimeout(1500);

const snap = () =>
  page.evaluate(() => {
    const deck = window.__OPENSCI_DECK__;
    return { id: deck.current?.id, index: deck.index, step: deck.step, steps: deck.steps };
  });

const before = await snap();
const nav = page.evaluate(async () => {
  const deck = window.__OPENSCI_DECK__;
  const stepping = deck.jumpStep(3);
  await new Promise((r) => setTimeout(r, 120));
  await deck.goTo('perception');
  await stepping.catch(() => undefined);
  await new Promise((r) => setTimeout(r, 2000));
  return { id: deck.current?.id, index: deck.index, step: deck.step, steps: deck.steps };
});
await page.waitForTimeout(300);
const after = await nav;
await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(1400);
const afterBack = await snap();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(1400);
const afterForward = await snap();

console.log(JSON.stringify({ before, after, afterBack, afterForward, errors: errors.slice(0, 10) }, null, 2));
await browser.close();
