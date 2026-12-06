import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
await mkdir('qa/interaction', { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  reducedMotion: 'reduce',
});
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});

async function open(path, slide) {
  await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.deck[data-ready="true"]');
  if (slide) {
    await page.evaluate(async (target) => window.__OPENSCI_DECK__?.goTo(target), slide);
    await page.waitForTimeout(500);
  }
}

// Product: modes, map filters, pricing, graph node, flow steps.
await open('/examples/product/', 'product');
await page.click('.ap-mode:nth-of-type(2)');
await page.waitForTimeout(300);
const mapVisible = await page.isVisible('.ap-preview--map.is-visible');
await page.screenshot({ path: 'qa/interaction/product-map.png' });
await page.click('.ap-mode:nth-of-type(3)');
await page.waitForTimeout(300);
const composeVisible = await page.isVisible('.ap-preview--compose.is-visible');
await page.screenshot({ path: 'qa/interaction/product-compose.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('map'));
await page.waitForTimeout(500);
await page.click('.ap-filter[data-type="method"]');
await page.fill('.ap-explorer__search', '记忆');
await page.waitForTimeout(300);
const nodeCount = await page.locator('.ap-xnode:not(.is-hidden)').count();
await page.screenshot({ path: 'qa/interaction/product-map-filtered.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('business'));
await page.waitForTimeout(400);
await page.click('.ap-billing__btn:nth-of-type(2)');
await page.waitForTimeout(200);
const annualPrices = await page.locator('.ap-price__value').allTextContents();
await page.screenshot({ path: 'qa/interaction/product-business-annual.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('insight'));
await page.waitForTimeout(400);
await page.click('.ap-node[data-id="counter"]');
await page.waitForTimeout(250);
const detailTitle = await page.locator('.ap-graph__detail-title').textContent();
await page.screenshot({ path: 'qa/interaction/product-insight-counter.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('flow'));
await page.waitForTimeout(300);
await page.click('.ap-step:nth-of-type(3)');
await page.waitForTimeout(300);
const flowStep = await page.locator('.ap-flow__stage').getAttribute('data-step');
await page.screenshot({ path: 'qa/interaction/product-flow-compose.png' });

// Robotics: architecture, hardware, sensors, control.
await open('/examples/robotics/', 'architecture');
await page.click('.rb-node[data-id="safety"]');
await page.waitForTimeout(250);
const archTitle = await page.locator('.rb-detail__title').textContent();
await page.screenshot({ path: 'qa/interaction/robotics-architecture-safety.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('hardware'));
await page.waitForTimeout(700);
await page.click('.rb-hw__buttons .rb-btn--amber');
await page.waitForTimeout(600);
const explodeValue = await page.locator('.rb-range__value').textContent();
await page.screenshot({ path: 'qa/interaction/robotics-hardware-exploded.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('sensors'));
await page.waitForTimeout(400);
await page.click('.rb-fov__toggles .rb-chip:nth-of-type(1)');
await page.waitForTimeout(200);
const sensorActive = await page.locator('.rb-fov__toggles .rb-chip:nth-of-type(1)').getAttribute('aria-pressed');
await page.screenshot({ path: 'qa/interaction/robotics-sensors-lidar-off.png' });

await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('control'));
await page.waitForTimeout(600);
const slider = page.locator('.rb-control__sliders .rb-range__input').first();
await slider.fill('5.2');
await page.waitForTimeout(400);
const overshoot = await page.locator('.rb-control__metric strong').first().textContent();
await page.screenshot({ path: 'qa/interaction/robotics-control-high-kp.png' });

console.log(JSON.stringify({
  mapVisible,
  composeVisible,
  nodeCount,
  annualPrices,
  detailTitle,
  flowStep,
  archTitle,
  explodeValue,
  sensorActive,
  overshoot,
  errors,
}, null, 2));

await browser.close();
