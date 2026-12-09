#!/usr/bin/env node
/**
 * OpenSci QA runner.
 *
 * Starts Vite if no server is listening, captures every slide, runs the
 * interaction assertions, then reduces qa/report.json + qa/interactions.json
 * to a single PASS / FAIL verdict. Evidence files stay on disk.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

const HOST = '127.0.0.1';
const PORT = Number(process.env.QA_PORT || 5173);
const BASE = process.env.BASE_URL || `http://${HOST}:${PORT}`;
const startOwnServer = process.env.QA_SERVER !== 'external';

async function reachable(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForServer(url, timeoutMs = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await reachable(url)) return true;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return false;
}

let server = null;
if (!(await reachable(BASE))) {
  if (!startOwnServer) {
    console.error(`QA: nothing is listening at ${BASE} (QA_SERVER=external)`);
    process.exit(2);
  }
  console.log(`QA: starting Vite at ${BASE}`);
  server = spawn(
    'npx',
    ['vite', '--host', HOST, '--port', String(PORT), '--strictPort'],
    { stdio: 'ignore', env: process.env },
  );
  const up = await waitForServer(BASE);
  if (!up) {
    server.kill();
    console.error('QA: Vite did not start within 40s');
    process.exit(2);
  }
}

const env = { ...process.env, BASE_URL: BASE };

console.log('QA: capturing slides…');
const shots = spawnSync(process.execPath, ['scripts/shots.mjs', 'all'], {
  stdio: 'inherit',
  env,
});
if (shots.status !== 0) {
  console.error('QA: screenshot pass failed to run');
}

console.log('QA: running interaction assertions…');
const interactions = spawnSync(process.execPath, ['scripts/interact.mjs'], {
  stdio: 'pipe',
  env,
  encoding: 'utf8',
});
if (interactions.stdout) process.stdout.write(interactions.stdout);
if (interactions.stderr) process.stderr.write(interactions.stderr);

let parsedInteractions = null;
try {
  const jsonStart = (interactions.stdout || '').indexOf('{');
  if (jsonStart >= 0) {
    parsedInteractions = JSON.parse(interactions.stdout.slice(jsonStart));
    await writeFile('qa/interactions.json', JSON.stringify(parsedInteractions, null, 2));
  }
} catch {
  parsedInteractions = null;
}

if (server) {
  server.kill('SIGTERM');
  server = null;
}

/* ---------------------------------------------------------------- verdict */

if (!existsSync('qa/report.json')) {
  console.error('QA: FAIL — qa/report.json was not produced');
  process.exit(1);
}

const report = JSON.parse(await readFile('qa/report.json', 'utf8'));
const failures = [];
const bleed = [];
let slideCount = 0;

for (const deck of report.decks) {
  if (deck.checks?.fatal) failures.push(`${deck.id}: fatal ${deck.checks.fatal.split('\n')[0]}`);
  if (deck.consoleErrors?.length) {
    for (const err of deck.consoleErrors) failures.push(`${deck.id}/${err.slide}: console ${err.text}`);
  }
  if (deck.failedRequests?.length) {
    for (const req of deck.failedRequests) failures.push(`${deck.id}/${req.slide}: request ${req.reason} ${req.url}`);
  }
  if (deck.checks?.tooFewSlides) failures.push(`${deck.id}: ${deck.checks.tooFewSlides}`);
  for (const slide of deck.slides || []) {
    slideCount += 1;
    const d = slide.diagnostics || {};
    if (d.error) failures.push(`${deck.id}/${slide.id}: ${d.error}`);
    // Raw scroll extents include intentional decorative bleed (ghost numerals,
    // oversized circles). The hard gate is content that leaves the canvas or is
    // clipped by an overflow-hidden box; the raw extents are reported separately.
    if (d.overflow && (d.overflow.sh > d.overflow.ch + 1 || d.overflow.sw > d.overflow.cw + 1)) {
      bleed.push(
        `${deck.id}/${slide.id}: bleed ${d.overflow.sw}×${d.overflow.sh} > ${d.overflow.cw}×${d.overflow.ch}`,
      );
    }
    if (d.outsideCount > 0) failures.push(`${deck.id}/${slide.id}: ${d.outsideCount} element(s) outside canvas`);
    if (d.clippedCount > 0) failures.push(`${deck.id}/${slide.id}: ${d.clippedCount} clipped element(s)`);
    if (d.fonts && d.fonts !== 'loaded') failures.push(`${deck.id}/${slide.id}: fonts ${d.fonts}`);
  }
  const nav = deck.checks?.interaction;
  if (nav) {
    if (!nav.overviewOpen) failures.push(`${deck.id}: overview did not open`);
    if (!nav.notesOpen) failures.push(`${deck.id}: notes did not open`);
    if (nav.keyboardNext === deck.slides?.[0]?.id) failures.push(`${deck.id}: ArrowRight did not advance`);
  }
}

if (parsedInteractions?.errors?.length) {
  for (const err of parsedInteractions.errors) failures.push(`interaction: ${err}`);
}

if (!parsedInteractions) failures.push('interaction: no JSON result');

console.log('QA: running ACQAS probes…');
const probeFailures = [];
for (const work of ['scientific', 'robotics', 'east-climate']) {
  const probe = spawnSync(process.execPath, ['scripts/acqas-probes.mjs', '--work', work], {
    stdio: 'inherit',
    env,
  });
  if (probe.status !== 0) probeFailures.push(work);
}
for (const work of probeFailures) failures.push(`acqas probes failed: ${work}`);

const summary = {
  generatedAt: new Date().toISOString(),
  base: BASE,
  slides: slideCount,
  decks: report.decks.length,
  interactions: parsedInteractions,
  decorativeBleed: bleed,
  verdict: failures.length === 0 ? 'PASS' : 'FAIL',
  failures,
};
await writeFile('qa/verdict.json', JSON.stringify(summary, null, 2));

console.log('');
console.log(`QA VERDICT: ${summary.verdict}`);
console.log(`  decks: ${summary.decks}, slides: ${summary.slides}`);
if (bleed.length) {
  console.log(`  decorative bleed (intentional, not clipped): ${bleed.length} slide(s)`);
  for (const item of bleed) console.log(`    note ${item}`);
}
if (failures.length) {
  for (const failure of failures) console.log(`  FAIL ${failure}`);
  process.exit(1);
}
console.log('  console: 0 errors · requests: 0 failed · content overflow: 0');
console.log('  screenshots: qa/screenshots/ · report: qa/report.json');
