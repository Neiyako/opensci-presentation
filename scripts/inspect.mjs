import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const url = process.argv[2] || 'http://127.0.0.1:5173/examples/scientific/';
const out = process.argv[3] || 'qa/inspect.png';
await mkdir('qa', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1600, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
const logs = [];
page.on('console', (message) => {
  if (message.type() === 'error') logs.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => logs.push(`pageerror: ${error.message}`));

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForSelector('.deck[data-ready="true"]', { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1600);
await page.screenshot({ path: out, fullPage: false });

const info = await page.evaluate(() => {
  const deck = document.querySelector('.deck');
  const canvas = document.querySelector('.deck-canvas');
  const slide = document.querySelector('.deck-layer.is-current .slide');
  const box = canvas?.getBoundingClientRect();
  return {
    title: document.title,
    ready: deck?.getAttribute('data-ready'),
    slide: canvas?.getAttribute('data-slide'),
    canvas: box
      ? { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) }
      : null,
    overflow: slide
      ? {
          sw: slide.scrollWidth,
          cw: slide.clientWidth,
          sh: slide.scrollHeight,
          ch: slide.clientHeight,
        }
      : null,
    fonts: document.fonts.status,
    text: document.body.innerText.slice(0, 500),
  };
});

console.log(JSON.stringify({ logs, info }, null, 2));
await browser.close();
