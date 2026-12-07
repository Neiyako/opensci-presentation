#!/usr/bin/env node
/**
 * OpenSci browser visual audit — Editorial Visual Engine.
 *
 * Contract:
 *   references/visual-engine/README.md §1–6 (hard gates)
 *   references/visual-engine/background-systems.md §8 (layer counting)
 *   references/visual-engine/type-system.md §8 (face / type-system / body hooks)
 *   references/visual-engine/card-grammar.md §3, §8, §9 (rects, mobile substitutions)
 *   references/visual-engine/asset-curation.md §2, §7, §11 (manifest, uniqueness, resolution)
 *
 * Usage:
 *   node scripts/audit-visual.mjs --url <url> --name <id> [options]
 *
 * Options:
 *   --desktop 1440x1000        desktop viewport (default)
 *   --mobile 390x844           mobile viewport (default)
 *   --out qa/visual            output root (default)
 *   --warn-only                exit 0 even on FAIL; hard failures stay in audit.json
 *   --require-manifest <path>  asset manifest: approvedReuse exemptions + id validation
 *
 * Exit: 0 = PASS / CONDITIONAL_PASS (or FAIL with --warn-only), 1 = FAIL, 2 = usage error.
 * A script cannot pass a work on its own (human gates remain human).
 */
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);
const VITE_NOISE = /\/node_modules\/\.vite\/deps\//;

/* ------------------------------------------------------------------ args */

function usage(message) {
  if (message) console.error(`audit-visual: ${message}`);
  console.error(
    'usage: node scripts/audit-visual.mjs --url <url> --name <id> ' +
      '[--desktop 1440x1000] [--mobile 390x844] [--out qa/visual] [--warn-only] ' +
      '[--require-manifest <path>]',
  );
  process.exit(2);
}

function parseViewport(value, label) {
  const match = /^(\d+)x(\d+)$/i.exec(value || '');
  if (!match) usage(`${label} must look like 1440x1000 (got ${JSON.stringify(value)})`);
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!(width > 0 && height > 0)) usage(`${label} width and height must be positive`);
  return { width, height };
}

const options = {
  url: null,
  name: null,
  desktop: '1440x1000',
  mobile: '390x844',
  out: 'qa/visual',
  warnOnly: false,
  requireManifest: null,
};

const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i];
  if (arg === '--url') options.url = argv[++i] ?? null;
  else if (arg === '--name') options.name = argv[++i] ?? null;
  else if (arg === '--desktop') options.desktop = argv[++i] ?? '';
  else if (arg === '--mobile') options.mobile = argv[++i] ?? '';
  else if (arg === '--out') options.out = argv[++i] ?? '';
  else if (arg === '--warn-only') options.warnOnly = true;
  else if (arg === '--require-manifest') options.requireManifest = argv[++i] ?? null;
  else if (arg === '--help' || arg === '-h') {
    console.log(
      'usage: node scripts/audit-visual.mjs --url <url> --name <id> ' +
        '[--desktop 1440x1000] [--mobile 390x844] [--out qa/visual] [--warn-only] ' +
        '[--require-manifest <path>]',
    );
    process.exit(0);
  } else usage(`unknown option ${arg}`);
}
if (!options.url) usage('--url is required');
if (!options.name) usage('--name is required');

const desktopViewport = parseViewport(options.desktop, '--desktop');
const mobileViewport = parseViewport(options.mobile, '--mobile');
const safeName = options.name.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'work';
const outAbs = resolve(process.cwd(), options.out);
const workDir = join(outAbs, safeName);

function forJson(path) {
  const rel = relative(process.cwd(), path);
  return rel.startsWith('..') || isAbsolute(rel) ? path : rel.split('\\').join('/');
}

function round(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/* -------------------------------------------------------------- findings */

const findings = [];
const fail = (gate, message) => findings.push({ level: 'fail', gate, message });
const warn = (gate, message) => findings.push({ level: 'warn', gate, message });
const info = (gate, message) => findings.push({ level: 'info', gate, message });

function excerpt(items, max = 4, mapper = (item) => String(item)) {
  const shown = items.slice(0, max).map(mapper);
  const extra = items.length - shown.length;
  return `${shown.join('; ')}${extra > 0 ? `; (+${extra} more)` : ''}`;
}

/* --------------------------------------------------------------- browser */

function isNoiseRequest(url, reason = '') {
  if (!url) return true;
  if (/favicon/i.test(url)) return true;
  if (url.startsWith('data:') || url.startsWith('blob:')) return true;
  if (/^(ws|wss):/i.test(url)) return true;
  if (reason.includes('ERR_ABORTED') && VITE_NOISE.test(url)) return true;
  return false;
}

function isLocalUrl(url) {
  try {
    return LOCAL_HOSTS.has(new URL(url).hostname);
  } catch {
    return true; // relative URL recorded in page context means local origin
  }
}

/**
 * Runs inside the page. Returns plain data only; each section is guarded so a
 * missing attribute or exotic markup degrades to an `error` field instead of
 * crashing the whole audit.
 */
function collectPageData() {
  const out = {};
  const rootEl = document.documentElement;
  const styleOf = (el, pseudo) => {
    try {
      return getComputedStyle(el, pseudo);
    } catch {
      return null;
    }
  };
  const ownText = (el) => {
    for (const node of el.childNodes) {
      if (node.nodeType === 3 && node.textContent.trim()) return true;
    }
    return false;
  };
  const rendered = (el) => {
    if (typeof el.getClientRects !== 'function') return false;
    if (el.getClientRects().length === 0) return false;
    const cs = styleOf(el);
    if (!cs) return false;
    return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) !== 0;
  };
  const round1 = (n) => Math.round(n * 10) / 10;

  const colorCache = new Map();
  const parseColor = (value) => {
    if (!value) return null;
    if (colorCache.has(value)) return colorCache.get(value);
    let result = null;
    const rgb = /^rgba?\(([^)]+)\)$/i.exec(value);
    if (rgb) {
      const parts = rgb[1].split(/[,/\s]+/).filter(Boolean);
      const r = Number(parts[0]);
      const g = Number(parts[1]);
      const b = Number(parts[2]);
      let a = 1;
      if (parts.length > 3) {
        a = parts[3].endsWith('%') ? Number.parseFloat(parts[3]) / 100 : Number.parseFloat(parts[3]);
      }
      if ([r, g, b].every(Number.isFinite)) {
        result = { r, g, b, a: Number.isFinite(a) ? Math.min(1, Math.max(0, a)) : 1 };
      }
    } else {
      const srgb = /^color\(srgb\s+([^)]+)\)$/i.exec(value);
      if (srgb) {
        const parts = srgb[1].split(/[/\s]+/).filter(Boolean);
        const r = Number(parts[0]) * 255;
        const g = Number(parts[1]) * 255;
        const b = Number(parts[2]) * 255;
        const a = parts.length > 3 ? Number(parts[3]) : 1;
        if ([r, g, b, a].every(Number.isFinite)) result = { r, g, b, a };
      }
    }
    colorCache.set(value, result);
    return result;
  };
  const over = (front, back) => {
    const a = front.a + back.a * (1 - front.a);
    if (a <= 0.00001) return { r: 0, g: 0, b: 0, a: 0 };
    return {
      r: (front.r * front.a + back.r * back.a * (1 - front.a)) / a,
      g: (front.g * front.a + back.g * back.a * (1 - front.a)) / a,
      b: (front.b * front.a + back.b * back.a * (1 - front.a)) / a,
      a,
    };
  };
  const luminance = (color) => {
    const channel = (v) => {
      const n = v / 255;
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
  };
  const contrastRatio = (a, b) => {
    const la = luminance(a);
    const lb = luminance(b);
    const hi = Math.max(la, lb);
    const lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  };
  const backgroundCache = new Map();
  // WCAG contrast needs the nearest opaque-ish ground; composite every ancestor
  // background over white, bottom-up, and flag when a gradient sits in between.
  const effectiveBackground = (el) => {
    if (backgroundCache.has(el)) return backgroundCache.get(el);
    const chain = [];
    for (let node = el; node; node = node.parentElement) chain.push(node);
    chain.reverse();
    let acc = { r: 255, g: 255, b: 255, a: 1 };
    let approximate = false;
    let source = 'canvas';
    for (const node of chain) {
      const cs = styleOf(node);
      if (!cs) continue;
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && /gradient\(/i.test(cs.backgroundImage)) {
        approximate = true;
      }
      const color = parseColor(cs.backgroundColor);
      if (color && color.a > 0.001) {
        acc = over(color, acc);
        if (color.a >= 0.99) {
          source = `${node.tagName.toLowerCase()}${typeof node.className === 'string' && node.className.trim() ? `.${node.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''}`;
        }
      }
    }
    const result = { ...acc, approximate, source };
    backgroundCache.set(el, result);
    return result;
  };

  /* root declarations ----------------------------------------------------- */
  out.root = {
    artifact: rootEl.getAttribute('data-artifact'),
    bgSystems: rootEl.getAttribute('data-bg-systems'),
    typeSystems: rootEl.getAttribute('data-type-systems'),
    fontCount: rootEl.getAttribute('data-font-count'),
    title: document.title,
  };

  /* background systems ---------------------------------------------------- */
  out.backgrounds = { sections: [], renderedIds: [], error: null };
  try {
    const sections = [...document.querySelectorAll('[data-bg-system]')];
    out.backgrounds.sections = sections.map((el, index) => {
      const cs = styleOf(el);
      const image = cs && cs.backgroundImage ? cs.backgroundImage : 'none';
      const gradientCount = (image.match(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi) || []).length;
      const rect = el.getBoundingClientRect();
      return {
        index,
        id: el.getAttribute('data-bg-system') || '',
        gradientCount,
        backgroundImage: image.length > 4000 ? `${image.slice(0, 4000)}…` : image,
        backgroundColor: cs ? cs.backgroundColor : '',
        filter: cs ? cs.filter : '',
        visible: rect.width > 1 && rect.height > 1,
      };
    });
    out.backgrounds.renderedIds = [
      ...new Set(out.backgrounds.sections.map((section) => section.id).filter(Boolean)),
    ];
  } catch (error) {
    out.backgrounds.error = String(error);
  }

  /* fonts ----------------------------------------------------------------- */
  out.fonts = { faces: [], documents: null, checks: {}, error: null };
  try {
    const generics = new Set([
      'serif',
      'sans-serif',
      'monospace',
      'cursive',
      'fantasy',
      'system-ui',
      'ui-serif',
      'ui-sans-serif',
      'ui-monospace',
      'math',
      'emoji',
      'inherit',
      'initial',
      'unset',
      'revert',
      'revert-layer',
    ]);
    const normalize = (raw) =>
      String(raw)
        .replace(/^["']|["']$/g, '')
        .replace(/\s*Variable$/i, '')
        .trim();
    const faces = new Map();
    for (const el of document.querySelectorAll('body *')) {
      if (!ownText(el)) continue;
      if (!rendered(el)) continue;
      const cs = styleOf(el);
      if (!cs) continue;
      const first = (cs.fontFamily || '').split(',')[0];
      const family = normalize(first);
      if (!family) continue;
      if (generics.has(family.toLowerCase())) continue;
      const key = family.toLowerCase();
      const entry = faces.get(key) ?? { family, count: 0, samples: [] };
      entry.count += 1;
      if (entry.samples.length < 3) {
        entry.samples.push((el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40));
      }
      faces.set(key, entry);
    }
    out.fonts.faces = [...faces.values()].sort((a, b) => b.count - a.count);
    const fontSet = document.fonts ? [...document.fonts] : [];
    const statuses = {};
    const fontFamilies = new Set();
    for (const face of fontSet) {
      statuses[face.status] = (statuses[face.status] || 0) + 1;
      if (face.family) fontFamilies.add(face.family);
    }
    out.fonts.documents = {
      entryCount: fontSet.length,
      statuses,
      families: [...fontFamilies].sort(),
    };
    for (const face of out.fonts.faces) {
      try {
        out.fonts.checks[face.family] = document.fonts.check(
          `16px ${JSON.stringify(face.family)}`,
          'Aa 中文 0123',
        );
      } catch {
        out.fonts.checks[face.family] = null;
      }
    }
  } catch (error) {
    out.fonts.error = String(error);
  }

  /* type-system blocks and body samples ----------------------------------- */
  out.typeSystems = { blocks: [], usedIds: [], error: null };
  try {
    const blocks = [...document.querySelectorAll('[data-type-system]')];
    out.typeSystems.blocks = blocks.slice(0, 200).map((el) => ({
      id: el.getAttribute('data-type-system') || '',
      visible: rendered(el),
      textLength: (el.textContent || '').trim().length,
    }));
    out.typeSystems.usedIds = [
      ...new Set(
        out.typeSystems.blocks
          .filter((block) => block.id && block.visible && block.textLength > 0)
          .map((block) => block.id),
      ),
    ];
  } catch (error) {
    out.typeSystems.error = String(error);
  }

  out.body = { candidateCount: 0, sampled: 0, threshold: 16, sizeFailures: 0, contrastFailures: 0, contrastUncomputable: 0, samples: [], error: null };
  try {
    const threshold = out.root.artifact === 'deck' ? 18 : 16;
    const candidates = [
      ...document.querySelectorAll(
        'p, li, [data-type-role="sans"], [data-type-role="cjk-sans"], [data-type-role="cjk-serif"]',
      ),
    ].filter((el) => ownText(el) && rendered(el));
    const samples = [];
    let sizeFailures = 0;
    let contrastFailures = 0;
    let contrastUncomputable = 0;
    for (const el of candidates.slice(0, 300)) {
      const cs = styleOf(el);
      if (!cs) continue;
      const fontSize = Number.parseFloat(cs.fontSize) || 0;
      const color = parseColor(cs.color);
      const background = effectiveBackground(el);
      const ratio = color && color.a > 0.05 ? contrastRatio(color, background) : null;
      if (fontSize > 0 && fontSize < threshold) sizeFailures += 1;
      if (ratio !== null && ratio < 4.5) contrastFailures += 1;
      if (ratio === null) contrastUncomputable += 1;
      if (samples.length < 25) {
        samples.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className.slice(0, 60) : '',
          text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48),
          fontSize: round1(fontSize),
          lineHeight: cs.lineHeight,
          color: cs.color,
          background: `rgb(${Math.round(background.r)}, ${Math.round(background.g)}, ${Math.round(background.b)})`,
          contrast: ratio === null ? null : Math.round(ratio * 100) / 100,
          belowSize: fontSize > 0 && fontSize < threshold,
          belowContrast: ratio !== null && ratio < 4.5,
        });
      }
    }
    out.body = {
      candidateCount: candidates.length,
      sampled: Math.min(candidates.length, 300),
      threshold,
      sizeFailures,
      contrastFailures,
      contrastUncomputable,
      samples,
      error: null,
    };
  } catch (error) {
    out.body.error = String(error);
  }

  /* cards ----------------------------------------------------------------- */
  out.cards = { cards: [], grids: [], duplicateGroups: [], adjacentDuplicates: [], error: null };
  try {
    const visibleCards = [...document.querySelectorAll('[data-card]')]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return false;
        const cs = styleOf(el);
        return !!cs && cs.display !== 'none' && cs.visibility !== 'hidden';
      })
      .map((el, index) => {
        const rect = el.getBoundingClientRect();
        const cs = styleOf(el);
        const textEls = [...el.querySelectorAll('h1,h2,h3,h4,p,span,strong,em,li,td,th')]
          .filter((child) => ownText(child) && rendered(child))
          .slice(0, 4);
        if (ownText(el) && rendered(el)) textEls.unshift(el);
        let bestContrast = 0;
        let contrastSource = null;
        for (const textEl of textEls.slice(0, 5)) {
          const tcs = styleOf(textEl);
          if (!tcs) continue;
          const color = parseColor(tcs.color);
          if (!color || color.a < 0.05) continue;
          const bg = effectiveBackground(textEl);
          const ratio = contrastRatio(color, bg);
          if (ratio > bestContrast) {
            bestContrast = ratio;
            contrastSource = textEl.tagName.toLowerCase();
          }
        }
        return {
          index,
          kind: el.getAttribute('data-card-kind'),
          shape: el.getAttribute('data-shape'),
          span: el.getAttribute('data-span'),
          overlap: el.hasAttribute('data-overlap'),
          repeat: el.getAttribute('data-card-repeat'),
          grid: el.closest('[data-grid]')?.getAttribute('data-grid') ?? null,
          nested: !!el.parentElement?.closest('[data-card]'),
          x: round1(rect.left),
          y: round1(rect.top),
          w: round1(rect.width),
          h: round1(rect.height),
          contrast: Math.round(bestContrast * 100) / 100,
          contrastSource,
        };
      });

    const near = (a, b) => Math.abs(a.w - b.w) <= 1 && Math.abs(a.h - b.h) <= 1;
    const parent = visibleCards.map((_, index) => index);
    const find = (index) => {
      let node = index;
      while (parent[node] !== node) {
        parent[node] = parent[parent[node]];
        node = parent[node];
      }
      return node;
    };
    for (let i = 0; i < visibleCards.length; i += 1) {
      for (let j = i + 1; j < visibleCards.length; j += 1) {
        if (near(visibleCards[i], visibleCards[j])) {
          const a = find(i);
          const b = find(j);
          if (a !== b) parent[b] = a;
        }
      }
    }
    const groups = new Map();
    for (let i = 0; i < visibleCards.length; i += 1) {
      const root = find(i);
      groups.set(root, [...(groups.get(root) ?? []), i]);
    }
    const duplicateGroups = [...groups.values()].filter((group) => group.length > 1);

    let adjacentDuplicates = 0;
    const adjacentExamples = [];
    for (let i = 1; i < visibleCards.length; i += 1) {
      if (near(visibleCards[i - 1], visibleCards[i])) {
        adjacentDuplicates += 1;
        if (adjacentExamples.length < 5) adjacentExamples.push([i - 1, i]);
      }
    }

    const gridValues = [...document.querySelectorAll('[data-grid]')]
      .filter((el) => el.querySelector('[data-card]') && rendered(el))
      .map((el) => el.getAttribute('data-grid') || '')
      .filter(Boolean);

    out.cards = {
      cards: visibleCards,
      grids: [...new Set(gridValues)],
      gridContainers: gridValues.length,
      duplicateGroups,
      adjacentDuplicates,
      adjacentExamples,
      error: null,
    };
  } catch (error) {
    out.cards.error = String(error);
  }

  /* horizontal overflow and heading clipping ------------------------------ */
  out.overflow = { clientWidth: 0, scrollWidth: 0, delta: 0, offenders: [], offenderCount: 0, error: null };
  try {
    const docEl = document.documentElement;
    const clientWidth = docEl.clientWidth || 0;
    const scrollWidth = Math.max(
      docEl.scrollWidth || 0,
      document.body ? document.body.scrollWidth || 0 : 0,
    );
    const offenders = [];
    for (const el of document.querySelectorAll('body *')) {
      const cs = styleOf(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      if (rect.right > clientWidth + 1 || rect.left < -1) {
        offenders.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className.slice(0, 60) : '',
          text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          position: cs.position,
        });
      }
    }
    offenders.sort((a, b) => b.right - a.right);
    out.overflow = {
      clientWidth,
      scrollWidth,
      delta: scrollWidth - clientWidth,
      offenderCount: offenders.length,
      offenders: offenders.slice(0, 10),
      error: null,
    };
  } catch (error) {
    out.overflow.error = String(error);
  }

  out.headings = { checked: 0, clippedCount: 0, clipped: [], error: null };
  try {
    const headings = [
      ...document.querySelectorAll(
        'h1, h2, h3, [data-type-role="hero-display"], [data-type-role="editorial-serif"]',
      ),
    ];
    const clipped = [];
    for (const el of headings) {
      if (el.getClientRects().length === 0) continue;
      const cs = styleOf(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const clipsOverflow = /hidden|clip/.test(
        `${cs.overflow} ${cs.overflowX} ${cs.overflowY}`,
      );
      const lineClamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
      if (!clipsOverflow && !lineClamp) continue;
      if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) {
        clipped.push({
          tag: el.tagName.toLowerCase(),
          cls: typeof el.className === 'string' ? el.className.slice(0, 60) : '',
          text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48),
          scroll: [el.scrollWidth, el.scrollHeight],
          client: [el.clientWidth, el.clientHeight],
          lineClamp: lineClamp || false,
        });
      }
    }
    out.headings = {
      checked: headings.length,
      clippedCount: clipped.length,
      clipped: clipped.slice(0, 10),
      error: null,
    };
  } catch (error) {
    out.headings.error = String(error);
  }

  /* images and CSS background images -------------------------------------- */
  out.images = { imgs: [], backgrounds: [], inlineDataUriCount: 0, error: null };
  try {
    const imgs = [...document.querySelectorAll('img')].map((el, index) => {
      const rect = el.getBoundingClientRect();
      const cs = styleOf(el);
      return {
        index,
        src: el.currentSrc || el.getAttribute('src') || '',
        assetId: el.getAttribute('data-asset-id'),
        alt: el.getAttribute('alt') ?? '',
        naturalWidth: el.naturalWidth || 0,
        naturalHeight: el.naturalHeight || 0,
        complete: !!el.complete,
        loading: el.getAttribute('loading') || '',
        visible: rect.width > 1 && rect.height > 1 && !!cs && cs.display !== 'none' && cs.visibility !== 'hidden',
        displayWidth: rect.width,
        displayHeight: rect.height,
      };
    });

    const urlPattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"]*?))\s*\)/g;
    const urlsFrom = (image) => {
      const urls = [];
      if (!image || image === 'none') return urls;
      urlPattern.lastIndex = 0;
      let match;
      while ((match = urlPattern.exec(image))) {
        const raw = (match[1] ?? match[2] ?? match[3] ?? '').trim();
        if (raw && !urls.includes(raw)) urls.push(raw);
      }
      return urls;
    };

    const allEls = [
      document.documentElement,
      ...(document.body ? [document.body, ...document.body.querySelectorAll('*')] : []),
    ];
    const backgrounds = [];
    let inlineDataUriCount = 0;
    allEls.forEach((el, elementIndex) => {
      const cs = styleOf(el);
      if (!cs) return;
      const rect = el.getBoundingClientRect();
      const visible =
        rect.width > 1 && rect.height > 1 && cs.display !== 'none' && cs.visibility !== 'hidden';
      const record = (image, pseudo) => {
        for (const raw of urlsFrom(image)) {
          if (raw.startsWith('data:')) {
            inlineDataUriCount += 1;
            continue;
          }
          backgrounds.push({
            elementIndex,
            pseudo: pseudo || null,
            tag: el.tagName.toLowerCase(),
            cls: typeof el.className === 'string' ? el.className.slice(0, 60) : '',
            assetId: el.getAttribute('data-asset-id'),
            url: raw,
            visible,
            displayWidth: rect.width,
            displayHeight: rect.height,
          });
        }
      };
      record(cs.backgroundImage, null);
      for (const pseudo of ['::before', '::after']) {
        const ps = styleOf(el, pseudo);
        if (!ps) continue;
        if (!ps.content || ps.content === 'none' || ps.content === 'normal') continue;
        record(ps.backgroundImage, pseudo);
      }
    });

    out.images = { imgs, backgrounds, inlineDataUriCount, error: null };
  } catch (error) {
    out.images.error = String(error);
  }

  return out;
}

/**
 * Load one viewport, wait for fonts/images/network, collect data and screenshots.
 */
async function auditViewport(browser, label, viewport, url, wantsGallery) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    ...(label === 'desktop' ? { isMobile: false } : { hasTouch: true }),
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (/favicon/i.test(text)) return;
    consoleErrors.push({ text, url: message.location()?.url || null });
  });
  page.on('pageerror', (error) => {
    pageErrors.push({
      message: error.message,
      stack: (error.stack || '').split('\n').slice(0, 3).join('\n'),
    });
  });
  page.on('requestfailed', (request) => {
    const requestUrl = request.url();
    const reason = request.failure()?.errorText || '';
    if (isNoiseRequest(requestUrl, reason)) return;
    failedRequests.push({ url: requestUrl, reason, local: isLocalUrl(requestUrl) });
  });
  page.on('response', (response) => {
    const requestUrl = response.url();
    if (response.status() < 400) return;
    if (isNoiseRequest(requestUrl)) return;
    failedRequests.push({ url: requestUrl, reason: `HTTP ${response.status()}`, local: isLocalUrl(requestUrl) });
  });

  let fatal = null;
  let data = null;
  const timings = { fontsReady: false, imagesComplete: false, networkIdle: false };

  try {
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  } catch (error) {
    fatal = `navigation failed: ${error.message}`;
  }

  if (!fatal) {
    timings.fontsReady = await page
      .evaluate(() =>
        Promise.race([
          document.fonts.ready.then(() => true),
          new Promise((resolvePromise) => setTimeout(() => resolvePromise(false), 5000)),
        ]),
      )
      .catch(() => false);

    // Scroll through the document to trigger lazy images and scroll reveals.
    await page
      .evaluate(async () => {
        const step = Math.max(400, Math.round(window.innerHeight * 0.8));
        let guard = 0;
        while (guard < 120) {
          const height = document.documentElement.scrollHeight;
          if (window.scrollY + window.innerHeight >= height) break;
          window.scrollTo(0, window.scrollY + step);
          guard += 1;
          await new Promise((resolvePromise) => setTimeout(resolvePromise, 40));
        }
        window.scrollTo(0, 0);
        await new Promise((resolvePromise) => setTimeout(resolvePromise, 80));
      })
      .catch(() => {});

    timings.imagesComplete = await page
      .waitForFunction(() => [...document.images].every((img) => img.complete), undefined, {
        timeout: 10000,
      })
      .then(() => true)
      .catch(() => false);

    timings.networkIdle = await page
      .waitForLoadState('networkidle', { timeout: 15000 })
      .then(() => true)
      .catch(() => false);

    try {
      data = await page.evaluate(collectPageData);
    } catch (error) {
      fatal = `page evaluation failed: ${error.message}`;
    }
  }

  await mkdir(workDir, { recursive: true });
  const screenshots = {};
  try {
    if (label === 'desktop') {
      await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      await page.waitForTimeout(120);
      screenshots.desktopFull = join(workDir, 'desktop-full.png');
      await page.screenshot({ path: screenshots.desktopFull, fullPage: true, animations: 'disabled' });
      const dims = await page.evaluate(() => ({
        height: document.documentElement.scrollHeight,
        viewport: window.innerHeight,
      }));
      const positions = [
        ['desktopHero', 0],
        ['desktopMid', Math.max(0, Math.round((dims.height - dims.viewport) / 2))],
        ['desktopFooter', Math.max(0, dims.height - dims.viewport)],
      ];
      for (const [key, y] of positions) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(150);
        screenshots[key] = join(workDir, `${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}.png`);
        await page.screenshot({ path: screenshots[key], animations: 'disabled' });
      }
    } else if (wantsGallery) {
      await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      await page.waitForTimeout(120);
      screenshots.mobileFull = join(workDir, 'mobile-full.png');
      await page.screenshot({ path: screenshots.mobileFull, fullPage: true, animations: 'disabled' });
    }
  } catch (error) {
    fatal = fatal ? `${fatal}; screenshot failed: ${error.message}` : `screenshot failed: ${error.message}`;
  }

  await context.close();
  return {
    data,
    fatal,
    runtime: { consoleErrors, pageErrors, failedRequests, timings },
    screenshots,
  };
}

/* ----------------------------------------------------------- image utils */

function parseHttpUrl(raw, baseUrl) {
  let parsed;
  try {
    parsed = new URL(raw, baseUrl);
  } catch {
    return { kind: 'invalid' };
  }
  if (parsed.protocol === 'data:') return { kind: 'data' };
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { kind: 'other', protocol: parsed.protocol, href: parsed.href };
  }
  return {
    kind: 'http',
    href: parsed.href,
    // Query strings are cache-busters on Vite; the binary identity is origin+path.
    key: `${parsed.origin}${parsed.pathname}`,
  };
}

function projectFilePath(url) {
  if (!LOCAL_HOSTS.has(url.hostname)) return null;
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = url.pathname;
  }
  let target;
  if (pathname.startsWith('/@fs/')) {
    let rest = pathname.slice('/@fs/'.length);
    if (!rest.startsWith('/')) rest = `/${rest}`;
    target = rest;
  } else {
    if (pathname.endsWith('/')) pathname += 'index.html';
    target = resolve(ROOT, `.${pathname}`);
  }
  const rel = relative(ROOT, target);
  if (rel.startsWith('..') || isAbsolute(rel)) return { path: target, outside: true };
  return { path: target, outside: false };
}

async function sha256File(path) {
  try {
    const info = await stat(path);
    if (!info.isFile()) return { error: 'not a file' };
    const digest = createHash('sha256').update(await readFile(path)).digest('hex');
    return { hash: `sha256:${digest}` };
  } catch (error) {
    return { error: error.code || error.message };
  }
}

function mergeImageUsages(desktopData, mobileData, pageUrl) {
  const usages = new Map();

  const add = (key, base, visible, displayWidth, displayHeight, viewportLabel) => {
    const existing = usages.get(key);
    const entry = existing ?? {
      ...base,
      visible: false,
      viewports: [],
      displays: [],
      naturalWidth: base.naturalWidth || 0,
      naturalHeight: base.naturalHeight || 0,
      complete: !!base.complete,
    };
    entry.visible = entry.visible || visible;
    if (!entry.viewports.includes(viewportLabel)) entry.viewports.push(viewportLabel);
    if (displayWidth > 0 && displayHeight > 0) {
      entry.displays.push({ viewport: viewportLabel, width: displayWidth, height: displayHeight });
    }
    if (base.naturalWidth > entry.naturalWidth) entry.naturalWidth = base.naturalWidth;
    if (base.naturalHeight > entry.naturalHeight) entry.naturalHeight = base.naturalHeight;
    entry.complete = entry.complete || !!base.complete;
    if (!entry.assetId && base.assetId) entry.assetId = base.assetId;
    usages.set(key, entry);
  };

  const addViewport = (data, viewportLabel) => {
    if (!data) return;
    for (const img of data.images?.imgs ?? []) {
      const parsed = img.src ? parseHttpUrl(img.src, pageUrl) : { kind: 'empty' };
      const key = `img:${img.index}:${parsed.kind === 'http' ? parsed.key : img.src || 'empty'}`;
      add(
        key,
        {
          kind: 'img',
          tag: 'img',
          cls: '',
          pseudo: null,
          rawUrl: img.src,
          parsed,
          assetId: img.assetId || null,
          alt: img.alt,
          loading: img.loading,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          complete: img.complete,
        },
        img.visible,
        img.displayWidth,
        img.displayHeight,
        viewportLabel,
      );
    }
    for (const bg of data.images?.backgrounds ?? []) {
      if (!bg.visible) continue;
      const parsed = parseHttpUrl(bg.url, pageUrl);
      const key = `bg:${bg.elementIndex}:${bg.pseudo || 'self'}:${parsed.kind === 'http' ? parsed.key : bg.url}`;
      add(
        key,
        {
          kind: 'background',
          tag: bg.tag,
          cls: bg.cls,
          pseudo: bg.pseudo,
          rawUrl: bg.url,
          parsed,
          assetId: bg.assetId || null,
          alt: null,
          loading: '',
        },
        bg.visible,
        bg.displayWidth,
        bg.displayHeight,
        viewportLabel,
      );
    }
  };

  addViewport(desktopData, 'desktop');
  addViewport(mobileData, 'mobile');
  return [...usages.values()];
}

function labelUsage(usage) {
  const where = usage.kind === 'img' ? `img#${usage.tag}` : `background ${usage.tag}${usage.pseudo || ''}`;
  return `${usage.assetId || '(no data-asset-id)'} @ ${where}`;
}

function reuseReason(itemsById, usage) {
  if (!usage.assetId) return null;
  const item = itemsById.get(usage.assetId);
  const reuse = item?.approvedReuse;
  if (!reuse || typeof reuse !== 'object') return null;
  const reason = reuse.narrative || reuse.reason;
  if (typeof reason === 'string' && reason.trim()) return reason.trim();
  if (Array.isArray(reuse.locations) && reuse.locations.length > 0) {
    return `locations recorded: ${reuse.locations.join(', ')}`;
  }
  return null;
}

/* -------------------------------------------------------------- analysis */

function analyseRoot(root) {
  if (!root) {
    fail('root.attributes', 'no page data collected; root declarations could not be read');
    return;
  }
  if (!root.artifact) {
    fail('root.data-artifact', 'missing data-artifact on <html> (expected "report" or "deck")');
  } else if (root.artifact !== 'report' && root.artifact !== 'deck') {
    fail('root.data-artifact', `data-artifact="${root.artifact}" is not "report" or "deck"`);
  }
  if (!root.bgSystems) {
    fail(
      'root.data-bg-systems',
      'missing data-bg-systems on <html> (declare 2–3 comma-separated background-system ids)',
    );
  }
  if (!root.typeSystems) {
    fail(
      'root.data-type-systems',
      'missing data-type-systems on <html> (declare 3–5 comma-separated font-color system ids)',
    );
  }
  if (root.fontCount === null || root.fontCount === undefined || root.fontCount === '') {
    fail('root.data-font-count', 'missing data-font-count on <html> (number of distinct rendered families)');
  } else if (!/^\d+$/.test(String(root.fontCount).trim())) {
    fail('root.data-font-count', `data-font-count="${root.fontCount}" is not an integer`);
  }
}

function splitIds(value) {
  return String(value || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function analyseBackgrounds(backgrounds, declaredAttr) {
  if (!backgrounds || backgrounds.error) {
    fail('backgrounds.collect', `background systems could not be read: ${backgrounds?.error || 'no data'}`);
    return { declared: splitIds(declaredAttr), rendered: [], sections: [] };
  }
  const declared = splitIds(declaredAttr);
  const rendered = backgrounds.renderedIds ?? [];
  const sections = backgrounds.sections ?? [];

  if (declared.length > 0 && (declared.length < 2 || declared.length > 3)) {
    fail(
      'backgrounds.declared-count',
      `data-bg-systems declares ${declared.length} id(s) (${declared.join(', ')}); exactly 2–3 required`,
    );
  }
  if (sections.length === 0) {
    fail('backgrounds.sections', 'no [data-bg-system] sections found; top-level sections must declare one');
  }
  if (rendered.length < 2 || rendered.length > 3) {
    fail(
      'backgrounds.rendered-count',
      `${rendered.length} distinct [data-bg-system] id(s) rendered (${rendered.join(', ') || 'none'}); 2–3 required`,
    );
  }
  if (declared.length > 0) {
    const missing = declared.filter((id) => !rendered.includes(id));
    const unexpected = rendered.filter((id) => !declared.includes(id));
    if (missing.length || unexpected.length) {
      fail(
        'backgrounds.declared-match',
        `declared/rendered mismatch: declared-not-rendered [${missing.join(', ')}] · rendered-not-declared [${unexpected.join(', ')}]`,
      );
    }
  }
  for (const section of sections) {
    const hasMaterial = section.filter && section.filter !== 'none';
    const passes = section.gradientCount >= 2 || (hasMaterial && section.gradientCount >= 1);
    if (!passes) {
      fail(
        'backgrounds.layers',
        `section #${section.index} (${section.id || 'empty id'}) has ${section.gradientCount} gradient layer(s)` +
          `${hasMaterial ? ` and filter "${section.filter}"` : ' and no filter'}; ` +
          'requires ≥2 gradient layers, or a non-none filter plus ≥1 gradient',
      );
    }
  }
  return { declared, rendered, sections };
}

function analyseFonts(fonts, declaredCount) {
  if (!fonts || fonts.error) {
    fail('fonts.collect', `font faces could not be read: ${fonts?.error || 'no data'}`);
    return { faceCount: 0, faces: [] };
  }
  const faces = fonts.faces ?? [];
  const faceCount = faces.length;
  if (faceCount < 5 || faceCount > 15) {
    fail(
      'fonts.count',
      `${faceCount} distinct rendered families (${faces.map((face) => face.family).join(', ') || 'none'}); 5–15 required`,
    );
  }
  const parsedDeclared = Number.parseInt(String(declaredCount ?? '').trim(), 10);
  if (Number.isInteger(parsedDeclared) && parsedDeclared !== faceCount) {
    fail(
      'fonts.declared-match',
      `data-font-count="${parsedDeclared}" but ${faceCount} distinct rendered families detected`,
    );
  }
  const statuses = fonts.documents?.statuses ?? {};
  if (statuses.error > 0) {
    fail('fonts.load-error', `${statuses.error} document.fonts entr(ies) report status "error"`);
  }
  const unavailable = Object.entries(fonts.checks ?? {})
    .filter(([, ok]) => ok === false)
    .map(([family]) => family);
  if (unavailable.length > 0) {
    warn(
      'fonts.availability',
      `document.fonts.check() returned false for ${unavailable.length} family(ies): ${excerpt(unavailable)}`,
    );
  }
  return { faceCount, faces };
}

function analyseTypeSystems(typeSystems, declaredAttr) {
  if (!typeSystems || typeSystems.error) {
    fail('type-systems.collect', `type systems could not be read: ${typeSystems?.error || 'no data'}`);
    return { declared: splitIds(declaredAttr), used: [] };
  }
  const declared = splitIds(declaredAttr);
  const used = typeSystems.usedIds ?? [];
  const allIds = [...new Set((typeSystems.blocks ?? []).map((block) => block.id).filter(Boolean))];

  if (used.length < 3 || used.length > 5) {
    fail(
      'type-systems.count',
      `${used.length} distinct visible [data-type-system] id(s) (${used.join(', ') || 'none'}); 3–5 required`,
    );
  }
  if (declared.length > 0) {
    if (declared.length < 3 || declared.length > 5) {
      fail(
        'type-systems.declared-count',
        `data-type-systems declares ${declared.length} id(s); 3–5 required`,
      );
    }
    const missing = declared.filter((id) => !used.includes(id));
    const unexpected = used.filter((id) => !declared.includes(id));
    if (missing.length || unexpected.length) {
      fail(
        'type-systems.declared-match',
        `declared/used mismatch: declared-not-visible [${missing.join(', ')}] · used-not-declared [${unexpected.join(', ')}]`,
      );
    }
    const declaredButHidden = declared.filter((id) => allIds.includes(id) && !used.includes(id));
    if (declaredButHidden.length > 0) {
      warn(
        'type-systems.hidden',
        `declared type system(s) present but without visible text: ${excerpt(declaredButHidden)}`,
      );
    }
  }
  return { declared, used, allIds };
}

function analyseBody(body) {
  if (!body || body.error) {
    fail('type.body', `body text could not be sampled: ${body?.error || 'no data'}`);
    return;
  }
  if (body.candidateCount === 0) {
    warn('type.body', 'no body-text samples found (p / li / body type roles); size and contrast NOT_VERIFIED');
    return;
  }
  if (body.sizeFailures > 0) {
    const examples = (body.samples ?? []).filter((sample) => sample.belowSize);
    fail(
      'type.body-size',
      `${body.sizeFailures}/${body.sampled} sampled body text(s) below ${body.threshold}px: ` +
        excerpt(examples, 3, (s) => `"${s.text}" ${s.fontSize}px`),
    );
  }
  if (body.contrastFailures > 0) {
    const examples = (body.samples ?? []).filter((sample) => sample.belowContrast);
    fail(
      'type.body-contrast',
      `${body.contrastFailures}/${body.sampled} sampled body text(s) below 4.5:1: ` +
        excerpt(examples, 3, (s) => `"${s.text}" ${s.contrast}:1`),
    );
  }
  if (body.contrastUncomputable > 0) {
    warn(
      'type.body-contrast',
      `${body.contrastUncomputable}/${body.sampled} body sample(s) had no computable opaque background; contrast NOT_VERIFIED`,
    );
  }
}

function analyseCards(viewportData, viewportLabel) {
  const cards = viewportData?.cards;
  if (!cards || cards.error) {
    fail('cards.collect', `cards could not be read at ${viewportLabel}: ${cards?.error || 'no data'}`);
    return null;
  }
  const list = cards.cards ?? [];
  const isDesktop = viewportLabel === 'desktop';

  if (list.length === 0) {
    fail('cards.present', `no [data-card] elements visible at ${viewportLabel}`);
    return { count: 0 };
  }

  const violations = [];
  for (const group of cards.duplicateGroups ?? []) {
    const members = group.map((index) => list[index]).filter(Boolean).sort((a, b) => a.index - b.index);
    for (let i = 1; i < members.length; i += 1) {
      if (!members[i].repeat) {
        violations.push({
          card: members[i].index,
          size: `${Math.round(members[i].w)}x${Math.round(members[i].h)}`,
          group: members.map((member) => member.index),
        });
      }
    }
  }

  if (isDesktop) {
    if (violations.length > 0) {
      fail(
        'cards.duplicate-rect',
        `${violations.length} duplicate width×height card rect(s) without data-card-repeat: ` +
          excerpt(violations, 4, (v) => `card#${v.card} ${v.size} (group ${v.group.join(',')})`),
      );
    }
  } else if ((cards.adjacentDuplicates ?? 0) > 0) {
    fail(
      'cards.mobile-adjacent',
      `${cards.adjacentDuplicates} adjacent card pair(s) share width×height at ${viewportLabel}: ` +
        excerpt(cards.adjacentExamples ?? [], 3, (pair) => pair.map((i) => `#${i}`).join('/')),
    );
  }

  const shapes = [...new Set(list.map((card) => card.shape).filter(Boolean))];
  if (shapes.length < 3) {
    fail(
      'cards.shapes',
      `${shapes.length} distinct data-shape value(s) at ${viewportLabel} (${shapes.join(', ') || 'none'}); ≥3 required`,
    );
  }

  if (isDesktop) {
    const grids = cards.grids ?? [];
    if (grids.length < 2) {
      fail(
        'cards.grids',
        `${grids.length} distinct data-grid structure(s) among visible card containers (${grids.join(', ') || 'none'}); ≥2 required`,
      );
    }
  }

  const spanOrOverlap = list.some(
    (card) => (card.span && card.span.trim()) || card.overlap,
  );
  if (!spanOrOverlap) {
    fail(
      'cards.span-overlap',
      `no card declares data-span or data-overlap at ${viewportLabel}; at least one spanning/overlapping card required`,
    );
  }

  const nested = list.filter((card) => card.nested);
  if (nested.length > 0) {
    warn(
      'cards.nesting',
      `${nested.length} [data-card] element(s) nested inside another [data-card] at ${viewportLabel}`,
    );
  }

  const missingKinds = list.filter((card) => !card.kind);
  if (missingKinds.length > 0) {
    warn(
      'cards.kind',
      `${missingKinds.length}/${list.length} card(s) at ${viewportLabel} lack data-card-kind (card grammar G7)`,
    );
  }

  if (isDesktop) {
    const scored = list
      .map((card) => ({
        index: card.index,
        kind: card.kind || '(no kind)',
        shape: card.shape || '(no shape)',
        area: Math.round(card.w * card.h),
        contrast: card.contrast || 1,
        score: Math.round(card.w * card.h * (card.contrast || 1)),
      }))
      .sort((a, b) => b.score - a.score);
    const focal = scored[0];
    const secondaryCount = scored.filter(
      (card) => card !== focal && card.area >= focal.area * 0.25 && card.area <= focal.area * 0.7,
    ).length;
    const areaTie = scored.some(
      (card) => card !== focal && Math.abs(card.area - focal.area) <= focal.area * 0.1,
    );
    if (areaTie) {
      warn('cards.focal', 'two cards sit within 10% of each other in area; focal card is ambiguous (G5)');
    }
    if (secondaryCount < 2 || secondaryCount > 4) {
      warn(
        'cards.focal',
        `${secondaryCount} secondary card(s) at 0.25–0.7× focal area; 2–4 expected (G5)`,
      );
    }
    return {
      count: list.length,
      shapes,
      grids: cards.grids ?? [],
      duplicateGroups: (cards.duplicateGroups ?? []).length,
      duplicateViolations: violations.length,
      spanOverlap: spanOrOverlap,
      focal,
      secondaryCount,
      areaTie,
      kinds: list.reduce((acc, card) => {
        const key = card.kind || '(none)';
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {}),
    };
  }

  return {
    count: list.length,
    shapes,
    distinctWidths: new Set(list.map((card) => Math.round(card.w))).size,
    adjacentDuplicates: cards.adjacentDuplicates ?? 0,
    duplicateGroups: (cards.duplicateGroups ?? []).length,
  };
}

function analyseOverflow(overflow, headings, viewportLabel) {
  if (!overflow || overflow.error) {
    fail('overflow.collect', `horizontal overflow could not be measured at ${viewportLabel}: ${overflow?.error || 'no data'}`);
    return;
  }
  if (overflow.scrollWidth > overflow.clientWidth + 1) {
    fail(
      'overflow.horizontal',
      `${viewportLabel}: document scrollWidth ${overflow.scrollWidth} > clientWidth ${overflow.clientWidth} (+${overflow.delta}px); ` +
        `offenders: ${excerpt(overflow.offenders ?? [], 5, (el) => `<${el.tag}${el.cls ? `.${el.cls.split(/\s+/)[0]}` : ''}> ${el.left}–${el.right}px "${el.text}"`)}`,
    );
  }
  if (!headings || headings.error) {
    warn('overflow.headings', `heading clipping could not be checked at ${viewportLabel}`);
    return;
  }
  if ((headings.clippedCount ?? 0) > 0) {
    fail(
      'overflow.heading-clip',
      `${viewportLabel}: ${headings.clippedCount} key heading(s) clipped by overflow: ` +
        excerpt(headings.clipped ?? [], 4, (h) => `<${h.tag}> "${h.text}" ${h.scroll.join('×')} > ${h.client.join('×')}`),
    );
  }
}

function analyseRuntime(result, viewportLabel) {
  if (!result) return;
  if (result.fatal) fail('runtime.navigation', `${viewportLabel}: ${result.fatal}`);
  const runtime = result.runtime ?? {};
  if (!result.data && !result.fatal) {
    fail('runtime.collect', `${viewportLabel}: page data was not collected`);
  }
  const consoleErrors = runtime.consoleErrors ?? [];
  if (consoleErrors.length > 0) {
    fail(
      'runtime.console',
      `${viewportLabel}: ${consoleErrors.length} console error(s): ` +
        excerpt(consoleErrors, 4, (error) => error.text.slice(0, 120)),
    );
  }
  const pageErrors = runtime.pageErrors ?? [];
  if (pageErrors.length > 0) {
    fail(
      'runtime.pageerror',
      `${viewportLabel}: ${pageErrors.length} page error(s): ` +
        excerpt(pageErrors, 4, (error) => error.message.slice(0, 120)),
    );
  }
  const failed = runtime.failedRequests ?? [];
  const localFailures = failed.filter((request) => request.local);
  const remoteFailures = failed.filter((request) => !request.local);
  if (localFailures.length > 0) {
    fail(
      'runtime.failed-requests',
      `${viewportLabel}: ${localFailures.length} failed local request(s): ` +
        excerpt(localFailures, 4, (request) => `${request.reason} ${request.url}`),
    );
  }
  if (remoteFailures.length > 0) {
    warn(
      'runtime.remote-failures',
      `${viewportLabel}: ${remoteFailures.length} failed remote request(s): ` +
        excerpt(remoteFailures, 3, (request) => `${request.reason} ${request.url}`),
    );
  }
  const timings = runtime.timings ?? {};
  if (!timings.fontsReady) {
    warn('runtime.fonts-ready', `${viewportLabel}: document.fonts.ready did not settle within 5s`);
  }
  if (!timings.imagesComplete) {
    warn('runtime.images-loading', `${viewportLabel}: not all images reported complete within 10s`);
  }
  if (!timings.networkIdle) {
    warn('runtime.networkidle', `${viewportLabel}: networkidle not reached within 15s`);
  }
}

async function analyseImages(usages, manifest) {
  const summary = {
    usageCount: 0,
    httpUsageCount: 0,
    uniqueUrls: 0,
    uniqueHashes: 0,
    broken: 0,
    missingAssetId: 0,
    duplicateUrls: [],
    duplicateHashes: [],
    resolutionFailures: [],
    resolutionWarnings: [],
    items: [],
  };
  if (!usages) return summary;

  const itemsById = new Map();
  if (manifest && Array.isArray(manifest.items)) {
    for (const item of manifest.items) {
      if (item && typeof item.id === 'string') itemsById.set(item.id, item);
    }
  }

  const httpUsages = [];
  const broken = [];
  const missingIds = [];
  const remote = new Set();
  const unhashable = [];

  for (const usage of usages) {
    summary.usageCount += 1;
    const parsed = usage.parsed || { kind: 'empty' };

    if (usage.kind === 'img') {
      if (usage.visible && (!usage.complete || usage.naturalWidth === 0)) {
        broken.push(usage);
      }
      if (parsed.kind === 'http' && usage.naturalWidth > 0 && usage.displays.length > 0) {
        let worst = Infinity;
        let worstDisplay = null;
        for (const view of usage.displays) {
          if (view.width < 1 || view.height < 1) continue;
          const ratio = Math.min(
            usage.naturalWidth / view.width,
            usage.naturalHeight / view.height,
          );
          if (ratio < worst) {
            worst = ratio;
            worstDisplay = view;
          }
        }
        if (Number.isFinite(worst)) {
          const record = {
            assetId: usage.assetId,
            url: usage.rawUrl,
            ratio: Math.round(worst * 100) / 100,
            natural: `${usage.naturalWidth}×${usage.naturalHeight}`,
            displayed: `${Math.round(worstDisplay.width)}×${Math.round(worstDisplay.height)}`,
            viewport: worstDisplay.viewport,
          };
          if (worst < 1) summary.resolutionFailures.push(record);
          else if (worst < 1.5) summary.resolutionWarnings.push(record);
        }
      }
    }

    if (parsed.kind === 'http') {
      usage.parsed = parsed;
      httpUsages.push(usage);
      summary.httpUsageCount += 1;
    } else if (parsed.kind === 'data') {
      if (usage.kind === 'img') unhashable.push(usage);
    } else if (parsed.kind === 'other') {
      unhashable.push(usage);
    }
  }

  for (const usage of usages) {
    if (usage.visible && !usage.assetId) missingIds.push(usage);
  }
  summary.broken = broken.length;
  summary.missingAssetId = missingIds.length;

  if (broken.length > 0) {
    fail(
      'images.broken',
      `${broken.length} visible image(s) failed to load or have naturalWidth 0: ` +
        excerpt(broken, 4, (usage) => `${usage.rawUrl || '(empty src)'} (${labelUsage(usage)})`),
    );
  }
  if (missingIds.length > 0) {
    fail(
      'images.asset-id',
      `${missingIds.length} visible rendered asset(s) missing data-asset-id: ` +
        excerpt(missingIds, 5, labelUsage),
    );
  }
  if (unhashable.length > 0) {
    warn(
      'images.unhashable',
      `${unhashable.length} image usage(s) with data:/blob:/non-http URLs cannot be hashed or verified as vendored files`,
    );
  }

  /* resolve local files and hash ----------------------------------------- */
  const hashCache = new Map();
  for (const usage of httpUsages) {
    const parsed = usage.parsed;
    const file = projectFilePath(new URL(parsed.href));
    if (!file) {
      remote.add(parsed.key);
      usage.remote = true;
      continue;
    }
    if (file.outside) {
      fail(
        'images.outside-project',
        `asset URL escapes the project root: ${parsed.href}`,
      );
      usage.unresolved = 'outside project';
      continue;
    }
    if (!hashCache.has(file.path)) hashCache.set(file.path, await sha256File(file.path));
    const hashed = hashCache.get(file.path);
    if (hashed.error) {
      usage.unresolved = hashed.error;
      fail(
        'images.unresolved',
        `local asset file missing/unreadable for ${parsed.href} (resolved ${forJson(file.path)}): ${hashed.error}`,
      );
    } else {
      usage.hash = hashed.hash;
      usage.file = forJson(file.path);
    }
  }
  if (remote.size > 0) {
    warn(
      'images.remote',
      `${remote.size} remote image URL(s) detected; offline delivery requires vendored local files: ${excerpt([...remote])}`,
    );
  }

  /* duplicate URLs -------------------------------------------------------- */
  const byUrl = new Map();
  for (const usage of httpUsages) {
    const key = usage.parsed.key;
    byUrl.set(key, [...(byUrl.get(key) ?? []), usage]);
  }
  for (const [key, group] of byUrl) {
    if (group.length < 2) continue;
    const reason = group.length === 2 ? reuseReason(itemsById, group[0]) ?? reuseReason(itemsById, group[1]) : null;
    const payload = {
      url: key,
      usageCount: group.length,
      usages: group.map(labelUsage),
    };
    summary.duplicateUrls.push(payload);
    if (reason) {
      info('images.duplicate-url', `approvedReuse: ${key} rendered ${group.length}× — ${reason}`);
    } else {
      fail(
        'images.duplicate-url',
        `same image URL rendered ${group.length} times (one binary must appear once): ${key} — ${excerpt(group, 4, labelUsage)}`,
      );
    }
  }

  /* duplicate binary hashes ---------------------------------------------- */
  const byHash = new Map();
  for (const usage of httpUsages) {
    if (!usage.hash) continue;
    byHash.set(usage.hash, [...(byHash.get(usage.hash) ?? []), usage]);
  }
  for (const [hash, group] of byHash) {
    if (group.length < 2) continue;
    const distinctUrls = new Set(group.map((usage) => usage.parsed.key));
    if (distinctUrls.size < 2) continue; // already reported as duplicate URL
    const reason = group.length === 2 ? reuseReason(itemsById, group[0]) ?? reuseReason(itemsById, group[1]) : null;
    const payload = {
      hash,
      usageCount: group.length,
      urls: [...distinctUrls],
      usages: group.map(labelUsage),
    };
    summary.duplicateHashes.push(payload);
    if (reason) {
      info('images.duplicate-hash', `approvedReuse: ${hash.slice(0, 20)}… used ${group.length}× — ${reason}`);
    } else {
      fail(
        'images.duplicate-hash',
        `same binary (${hash.slice(0, 20)}…) rendered via ${distinctUrls.size} distinct URLs: ` +
          excerpt([...distinctUrls], 4),
      );
    }
  }
  summary.uniqueUrls = byUrl.size;
  summary.uniqueHashes = byHash.size;

  summary.items = usages.slice(0, 300).map((usage) => ({
    key: usage.key,
    kind: usage.kind,
    tag: usage.tag,
    cls: usage.cls,
    pseudo: usage.pseudo,
    assetId: usage.assetId,
    url: usage.rawUrl,
    visible: usage.visible,
    viewports: usage.viewports,
    natural: usage.naturalWidth ? `${usage.naturalWidth}×${usage.naturalHeight}` : null,
    file: usage.file ?? null,
    hash: usage.hash ?? null,
    remote: !!usage.remote,
    unresolved: usage.unresolved ?? null,
  }));
  if (usages.length > 300) summary.itemsTruncated = usages.length - 300;

  /* one asset id may not address two different binaries ------------------- */
  const idToUrls = new Map();
  for (const usage of httpUsages) {
    if (!usage.assetId) continue;
    idToUrls.set(usage.assetId, [...(idToUrls.get(usage.assetId) ?? []), usage.parsed.key]);
  }
  for (const [id, urls] of idToUrls) {
    const unique = [...new Set(urls)];
    if (unique.length > 1) {
      fail(
        'images.asset-id-collision',
        `data-asset-id="${id}" points at ${unique.length} different files: ${excerpt(unique, 4)}`,
      );
    }
  }

  /* resolution ------------------------------------------------------------ */
  if (summary.resolutionFailures.length > 0) {
    fail(
      'images.resolution',
      `${summary.resolutionFailures.length} image(s) below 1× displayed size: ` +
        excerpt(summary.resolutionFailures, 4, (entry) => `${entry.url} ${entry.ratio}× (${entry.natural} → ${entry.displayed})`),
    );
  }
  if (summary.resolutionWarnings.length > 0) {
    warn(
      'images.resolution',
      `${summary.resolutionWarnings.length} image(s) between 1× and 1.5× displayed size: ` +
        excerpt(summary.resolutionWarnings, 4, (entry) => `${entry.url} ${entry.ratio}×`),
    );
  }

  /* manifest validation --------------------------------------------------- */
  if (manifest) {
    const items = Array.isArray(manifest.items) ? manifest.items : [];
    const manifestIds = new Set(items.map((item) => item?.id).filter(Boolean));
    const usedById = new Map();
    for (const usage of usages) {
      if (!usage.assetId) continue;
      usedById.set(usage.assetId, [...(usedById.get(usage.assetId) ?? []), usage]);
    }
    const unknown = [...usedById.keys()].filter((id) => !manifestIds.has(id));
    if (unknown.length > 0) {
      fail(
        'manifest.unknown-id',
        `${unknown.length} data-asset-id(s) not present in the manifest: ${excerpt(unknown)}`,
      );
    }
    const counts = [];
    for (const [id, itemUsages] of usedById) {
      if (!manifestIds.has(id)) continue;
      if (itemUsages.length > 1) {
        const reason = reuseReason(itemsById, itemUsages[0]);
        if (!reason) {
          fail(
            'manifest.usage-count',
            `manifest item "${id}" rendered ${itemUsages.length}× (expected exactly 1; needs approvedReuse): ` +
              excerpt(itemUsages, 4, labelUsage),
          );
        }
      }
      counts.push(itemUsages.length);
    }
    const unused = items.filter((item) => item?.id && !usedById.has(item.id)).map((item) => item.id);
    if (unused.length > 0) {
      warn(
        'manifest.unused',
        `${unused.length} manifest item(s) not rendered on this page (single-page audit; verify other pages): ${excerpt(unused)}`,
      );
    }
    summary.manifest = {
      path: forJson(resolve(process.cwd(), options.requireManifest)),
      itemCount: items.length,
      usedIds: usedById.size,
      unknown: unknown.length,
      unused: unused.length,
    };
  }

  return summary;
}

/* ------------------------------------------------------------------ main */

await mkdir(workDir, { recursive: true });

let manifest = null;
if (options.requireManifest) {
  const manifestPath = resolve(process.cwd(), options.requireManifest);
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.items)) {
      fail('manifest.read', `${forJson(manifestPath)} must be a JSON object with an items array`);
      manifest = null;
    }
  } catch (error) {
    fail('manifest.read', `cannot read manifest ${forJson(manifestPath)}: ${error.message}`);
    manifest = null;
  }
}

let browser = null;
let desktop = null;
let mobile = null;

try {
  browser = await chromium.launch();

  desktop = await auditViewport(browser, 'desktop', desktopViewport, options.url, true);
  analyseRuntime(desktop, 'desktop');
  const mobileResult = await auditViewport(browser, 'mobile', mobileViewport, options.url, true);
  mobile = mobileResult;
  analyseRuntime(mobile, 'mobile');

  const desktopData = desktop.data;
  const mobileData = mobile.data;

  analyseRoot(desktopData?.root ?? null);
  const root = desktopData?.root ?? {
    artifact: null,
    bgSystems: null,
    typeSystems: null,
    fontCount: null,
  };

  const backgrounds = analyseBackgrounds(desktopData?.backgrounds, root.bgSystems);
  const fonts = analyseFonts(desktopData?.fonts, root.fontCount);
  const typeSystems = analyseTypeSystems(desktopData?.typeSystems, root.typeSystems);
  analyseBody(desktopData?.body);

  const cardsDesktop = analyseCards(desktopData, 'desktop');
  if (!mobileData?.cards) {
    fail('cards.mobile', 'mobile card gates were not run because the mobile page audit produced no card data');
  } else {
    analyseCards(mobileData, 'mobile');
  }

  analyseOverflow(desktopData?.overflow, desktopData?.headings, 'desktop');
  analyseOverflow(mobileData?.overflow, mobileData?.headings, 'mobile');

  const usages = mergeImageUsages(desktopData, mobileData, options.url);
  const images = await analyseImages(usages, manifest);

  const screenshots = {
    ...Object.fromEntries(
      Object.entries(desktop.screenshots ?? {}).map(([key, path]) => [key, forJson(path)]),
    ),
    ...Object.fromEntries(
      Object.entries(mobile.screenshots ?? {}).map(([key, path]) => [key, forJson(path)]),
    ),
  };

  const fails = findings.filter((finding) => finding.level === 'fail');
  const warns = findings.filter((finding) => finding.level === 'warn');
  const verdict = fails.length > 0 ? 'FAIL' : warns.length > 0 ? 'CONDITIONAL_PASS' : 'PASS';

  const audit = {
    generatedAt: new Date().toISOString(),
    tool: 'scripts/audit-visual.mjs',
    url: options.url,
    name: options.name,
    artifact: root.artifact,
    viewports: {
      desktop: `${desktopViewport.width}x${desktopViewport.height}`,
      mobile: `${mobileViewport.width}x${mobileViewport.height}`,
    },
    warnOnly: options.warnOnly,
    verdict,
    findings,
    metrics: {
      root,
      backgrounds,
      fonts: {
        faceCount: fonts.faceCount,
        declaredCount: root.fontCount,
        faces: fonts.faces,
        documents: desktopData?.fonts?.documents ?? null,
        checks: desktopData?.fonts?.checks ?? {},
      },
      typeSystems,
      body: desktopData?.body ?? null,
      cards: { desktop: cardsDesktop, mobile: mobileData?.cards ? {
        count: mobileData.cards.cards?.length ?? 0,
        shapes: [...new Set((mobileData.cards.cards ?? []).map((card) => card.shape).filter(Boolean))],
        grids: mobileData.cards.grids ?? [],
        adjacentDuplicates: mobileData.cards.adjacentDuplicates ?? 0,
        duplicateGroups: (mobileData.cards.duplicateGroups ?? []).length,
      } : null },
      images,
      overflow: {
        desktop: desktopData?.overflow ?? null,
        mobile: mobileData?.overflow ?? null,
        headings: {
          desktop: desktopData?.headings ?? null,
          mobile: mobileData?.headings ?? null,
        },
      },
      runtime: {
        desktop: {
          consoleErrors: desktop.runtime?.consoleErrors ?? [],
          pageErrors: desktop.runtime?.pageErrors ?? [],
          failedRequests: desktop.runtime?.failedRequests ?? [],
          timings: desktop.runtime?.timings ?? null,
        },
        mobile: {
          consoleErrors: mobile.runtime?.consoleErrors ?? [],
          pageErrors: mobile.runtime?.pageErrors ?? [],
          failedRequests: mobile.runtime?.failedRequests ?? [],
          timings: mobile.runtime?.timings ?? null,
        },
      },
    },
    screenshots,
  };

  const auditPath = join(workDir, 'audit.json');
  await writeFile(auditPath, `${JSON.stringify(audit, null, 2)}\n`);

  console.log(`audit-visual: ${verdict} — ${options.url}`);
  console.log(
    `  faces ${fonts.faceCount} · bg-systems ${backgrounds.rendered.length} · type-systems ${typeSystems.used.length} · ` +
      `cards ${cardsDesktop?.count ?? 0} · image-usages ${images.usageCount} · duplicates ${images.duplicateUrls.length + images.duplicateHashes.length}`,
  );
  console.log(
    `  overflow desktop ${desktopData?.overflow ? `${desktopData.overflow.delta}px` : 'n/a'} · ` +
      `mobile ${mobileData?.overflow ? `${mobileData.overflow.delta}px` : 'n/a'} · ` +
      `console errors ${(desktop.runtime?.consoleErrors.length ?? 0) + (mobile.runtime?.consoleErrors.length ?? 0)}`,
  );
  for (const finding of findings.filter((entry) => entry.level !== 'info').slice(0, 30)) {
    console.log(`  ${finding.level.toUpperCase()} ${finding.gate}: ${finding.message}`);
  }
  if (findings.length > 30) console.log(`  … ${findings.length - 30} more finding(s) in audit.json`);
  console.log(`  audit: ${forJson(auditPath)}`);
  console.log(
    `  screenshots: ${Object.keys(screenshots).length} file(s) under ${forJson(workDir)}/`,
  );
  if (options.warnOnly && verdict === 'FAIL') {
    console.log('  warn-only: exit 0 (hard failures remain recorded in audit.json)');
  }

  await browser.close();
  browser = null;
  process.exitCode = verdict === 'FAIL' && !options.warnOnly ? 1 : 0;
} catch (error) {
  if (browser) await browser.close().catch(() => {});
  fail('runtime.fatal', error instanceof Error ? error.stack || error.message : String(error));
  const audit = {
    generatedAt: new Date().toISOString(),
    tool: 'scripts/audit-visual.mjs',
    url: options.url,
    name: options.name,
    warnOnly: options.warnOnly,
    verdict: 'FAIL',
    findings,
    metrics: null,
    screenshots: {},
  };
  const auditPath = join(workDir, 'audit.json');
  await writeFile(auditPath, `${JSON.stringify(audit, null, 2)}\n`).catch(() => {});
  console.error(`audit-visual: FAIL (fatal) — ${error instanceof Error ? error.message : String(error)}`);
  console.error(`  audit: ${forJson(auditPath)}`);
  process.exitCode = options.warnOnly ? 0 : 1;
}
