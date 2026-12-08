import {
  ambientBackground,
  drawPaths,
  flowingPath,
  geometricLines,
  readToken,
  svg,
} from '../../../engine/src/index';
import type { AmbientHandle, AmbientMode, MotionComponent } from '../../../engine/src/index';
import type { DemoContext, DemoDefinition, DemoInstance } from '../types';

let uid = 0;

function nextUid(): number {
  uid += 1;
  return uid;
}

function palette(host: HTMLElement): [string, string, string, string] {
  return [
    readToken(host, '--mg-accent', '#5fd4e8'),
    readToken(host, '--mg-accent-2', '#ffb454'),
    readToken(host, '--mg-accent-3', '#6a9cff'),
    readToken(host, '--mg-ink-2', '#a8bcc5'),
  ];
}

/** The card host has no layout of its own, so every demo stretches it over the stage and restores it. */
function fillHost(host: HTMLElement): () => void {
  const previous = host.getAttribute('style');
  host.style.position = 'absolute';
  host.style.top = '0';
  host.style.right = '0';
  host.style.bottom = '0';
  host.style.left = '0';
  return () => {
    host.style.cssText = '';
    if (previous === null) host.removeAttribute('style');
    else host.setAttribute('style', previous);
  };
}

/* ------------------------------------------------------------------ svg lines */

interface SvgLineVariant {
  value: string;
  label: string;
  paths: string[];
}

const SVG_LINE_VARIANTS: SvgLineVariant[] = [
  {
    value: 'ribbons',
    label: 'RIBBONS',
    paths: [
      'M 24 318 C 132 238 214 342 322 262 C 420 190 520 300 616 214',
      'M 24 244 C 140 172 232 286 344 206 C 448 132 540 246 616 162',
      'M 24 172 C 128 108 238 210 350 140 C 458 74 548 176 616 108',
      'M 24 366 C 150 322 246 384 366 330 C 470 282 548 344 616 300',
    ],
  },
  {
    value: 'orbits',
    label: 'ORBITS',
    paths: [
      'M 320 64 C 464 64 576 140 576 200 C 576 260 464 336 320 336 C 176 336 64 260 64 200 C 64 140 176 64 320 64 Z',
      'M 320 104 C 432 104 520 160 520 200 C 520 240 432 296 320 296 C 208 296 120 240 120 200 C 120 160 208 104 320 104 Z',
      'M 320 144 C 400 144 464 174 464 200 C 464 226 400 256 320 256 C 240 256 176 226 176 200 C 176 174 240 144 320 144 Z',
      'M 132 96 C 232 60 420 92 508 176 C 570 236 494 330 384 316 C 274 302 96 332 72 250 C 52 180 60 122 132 96 Z',
    ],
  },
  {
    value: 'strata',
    label: 'STRATA',
    paths: [
      'M 24 348 C 108 340 148 300 228 312 C 316 325 356 292 440 296 C 520 300 566 268 616 276',
      'M 24 292 C 112 280 160 236 244 252 C 330 268 372 230 456 236 C 528 241 570 214 616 220',
      'M 24 236 C 104 226 168 184 252 200 C 336 216 392 178 472 186 C 536 192 578 170 616 174',
      'M 24 180 C 96 172 168 136 252 152 C 336 168 400 132 480 142 C 540 149 582 130 616 132',
    ],
  },
];

function mountSvgLines(ctx: DemoContext): DemoInstance {
  const { host, motion } = ctx;
  const restoreHost = fillHost(host);
  let variant = 'ribbons';
  let running = true;
  let draw: ReturnType<typeof drawPaths> | null = null;
  let svgEl: SVGSVGElement | null = null;

  const build = (): void => {
    draw?.dispose();
    draw = null;
    svgEl?.remove();
    svgEl = null;

    const data = SVG_LINE_VARIANTS.find((item) => item.value === variant) ?? SVG_LINE_VARIANTS[0];
    const colors = palette(host);
    const paths = data.paths.map(
      (d, index) =>
        svg('path', {
          d,
          fill: 'none',
          stroke: colors[index % colors.length],
          'stroke-width': 1.35,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }) as SVGPathElement,
    );
    const node = svg(
      'svg',
      {
        viewBox: '0 0 640 400',
        preserveAspectRatio: 'xMidYMid meet',
        'aria-hidden': 'true',
        style: 'display:block;width:100%;height:100%',
      },
      ...paths,
    ) as SVGSVGElement;
    host.append(node);
    svgEl = node;

    draw = drawPaths(paths, motion, { duration: 1400, stagger: 140 });
    if (!running) draw.pause();
  };

  build();

  return {
    play() {
      running = true;
      draw?.play();
    },
    pause() {
      running = false;
      draw?.pause();
    },
    reset() {
      draw?.replay();
    },
    setParam(key, value) {
      if (key !== 'variant') return;
      const next = String(value);
      if (next === variant) return;
      variant = next;
      build();
    },
    dispose() {
      draw?.dispose();
      draw = null;
      svgEl?.remove();
      svgEl = null;
      restoreHost();
    },
  };
}

/* --------------------------------------------------------------- flowing curves */

const FLOW_PATHS = [
  'M 28 296 C 150 118 268 344 404 208 C 486 126 574 132 612 166',
  'M 28 186 C 158 268 276 92 412 152 C 506 194 566 232 612 200',
  'M 28 352 C 150 306 262 382 398 304 C 498 246 566 262 612 286',
];

function mountFlowingCurves(ctx: DemoContext): DemoInstance {
  const { host, motion } = ctx;
  const restoreHost = fillHost(host);
  const colors = palette(host);
  // flowingPath() resolves its pulse-dot colour from --accent on the host.
  host.style.setProperty('--accent', colors[0]);
  const id = nextUid();
  let speed = 1;
  let running = true;
  let handles: MotionComponent[] = [];
  let svgEl: SVGSVGElement | null = null;

  const pairs: Array<[string, string]> = [
    [colors[2], colors[0]],
    [colors[0], colors[1]],
    [colors[1], colors[2]],
  ];
  const defs = svg(
    'defs',
    null,
    svg(
      'radialGradient',
      { id: `flow-wash-${id}`, cx: '50%', cy: '42%', r: '68%' },
      svg('stop', { offset: '0%', 'stop-color': colors[0], 'stop-opacity': '0.1' }),
      svg('stop', { offset: '100%', 'stop-color': colors[0], 'stop-opacity': '0' }),
    ),
    ...pairs.map(([from, to], index) =>
      svg(
        'linearGradient',
        {
          id: `flow-grad-${id}-${index}`,
          gradientUnits: 'userSpaceOnUse',
          x1: '0',
          y1: '0',
          x2: '640',
          y2: '0',
        },
        svg('stop', { offset: '0%', 'stop-color': from }),
        svg('stop', { offset: '100%', 'stop-color': to }),
      ),
    ),
  );
  const wash = svg('rect', {
    x: '0',
    y: '0',
    width: '640',
    height: '400',
    fill: `url(#flow-wash-${id})`,
  });
  const paths = FLOW_PATHS.map(
    (d, index) =>
      svg('path', {
        d,
        fill: 'none',
        stroke: `url(#flow-grad-${id}-${index})`,
        'stroke-width': 1.8,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }) as SVGPathElement,
  );
  const node = svg(
    'svg',
    {
      viewBox: '0 0 640 400',
      preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true',
      style: 'display:block;width:100%;height:100%',
    },
    defs,
    wash,
    ...paths,
  ) as SVGSVGElement;
  host.append(node);
  svgEl = node;

  const hint = document.createElement('span');
  hint.textContent = '光点沿路径传播';
  Object.assign(hint.style, {
    position: 'absolute',
    top: '10px',
    right: '12px',
    zIndex: '3',
    fontFamily: 'var(--mg-mono, monospace)',
    fontSize: '9px',
    letterSpacing: '0.08em',
    color: 'rgba(232, 242, 245, 0.42)',
    pointerEvents: 'none',
  });
  host.append(hint);

  const createHandles = (): void => {
    for (const handle of handles) handle.dispose();
    handles = paths.map((path, index) =>
      flowingPath(path, motion, { speed, dash: 5 + index, pulse: true }),
    );
    if (!running) for (const handle of handles) handle.pause();
  };
  createHandles();

  return {
    play() {
      running = true;
      for (const handle of handles) handle.play();
    },
    pause() {
      running = false;
      for (const handle of handles) handle.pause();
    },
    reset() {
      for (const handle of handles) handle.reset();
    },
    setParam(key, value) {
      if (key !== 'speed') return;
      const next = Number(value);
      if (!Number.isFinite(next) || next === speed) return;
      speed = next;
      // flowingPath captures its rate, so the handles are rebuilt at the new speed.
      createHandles();
    },
    dispose() {
      for (const handle of handles) handle.dispose();
      handles = [];
      hint.remove();
      svgEl?.remove();
      svgEl = null;
      restoreHost();
    },
  };
}

/* ---------------------------------------------------------------- dynamic grid */

function mountDynamicGrid(ctx: DemoContext): DemoInstance {
  const { host, motion } = ctx;
  const restoreHost = fillHost(host);
  let speed = 1;
  let density = 1;
  let running = true;
  let handle: ReturnType<typeof geometricLines> | null = null;

  const build = (): void => {
    handle?.dispose();
    handle = geometricLines(host, motion, { mode: 'grid', speed, density });
    if (!running) handle.pause();
  };

  build();

  return {
    play() {
      running = true;
      handle?.play();
    },
    pause() {
      running = false;
      handle?.pause();
    },
    reset() {
      handle?.reset();
    },
    setParam(key, value) {
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      if (key === 'speed' && next !== speed) {
        speed = next;
        // geometricLines reads speed and density once, at construction.
        build();
      } else if (key === 'density' && next !== density) {
        density = next;
        build();
      }
    },
    dispose() {
      handle?.dispose();
      handle = null;
      restoreHost();
    },
  };
}

/* ------------------------------------------------------------------ radar scan */

function mountRadarScan(ctx: DemoContext): DemoInstance {
  const { host, motion } = ctx;
  const restoreHost = fillHost(host);
  const amber = readToken(host, '--mg-accent-2', '#ffb454');
  let speed = 1;
  let scan = 100;
  let running = true;
  let handle: ReturnType<typeof geometricLines> | null = null;

  const build = (): void => {
    handle?.dispose();
    handle = geometricLines(host, motion, { mode: 'radar', speed, progress: scan / 100 });
    if (!running) handle.pause();
  };

  build();

  const badge = document.createElement('span');
  const dot = document.createElement('span');
  Object.assign(dot.style, {
    width: '5px',
    height: '5px',
    borderRadius: '50%',
    background: 'currentColor',
  });
  badge.append(dot, document.createTextNode('SIMULATED RADAR'));
  Object.assign(badge.style, {
    position: 'absolute',
    right: '12px',
    bottom: '10px',
    zIndex: '3',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '3px 8px',
    border: '1px solid rgba(255, 180, 84, 0.42)',
    borderRadius: '999px',
    background: 'rgba(5, 11, 18, 0.55)',
    color: amber,
    fontFamily: 'var(--mg-mono, monospace)',
    fontSize: '8px',
    letterSpacing: '0.12em',
    pointerEvents: 'none',
  });
  host.append(badge);

  return {
    play() {
      running = true;
      handle?.play();
    },
    pause() {
      running = false;
      handle?.pause();
    },
    reset() {
      handle?.reset();
      // Keep the scan slider's reveal instead of snapping back to the mount value.
      handle?.setProgress(scan / 100);
    },
    setParam(key, value) {
      const next = Number(value);
      if (!Number.isFinite(next)) return;
      if (key === 'speed' && next !== speed) {
        speed = next;
        build();
      } else if (key === 'scan' && next !== scan) {
        scan = next;
        handle?.setProgress(scan / 100);
      }
    },
    dispose() {
      handle?.dispose();
      handle = null;
      badge.remove();
      restoreHost();
    },
  };
}

/* -------------------------------------------------------------- fluid background */

function isAmbientMode(value: string): value is AmbientMode {
  return value === 'fluid' || value === 'aurora' || value === 'mesh';
}

function mountFluidBackground(ctx: DemoContext): DemoInstance {
  const { host, motion } = ctx;
  const restoreHost = fillHost(host);
  const colors = palette(host);
  let mode: AmbientMode = 'fluid';
  let speed = 1;
  let running = true;
  let handle: AmbientHandle | null = null;

  const overlay = document.createElement('div');
  Object.assign(overlay.style, {
    position: 'absolute',
    top: '0',
    right: '0',
    bottom: '0',
    left: '0',
    zIndex: '2',
    display: 'grid',
    placeItems: 'center',
    padding: '24px',
    textAlign: 'center',
    pointerEvents: 'none',
    background: 'linear-gradient(180deg, rgba(5, 11, 18, 0.06), rgba(5, 11, 18, 0.34))',
  });
  const copy = document.createElement('div');
  const kicker = document.createElement('span');
  kicker.textContent = 'AMBIENT LAYER / BEHIND THE TEXT';
  Object.assign(kicker.style, {
    display: 'block',
    marginBottom: '10px',
    fontFamily: 'var(--mg-mono, monospace)',
    fontSize: '9px',
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: 'rgba(232, 242, 245, 0.62)',
  });
  const sentence = document.createElement('p');
  sentence.append(
    document.createTextNode('背景持续流动，'),
    document.createElement('br'),
    document.createTextNode('文字依然清晰可读。'),
  );
  Object.assign(sentence.style, {
    margin: '0',
    maxWidth: '26ch',
    fontFamily: 'var(--mg-grotesk, sans-serif)',
    fontSize: 'clamp(18px, 3.2vw, 30px)',
    fontWeight: '500',
    lineHeight: '1.22',
    letterSpacing: '-0.02em',
    color: 'var(--mg-ink, #e8f2f5)',
    textWrap: 'balance',
    textShadow: '0 2px 20px rgba(3, 8, 12, 0.9), 0 0 46px rgba(3, 8, 12, 0.6)',
  });
  copy.append(kicker, sentence);
  overlay.append(copy);
  host.append(overlay);

  const build = (): void => {
    handle?.dispose();
    handle = ambientBackground(host, motion, {
      mode,
      speed,
      palette: [colors[0], colors[1], colors[2]],
      opacity: 0.9,
    });
    if (!running) handle.pause();
  };

  build();

  return {
    play() {
      running = true;
      handle?.play();
    },
    pause() {
      running = false;
      handle?.pause();
    },
    reset() {
      handle?.reset();
    },
    setParam(key, value) {
      if (key === 'mode') {
        const next = String(value);
        if (!isAmbientMode(next) || next === mode) return;
        mode = next;
        handle?.setMode(mode);
        return;
      }
      if (key !== 'speed') return;
      const next = Number(value);
      if (!Number.isFinite(next) || next === speed) return;
      speed = next;
      // AmbientBackground captures its speed, so rebuild and re-apply the current mode.
      build();
    },
    dispose() {
      handle?.dispose();
      handle = null;
      overlay.remove();
      restoreHost();
    },
  };
}

/* ---------------------------------------------------------------------- demos */

export const demosLines: DemoDefinition[] = [
  {
    id: 'svg-lines',
    title: 'Animated SVG Lines',
    latin: 'SVG / PATH DRAW',
    tag: 'SVG',
    description:
      'Four thin cubic bezier paths draw themselves in sequence; the variant selector swaps the path set and rebuilds the SVG.',
    technique:
      'path.getTotalLength() feeds stroke-dasharray / stroke-dashoffset, staggered per path by a single orchestrator ticker (drawPaths).',
    source: 'engine/src/motion/lines.ts · drawPaths(paths, motion, { duration, stagger })',
    params: [
      {
        kind: 'select',
        key: 'variant',
        label: 'VARIANT',
        value: 'ribbons',
        options: SVG_LINE_VARIANTS.map((item) => ({ value: item.value, label: item.label })),
      },
    ],
    mount: mountSvgLines,
  },
  {
    id: 'flowing-curves',
    title: 'Flowing Curves',
    latin: 'SVG / FLOW PULSE',
    tag: 'SVG',
    description:
      'Three gradient-stroked curves carry a marching dash pattern and a travelling pulse dot; speed rebuilds the handles at a new rate.',
    technique:
      'flowingPath() offsets strokeDasharray each tick and samples path.getPointAtLength() for the glow dot, all on the MotionOrchestrator clock.',
    source: 'engine/src/motion/lines.ts · flowingPath(path, motion, { speed, pulse })',
    params: [
      {
        kind: 'range',
        key: 'speed',
        label: 'SPEED',
        min: 0.2,
        max: 2.5,
        step: 0.1,
        value: 1,
        format: (value) => `${value.toFixed(1)}x`,
      },
    ],
    mount: mountFlowingCurves,
  },
  {
    id: 'dynamic-grid',
    title: 'Dynamic Grid',
    latin: 'GEOMETRIC / GRID',
    tag: 'CANVAS 2D',
    description:
      'A perspective grid with a wave crest rolling toward the horizon; density rebuilds the row and column counts.',
    technique:
      "geometricLines() mode grid: per-row sine displacement plus a hash-seeded crest, drawn on a DPR-capped createSurface canvas.",
    source: "engine/src/motion/lines.ts · geometricLines(host, motion, { mode: 'grid' })",
    params: [
      {
        kind: 'range',
        key: 'speed',
        label: 'SPEED',
        min: 0.2,
        max: 2.5,
        step: 0.1,
        value: 1,
        format: (value) => `${value.toFixed(1)}x`,
      },
      {
        kind: 'range',
        key: 'density',
        label: 'DENSITY',
        min: 0.4,
        max: 2,
        step: 0.1,
        value: 1,
        format: (value) => `${value.toFixed(1)}x`,
      },
    ],
    mount: mountDynamicGrid,
  },
  {
    id: 'radar-scan',
    title: 'Radar Scan',
    latin: 'GEOMETRIC / RADAR',
    tag: 'CANVAS 2D',
    description:
      'A synthetic radar sweep with seeded blips. The scan slider drives the reveal; the readout is simulated, not live data.',
    technique:
      'geometricLines() mode radar: angular trail falloff, ring density and blip count scaled by quality tier; setProgress() controls the reveal.',
    source: "engine/src/motion/lines.ts · geometricLines(host, motion, { mode: 'radar' })",
    simulated: true,
    params: [
      {
        kind: 'range',
        key: 'speed',
        label: 'SPEED',
        min: 0.2,
        max: 2,
        step: 0.1,
        value: 1,
        format: (value) => `${value.toFixed(1)}x`,
      },
      {
        kind: 'range',
        key: 'scan',
        label: 'SCAN',
        min: 0,
        max: 100,
        step: 1,
        value: 100,
        format: (value) => `${Math.round(value)}%`,
      },
    ],
    mount: mountRadarScan,
  },
  {
    id: 'fluid-background',
    title: 'Fluid Background',
    latin: 'AMBIENT / FLUID',
    tag: 'CANVAS 2D',
    description:
      'A fluid noise field behind a live text overlay. Mode buttons switch to aurora or mesh; speed rebuilds the ambient handle.',
    technique:
      'ambientBackground() domain-warped fbm rendered into a coarse buffer and upscaled, on the ambient motion layer with a lite-tier gradient fallback.',
    source: 'engine/src/motion/background.ts · ambientBackground(host, motion, { mode, speed })',
    params: [
      {
        kind: 'buttons',
        key: 'mode',
        label: 'MODE',
        value: 'fluid',
        options: [
          { value: 'fluid', label: 'FLUID' },
          { value: 'aurora', label: 'AURORA' },
          { value: 'mesh', label: 'MESH' },
        ],
      },
      {
        kind: 'range',
        key: 'speed',
        label: 'SPEED',
        min: 0.2,
        max: 2,
        step: 0.1,
        value: 1,
        format: (value) => `${value.toFixed(1)}x`,
      },
    ],
    mount: mountFluidBackground,
  },
];
