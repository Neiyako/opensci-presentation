import { BASE, launch, waitDeck, waitAnimating } from './helpers.mjs';
import { writeFileSync } from 'node:fs';

const OUT = '/Users/apple/Desktop/opensci/qa/motion/verify';
const { browser, context, page, errors } = await launch();
const cdp = await context.newCDPSession(page);
await cdp.send('Performance.enable');
await cdp.send('HeapProfiler.enable');

async function heap() {
  await cdp.send('HeapProfiler.collectGarbage');
  await page.waitForTimeout(350);
  const { metrics } = await cdp.send('Performance.getMetrics');
  const map = Object.fromEntries(metrics.map((metric) => [metric.name, metric.value]));
  return {
    JSHeapUsedSize: map.JSHeapUsedSize,
    JSHeapTotalSize: map.JSHeapTotalSize,
    Nodes: map.Nodes,
    Documents: map.Documents,
    JSEventListeners: map.JSEventListeners,
  };
}

await page.goto(`${BASE}/examples/robotics/#cover`, { waitUntil: 'load' });
await waitDeck(page);
await page.waitForTimeout(1800);
await waitAnimating(page);
const baseline = await heap();
const total = await page.evaluate(() => window.__OPENSCI_DECK__?.total ?? 0);
const switches = [];
for (let k = 1; k <= 15; k += 1) {
  const target = k % total;
  const started = Date.now();
  await page.evaluate(async (index) => {
    await window.__OPENSCI_DECK__?.go(index, { user: true });
  }, target);
  await page.waitForTimeout(180);
  switches.push({ k, target, ms: Date.now() - started });
}
await page.waitForTimeout(600);
const after = await heap();
await page.waitForTimeout(1000);
const after2 = await heap();
const toMb = (bytes) => Math.round((bytes / (1024 * 1024)) * 1000) / 1000;
const result = {
  baselineMB: toMb(baseline.JSHeapUsedSize),
  afterMB: toMb(after.JSHeapUsedSize),
  afterSecondGCMB: toMb(after2.JSHeapUsedSize),
  growthMB: toMb(after.JSHeapUsedSize - baseline.JSHeapUsedSize),
  growthAfterSecondGCMB: toMb(after2.JSHeapUsedSize - baseline.JSHeapUsedSize),
  baseline,
  after,
  after2,
  switches,
  totalSlides: total,
  errors,
};
writeFileSync(`${OUT}/f-memory.json`, JSON.stringify(result, null, 2));
console.log('F RESULT', JSON.stringify(result, null, 2));
await browser.close();
