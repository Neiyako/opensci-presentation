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

async function gotoSlide(slide) {
  await page.evaluate(async (target) => {
    await window.__OPENSCI_DECK__?.goTo(target);
    // Reveal all fragments so [data-step] controls are no longer inert.
    window.__OPENSCI_DECK__?.finishSteps();
  }, slide);
  await page.waitForTimeout(500);
}

async function open(path, slide) {
  await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.deck[data-ready="true"]');
  if (slide) await gotoSlide(slide);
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

await gotoSlide('map');
await page.click('.ap-filter[data-type="method"]');
await page.fill('.ap-explorer__search', '记忆');
await page.waitForTimeout(300);
const nodeCount = await page.locator('.ap-xnode:not(.is-hidden)').count();
await page.screenshot({ path: 'qa/interaction/product-map-filtered.png' });

await gotoSlide('business');
await page.click('.ap-billing__btn:nth-of-type(2)');
await page.waitForTimeout(200);
const annualPrices = await page.locator('.ap-price__value').allTextContents();
await page.screenshot({ path: 'qa/interaction/product-business-annual.png' });

await gotoSlide('insight');
await page.click('.ap-node[data-id="counter"]');
await page.waitForTimeout(250);
const detailTitle = await page.locator('.ap-graph__detail-title').textContent();
await page.screenshot({ path: 'qa/interaction/product-insight-counter.png' });

await gotoSlide('flow');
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

await gotoSlide('hardware');
await page.click('.rb-hw__buttons .rb-btn--amber');
await page.waitForTimeout(600);
const explodeValue = await page.locator('.rb-range__value').textContent();
await page.screenshot({ path: 'qa/interaction/robotics-hardware-exploded.png' });

await gotoSlide('sensors');
await page.click('.rb-fov__toggles .rb-chip:nth-of-type(1)');
await page.waitForTimeout(200);
const sensorActive = await page.locator('.rb-fov__toggles .rb-chip:nth-of-type(1)').getAttribute('aria-pressed');
await page.screenshot({ path: 'qa/interaction/robotics-sensors-lidar-off.png' });

await gotoSlide('control');
const slider = page.locator('.rb-control__sliders .rb-range__input').first();
await slider.fill('5.2');
await page.waitForTimeout(400);
const overshoot = await page.locator('.rb-control__metric strong').first().textContent();
await page.screenshot({ path: 'qa/interaction/robotics-control-high-kp.png' });

// Journal: five-verdict switch on the QA slide.
await open('/examples/journal/', 'qa');
await page.click('.pf-verdict .pf-verdict__btn');
await page.waitForTimeout(250);
const journalVerdict = await page.locator('.pf-verdict-big').first().textContent();
const journalVerdictPressed = await page
  .locator('.pf-verdict .pf-verdict__btn')
  .first()
  .getAttribute('aria-pressed');
await page.screenshot({ path: 'qa/interaction/journal-verdict-pass.png' });

// Signals: sampling-rate slider switches the aliasing verdict.
await open('/examples/signals/', 'sampling');
await page.locator('.deck-layer.is-current .sx-slider').first().evaluate((el) => {
  el.value = '8';
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
await page.waitForTimeout(300);
const signalsState = await page.locator('.deck-layer.is-current .sx-state').textContent();
const signalsReadout = await page
  .locator('.deck-layer.is-current .sx-sampling__read')
  .first()
  .textContent();
await page.screenshot({ path: 'qa/interaction/signals-sampling-reconstruct.png' });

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
  journalVerdict,
  journalVerdictOk: journalVerdict === 'PASS' && journalVerdictPressed === 'true',
  signalsState,
  signalsReadout,
  signalsSamplingOk: signalsState === '可重建',
  errors,
}, null, 2));

await browser.close();
