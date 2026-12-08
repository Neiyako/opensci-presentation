#!/usr/bin/env node
/**
 * Build qa/motion/compare.html from qa/motion/before and qa/motion/after.
 * Screenshots are produced by scripts/motion-baseline.mjs --tag before|after.
 */
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';

const SLIDES = ['cover', 'architecture', 'slam', 'planning', 'mission', 'perception', 'roadmap'];
const VIEWPORTS = ['desktop-1440x900', 'stage-1920x1080', 'mobile-390x844'];

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function fileFor(tag, viewport, slide) {
  const candidates = [
    `qa/motion/${tag}/${viewport}/${slide}.png`,
    `qa/motion/${tag}-${viewport}-${slide}.png`,
  ];
  for (const path of candidates) if (await exists(path)) return path;
  return null;
}

let metrics = null;
if (await exists('qa/motion/metrics.json')) {
  metrics = JSON.parse(await readFile('qa/motion/metrics.json', 'utf8'));
}

const sections = [];
for (const viewport of VIEWPORTS) {
  const rows = [];
  for (const slide of SLIDES) {
    const before = await fileFor('before', viewport, slide);
    const after = await fileFor('after', viewport, slide);
    if (!before && !after) continue;
    rows.push(`
      <article class="pair">
        <header><span class="slide">${slide}</span><span class="vp">${viewport}</span></header>
        <div class="frames">
          <figure><figcaption>升级前 / BEFORE</figcaption>${before ? `<img src="${before.replace('qa/motion/', '')}" alt="${slide} before">` : '<div class="missing">无基线</div>'}</figure>
          <figure><figcaption>升级后 / AFTER</figcaption>${after ? `<img src="${after.replace('qa/motion/', '')}" alt="${slide} after">` : '<div class="missing">未生成</div>'}</figure>
        </div>
      </article>`);
  }
  if (rows.length) sections.push(`<section><h2>${viewport}</h2>${rows.join('')}</section>`);
}

const verdict = metrics?.verdict ?? 'NOT_RUN';
const checks = (metrics?.checks ?? [])
  .map(
    (item) =>
      `<tr><td>${item.name}</td><td class="${item.status}">${item.status}</td><td>${String(item.detail ?? '').replace(/</g, '&lt;')}</td></tr>`,
  )
  .join('');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motion Engine — Before / After</title>
<style>
  :root { color-scheme: dark; --bg:#04121a; --panel:#071c26; --line:#173846; --ink:#e6f1f4; --muted:#7e9aa8; --accent:#5fd4e8; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.55 Inter, system-ui, sans-serif; }
  main { max-width: 1500px; margin: 0 auto; padding: 32px 28px 80px; }
  h1 { font: 500 clamp(32px,4vw,58px)/1 Archivo, sans-serif; letter-spacing:-.04em; margin: 0 0 8px; }
  h2 { margin: 40px 0 14px; font: 500 18px/1.2 "IBM Plex Mono", monospace; letter-spacing:.12em; text-transform:uppercase; color:var(--accent); }
  .lede { color: var(--muted); margin: 0 0 22px; max-width: 780px; }
  .verdict { display:inline-block; padding:4px 10px; border:1px solid var(--line); border-radius:999px; font: 11px "IBM Plex Mono", monospace; letter-spacing:.1em; color:var(--accent); }
  .pairs { display:grid; gap:22px; }
  .pair { border:1px solid var(--line); background:var(--panel); border-radius:6px; overflow:hidden; }
  .pair header { display:flex; justify-content:space-between; padding:10px 14px; border-bottom:1px solid var(--line); font:10px "IBM Plex Mono", monospace; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); }
  .frames { display:grid; grid-template-columns:1fr 1fr; gap:1px; background:var(--line); }
  figure { margin:0; background:#050f16; }
  figure img { display:block; width:100%; height:auto; }
  figcaption { padding:8px 12px; font:9px "IBM Plex Mono", monospace; letter-spacing:.12em; color:var(--muted); }
  .missing { display:grid; place-items:center; min-height:220px; color:var(--muted); font:10px "IBM Plex Mono", monospace; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); vertical-align:top; }
  th { font:10px "IBM Plex Mono", monospace; letter-spacing:.1em; color:var(--muted); }
  td.PASS { color:#7ee0b8; } td.FAIL { color:#ff6459; } td.CONDITIONAL_PASS { color:#ffb454; } td.NOT_RUN { color:#7e9aa8; }
  @media (max-width:900px) { .frames { grid-template-columns:1fr; } }
</style>
</head>
<body><main>
  <h1>Motion Engine — 升级前后对比</h1>
  <p class="lede">真实 Chromium 截图；同一份 ORCA-1 内容、同一视口。升级后截图与 FPS 由 scripts/motion-baseline.mjs 与 scripts/motion-audit.mjs 生成。路径规划页为本次新增页面，没有升级前基线。</p>
  <p><span class="verdict">VERDICT: ${verdict}</span></p>
  ${sections.join('')}
  <h2>验收检查</h2>
  <table><thead><tr><th>检查</th><th>结论</th><th>证据</th></tr></thead><tbody>${checks}</tbody></table>
</main></body></html>`;

await writeFile('qa/motion/compare.html', html);
console.log('motion-compare: wrote qa/motion/compare.html');
