import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const requested = process.argv[2] || 'all';
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const decks = [
  { id: 'scientific', path: '/examples/scientific/', expectedMin: 10 },
  { id: 'robotics', path: '/examples/robotics/', expectedMin: 10 },
  { id: 'east-climate', path: '/examples/east-climate/', expectedMin: 10 },
  { id: 'product', path: '/examples/product/', expectedMin: 9 },
  { id: 'journal', path: '/examples/journal/', expectedMin: 8 },
  { id: 'signals', path: '/examples/signals/', expectedMin: 8 },
].filter((deck) => requested === 'all' || requested === deck.id);

await mkdir('qa/screenshots', { recursive: true });
await mkdir('qa/contact', { recursive: true });

const browser = await chromium.launch();
const report = { generatedAt: new Date().toISOString(), base, decks: [] };

for (const deck of decks) {
  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const failedRequests = [];
  let current = 'boot';

  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (text.includes('favicon')) return;
    consoleErrors.push({ slide: current, text });
  });
  page.on('pageerror', (error) => {
    consoleErrors.push({ slide: current, text: `PAGEERROR ${error.message}` });
  });
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText || '';
    if (reason.includes('ERR_ABORTED') && request.url().includes('/node_modules/.vite/deps/')) return;
    failedRequests.push({ slide: current, url: request.url(), reason });
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && !response.url().includes('favicon')) {
      failedRequests.push({ slide: current, url: response.url(), reason: `HTTP ${response.status()}` });
    }
  });

  const url = `${base}${deck.path}`;
  const deckResult = {
    id: deck.id,
    url,
    slides: [],
    consoleErrors,
    failedRequests,
    checks: {},
  };

  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30000 });
    await page.waitForTimeout(800);

    const slides = await page.evaluate(() =>
      window.__OPENSCI_DECK__?.options.slides.map((slide) => ({
        id: slide.id,
        title: slide.title,
      })) ?? [],
    );
    deckResult.slideCount = slides.length;
    if (slides.length < deck.expectedMin) {
      deckResult.checks.tooFewSlides = `expected >= ${deck.expectedMin}, got ${slides.length}`;
    }

    for (let index = 0; index < slides.length; index += 1) {
      const slide = slides[index];
      current = slide.id;
      await page.evaluate(async (target) => {
        await window.__OPENSCI_DECK__?.go(target);
      }, index);
      await page.waitForFunction(
        (id) => document.querySelector('.deck-canvas')?.getAttribute('data-slide') === id,
        slide.id,
        { timeout: 15000 },
      );
      await page.waitForFunction(
        () => document.querySelector('.deck-canvas')?.getAttribute('data-animating') === 'false',
        undefined,
        { timeout: 15000 },
      );
      await page.waitForTimeout(450);

      const diagnostics = await page.evaluate(() => {
        const canvas = document.querySelector('.deck-canvas');
        const layer = document.querySelector('.deck-layer.is-current');
        const slideEl = layer?.querySelector('.slide');
        if (!canvas || !slideEl) return { error: 'missing current slide' };
        const canvasRect = canvas.getBoundingClientRect();
        const slideRect = slideEl.getBoundingClientRect();

        const outside = [];
        const clipped = [];
        const candidates = slideEl.querySelectorAll(
          'h1,h2,h3,h4,p,li,figure,img,canvas,button,table,pre,div.sci-panel,div.sci-sim',
        );
        for (const el of candidates) {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          if (el.closest('[data-bleed="decorative"]')) continue;
          if (rect.width < 2 || rect.height < 2) continue;
          if (
            rect.left < slideRect.left - 2 ||
            rect.right > slideRect.right + 2 ||
            rect.top < slideRect.top - 2 ||
            rect.bottom > slideRect.bottom + 2
          ) {
            outside.push({
              tag: el.tagName.toLowerCase(),
              cls: el.className?.toString().slice(0, 80),
              text: (el.textContent || '').trim().slice(0, 50),
              rect: [Math.round(rect.left), Math.round(rect.top), Math.round(rect.width), Math.round(rect.height)],
            });
          }
          if (
            style.overflow === 'hidden' &&
            (el.scrollHeight > el.clientHeight + 3 || el.scrollWidth > el.clientWidth + 3) &&
            (el.textContent || '').trim().length > 0
          ) {
            clipped.push({
              tag: el.tagName.toLowerCase(),
              cls: el.className?.toString().slice(0, 80),
              scroll: [el.scrollWidth, el.scrollHeight],
              client: [el.clientWidth, el.clientHeight],
            });
          }
        }

        return {
          slideId: canvas.getAttribute('data-slide'),
          canvas: { w: Math.round(canvasRect.width), h: Math.round(canvasRect.height) },
          overflow: {
            sw: slideEl.scrollWidth,
            cw: slideEl.clientWidth,
            sh: slideEl.scrollHeight,
            ch: slideEl.clientHeight,
          },
          outside: outside.slice(0, 12),
          outsideCount: outside.length,
          clipped: clipped.slice(0, 8),
          clippedCount: clipped.length,
          charts: slideEl.querySelectorAll('canvas').length,
          buttons: slideEl.querySelectorAll('button').length,
          fonts: document.fonts.status,
          textChars: (slideEl.textContent || '').trim().length,
        };
      });

      const file = join('qa/screenshots', deck.id, `${String(index + 1).padStart(2, '0')}-${slide.id}.png`);
      await mkdir(join('qa/screenshots', deck.id), { recursive: true });
      await page.screenshot({ path: file, animations: 'disabled' });
      deckResult.slides.push({ index, ...slide, file, diagnostics });
      console.log(`${deck.id} ${String(index + 1).padStart(2, '0')}/${slides.length} ${slide.id}`);
    }

    // Deck-level interactions
    current = 'interaction';
    const interaction = {};
    await page.evaluate(async () => window.__OPENSCI_DECK__?.go(0));
    await page.waitForTimeout(200);
    // Shift skips fragments on decks whose cover declares [data-step] content.
    await page.keyboard.press('Shift+ArrowRight');
    await page.waitForTimeout(700);
    interaction.keyboardNext = await page.evaluate(
      () => document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
    );
    await page.keyboard.press('End');
    await page.waitForTimeout(700);
    interaction.keyboardEnd = await page.evaluate(
      () => document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
    );
    await page.keyboard.press('g');
    await page.waitForTimeout(500);
    interaction.overviewOpen = await page.evaluate(
      () => !document.querySelector('.deck-overview')?.hasAttribute('hidden'),
    );
    await page.screenshot({ path: join('qa/screenshots', deck.id, 'overview.png'), animations: 'disabled' });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await page.keyboard.press('s');
    await page.waitForTimeout(400);
    interaction.notesOpen = await page.evaluate(
      () => !document.querySelector('.deck-notes')?.hasAttribute('hidden'),
    );
    await page.screenshot({ path: join('qa/screenshots', deck.id, 'notes.png'), animations: 'disabled' });
    await page.keyboard.press('Escape');

    // One stable, demo-specific interaction per upgraded demo.
    if (deck.id === 'journal') {
      await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('qa'));
      await page.waitForTimeout(500);
      await page.click('.deck-layer.is-current .pf-verdict .pf-verdict__btn');
      await page.waitForTimeout(250);
      interaction.journalVerdict = await page
        .locator('.deck-layer.is-current .pf-verdict-big')
        .textContent();
      interaction.journalVerdictPressed = await page
        .locator('.deck-layer.is-current .pf-verdict .pf-verdict__btn')
        .first()
        .getAttribute('aria-pressed');
      interaction.journalVerdictOk =
        interaction.journalVerdict === 'PASS' && interaction.journalVerdictPressed === 'true';
      await page.screenshot({
        path: join('qa/screenshots', deck.id, 'interaction-verdict.png'),
        animations: 'disabled',
      });
    }

    if (deck.id === 'signals') {
      await page.evaluate(async () => window.__OPENSCI_DECK__?.goTo('sampling'));
      await page.waitForTimeout(500);
      await page.locator('.deck-layer.is-current .sx-slider').first().evaluate((el) => {
        el.value = '8';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.waitForTimeout(300);
      interaction.signalsState = await page
        .locator('.deck-layer.is-current .sx-state')
        .textContent();
      interaction.signalsReadout = await page
        .locator('.deck-layer.is-current .sx-sampling__read')
        .first()
        .textContent();
      interaction.signalsSamplingOk = interaction.signalsState === '可重建';
      await page.screenshot({
        path: join('qa/screenshots', deck.id, 'interaction-sampling.png'),
        animations: 'disabled',
      });
    }

    deckResult.checks.interaction = interaction;

    // Reload restores hash state
    const beforeReload = await page.evaluate(() => location.hash);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30000 });
    await page.waitForTimeout(500);
    const afterReload = await page.evaluate(() => ({
      hash: location.hash,
      slide: document.querySelector('.deck-canvas')?.getAttribute('data-slide'),
    }));
    deckResult.checks.hash = { beforeReload, afterReload };
  } catch (error) {
    deckResult.checks.fatal = error instanceof Error ? error.stack || error.message : String(error);
  }

  report.decks.push(deckResult);
  await context.close();
}

await browser.close();
await writeFile('qa/report.json', JSON.stringify(report, null, 2));
console.log(`Report: qa/report.json`);
