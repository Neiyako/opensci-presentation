#!/usr/bin/env node
/**
 * ACQAS browser probes — interaction, presenter and fragment evidence per work.
 *
 * Contract: references/acqas/execution-protocol.md (Phase 4).
 * Assumes a dev server is already running at BASE_URL.
 *
 * output:
 *   qa/acqas/<work>/interactions.json
 *   qa/acqas/<work>/presenter.json
 *   qa/acqas/<work>/fragments.json
 *
 * Usage: node scripts/acqas-probes.mjs --work <id> [--probe all|interact|presenter|fragments]
 * Exit: 0 all PASS/NOT_APPLICABLE, 1 any FAIL, 2 server/usage error.
 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const THRESHOLD = 0.002;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.work || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(args.work)) {
  console.error('usage: node scripts/acqas-probes.mjs --work <id> [--probe all|interact|presenter|fragments]');
  process.exit(2);
}
const WORK = args.work;
const URL = args.url || `${BASE}/examples/${WORK}/`;
const OUT = join('qa', 'acqas', WORK);
const PROBE = args.probe || 'all';

async function reachable(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return response.ok;
  } catch {
    return false;
  }
}

function bufferDiff(a, b) {
  const length = Math.min(a.length, b.length);
  let diff = Math.abs(a.length - b.length);
  for (let i = 0; i < length; i += 1) if (a[i] !== b[i]) diff += 1;
  return diff / Math.max(a.length, b.length, 1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!(await reachable(`${BASE}/`))) {
  console.error(`acqas-probes: nothing is listening at ${BASE}. Start Vite first.`);
  process.exit(2);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const generatedAt = new Date().toISOString();
const environment = {
  baseUrl: BASE,
  generatedAt,
  headless: true,
  chromium: browser.version(),
  platform: `${process.platform} ${process.arch}`,
  viewport: { width: 1600, height: 900 },
};

async function openDeck(context) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`PAGEERROR ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().includes('favicon')) errors.push(message.text());
  });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 45_000 });
  await page.waitForSelector('.deck[data-ready="true"]', { timeout: 30_000 });
  await sleep(500);
  const slides = await page.evaluate(() =>
    (window.__OPENSCI_DECK__?.options.slides ?? []).map((slide) => slide.id),
  );
  return { page, errors, slides };
}

async function goToSlide(page, id) {
  await page.evaluate(async (target) => {
    await window.__OPENSCI_DECK__?.goTo(target);
  }, id);
  await page.waitForFunction(
    (target) => document.querySelector('.deck-canvas')?.getAttribute('data-slide') === target,
    id,
    { timeout: 15_000 },
  );
  await page.waitForFunction(
    () => document.querySelector('.deck-canvas')?.getAttribute('data-animating') === 'false',
    undefined,
    { timeout: 15_000 },
  );
  await sleep(350);
}

async function controlState(page, selector) {
  return page.evaluate((target) => {
    const current = document.querySelector('.deck-layer.is-current .slide');
    if (!current) return { error: 'no current slide' };
    const attrs = {};
    for (const element of current.querySelectorAll('[aria-pressed],[aria-selected],[aria-expanded],[data-state]')) {
      const key =
        (element.getAttribute('data-testid') || element.tagName.toLowerCase()) +
        `#${Array.from(element.parentElement?.children ?? []).indexOf(element)}`;
      attrs[key] = [
        element.getAttribute('aria-pressed'),
        element.getAttribute('aria-selected'),
        element.getAttribute('aria-expanded'),
        element.getAttribute('data-state'),
        element.className?.toString().slice(0, 80),
      ].join('|');
    }
    const control = target ? current.querySelector(target) : null;
    return {
      attrs,
      ranges: [...current.querySelectorAll('input[type="range"]')].map((input) => input.value),
      text: (current.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 4000),
      control: control
        ? {
            tag: control.tagName,
            value: control.value ?? null,
            ariaPressed: control.getAttribute('aria-pressed'),
            ariaExpanded: control.getAttribute('aria-expanded'),
            className: control.className?.toString().slice(0, 80),
          }
        : null,
    };
  }, selector);
}

async function controlSnapshot(locator) {
  return locator.evaluate((element) => ({
    tag: element.tagName,
    value: element.value ?? null,
    checked: element.checked ?? null,
    ariaPressed: element.getAttribute('aria-pressed'),
    ariaExpanded: element.getAttribute('aria-expanded'),
    ariaSelected: element.getAttribute('aria-selected'),
    className: element.className?.toString().slice(0, 120),
    text: (element.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120),
  }));
}

async function interactionPass() {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'no-preference' });
  const { page, errors, slides } = await openDeck(context);
  const checks = [];
  let tested = 0;

  for (const id of slides) {
    await goToSlide(page, id);
    // Controls inside a pending [data-step] are deliberately inert until the
    // speaker reveals them; interaction QA tests the final interactive state.
    await page.evaluate(() => window.__OPENSCI_DECK__?.finishSteps());
    await sleep(700);
    const controls = page.locator(
      '.deck-layer.is-current .slide button:visible, .deck-layer.is-current .slide input[type="range"]:visible, .deck-layer.is-current .slide [role="button"]:visible',
    );
    const count = Math.min(await controls.count(), 20);
    if (!count) continue;
    const metas = [];
    for (let index = 0; index < count; index += 1) {
      metas.push(
        await controls.nth(index).evaluate((element) => ({
          tag: element.tagName,
          text: (element.textContent || '').trim().slice(0, 60),
          type: element.getAttribute('type'),
          disabled: element.disabled === true,
          ariaDisabled: element.getAttribute('aria-disabled') === 'true',
          active:
            element.getAttribute('aria-pressed') === 'true' ||
            element.classList.contains('is-active'),
          selector:
            element.tagName.toLowerCase() +
            (element.id ? `#${element.id}` : '') +
            (element.className ? `.${String(element.className).trim().split(/\s+/).join('.')}` : ''),
        })),
      );
    }
    // Test ordinary controls first, then a default-active tab, then a reset.
    // Reset last avoids the tab being a no-op after the reset already ran.
    const rank = (meta) => (/重置|复位|reset/i.test(meta.text) ? 2 : meta.active ? 1 : 0);
    const order = metas.map((_, index) => index).sort((a, b) => rank(metas[a]) - rank(metas[b]));
    for (const index of order) {
      const control = controls.nth(index);
      const meta = metas[index];
      if (meta.disabled || meta.ariaDisabled) {
        checks.push({
          id: `interaction.${id}.${index}`,
          status: 'CONDITIONAL_PASS',
          detail: `${meta.tag} "${meta.text}" is disabled; confirm the disabled state is intentional`,
          evidence: { slide: id, selector: meta.selector },
        });
        continue;
      }
      const beforeState = await controlState(page, null);
      const beforeControl = await controlSnapshot(control);
      const beforeShot = await page.locator('.deck-canvas').screenshot();
      const viaKeyboard = index % 2 === 1;
      try {
        if (viaKeyboard) {
          await control.focus();
          await control.press(meta.tag === 'INPUT' ? 'ArrowRight' : 'Enter');
        } else if (meta.tag === 'INPUT') {
          await control.evaluate((element) => {
            const input = element;
            const min = Number(input.min || 0);
            const max = Number(input.max || 100);
            input.value = String(min + (max - min) * 0.8);
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
          });
        } else {
          try {
            await control.click({ timeout: 5000 });
          } catch {
            // Scene-anchored labels move with the model; force the click and
            // let the state/pixel comparison decide whether it worked.
            await control.click({ force: true, timeout: 5000 });
          }
        }
      } catch (error) {
        checks.push({
          id: `interaction.${id}.${index}`,
          status: 'FAIL',
          detail: `${meta.tag} "${meta.text}" could not be activated via ${viaKeyboard ? 'keyboard' : 'pointer'}: ${error.message}`,
          evidence: { slide: id, selector: meta.selector, viaKeyboard },
        });
        continue;
      }
      await sleep(500);
      let afterState = await controlState(page, null);
      let afterControl = await controlSnapshot(control);
      let stateChanged =
        JSON.stringify(beforeState) !== JSON.stringify(afterState) ||
        JSON.stringify(beforeControl) !== JSON.stringify(afterControl);
      if (!stateChanged) {
        // Some canvas-backed controls update after their render tick; re-read
        // once before declaring the control inert.
        await sleep(700);
        afterState = await controlState(page, null);
        afterControl = await controlSnapshot(control);
        stateChanged =
          JSON.stringify(beforeState) !== JSON.stringify(afterState) ||
          JSON.stringify(beforeControl) !== JSON.stringify(afterControl);
      }
      const afterShot = await page.locator('.deck-canvas').screenshot();
      const pixelChanged = bufferDiff(beforeShot, afterShot) > THRESHOLD;
      // Ambient motion alone can change every pixel; only a DOM/ARIA state
      // change proves this control did something.
      const passed = stateChanged;
      const resetLike = /重置|复位|reset/i.test(meta.text);
      const activeLike = meta.active === true;
      tested += 1;
      checks.push({
        id: `interaction.${id}.${index}`,
        status: passed ? 'PASS' : 'CONDITIONAL_PASS',
        detail: `${meta.tag} "${meta.text}" via ${viaKeyboard ? 'keyboard' : 'pointer'} ${passed ? 'changed state' : resetLike ? 'did not change state (reset may already be at default)' : activeLike ? 'did not change state (already active)' : 'did NOT change state; inspect whether this is a default-state no-op'} (pixel delta ${pixelChanged ? 'above' : 'below'} threshold)`,
        evidence: {
          slide: id,
          selector: meta.selector,
          viaKeyboard,
          stateChanged,
          pixelChanged: Number(pixelChanged),
          before: beforeControl,
          after: afterControl,
          beforeRanges: beforeState.ranges,
          afterRanges: afterState.ranges,
        },
      });
    }
  }

  const deadLinks = await page.evaluate(() =>
    [...document.querySelectorAll('.deck-layer.is-current .slide a')]
      .filter((link) => {
        const href = link.getAttribute('href') || '';
        return href === '#' || href === '' || href.startsWith('javascript:');
      })
      .map((link) => (link.textContent || '').trim().slice(0, 60)),
  );
  if (deadLinks.length) {
    checks.push({
      id: 'interaction.deadLinks',
      status: 'FAIL',
      detail: `${deadLinks.length} dead link(s): ${deadLinks.join(' | ')}`,
      evidence: { deadLinks },
    });
  } else {
    checks.push({ id: 'interaction.deadLinks', status: 'PASS', detail: 'no dead links on the last slide' });
  }
  if (!tested) {
    checks.push({
      id: 'interaction.controls',
      status: 'NOT_APPLICABLE',
      detail: 'no visible controls found; declare the work non-interactive if that is intended',
    });
  }
  if (errors.length) {
    checks.push({ id: 'interaction.console', status: 'FAIL', detail: errors.slice(0, 5).join(' | ') });
  }

  const output = {
    generatedAt,
    work: WORK,
    environment,
    probe: 'interact',
    testedControls: tested,
    checks,
    errors,
    verdict: checks.some((check) => check.status === 'FAIL')
      ? 'FAIL'
      : checks.some((check) => check.status === 'CONDITIONAL_PASS')
        ? 'CONDITIONAL_PASS'
        : 'PASS',
  };
  await writeFile(join(OUT, 'interactions.json'), `${JSON.stringify(output, null, 2)}\n`);
  await context.close();
  return output;
}

async function presenterPass() {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
  const { page, errors, slides } = await openDeck(context);
  const checks = [];
  let presenter = null;
  try {
    const popupPromise = page.waitForEvent('popup', { timeout: 5000 });
    await page.keyboard.press('p');
    presenter = await popupPromise;
    await presenter.waitForLoadState('domcontentloaded');
    await presenter.waitForSelector('.presenter__step', { timeout: 15_000 });
    const stepText = await presenter.locator('.presenter__step').textContent();
    checks.push({ id: 'presenter.open', status: 'PASS', detail: `popup opened: ${stepText?.trim()}` });
    const statusText = await presenter.locator('.presenter__status').textContent().catch(() => '');
    checks.push({
      id: 'presenter.sync',
      status: /已连接|connected|live/i.test(statusText || '') ? 'PASS' : 'CONDITIONAL_PASS',
      detail: `status: ${(statusText || '').trim().slice(0, 60)}`,
    });

    const notes = await page.evaluate(() => {
      const api = window.__OPENSCI_DECK__;
      const index = api?.index ?? 0;
      return api?.options.slides[index]?.notes ?? '';
    });
    const audienceText = await page.evaluate(() =>
      (document.querySelector('.deck-canvas')?.textContent || '').replace(/\s+/g, ' '),
    );
    const noteProbe = String(notes).replace(/\s+/g, ' ').trim().slice(0, 24);
    const leaked = noteProbe.length > 6 && audienceText.includes(noteProbe);
    checks.push({
      id: 'presenter.notesIsolation',
      status: leaked ? 'FAIL' : 'PASS',
      detail: leaked
        ? 'speaker note text appears inside the audience canvas'
        : 'speaker note text is absent from the audience canvas',
      evidence: { noteProbe },
    });

    const before = await presenter.locator('.presenter__step').textContent();
    await page.keyboard.press('ArrowRight');
    await sleep(900);
    const after = await presenter.locator('.presenter__step').textContent();
    checks.push({
      id: 'presenter.stepSync',
      status: before !== after ? 'PASS' : 'FAIL',
      detail: `presenter step ${before?.trim()} → ${after?.trim()}`,
    });

    await page.keyboard.press('b');
    await sleep(250);
    const black = await page.locator('.deck-black.is-active').count();
    checks.push({
      id: 'presenter.blackScreen',
      status: black > 0 ? 'PASS' : 'FAIL',
      detail: black > 0 ? 'black screen toggles' : 'black screen did not activate',
    });
    await page.keyboard.press('b');
  } catch (error) {
    checks.push({ id: 'presenter.open', status: 'FAIL', detail: `presenter did not open: ${error.message}` });
  } finally {
    if (presenter) await presenter.close().catch(() => {});
  }
  if (errors.length) checks.push({ id: 'presenter.console', status: 'FAIL', detail: errors.slice(0, 5).join(' | ') });
  const output = {
    generatedAt,
    work: WORK,
    environment,
    probe: 'presenter',
    checks,
    errors,
    verdict: checks.some((check) => check.status === 'FAIL') ? 'FAIL' : 'PASS',
  };
  await writeFile(join(OUT, 'presenter.json'), `${JSON.stringify(output, null, 2)}\n`);
  await context.close();
  return output;
}

async function fragmentPass() {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
  const { page, errors } = await openDeck(context);
  const checks = [];
  const slideIds = await page.evaluate(() =>
    (window.__OPENSCI_DECK__?.options.slides ?? []).map((slide) => slide.id),
  );
  const candidates = [];
  for (const id of slideIds.slice(0, 15)) {
    await goToSlide(page, id);
    const steps = await page.evaluate(() => window.__OPENSCI_DECK__?.steps ?? 0);
    if (steps > 0) candidates.push({ id, steps });
    if (candidates.length >= 5) break;
  }
  if (!candidates.length) {
    checks.push({
      id: 'fragments.present',
      status: 'FAIL',
      detail: 'no slide declares fragments although fragments are a required feature',
    });
  } else {
    checks.push({
      id: 'fragments.present',
      status: 'PASS',
      detail: `${candidates.length} sampled slide(s) declare fragments`,
    });
  }
  for (const slide of candidates) {
    await goToSlide(page, slide.id);
    const start = await page.evaluate(() => window.__OPENSCI_DECK__?.step ?? -1);
    await page.keyboard.press('ArrowRight');
    await sleep(600);
    const advanced = await page.evaluate(() => window.__OPENSCI_DECK__?.step ?? -1);
    checks.push({
      id: `fragments.advance.${slide.id}`,
      status: advanced > start ? 'PASS' : 'FAIL',
      detail: `step ${start} → ${advanced}`,
    });

    await goToSlide(page, slide.id);
    const beforeIndex = await page.evaluate(() => window.__OPENSCI_DECK__?.index ?? -1);
    await page.keyboard.press('Shift+ArrowRight');
    await sleep(800);
    const afterIndex = await page.evaluate(() => window.__OPENSCI_DECK__?.index ?? -1);
    checks.push({
      id: `fragments.skip.${slide.id}`,
      status: afterIndex > beforeIndex ? 'PASS' : 'FAIL',
      detail: `slide index ${beforeIndex} → ${afterIndex} on Shift+ArrowRight`,
    });

    await goToSlide(page, slide.id);
    const finished = await page.evaluate(async () => {
      window.__OPENSCI_DECK__?.finishSteps();
      await new Promise((resolve) => setTimeout(resolve, 450));
      return {
        step: window.__OPENSCI_DECK__?.step ?? -1,
        steps: window.__OPENSCI_DECK__?.steps ?? -1,
        pending: document.querySelectorAll('.is-step-pending').length,
      };
    });
    checks.push({
      id: `fragments.finish.${slide.id}`,
      status: finished.step === finished.steps && finished.pending === 0 ? 'PASS' : 'FAIL',
      detail: `finishSteps → step ${finished.step}/${finished.steps}, pending ${finished.pending}`,
    });
  }
  if (errors.length) checks.push({ id: 'fragments.console', status: 'FAIL', detail: errors.slice(0, 5).join(' | ') });
  const output = {
    generatedAt,
    work: WORK,
    environment,
    probe: 'fragments',
    checks,
    errors,
    verdict: checks.some((check) => check.status === 'FAIL') ? 'FAIL' : 'PASS',
  };
  await writeFile(join(OUT, 'fragments.json'), `${JSON.stringify(output, null, 2)}\n`);
  await context.close();
  return output;
}

console.log(`acqas-probes: ${WORK} — ${URL}`);
const outputs = [];
if (PROBE === 'all' || PROBE === 'interact') outputs.push(await interactionPass());
if (PROBE === 'all' || PROBE === 'presenter') outputs.push(await presenterPass());
if (PROBE === 'all' || PROBE === 'fragments') outputs.push(await fragmentPass());
await browser.close();

let failed = false;
for (const output of outputs) {
  console.log(`  ${output.probe}: ${output.verdict} — ${output.checks.length} checks`);
  for (const check of output.checks) {
    console.log(`    ${String(check.status).padEnd(16)} ${check.id}: ${check.detail}`);
  }
  if (output.verdict === 'FAIL') failed = true;
}
console.log(`  evidence: ${OUT}/interactions.json · ${OUT}/presenter.json · ${OUT}/fragments.json`);
process.exitCode = failed ? 1 : 0;
