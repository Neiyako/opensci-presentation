#!/usr/bin/env node
/**
 * Motion upgrade evidence — baseline / after screenshots for the robotics deck.
 *
 * Usage:
 *   node scripts/motion-baseline.mjs --tag before
 *   node scripts/motion-baseline.mjs --tag after
 *
 * Assumes a dev server is already running at BASE_URL (default 127.0.0.1:5173).
 * Writes qa/motion/<tag>/<viewport>/<slide>.png plus a manifest with FPS samples.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const argv = process.argv.slice(2);
const tagIndex = argv.indexOf('--tag');
const tag = tagIndex >= 0 ? argv[tagIndex + 1] : 'before';
const slideArg = argv.indexOf('--slides');
const requested = slideArg >= 0 ? argv[slideArg + 1].split(',') : null;

const SLIDES = [
  'cover',
  'architecture',
  'slam',
  'planning',
  'mission',
  'perception',
  'roadmap',
].filter((id) => !requested || requested.includes(id));

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'stage-1920x1080', width: 1920, height: 1080 },
  { name: 'mobile-390x844', width: 390, height: 844, isMobile: true },
];

const outDir = `qa/motion/${tag}`;
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const manifest = { tag, generatedAt: new Date().toISOString(), base: BASE, viewports: [] };

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    isMobile: Boolean(viewport.isMobile),
    hasTouch: Boolean(viewport.isMobile),
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) {
      errors.push(message.text());
    }
  });

  await page.goto(`${BASE}/examples/robotics/`, { waitUntil: 'networkidle', timeout: 45000 });
  await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30000 });
  await page.waitForTimeout(700);

  const available = await page.evaluate(() =>
    window.__OPENSCI_DECK__?.options.slides.map((slide) => slide.id) ?? [],
  );
  const record = { ...viewport, slides: [], errors };
  await mkdir(`${outDir}/${viewport.name}`, { recursive: true });

  for (const id of SLIDES) {
    if (!available.includes(id)) {
      record.slides.push({ id, skipped: true });
      continue;
    }
    await page.evaluate(async (target) => {
      await window.__OPENSCI_DECK__?.goTo(target);
    }, id);
    // Let entrance choreography, chart growth and scene settling play.
    await page.waitForTimeout(1400);
    const fps = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let frames = 0;
          const t0 = performance.now();
          const tick = (now) => {
            frames += 1;
            if (now - t0 >= 1000) resolve(Math.round((frames * 1000) / (now - t0)));
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );
    const canvases = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.deck-layer.is-current canvas')).map((canvas) => ({
        width: canvas.width,
        height: canvas.height,
        className: canvas.className,
      })),
    );
    await page.screenshot({ path: `${outDir}/${viewport.name}/${id}.png` });
    record.slides.push({ id, fps, canvases });
  }

  manifest.viewports.push(record);
  await context.close();
}

await writeFile(`${outDir}/manifest.json`, JSON.stringify(manifest, null, 2));
await browser.close();
console.log(`motion-baseline: wrote ${outDir} for ${SLIDES.length} slides x ${VIEWPORTS.length} viewports`);
