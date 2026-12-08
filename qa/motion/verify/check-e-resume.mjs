import { BASE, launch, meanDiff } from './helpers.mjs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const { browser, page, errors } = await launch();
await page.goto(`${BASE}/gallery.html`, { waitUntil: 'load' });
await page.waitForSelector('.mg-card', { timeout: 30000 });
const first = page.locator('.mg-card').first();
await first.scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
const stage = first.locator('.mg-stage');
const shot = async () => (await stage.screenshot()).toString('base64');
const diffPair = async (gap) => {
  const a = await shot();
  await page.waitForTimeout(gap);
  const b = await shot();
  return meanDiff(page, a, b);
};

await first.locator('[data-act="pause"]').click();
await page.waitForTimeout(400);
const pausedStatus = (await first.locator('.mg-status').textContent())?.trim();
const paused = { d600: await diffPair(600), d900: await diffPair(900), d1200: await diffPair(1200) };
await page.screenshot({ path: `${OUT}/e-resume-paused.png` });

await first.locator('[data-act="play"]').click();
await page.waitForTimeout(400);
const playingStatus = (await first.locator('.mg-status').textContent())?.trim();
const playing = { d600: await diffPair(600), d900: await diffPair(900), d1200: await diffPair(1200) };
await page.screenshot({ path: `${OUT}/e-resume-playing.png` });

console.log('E RESUME', JSON.stringify({ pausedStatus, playingStatus, paused, playing, errors }, null, 2));
await browser.close();
