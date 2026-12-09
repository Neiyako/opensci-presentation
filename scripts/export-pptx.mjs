#!/usr/bin/env node
/**
 * Export an OpenSci deck (or any 16:9 HTML deck) to an editable PowerPoint.
 *
 * The exporter never screenshots a slide. It measures the print-mode DOM,
 * rebuilds text as native text frames, backgrounds/decorations as native
 * shapes, images as embedded pictures, and charts as native chart objects
 * when a chart spec is available. Complex figures may be rasterised per
 * element (never the whole slide) and are listed in the fidelity report.
 *
 * Usage:
 *   node scripts/export-pptx.mjs --url http://127.0.0.1:5173/examples/scientific/ --out deck.pptx
 *   node scripts/export-pptx.mjs verify deck.pptx
 */
import { chromium } from '@playwright/test';
import pptxgen from 'pptxgenjs';
import JSZip from 'jszip';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, extname, posix, resolve } from 'node:path';

const PPTX_W = 13.333;
const PPTX_H = 7.5;
const EMU_W = 12192000;
const EMU_H = 6858000;

const VALUE_FLAGS = new Set([
  'url',
  'out',
  'page-selector',
  'width',
  'height',
  'settle',
  'timeout',
  'ea-sans',
  'ea-serif',
  'report',
  'keep-figures',
]);

function usage() {
  console.log(`Editably export an HTML deck to .pptx (no slide screenshots).

  node scripts/export-pptx.mjs --url <deck-url> --out <file.pptx> [options]
  node scripts/export-pptx.mjs verify <file.pptx> [--report <file.json>]

Options:
  --url <url>              Deck URL; ?print=1&export=1 is added automatically.
  --out <path>             Output .pptx path.
  --page-selector <sel>    Slide selector in print mode (default: .deck-print__page).
  --width <px>             Logical canvas width (default: 1600).
  --height <px>            Logical canvas height (default: 900).
  --settle <ms>            Extra wait after fonts/images settle (default: 900).
  --timeout <ms>           Navigation timeout (default: 60000).
  --ea-sans <font>         East Asian sans font (default: PingFang SC on macOS, Microsoft YaHei elsewhere).
  --ea-serif <font>        East Asian serif font (default: Songti SC on macOS, SimSun elsewhere).
  --report <path>          Report path (default: <out>.report.json).
  --keep-figures <dir>     Also write rasterised figure PNGs to this directory.
  --native-charts          Opt in to auto-converting simple ECharts bar/line/pie charts into native PowerPoint charts.
  --no-verify              Skip the generated-file verification pass.
  -h, --help               Show this help.`);
}

function parseArgs(argv) {
  const opts = { command: 'export', verify: true };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    if (!raw.startsWith('--')) {
      if (raw === 'verify') opts.command = 'verify';
      else positional.push(raw);
      continue;
    }
    const [flag, inline] = raw.slice(2).split('=');
    if (flag === 'help') {
      opts.help = true;
      continue;
    }
    if (flag === 'no-verify') {
      opts.verify = false;
      continue;
    }
    if (flag === 'native-charts') {
      opts.nativeCharts = true;
      continue;
    }
    if (!VALUE_FLAGS.has(flag)) throw new Error(`Unknown option: --${flag}`);
    const value = inline ?? argv[(i += 1)];
    if (value === undefined) throw new Error(`Missing value for --${flag}`);
    opts[flag] = value;
  }
  if (opts.command === 'verify' && positional[0]) opts.file = resolve(positional[0]);
  return opts;
}

function withPrintParams(raw) {
  const url = new URL(raw);
  url.searchParams.set('print', '1');
  url.searchParams.set('export', '1');
  return url.toString();
}

function withoutPrintParams(raw) {
  const url = new URL(raw);
  url.searchParams.delete('print');
  url.searchParams.delete('export');
  return url.toString();
}

async function readDeckMeta(context, url) {
  const page = await context.newPage();
  try {
    await page.goto(withoutPrintParams(url), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('.deck[data-ready="true"]', { timeout: 15000 }).catch(() => undefined);
    return await page.evaluate(() =>
      (window.__OPENSCI_DECK__?.options.slides ?? []).map((slide) => ({
        id: slide.id,
        title: slide.title,
        notes: slide.notes ?? '',
      })),
    );
  } catch {
    return [];
  } finally {
    await page.close();
  }
}

async function waitForStable(page, settle) {
  await page.evaluate(async () => {
    await document.fonts.ready.catch(() => undefined);
    const images = [...document.images];
    await Promise.all(
      images.map(
        (img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', resolve, { once: true });
              }),
      ),
    );
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.waitForTimeout(settle);
}

async function extractModel(page, options) {
  return page.evaluate(async (opts) => {
    const { pageSelector, slideWidth, slideHeight, eaSans, eaSerif, nativeCharts } = opts;
    const pages = [...document.querySelectorAll(pageSelector)];
    if (!pages.length) return { pages: [], error: `No elements match ${pageSelector}` };

    const style = document.createElement('style');
    style.setAttribute('data-pptx-export', '');
    style.textContent = `${pageSelector} [data-step]{opacity:1!important;visibility:visible!important;pointer-events:auto!important}`;
    document.head.append(style);
    document
      .querySelectorAll(`${pageSelector} [data-step]`)
      .forEach((el) => el.classList.remove('is-step-pending'));

    const ptPerPx = (13.333 * 72) / slideWidth;
    const BLOCKISH = new Set([
      'ADDRESS', 'ARTICLE', 'ASIDE', 'BLOCKQUOTE', 'DD', 'DETAILS', 'DIALOG', 'DIV', 'DL',
      'DT', 'FIELDSET', 'FIGCAPTION', 'FIGURE', 'FOOTER', 'FORM', 'H1', 'H2', 'H3', 'H4',
      'H5', 'H6', 'HEADER', 'HGROUP', 'HR', 'LI', 'MAIN', 'NAV', 'OL', 'P', 'PRE', 'SECTION',
      'TABLE', 'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR', 'UL',
    ]);
    const SKIP = new Set([
      'SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE', 'HEAD', 'TITLE',
      'INPUT', 'SELECT', 'TEXTAREA', 'OPTION', 'VIDEO', 'AUDIO', 'IFRAME', 'OBJECT', 'EMBED',
    ]);
    const SERIF = /serif|song|times|georgia|garamond|baskerville|playfair|newsreader|fraunces|serif/i;

    const px = (value) => {
      const number = parseFloat(value);
      return Number.isFinite(number) ? number : 0;
    };

    const parseColor = (value) => {
      if (!value) return null;
      const text = String(value).trim().toLowerCase();
      if (text === 'transparent' || text === 'none') return null;
      if (text.startsWith('#')) {
        const hex = text.slice(1);
        if (hex.length === 3) {
          return {
            hex: hex.split('').map((c) => c + c).join('').toUpperCase(),
            a: 1,
          };
        }
        if (hex.length === 6) return { hex: hex.toUpperCase(), a: 1 };
        if (hex.length === 8) return { hex: hex.slice(0, 6).toUpperCase(), a: parseInt(hex.slice(6), 16) / 255 };
        return null;
      }
      const match = text.match(/^rgba?\(([^)]+)\)$/);
      if (!match) return null;
      const parts = match[1].split(/[,/\s]+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return null;
      const alpha = parts.length >= 4 ? parts[3] : 1;
      const hex = parts
        .slice(0, 3)
        .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
      return { hex, a: alpha };
    };

    const splitTopLevel = (value) => {
      const parts = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < value.length; i += 1) {
        const ch = value[i];
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        else if (ch === ',' && depth === 0) {
          parts.push(value.slice(start, i).trim());
          start = i + 1;
        }
      }
      parts.push(value.slice(start).trim());
      return parts.filter(Boolean);
    };

    const parseGradient = (value) => {
      if (!value || value === 'none') return null;
      const match = value.match(/^(linear|radial)-gradient\((.*)\)$/s);
      if (!match) return null;
      const kind = match[1];
      const args = splitTopLevel(match[2]);
      let angle = 180;
      let center = null;
      if (kind === 'linear') {
        const first = args[0];
        if (/^-?[\d.]+deg$/.test(first)) {
          angle = parseFloat(first);
          args.shift();
        } else if (first.startsWith('to ')) {
          const dir = first.slice(3).trim();
          angle = { top: 0, right: 90, bottom: 180, left: 270 }[dir.split(/\s+/)[0]] ?? 180;
          if (/top/.test(dir) && /right/.test(dir)) angle = 45;
          if (/bottom/.test(dir) && /right/.test(dir)) angle = 135;
          if (/bottom/.test(dir) && /left/.test(dir)) angle = 225;
          if (/top/.test(dir) && /left/.test(dir)) angle = 315;
          args.shift();
        }
      } else {
        const at = args[0].match(/at\s+([\d.]+)%\s+([\d.]+)%/);
        if (at) {
          center = { x: parseFloat(at[1]) / 100, y: parseFloat(at[2]) / 100 };
          args.shift();
        }
      }
      const stops = [];
      for (const raw of args) {
        const posMatch = raw.match(/\s+(-?[\d.]+)%\s*$/);
        const colorText = posMatch ? raw.slice(0, posMatch.index).trim() : raw;
        const color = parseColor(colorText);
        if (!color) continue;
        stops.push({ ...color, pos: posMatch ? parseFloat(posMatch[1]) / 100 : null });
      }
      if (stops.length < 2) return null;
      if (stops[0].pos == null) stops[0].pos = 0;
      if (stops[stops.length - 1].pos == null) stops[stops.length - 1].pos = 1;
      let last = stops[0].pos;
      let lastIndex = 0;
      for (let i = 1; i < stops.length; i += 1) {
        if (stops[i].pos == null) continue;
        const steps = i - lastIndex;
        for (let j = lastIndex + 1; j < i; j += 1) {
          stops[j].pos = last + ((stops[i].pos - last) * (j - lastIndex)) / steps;
        }
        last = stops[i].pos;
        lastIndex = i;
      }
      return {
        kind,
        angle: ((angle % 360) + 360) % 360,
        center,
        stops: stops.map((stop) => ({
          hex: stop.hex,
          a: stop.a,
          pos: Math.max(0, Math.min(1, stop.pos ?? 0)),
        })),
      };
    };

    const firstFamily = (value) =>
      String(value || '')
        .split(',')
        .map((part) => part.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)[0] || 'Arial';

    const mapFace = (value) => firstFamily(value).replace(/\s+Variable$/i, '');

    const isSerif = (family) => {
      if (/sans|grotesk|gothic|inter|archivo|helvetica|arial|mono/i.test(family)) return false;
      return SERIF.test(family);
    };

    const effectiveOpacity = (el) => {
      let opacity = 1;
      for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        const cs = getComputedStyle(node);
        if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
        opacity *= Number(cs.opacity);
        if (opacity < 0.01) return 0;
      }
      return opacity;
    };

    const rotationOf = (el) => {
      let angle = 0;
      for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        const transform = getComputedStyle(node).transform;
        if (!transform || transform === 'none') continue;
        try {
          const matrix = new DOMMatrixReadOnly(transform);
          angle += (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
        } catch {
          /* transform not parseable */
        }
      }
      return ((((angle + 180) % 360) + 360) % 360) - 180;
    };

    const textColor = (el, cs) => {
      let color = parseColor(cs.color);
      if (!color || color.a <= 0.02) color = parseColor(cs.webkitTextFillColor);
      if (!color || color.a <= 0.02) {
        const gradient = parseGradient(cs.backgroundImage);
        if (gradient) color = gradient.stops[0];
      }
      return color || { hex: '000000', a: 1 };
    };

    const charSpacingPt = (cs) => {
      const value = cs.letterSpacing;
      if (!value || value === 'normal') return 0;
      if (value.endsWith('em')) return px(value) * px(cs.fontSize) * ptPerPx;
      return px(value) * ptPerPx;
    };

    const lineHeightPt = (cs) => {
      const value = cs.lineHeight === 'normal' ? px(cs.fontSize) * 1.2 : px(cs.lineHeight);
      return Math.max(1, value * ptPerPx);
    };

    const fontOf = (cs, text) => {
      const family = mapFace(cs.fontFamily);
      const cjk = /[㐀-鿿豈-﫿]/.test(text);
      return {
        fontFace: family,
        eaFont: cjk ? (isSerif(family) ? eaSerif : eaSans) : isSerif(family) ? eaSerif : eaSans,
        lang: cjk ? 'zh-CN' : undefined,
      };
    };

    const isInline = (el) => {
      const display = getComputedStyle(el).display;
      return display.startsWith('inline') || display === 'contents' || display === 'ruby';
    };

    const hasBlockChild = (el) =>
      [...el.children].some((child) => {
        const display = getComputedStyle(child).display;
        return display !== 'none' && display !== 'contents' && !display.startsWith('inline');
      });

    const collectRuns = (root, opacity) => {
      const runs = [];
      const preserve = /pre/.test(getComputedStyle(root).whiteSpace);
      const walk = (node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          let text = node.nodeValue || '';
          if (!text) return;
          if (!preserve) text = text.replace(/\s+/g, ' ');
          if (!text.trim() && !text.includes(' ')) return;
          const parent = node.parentElement;
          if (!parent) return;
          const cs = getComputedStyle(parent);
          const color = textColor(parent, cs);
          const font = fontOf(cs, text);
          runs.push({
            text,
            fontFace: font.fontFace,
            eaFont: font.eaFont,
            lang: font.lang,
            fontSize: px(cs.fontSize) * ptPerPx,
            bold: Number(cs.fontWeight) >= 600,
            italic: cs.fontStyle === 'italic' || cs.fontStyle === 'oblique',
            color: color.hex,
            transparency: Math.round(Math.max(0, 1 - color.a * opacity) * 100),
            charSpacing: charSpacingPt(cs),
            underline: cs.textDecorationLine.includes('underline') ? { style: 'sng' } : undefined,
            strike: cs.textDecorationLine.includes('line-through') ? 'sngStrike' : undefined,
          });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.tagName === 'BR') {
            runs.push({ break: true });
            return;
          }
          if (node.matches?.('.math, .katex, math')) return;
          if (['IMG', 'SVG', 'CANVAS', 'VIDEO', 'IFRAME'].includes(node.tagName)) return;
          [...node.childNodes].forEach(walk);
        }
      };
      walk(root);

      let previousSpace = true;
      const normalized = [];
      for (const run of runs) {
        if (run.break) {
          normalized.push(run);
          previousSpace = true;
          continue;
        }
        let text = run.text;
        if (!preserve) {
          text = text.replace(/[ \t]+/g, ' ');
          if (previousSpace) text = text.replace(/^ /, '');
        }
        if (!text) continue;
        previousSpace = text.endsWith(' ');
        normalized.push({ ...run, text });
      }

      const merged = [];
      const keyOf = (run) =>
        [
          run.fontFace,
          run.fontSize,
          run.bold,
          run.italic,
          run.color,
          run.transparency,
          run.charSpacing,
          run.underline?.style,
          run.strike,
        ].join('|');
      for (const run of normalized) {
        if (run.break) {
          if (merged.length) merged[merged.length - 1].breakAfter = true;
          continue;
        }
        const last = merged[merged.length - 1];
        if (last && !last.breakAfter && keyOf(last) === keyOf(run)) last.text += run.text;
        else merged.push(run);
      }
      return merged;
    };

    const extractPages = [];
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
      const page = pages[pageIndex];
      const pageRect = page.getBoundingClientRect();
      const sx = slideWidth / pageRect.width;
      const sy = slideHeight / pageRect.height;
      const slideArea = slideWidth * slideHeight;
      let counter = 0;
      const elements = [];
      const warnings = new Set();
      const processedCharts = new Set();

      const rectOf = (el) => {
        const r = el.getBoundingClientRect();
        return {
          x: (r.left - pageRect.left) * sx,
          y: (r.top - pageRect.top) * sy,
          w: r.width * sx,
          h: r.height * sy,
        };
      };

      const inPage = (r) =>
        r.w > 1 &&
        r.h > 1 &&
        r.x + r.w > -2 &&
        r.y + r.h > -2 &&
        r.x < slideWidth + 2 &&
        r.y < slideHeight + 2;

      const isVisible = (el, r) => {
        const cs = getComputedStyle(el);
        return (
          cs.display !== 'none' &&
          cs.visibility !== 'hidden' &&
          Number(cs.opacity) > 0.01 &&
          inPage(r)
        );
      };

      const pickBackground = () => {
        const candidates = [page.querySelector('.deck-layer'), page.querySelector('.slide'), page];
        for (const el of candidates) {
          if (!el) continue;
          const cs = getComputedStyle(el);
          const color = parseColor(cs.backgroundColor);
          const gradient = parseGradient(cs.backgroundImage);
          const urlMatch = !gradient && cs.backgroundImage.match(/url\((['"]?)(.*?)\1\)/);
          if ((color && color.a > 0.01) || gradient || urlMatch) {
            return { el, color, gradient, image: urlMatch ? urlMatch[2] : null, cs };
          }
        }
        return { el: page, color: { hex: 'FFFFFF', a: 1 }, gradient: null, image: null, cs: getComputedStyle(page) };
      };

      const background = pickBackground();
      const backgroundElements = new Set(
        [page, page.querySelector('.deck-layer'), page.querySelector('.slide')].filter(Boolean),
      );

      const pushShape = (el, r, cs, opacity) => {
        const clipText = /text/.test(`${cs.backgroundClip} ${cs.webkitBackgroundClip}`);
        if (clipText) {
          if (cs.backgroundImage !== 'none') warnings.add('gradient text flattened to its solid fallback colour');
          return;
        }
        const fillColor = parseColor(cs.backgroundColor);
        const gradient = parseGradient(cs.backgroundImage);
        const borderWidth = px(cs.borderTopWidth);
        const borderColor = parseColor(cs.borderTopColor);
        const hasBorder = borderWidth > 0 && borderColor && borderColor.a > 0 && cs.borderTopStyle !== 'none';
        const backgroundUrl = !gradient && cs.backgroundImage.match(/url\((['"]?)(.*?)\1\)/);

        if ((!fillColor || fillColor.a <= 0.01) && !gradient && !hasBorder && !backgroundUrl) return;
        if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') warnings.add(`mix-blend-mode ${cs.mixBlendMode} ignored`);
        if (cs.filter && cs.filter !== 'none') warnings.add(`filter ${cs.filter.slice(0, 40)} ignored`);
        if (cs.clipPath && cs.clipPath !== 'none') warnings.add('clip-path ignored');
        if (cs.boxShadow && cs.boxShadow !== 'none') warnings.add('box-shadow not mapped');
        if (backgroundUrl && cs.backgroundRepeat !== 'no-repeat') {
          warnings.add('repeating background texture skipped');
        }

        const radiusPx = (value, basis) => {
          if (!value || value === '0px') return 0;
          if (value.endsWith('%')) return (parseFloat(value) / 100) * basis;
          return px(value);
        };
        const radius = Math.max(
          radiusPx(cs.borderTopLeftRadius, Math.min(r.w, r.h)),
          radiusPx(cs.borderTopRightRadius, Math.min(r.w, r.h)),
          radiusPx(cs.borderBottomLeftRadius, Math.min(r.w, r.h)),
          radiusPx(cs.borderBottomRightRadius, Math.min(r.w, r.h)),
        );
        const shape =
          radius >= Math.min(r.w, r.h) / 2 - 0.5 ? 'ellipse' : radius > 0.5 ? 'roundRect' : 'rect';
        const color = gradient ? gradient.stops[0] : fillColor;
        const element = {
          kind: 'shape',
          name: `shape-${pageIndex}-${counter++}`,
          x: r.x,
          y: r.y,
          w: r.w,
          h: r.h,
          shape,
          radiusRatio: shape === 'roundRect' ? Math.min(0.5, radius / Math.max(1, Math.min(r.w, r.h))) : 0,
          rotate: rotationOf(el),
          fill: color
            ? { color: color.hex, transparency: Math.round(Math.max(0, 1 - color.a * opacity) * 100) }
            : null,
          gradient: gradient || null,
          line: hasBorder
            ? {
                color: borderColor.hex,
                width: Math.max(0.5, borderWidth * ptPerPx),
                dash:
                  cs.borderTopStyle === 'dashed'
                    ? 'dash'
                    : cs.borderTopStyle === 'dotted'
                      ? 'sysDot'
                      : 'solid',
              }
            : null,
        };
        elements.push(element);

        if (backgroundUrl && cs.backgroundRepeat === 'no-repeat' && !/^data:/i.test(backgroundUrl[2])) {
          elements.push({
            kind: 'image',
            src: backgroundUrl[2],
            x: r.x,
            y: r.y,
            w: r.w,
            h: r.h,
            fit: cs.backgroundSize.includes('contain') ? 'contain' : 'cover',
            opacity,
            rotate: rotationOf(el),
          });
        } else if (backgroundUrl && /^data:/i.test(backgroundUrl[2])) {
          warnings.add('inline data-URI background texture skipped');
        }
      };

      const pushText = (el, r, cs, opacity) => {
        for (const math of el.querySelectorAll('.math, math')) {
          if (math.parentElement?.closest('.math, math')) continue;
          const mathRect = rectOf(math);
          if (inPage(mathRect)) addFigure(math, mathRect, opacity, 'math');
        }
        const runs = collectRuns(el, opacity);
        if (!runs.length) return;
        const rotate = rotationOf(el);
        let box;
        if (Math.abs(rotate) > 0.5) {
          const w = el.offsetWidth * sx;
          const h = el.offsetHeight * sy;
          box = { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h };
        } else {
          const left = (px(cs.paddingLeft) + px(cs.borderLeftWidth)) * sx;
          const right = (px(cs.paddingRight) + px(cs.borderRightWidth)) * sx;
          const top = (px(cs.paddingTop) + px(cs.borderTopWidth)) * sy;
          const bottom = (px(cs.paddingBottom) + px(cs.borderBottomWidth)) * sy;
          box = {
            x: r.x + left,
            y: r.y + top,
            w: Math.max(1, r.w - left - right),
            h: Math.max(1, r.h - top - bottom),
          };
          if (!/hidden|clip/.test(cs.overflow) && el.scrollHeight) {
            box.h = Math.max(box.h, el.scrollHeight * sy - top - bottom);
          }
        }
        const display = cs.display;
        const valign =
          ((display.includes('flex') || display === 'grid') && cs.alignItems === 'center') ||
          cs.verticalAlign === 'middle'
            ? 'middle'
            : cs.verticalAlign === 'bottom'
              ? 'bottom'
              : 'top';
        const align = /center/.test(cs.textAlign)
          ? 'center'
          : /right|end/.test(cs.textAlign)
            ? 'right'
            : /justify/.test(cs.textAlign)
              ? 'justify'
              : 'left';
        const writingMode = cs.writingMode || '';
        const vert = writingMode.startsWith('vertical')
          ? /[㐀-鿿]/.test(el.textContent || '')
            ? 'eaVert'
            : 'vert'
          : undefined;
        const element = {
          kind: 'text',
          name: `text-${pageIndex}-${counter++}`,
          ...box,
          rotate,
          runs,
          align,
          valign,
          vert,
          wrap: !/nowrap|pre/.test(cs.whiteSpace),
          lineSpacing: lineHeightPt(cs),
          opacity,
          textChars: runs.reduce(
            (sum, run) => sum + (run.break ? 0 : run.text.replace(/\s+/g, '').length),
            0,
          ),
        };
        elements.push(element);
      };

      const addFigure = (el, r, opacity, reason) => {
        const id = `fig-${pageIndex}-${counter++}`;
        el.setAttribute('data-pptx-figure', id);
        elements.push({
          kind: 'figure',
          figureId: id,
          reason,
          x: r.x,
          y: r.y,
          w: r.w,
          h: r.h,
          opacity,
          rotate: rotationOf(el),
        });
      };

      const chartFromECharts = (option) => {
        if (!option) return null;
        const series = Array.isArray(option.series) ? option.series : option.series ? [option.series] : [];
        if (!series.length) return null;
        if (
          option.graphic ||
          series.some(
            (serie) =>
              !['bar', 'line', 'pie'].includes(serie.type) ||
              serie.markLine ||
              serie.markPoint ||
              serie.markArea ||
              serie.renderItem ||
              (serie.stack && serie.type !== 'bar'),
          )
        ) {
          return null;
        }
        const type = series[0].type;
        const stacks = new Set(series.map((serie) => serie.stack || ''));
        const stacked = type === 'bar' && stacks.size === 1 && !stacks.has('');
        // Stacked bars with in-segment labels lose too much meaning as a native
        // chart. Keep the ECharts figure unless the deck opts in with an
        // explicit data-pptx-chart spec.
        if (stacked) return null;
        const colors = (Array.isArray(option.color) ? option.color : [])
          .map((color) => parseColor(color)?.hex)
          .filter(Boolean);
        if (type === 'pie') {
          const data = (series[0].data || []).map((item) =>
            item && typeof item === 'object' ? item : { name: String(item), value: item },
          );
          if (data.some((item) => !Number.isFinite(Number(item.value)))) return null;
          return {
            type: 'pie',
            data: [
              {
                name: series[0].name || 'Series',
                labels: data.map((item) => String(item.name ?? '')),
                values: data.map((item) => Number(item.value)),
              },
            ],
            colors,
            showLegend: option.legend?.show === true,
            showValue: false,
          };
        }
        const xAxis = Array.isArray(option.xAxis) ? option.xAxis[0] : option.xAxis;
        const yAxis = Array.isArray(option.yAxis) ? option.yAxis[0] : option.yAxis;
        const horizontal = type === 'bar' && yAxis?.type === 'category' && xAxis?.type !== 'category';
        const categories = (horizontal ? yAxis : xAxis)?.data?.map(String);
        const data = series.map((serie) => ({
          name: serie.name || '',
          labels: categories,
          values: (serie.data || []).map((item) =>
            item && typeof item === 'object' ? Number(item.value) : Number(item),
          ),
        }));
        if (data.some((serie) => serie.values.some((value) => !Number.isFinite(value)))) return null;
        return {
          type,
          data,
          horizontal,
          stacked,
          colors,
          showLegend: option.legend?.show === true,
          showValue: Boolean(series[0].label?.show ?? series[0].label?.normal?.show),
        };
      };

      const pushChartOrFigure = (canvas, r, opacity) => {
        const host = canvas.closest('[_echarts_instance_]');
        if (host) {
          if (host.querySelector('canvas') !== canvas) return;
          if (processedCharts.has(host)) return;
          processedCharts.add(host);
        }
        const explicit = host?.dataset.pptxChart || canvas.dataset.pptxChart;
        let chart = null;
        if (explicit) {
          try {
            chart = JSON.parse(explicit);
          } catch {
            warnings.add('invalid data-pptx-chart JSON; chart rasterised');
          }
        }
        if (!chart && nativeCharts) {
          const liveOption = host?.__opensciChart?.getOption?.();
          chart = chartFromECharts(liveOption ?? host?.__opensciChartOption);
        }
        if (chart) {
          elements.push({
            kind: 'chart',
            name: `chart-${pageIndex}-${counter++}`,
            chart,
            x: r.x,
            y: r.y,
            w: r.w,
            h: r.h,
            rotate: rotationOf(canvas),
            opacity,
          });
        } else {
          addFigure(canvas, r, opacity, host?.__opensciChart ? 'chart' : 'canvas');
        }
      };

      const rotationFromTransform = (transform) => {
        if (!transform || transform === 'none') return 0;
        try {
          const matrix = new DOMMatrixReadOnly(transform);
          return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
        } catch {
          return 0;
        }
      };

      const pushPseudoShapes = (el, opacity) => {
        for (const which of ['::before', '::after']) {
          const cs = getComputedStyle(el, which);
          if (!cs || cs.content === 'none' || cs.content === 'normal') continue;
          const bg = parseColor(cs.backgroundColor);
          const hasImage = cs.backgroundImage && cs.backgroundImage !== 'none';
          const gradient = parseGradient(cs.backgroundImage);
          const borderWidth = px(cs.borderTopWidth);
          const borderColor = parseColor(cs.borderTopColor);
          const hasBorder =
            borderWidth > 0 && borderColor && borderColor.a > 0 && cs.borderTopStyle !== 'none';
          const hasBox = (bg && bg.a > 0.01) || gradient || hasBorder;
          if (!hasBox) {
            if (cs.content && cs.content !== '""') {
              warnings.add(`pseudo-element ${which} text not exported`);
            }
            continue;
          }
          if (cs.position !== 'absolute' && cs.position !== 'fixed') {
            warnings.add(`pseudo-element ${which} is not absolutely positioned; not exported`);
            continue;
          }
          const er = rectOf(el);
          if (!inPage(er)) continue;
          let w = cs.width !== 'auto' ? px(cs.width) * sx : null;
          let h = cs.height !== 'auto' ? px(cs.height) * sy : null;
          const left = cs.left !== 'auto' ? px(cs.left) * sx : null;
          const right = cs.right !== 'auto' ? px(cs.right) * sx : null;
          const top = cs.top !== 'auto' ? px(cs.top) * sy : null;
          const bottom = cs.bottom !== 'auto' ? px(cs.bottom) * sy : null;
          if (w == null && left != null && right != null) w = er.w - left - right;
          if (h == null && top != null && bottom != null) h = er.h - top - bottom;
          if (w == null) w = er.w;
          if (h == null) h = er.h;
          if (w < 1 || h < 1) continue;
          const x = left != null ? er.x + left : right != null ? er.x + er.w - right - w : er.x;
          const y = top != null ? er.y + top : bottom != null ? er.y + er.h - bottom - h : er.y;
          if (cs.clipPath && cs.clipPath !== 'none') {
            warnings.add('clip-path ignored: pseudo-element approximated as a rectangle');
          }
          if (hasImage && !gradient) {
            warnings.add('pseudo-element background layers flattened to a solid colour');
          }
          const radius = Math.max(
            px(cs.borderTopLeftRadius),
            px(cs.borderTopRightRadius),
            px(cs.borderBottomLeftRadius),
            px(cs.borderBottomRightRadius),
          );
          const shape =
            radius >= Math.min(w, h) / 2 - 0.5 ? 'ellipse' : radius > 0.5 ? 'roundRect' : 'rect';
          const fill = gradient ? gradient.stops[0] : bg;
          const element = {
            kind: 'shape',
            name: `pseudo-${pageIndex}-${counter++}`,
            x,
            y,
            w,
            h,
            shape,
            radiusRatio:
              shape === 'roundRect' ? Math.min(0.5, radius / Math.max(1, Math.min(w, h))) : 0,
            rotate: rotationFromTransform(cs.transform),
            fill: fill
              ? {
                  color: fill.hex,
                  transparency: Math.round(
                    Math.max(0, 1 - fill.a * opacity * Number(cs.opacity || 1)) * 100,
                  ),
                }
              : null,
            gradient: gradient || null,
            line: hasBorder
              ? {
                  color: borderColor.hex,
                  width: Math.max(0.5, borderWidth * ptPerPx),
                  dash:
                    cs.borderTopStyle === 'dashed'
                      ? 'dash'
                      : cs.borderTopStyle === 'dotted'
                        ? 'sysDot'
                        : 'solid',
                }
              : null,
          };
          elements.push(element);
        }
      };

      const walk = (el) => {
        if (!(el instanceof Element)) return;
        if (SKIP.has(el.tagName)) return;
        if (el.closest('[data-pptx="ignore"]')) return;
        if (el.closest('.deck-print-bar')) return;
        if (el === page) {
          [...el.children].forEach(walk);
          return;
        }
        const r = rectOf(el);
        const cs = getComputedStyle(el);
        if (cs.display === 'contents') {
          [...el.children].forEach(walk);
          return;
        }
        if (!isVisible(el, r)) return;
        pushPseudoShapes(el, effectiveOpacity(el));
        if (
          el.matches('.math, math') ||
          (el.classList.contains('katex') && !el.parentElement?.closest('.katex'))
        ) {
          addFigure(el, r, effectiveOpacity(el), 'math');
          return;
        }
        if (el.tagName === 'svg') {
          if (r.w * r.h < 400) return;
          if (
            (cs.mixBlendMode && cs.mixBlendMode !== 'normal') ||
            (cs.filter && cs.filter !== 'none')
          ) {
            warnings.add('blended or filtered SVG skipped; rebuild it as an export-safe asset');
            return;
          }
          addFigure(el, r, effectiveOpacity(el), 'svg');
          return;
        }
        if (el.tagName === 'IMG') {
          elements.push({
            kind: 'image',
            src: el.currentSrc || el.src,
            x: r.x,
            y: r.y,
            w: r.w,
            h: r.h,
            fit: cs.objectFit || 'fill',
            opacity: effectiveOpacity(el),
            rotate: rotationOf(el),
            alt: el.alt || '',
          });
          return;
        }
        if (el.tagName === 'CANVAS') {
          pushChartOrFigure(el, r, effectiveOpacity(el));
          return;
        }
        const directive = el.dataset.pptx;
        if (directive === 'figure') {
          addFigure(el, r, effectiveOpacity(el), 'element');
          return;
        }
        if (directive === 'chart') {
          pushChartOrFigure(el, r, effectiveOpacity(el));
          return;
        }
        const opacity = effectiveOpacity(el);
        const isRoot = el === page || backgroundElements.has(el);
        if (!isRoot) pushShape(el, r, cs, opacity);

        const textBlock =
          directive === 'text' || ((BLOCKISH.has(el.tagName) || !hasBlockChild(el)) && el.textContent.trim());
        if (textBlock && !hasBlockChild(el)) {
          for (const child of el.querySelectorAll('*')) {
            if (!isInline(child)) continue;
            const childRect = rectOf(child);
            if (!inPage(childRect)) continue;
            const childCs = getComputedStyle(child);
            const childColor = parseColor(childCs.backgroundColor);
            const childBorder = px(childCs.borderTopWidth) > 0;
            if ((childColor && childColor.a > 0.01) || childBorder || parseGradient(childCs.backgroundImage)) {
              pushShape(child, childRect, childCs, opacity);
            }
          }
          pushText(el, r, cs, opacity);
          return;
        }
        [...el.children].forEach(walk);      };

      walk(page);

      const bgColor = background.color;
      const bgGradient = background.gradient;
      const bgImage = background.image;
      extractPages.push({
        index: pageIndex,
        id: (page.id || '').replace(/^print-/, '') || page.getAttribute('data-slide') || `slide-${pageIndex + 1}`,
        title:
          page.getAttribute('aria-label') ||
          page.querySelector('h1,h2,[data-title]')?.textContent?.trim() ||
          page.id ||
          `Slide ${pageIndex + 1}`,
        background: bgColor ? { color: bgColor.hex, alpha: bgColor.a } : null,
        backgroundGradient: bgGradient,
        backgroundImage: bgImage && !/^data:/i.test(bgImage) ? bgImage : null,
        width: slideWidth,
        height: slideHeight,
        elements,
        textChars: elements.reduce((sum, element) => sum + (element.kind === 'text' ? element.textChars : 0), 0),
        figureArea: elements
          .filter((element) => element.kind === 'figure')
          .reduce((sum, element) => sum + element.w * element.h, 0),
        warnings: [...warnings],
      });
    }

    return { pages: extractPages };
  }, options);
}

function mimeFromPath(path) {
  const ext = extname(path).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.svg') return 'image/svg+xml';
  return 'application/octet-stream';
}

async function fetchAsset(context, src) {
  if (!src) return null;
  if (src.startsWith('data:')) {
    const match = src.match(/^data:([^;]+);base64,(.*)$/s);
    if (!match) return null;
    return { mime: match[1], base64: match[2] };
  }
  if (src.startsWith('file:')) {
    const path = fileURLToPath(src);
    return { mime: mimeFromPath(path), base64: (await readFile(path)).toString('base64') };
  }
  const response = await context.request.get(src, { timeout: 20000 });
  if (!response.ok()) throw new Error(`HTTP ${response.status()} for ${src}`);
  const body = await response.body();
  const type = response.headers()['content-type']?.split(';')[0] || mimeFromPath(src);
  return { mime: type, base64: body.toString('base64') };
}

function imageData(asset) {
  return `${asset.mime};base64,${asset.base64}`;
}

function gradientXml(gradient) {
  const stops = gradient.stops
    .map((stop) => {
      const alpha =
        stop.a < 0.999
          ? `<a:alpha val="${Math.round(Math.max(0, Math.min(1, stop.a)) * 100000)}"/>`
          : '';
      return `<a:gs pos="${Math.round(Math.max(0, Math.min(1, stop.pos)) * 100000)}"><a:srgbClr val="${stop.hex}">${alpha}</a:srgbClr></a:gs>`;
    })
    .join('');
  const direction =
    gradient.kind === 'linear'
      ? `<a:lin ang="${Math.round((((gradient.angle + 270) % 360) * 60000))}" scaled="0"/>`
      : `<a:path path="circle"><a:fillToRect l="${Math.round((gradient.center?.x ?? 0.5) * 100000)}" t="${Math.round((gradient.center?.y ?? 0.5) * 100000)}" r="${Math.round((1 - (gradient.center?.x ?? 0.5)) * 100000)}" b="${Math.round((1 - (gradient.center?.y ?? 0.5)) * 100000)}"/></a:path>`;
  return `<a:gradFill rotWithShape="1"><a:gsLst>${stops}</a:gsLst>${direction}</a:gradFill>`;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceShapeFill(xml, objectName, fillXml) {
  const blocks = xml.match(/<p:sp>[\s\S]*?<\/p:sp>/g);
  if (!blocks) return xml;
  for (const block of blocks) {
    if (!block.includes(`name="${objectName}"`)) continue;
    const lineIndex = block.indexOf('<a:ln');
    const head = lineIndex === -1 ? block : block.slice(0, lineIndex);
    const tail = lineIndex === -1 ? '' : block.slice(lineIndex);
    if (!/<a:solidFill>[\s\S]*?<\/a:solidFill>|<a:noFill\s*\/>/.test(head)) continue;
    const replaced = head.replace(/<a:solidFill>[\s\S]*?<\/a:solidFill>|<a:noFill\s*\/>/, fillXml) + tail;
    return xml.replace(block, replaced);
  }
  return xml;
}

function injectEastAsianFonts(xml, sans, serif) {
  const eaFor = (face) => {
    const isSerifFace =
      /serif|song|times|georgia|garamond|baskerville|playfair|newsreader|fraunces/i.test(face) &&
      !/sans|grotesk|gothic|inter|archivo|helvetica|arial|mono/i.test(face);
    return isSerifFace ? serif : sans;
  };
  return xml.replace(
    /(<a:latin typeface="([^"]*)"[^>]*\/>)(?:<a:ea[^>]*\/>)?(?:<a:cs[^>]*\/>)?/g,
    (match, latin, face) => {
      const ea = eaFor(face);
      return `${latin}<a:ea typeface="${ea}"/><a:cs typeface="${ea}"/>`;
    },
  );
}

function injectTextOverflow(xml) {
  return xml.replace(/<a:bodyPr\b([^>]*?)(\/?)>/g, (match, attributes, selfClose) => {
    if (/\bvertOverflow=/.test(attributes)) return match;
    return `<a:bodyPr${attributes} horzOverflow="overflow" vertOverflow="overflow"${selfClose}>`;
  });
}

function toInches(pxValue, canvasWidth) {
  return (pxValue / canvasWidth) * PPTX_W;
}

function toPoints(pxValue, canvasWidth) {
  return (pxValue / canvasWidth) * PPTX_W * 72;
}

async function buildPresentation(model, opts) {
  const pptx = new pptxgen();
  pptx.defineLayout({ name: 'OPENSCI_16X9', width: PPTX_W, height: PPTX_H });
  pptx.layout = 'OPENSCI_16X9';
  pptx.author = 'OpenSci Presentation';
  pptx.company = 'OpenSci';
  pptx.subject = 'Editable PowerPoint export of an OpenSci HTML deck';
  pptx.title = model.title || 'OpenSci deck';
  pptx.lang = 'zh-CN';

  const gradients = [];
  const rasterFigures = [];
  const width = opts.width;

  for (const page of model.pages) {
    const slide = pptx.addSlide();
    if (page.background?.color) slide.background = { color: page.background.color };

    if (page.backgroundGradient) {
      const name = `page-bg-${page.index}`;
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: PPTX_W,
        h: PPTX_H,
        objectName: name,
        fill: { color: page.backgroundGradient.stops[0].hex },
        line: { type: 'none' },
      });
      gradients.push({ objectName: name, gradient: page.backgroundGradient });
    }
    if (page.backgroundImage) {
      const asset = await fetchAsset(opts.context, page.backgroundImage);
      if (asset) {
        slide.addImage({
          data: imageData(asset),
          x: 0,
          y: 0,
          w: PPTX_W,
          h: PPTX_H,
          sizing: { type: 'cover', w: PPTX_W, h: PPTX_H },
        });
      }
    }

    for (const element of page.elements) {
      const x = toInches(element.x, width);
      const y = toInches(element.y, width);
      const w = toInches(element.w, width);
      const h = toInches(element.h, width);
      const rotate = Number.isFinite(element.rotate) ? element.rotate : 0;

      if (element.kind === 'shape') {
        const fill = element.fill
          ? { color: element.fill.color, transparency: element.fill.transparency }
          : { type: 'none' };
        const options = {
          x,
          y,
          w,
          h,
          rotate,
          objectName: element.name,
          fill,
        };
        if (element.line) {
          options.line = {
            color: element.line.color,
            width: element.line.width,
            dashType: element.line.dash,
          };
        }
        const shapeType =
          element.shape === 'ellipse'
            ? pptx.ShapeType.ellipse
            : element.shape === 'roundRect'
              ? pptx.ShapeType.roundRect
              : pptx.ShapeType.rect;
        if (element.shape === 'roundRect') options.rectRadius = element.radiusRatio;
        slide.addShape(shapeType, options);
        if (element.gradient) gradients.push({ objectName: element.name, gradient: element.gradient });
      } else if (element.kind === 'text') {
        const runs = [];
        for (const run of element.runs) {
          if (run.break) {
            if (runs.length) runs[runs.length - 1].options.breakLine = true;
            continue;
          }
          runs.push({
            text: run.text,
            options: {
              fontFace: run.fontFace,
              fontSize: run.fontSize,
              bold: run.bold,
              italic: run.italic,
              color: run.color,
              transparency: run.transparency,
              charSpacing: run.charSpacing,
              underline: run.underline,
              strike: run.strike,
              lang: run.lang,
              breakLine: run.breakAfter || undefined,
            },
          });
        }
        if (!runs.length) continue;
        slide.addText(runs, {
          x,
          y,
          w,
          h,
          rotate,
          objectName: element.name,
          margin: 0,
          valign: element.valign,
          align: element.align,
          fit: 'none',
          wrap: element.wrap,
          lineSpacing: element.lineSpacing,
          isTextBox: true,
          vert: element.vert,
          paraSpaceBefore: 0,
          paraSpaceAfter: 0,
        });
      } else if (element.kind === 'image') {
        let asset = null;
        try {
          asset = await fetchAsset(opts.context, element.src);
        } catch (error) {
          page.warnings.push(`image skipped: ${error.message}`);
        }
        if (!asset) continue;
        const options = {
          data: imageData(asset),
          x,
          y,
          w,
          h,
          rotate,
          transparency: Math.round((1 - element.opacity) * 100),
          altText: element.alt || '',
        };
        if (element.fit === 'cover' || element.fit === 'contain') {
          options.sizing = { type: element.fit, w, h };
        }
        slide.addImage(options);
      } else if (element.kind === 'figure') {
        if (!element.dataUrl) continue;
        slide.addImage({
          data: element.dataUrl.replace(/^data:/, ''),
          x,
          y,
          w,
          h,
          rotate,
          transparency: Math.round((1 - element.opacity) * 100),
        });
        rasterFigures.push({ page: page.index, reason: element.reason });
      } else if (element.kind === 'chart') {
        try {
          const chartType = pptx.ChartType[element.chart.type] ?? element.chart.type;
          slide.addChart(chartType, element.chart.data, {
            x,
            y,
            w,
            h,
            rotate,
            objectName: element.name,
            barDir: element.chart.horizontal ? 'bar' : 'col',
            barGrouping: element.chart.stacked ? 'stacked' : 'standard',
            chartColors: element.chart.colors,
            showLegend: Boolean(element.chart.showLegend),
            showTitle: false,
            showValue: Boolean(element.chart.showValue),
            catAxisLabelFontSize: 9,
            valAxisLabelFontSize: 9,
            dataLabelFontSize: 9,
            border: { pt: 0, color: 'FFFFFF' },
            altText: 'Native chart exported from the HTML deck',
          });
        } catch (error) {
          page.warnings.push(`native chart failed: ${error.message}`);
        }
      }
    }

    if (page.notes) slide.addNotes(page.notes);
  }

  return { pptx, gradients, rasterFigures };
}

function decodeXmlText(value) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, '&');
}

async function verifyBuffer(buffer, model, opts) {
  const zip = await JSZip.loadAsync(buffer);
  const slideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]));
  const slides = [];
  let failed = 0;
  let warned = 0;

  if (!model.pages.length) {
    return {
      status: 'INSUFFICIENT_EVIDENCE',
      reason: 'No fidelity model supplied; pass --report <export>.report.json for text-parity checks.',
      slideCount: slideNames.length,
      failedSlides: 0,
      warnedSlides: 0,
      slides: [],
    };
  }

  for (let index = 0; index < slideNames.length; index += 1) {
    const name = slideNames[index];
    const xml = await zip.file(name).async('string');
    const page = model.pages[index];
    const text = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)]
      .map((match) => decodeXmlText(match[1]))
      .join('');
    const textChars = text.replace(/\s+/g, '').length;
    const pics = [...xml.matchAll(/<p:pic>[\s\S]*?<\/p:pic>/g)].map((match) => match[0]);
    const charts = (xml.match(/<c:chart\s/g) || []).length;
    const shapes = (xml.match(/<p:sp>/g) || []).length;
    const fonts = [...new Set([...xml.matchAll(/<a:latin typeface="([^"]*)"/g)].map((match) => match[1]))];
    const eaFonts = [...new Set([...xml.matchAll(/<a:ea typeface="([^"]*)"/g)].map((match) => match[1]))];
    const problems = [];

    let fullBleedPicture = false;
    for (const pic of pics) {
      const offset = pic.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>/);
      const extent = pic.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/);
      if (!offset || !extent) continue;
      const area = Number(extent[1]) * Number(extent[2]);
      if (area / (EMU_W * EMU_H) >= 0.95) fullBleedPicture = true;
    }
    if (fullBleedPicture && textChars < 40) {
      problems.push('full-slide picture with no editable text (screenshot-style slide)');
    }

    const expected = page?.textChars ?? 0;
    if (expected >= 40 && textChars / expected < 0.9) {
      problems.push(`text parity ${Math.round((textChars / expected) * 100)}% (expected >= 90%)`);
    }
    if (expected >= 40 && !/<p:txBody>/.test(xml)) {
      problems.push('no text body on a slide that had extracted text');
    }

    const relName = `ppt/slides/_rels/${name.split('/').pop()}.rels`;
    let notesFound = false;
    if (zip.file(relName)) {
      const rels = await zip.file(relName).async('string');
      for (const rel of rels.match(/<Relationship\b[^>]*>/g) ?? []) {
        const isImage = /Type="[^"]*\/image"/.test(rel);
        const isExternal = /TargetMode="External"/.test(rel);
        if (isImage && isExternal) problems.push('externally linked image relationship (must be embedded)');
        if (/Type="[^"]*\/notesSlide"/.test(rel)) {
          const target = rel.match(/Target="([^"]+)"/)?.[1];
          if (target) notesFound = Boolean(zip.file(posix.normalize(posix.join('ppt/slides', target))));
        }
      }
    }

    const pageWarnings = [...(page?.warnings ?? [])];
    if (page?.figureArea && page.figureArea / (opts.width * opts.height) > 0.6) {
      pageWarnings.push('raster figures cover more than 60% of the slide');
    }
    if (page?.notes && !notesFound) {
      pageWarnings.push('speaker notes were requested but no notes slide was written');
    }

    if (problems.length) failed += 1;
    else if (pageWarnings.length) warned += 1;

    slides.push({
      index,
      id: page?.id ?? `slide-${index + 1}`,
      textChars,
      expectedTextChars: expected,
      nativeShapes: shapes,
      pictures: pics.length,
      charts,
      fonts,
      eaFonts,
      problems,
      warnings: pageWarnings,
      status: problems.length ? 'FAIL' : pageWarnings.length ? 'CONDITIONAL_PASS' : 'PASS',
    });
  }

  const status = failed ? 'FAIL' : warned ? 'CONDITIONAL_PASS' : 'PASS';
  return {
    status,
    slideCount: slideNames.length,
    failedSlides: failed,
    warnedSlides: warned,
    slides,
  };
}

function reportModel(model) {
  return {
    pages: model.pages.map((page) => ({
      index: page.index,
      id: page.id,
      title: page.title,
      textChars: page.textChars,
      warnings: page.warnings,
      elements: page.elements.map((element) => ({
        kind: element.kind,
        name: element.name,
        x: Math.round(element.x),
        y: Math.round(element.y),
        w: Math.round(element.w),
        h: Math.round(element.h),
        ...(element.kind === 'text' ? { text: element.runs.map((run) => run.text || ' ').join('') } : {}),
        ...(element.kind === 'figure' ? { reason: element.reason } : {}),
        ...(element.kind === 'chart' ? { chartType: element.chart.type } : {}),
      })),
    })),
  };
}

async function exportDeck(opts) {
  if (!opts.url) throw new Error('--url is required');
  if (!opts.out) throw new Error('--out is required');
  opts.width = Number(opts.width ?? 1600);
  opts.height = Number(opts.height ?? 900);
  opts.settle = Number(opts.settle ?? 900);
  opts.timeout = Number(opts.timeout ?? 60000);
  opts.pageSelector = opts['page-selector'] ?? '.deck-print__page';
  opts.eaSans = opts['ea-sans'] ?? (process.platform === 'darwin' ? 'PingFang SC' : 'Microsoft YaHei');
  opts.eaSerif = opts['ea-serif'] ?? (process.platform === 'darwin' ? 'Songti SC' : 'SimSun');
  opts.report = opts.report ?? `${opts.out}.report.json`;
  opts.out = resolve(opts.out);

  const printUrl = withPrintParams(opts.url);
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: opts.width, height: opts.height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  try {
    const metaPromise = readDeckMeta(context, opts.url);
    await page.goto(printUrl, { waitUntil: 'networkidle', timeout: opts.timeout });
    await page.waitForSelector(opts.pageSelector, { timeout: opts.timeout });
    await waitForStable(page, opts.settle);
    await page.addStyleTag({ content: '.deck-print-bar{display:none !important}' });
    const meta = await metaPromise;

    const model = await extractModel(page, {
      pageSelector: opts.pageSelector,
      slideWidth: opts.width,
      slideHeight: opts.height,
      eaSans: opts.eaSans,
      eaSerif: opts.eaSerif,
      nativeCharts: Boolean(opts.nativeCharts),
    });
    if (model.error) throw new Error(model.error);
    if (!model.pages.length) throw new Error(`No slides found with ${opts.pageSelector}`);

    for (let index = 0; index < model.pages.length; index += 1) {
      const pageModel = model.pages[index];
      const metaSlide = meta.find((item) => item.id === pageModel.id) ?? meta[index];
      if (metaSlide?.title) pageModel.title = metaSlide.title;
      if (metaSlide?.notes) pageModel.notes = metaSlide.notes;
      const explicitNotes = await page
        .locator(opts.pageSelector)
        .nth(index)
        .getAttribute('data-pptx-notes')
        .catch(() => null);
      if (explicitNotes) pageModel.notes = explicitNotes;
    }

    for (const pageModel of model.pages) {
      for (const element of pageModel.elements) {
        if (element.kind !== 'figure' || !element.figureId) continue;
        try {
          const locator = page.locator(`[data-pptx-figure="${element.figureId}"]`).first();
          const png = await locator.screenshot({ type: 'png', omitBackground: true, animations: 'disabled' });
          element.dataUrl = `data:image/png;base64,${png.toString('base64')}`;
          if (opts['keep-figures']) {
            await mkdir(resolve(opts['keep-figures']), { recursive: true });
            await writeFile(resolve(opts['keep-figures'], `${element.figureId}.png`), png);
          }
        } catch (error) {
          pageModel.warnings.push(`figure raster failed: ${error.message}`);
          element.dataUrl = null;
        }
        delete element.figureId;
      }
    }

    model.title = meta.find((item) => item.title)?.title || undefined;
    const built = await buildPresentation(model, { ...opts, context });
    let buffer = await built.pptx.write({ outputType: 'nodebuffer', compression: true });

    if (built.gradients.length) {
      const zip = await JSZip.loadAsync(buffer);
      const slideNames = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
      for (const slideName of slideNames) {
        let xml = await zip.file(slideName).async('string');
        for (const { objectName, gradient } of built.gradients) {
          xml = replaceShapeFill(xml, objectName, gradientXml(gradient));
        }
        xml = injectTextOverflow(injectEastAsianFonts(xml, opts.eaSans, opts.eaSerif));
        zip.file(slideName, xml);
      }
      buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    } else {
      const zip = await JSZip.loadAsync(buffer);
      const slideNames = Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name));
      for (const slideName of slideNames) {
        const xml = await zip.file(slideName).async('string');
        zip.file(slideName, injectTextOverflow(injectEastAsianFonts(xml, opts.eaSans, opts.eaSerif)));
      }
      buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    }

    await writeFile(opts.out, buffer);
    const verification = opts.verify ? await verifyBuffer(buffer, model, opts) : { status: 'NOT_RUN' };
    const report = {
      tool: 'opensci export-pptx',
      generatedAt: new Date().toISOString(),
      source: printUrl,
      output: opts.out,
      canvas: { width: opts.width, height: opts.height },
      fonts: { eastAsianSans: opts.eaSans, eastAsianSerif: opts.eaSerif },
      summary: {
        slides: model.pages.length,
        nativeTextElements: model.pages.reduce(
          (sum, item) => sum + item.elements.filter((element) => element.kind === 'text').length,
          0,
        ),
        nativeShapeElements: model.pages.reduce(
          (sum, item) => sum + item.elements.filter((element) => element.kind === 'shape').length,
          0,
        ),
        images: model.pages.reduce(
          (sum, item) => sum + item.elements.filter((element) => element.kind === 'image').length,
          0,
        ),
        nativeCharts: model.pages.reduce(
          (sum, item) => sum + item.elements.filter((element) => element.kind === 'chart').length,
          0,
        ),
        rasterFigures: built.rasterFigures.length,
      },
      verification,
      warnings: [...new Set(model.pages.flatMap((item) => item.warnings))],
      consoleErrors,
      fidelity: reportModel(model),
    };
    await writeFile(opts.report, `${JSON.stringify(report, null, 2)}\n`);

    console.log(`wrote ${opts.out}`);
    console.log(`report ${opts.report}`);
    console.log(
      `slides ${report.summary.slides} · text ${report.summary.nativeTextElements} · shapes ${report.summary.nativeShapeElements} · charts ${report.summary.nativeCharts} · figures ${report.summary.rasterFigures}`,
    );
    console.log(`verify ${verification.status}${verification.status === 'FAIL' ? ` (${verification.failedSlides} failed slides)` : ''}`);
    if (consoleErrors.length) console.log(`console errors: ${consoleErrors.length}`);
    return verdictExitCode(verification.status);
  } finally {
    await context.close();
    await browser.close();
  }
}

function verdictExitCode(status) {
  if (status === 'FAIL') return 1;
  if (status === 'INSUFFICIENT_EVIDENCE') return 2;
  return 0;
}

async function verifyFile(opts) {
  if (!opts.file) throw new Error('verify requires a .pptx file');
  const buffer = await readFile(opts.file);
  const report = opts.report ? JSON.parse(await readFile(opts.report, 'utf8')) : null;
  const model = { pages: report?.fidelity?.pages ?? report?.pages ?? [] };
  const verification = await verifyBuffer(buffer, model, { width: 1600, height: 900 });
  console.log(JSON.stringify(verification, null, 2));
  return verdictExitCode(verification.status);
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  usage();
  process.exit(0);
}
try {
  const code = opts.command === 'verify' ? await verifyFile(opts) : await exportDeck(opts);
  process.exit(code);
} catch (error) {
  console.error(`export-pptx: ${error.message}`);
  process.exit(1);
}
