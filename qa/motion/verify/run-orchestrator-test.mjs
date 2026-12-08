import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
const errors = [];
page.on('pageerror', (error) => errors.push(String(error)));
await page.goto('http://127.0.0.1:5173/qa/motion/verify/orchestrator-test.html', { waitUntil: 'networkidle' });
await page.waitForFunction(() => Boolean(window.__RESULT__), { timeout: 10000 });
const result = await page.evaluate(() => window.__RESULT__);
console.log(JSON.stringify({ errors, ...result }, null, 2));
await browser.close();
