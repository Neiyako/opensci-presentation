#!/usr/bin/env node
/**
 * Renders the 1200×630 social card from scripts/og/template.html through the
 * real landing fonts and screenshots, then writes the canonical asset to
 * public/og/ and a README copy to assets/brand/.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const PORT = Number(process.env.OG_PORT || 5173);
const BASE = process.env.OG_BASE || `http://127.0.0.1:${PORT}`;
const TEMPLATE = `${BASE}/scripts/og/template.html`;

async function reachable(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitFor(url, timeoutMs = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await reachable(url)) return true;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return false;
}

let server = null;
if (!(await reachable(BASE))) {
  console.log(`OG: starting Vite at ${BASE}`);
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    stdio: 'ignore',
    env: process.env,
  });
  if (!(await waitFor(BASE))) {
    server.kill();
    console.error('OG: Vite did not start within 40s');
    process.exit(2);
  }
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await page.goto(TEMPLATE, { waitUntil: 'networkidle', timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await page.evaluate(async () => {
  await Promise.all(
    Array.from(document.images)
      .filter((image) => !image.complete)
      .map(
        (image) =>
          new Promise((resolve) => {
            image.addEventListener('load', resolve, { once: true });
            image.addEventListener('error', resolve, { once: true });
          }),
      ),
  );
});
await page.waitForTimeout(350);

await mkdir('public/og', { recursive: true });
await mkdir('assets/brand', { recursive: true });
await page.screenshot({ path: 'public/og/opensci-og.png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
await copyFile('public/og/opensci-og.png', 'assets/brand/opensci-og.png');

await browser.close();
if (server) server.kill('SIGTERM');
if (!existsSync('public/og/opensci-og.png')) process.exit(1);
console.log('OG: wrote public/og/opensci-og.png (1200×630) and assets/brand/opensci-og.png');
