import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:5173';
const OUT = 'qa/motion/verify';

const DOC_TITLES = [
  'Ambient Particle Field',
  'Interactive Particle Field',
  'Flow Field',
  'Network Particles',
  'Morphing Particles',
  'Animated SVG Lines',
  'Flowing Curves',
  'Dynamic Grid',
  'Radar Scan',
  'Fluid Background',
  '3D Connection Network',
  'Kinetic Typography',
  'Scroll-driven Timeline',
  'Particle Dissolve Transition',
  '3D Camera Transition',
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const pageErrors = [];
const consoleErrors = [];
page.on('pageerror', (error) => pageErrors.push(String(error)));
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});

await page.goto(`${BASE}/gallery.html`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

const demosExport = await page.evaluate(async () => {
  const mod = await import('/src/gallery/demos/index.ts');
  return mod.DEMOS.map((demo) => ({
    id: demo.id,
    title: demo.title,
    tag: demo.tag,
    simulated: Boolean(demo.simulated),
  }));
});

const dom = await page.evaluate(() => {
  const cards = Array.from(document.querySelectorAll('.mg-card'));
  return {
    title: document.title,
    shell: Boolean(document.querySelector('.mg-shell')),
    count: cards.length,
    cards: cards.map((card) => {
      const titleNode = card.querySelector('.mg-card__title');
      return {
        id: card.id,
        title: titleNode?.firstChild?.textContent?.trim() ?? '',
        latin: titleNode?.querySelector('span')?.textContent?.trim() ?? '',
        tag: card.querySelector('.mg-tag')?.textContent?.trim() ?? '',
        simulated: Boolean(card.querySelector('.mg-stage__sim')),
        play: Boolean(card.querySelector('[data-act="play"]')),
        pause: Boolean(card.querySelector('[data-act="pause"]')),
        reset: Boolean(card.querySelector('[data-act="reset"]')),
        details: Boolean(card.querySelector('details.mg-details')),
        params: card.querySelectorAll('.mg-param').length,
      };
    }),
    lede: document.querySelector('.mg-lede')?.textContent?.trim() ?? '',
  };
});

// Scroll through the grid so every card gets observed, then report live statuses.
await page.evaluate(async () => {
  const step = Math.round(window.innerHeight * 0.8);
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  window.scrollTo(0, 0);
});
await page.waitForTimeout(1200);
const statuses = await page.evaluate(() =>
  Array.from(document.querySelectorAll('.mg-card')).map((card) => ({
    id: card.id,
    status: card.querySelector('.mg-status')?.textContent?.trim() ?? '',
    state: card.querySelector('.mg-status')?.dataset.state ?? '',
  })),
);

await page.screenshot({ path: `${OUT}/gallery-full.png`, fullPage: true });

const expectedIds = [
  'ambient-particles',
  'interactive-particles',
  'flow-field',
  'network-particles',
  'morphing-particles',
  'svg-lines',
  'flowing-curves',
  'dynamic-grid',
  'radar-scan',
  'fluid-background',
  'network-3d',
  'kinetic-type',
  'scroll-timeline',
  'particle-dissolve',
  'camera-transition',
];

const exportTitles = demosExport.map((demo) => demo.title);
const domTitles = dom.cards.map((card) => card.title);
const result = {
  url: `${BASE}/gallery.html`,
  pageErrors,
  consoleErrors,
  exportCount: demosExport.length,
  exportIds: demosExport.map((demo) => demo.id),
  exportTitles,
  exportSimulated: demosExport.filter((demo) => demo.simulated).map((demo) => demo.id),
  domCount: dom.count,
  domTitles,
  domIds: dom.cards.map((card) => card.id.replace(/^demo-/, '')),
  docTitlesMatchExport: JSON.stringify(exportTitles) === JSON.stringify(DOC_TITLES),
  docTitlesMatchDom: JSON.stringify(domTitles) === JSON.stringify(DOC_TITLES),
  idsMatchExpected: JSON.stringify(demosExport.map((demo) => demo.id)) === JSON.stringify(expectedIds),
  uniqueIds: new Set(demosExport.map((demo) => demo.id)).size,
  controls: {
    play: dom.cards.filter((card) => card.play).length,
    pause: dom.cards.filter((card) => card.pause).length,
    reset: dom.cards.filter((card) => card.reset).length,
    details: dom.cards.filter((card) => card.details).length,
    params: dom.cards.reduce((sum, card) => sum + card.params, 0),
  },
  simulatedCards: dom.cards.filter((card) => card.simulated).map((card) => card.id),
  liveAfterScroll: statuses.filter((item) => item.state === 'live').length,
  statuses,
  lede: dom.lede,
};
console.log(JSON.stringify(result, null, 2));
await browser.close();
