import { BASE, launch, meanDiff } from './helpers.mjs';
import { writeFileSync } from 'node:fs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const { browser, page, errors } = await launch();

await page.goto(`${BASE}/gallery.html`, { waitUntil: 'load' });
await page.waitForSelector('.mg-card', { timeout: 30000 });
await page.waitForTimeout(800);

const count = await page.locator('.mg-card').count();
const measured = [];
for (let i = 0; i < count; i += 1) {
  const card = page.locator('.mg-card').nth(i);
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(120);
  let mounted = false;
  try {
    await page.waitForFunction(
      (idx) => {
        const node = document.querySelectorAll('.mg-card')[idx];
        const host = node?.querySelector('.mg-demo');
        return Boolean(host && host.querySelectorAll('*').length > 0);
      },
      i,
      { timeout: 8000 },
    );
    mounted = true;
  } catch {
    mounted = false;
  }
  await page.waitForTimeout(150);
  const info = await card.evaluate((node, isMounted) => {
    const host = node.querySelector('.mg-demo');
    const rect = host?.getBoundingClientRect();
    return {
      id: node.id,
      tag: node.querySelector('.mg-tag')?.textContent?.trim() ?? null,
      mounted: isMounted,
      hostChildren: host ? host.children.length : 0,
      canvases: host ? host.querySelectorAll('canvas').length : 0,
      svgs: host ? host.querySelectorAll('svg').length : 0,
      domElements: host ? host.querySelectorAll('*').length : 0,
      buttons: [...node.querySelectorAll('.mg-controls .mg-btn')].map((b) => b.dataset.act),
      params: node.querySelectorAll('.mg-params .mg-param').length,
      simLabels: node.querySelectorAll('.mg-stage__sim').length,
      status: node.querySelector('.mg-status')?.textContent?.trim() ?? null,
      hostSize: rect ? { w: Math.round(rect.width), h: Math.round(rect.height) } : null,
    };
  }, mounted);
  measured.push(info);
  if (i === 0 || i === 7 || i === count - 1) {
    await page.screenshot({ path: `${OUT}/e-gallery-card-${String(i + 1).padStart(2, '0')}.png` });
  }
}

// Pause / play behavior on the first card.
const first = page.locator('.mg-card').first();
await first.scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
const stage = first.locator('.mg-stage');
const pauseBtn = first.locator('[data-act="pause"]');
const playBtn = first.locator('[data-act="play"]');
await pauseBtn.click();
await page.waitForTimeout(350);
const pausedStatus = await first.locator('.mg-status').textContent();
await page.screenshot({ path: `${OUT}/e-first-paused.png` });
const pausedA = (await stage.screenshot()).toString('base64');
await page.waitForTimeout(900);
const pausedB = (await stage.screenshot()).toString('base64');
const pauseDiff = await meanDiff(page, pausedA, pausedB);
await playBtn.click();
await page.waitForTimeout(350);
const playingStatus = await first.locator('.mg-status').textContent();
await page.screenshot({ path: `${OUT}/e-first-playing.png` });
const playingA = (await stage.screenshot()).toString('base64');
await page.waitForTimeout(900);
const playingB = (await stage.screenshot()).toString('base64');
const playDiff = await meanDiff(page, playingA, playingB);

const simIds = measured.filter((m) => m.simLabels > 0).map((m) => m.id);
const summary = {
  cardCount: count,
  allMounted: measured.every((m) => m.mounted && m.domElements > 0),
  mountedWithoutVisual: measured.filter((m) => m.mounted && m.domElements === 0).map((m) => m.id),
  withCanvas: measured.filter((m) => m.canvases > 0).length,
  withSvg: measured.filter((m) => m.svgs > 0).length,
  withDomOnly: measured.filter((m) => m.canvases === 0 && m.svgs === 0 && m.domElements > 0).length,
  allButtons: measured.every((m) => ['play', 'pause', 'reset'].every((b) => m.buttons.includes(b))),
  badButtons: measured.filter((m) => !['play', 'pause', 'reset'].every((b) => m.buttons.includes(b))).map((m) => m.id),
  allHaveParam: measured.every((m) => m.params >= 1),
  paramCounts: Object.fromEntries(measured.map((m) => [m.id, m.params])),
  simLabelCount: simIds.length,
  simIds,
  pausedStatus: pausedStatus?.trim(),
  playingStatus: playingStatus?.trim(),
  pauseDiff,
  playDiff,
  measured,
};
writeFileSync(`${OUT}/e-result.json`, JSON.stringify({ summary, errors }, null, 2));
console.log('E SUMMARY', JSON.stringify({ summary, errors }, null, 2));
await browser.close();
