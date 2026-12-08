import { clamp, h, svg } from '../dom';
import { createRandom, easeInOut, lerp } from './noise';
import { scaleCount } from './quality';
import { createSurface, cssColor, rgba, type SurfaceHandle } from './surface';
import type { MotionRuntime, MotionState, MotionTicker } from './types';

export type CinematicName = 'dissolve' | 'lines' | 'curtain' | 'wipe';

export interface CinematicOptions {
  host: HTMLElement;
  name: CinematicName;
  palette?: string[];
  duration?: number;
  motion: MotionRuntime;
  reduced?: boolean;
  direction?: 1 | -1;
}

export interface CinematicPlayback {
  done: Promise<void>;
  skip(): void;
  dispose(): void;
}

type Frame = (progress: number) => void;

interface Built {
  frame: Frame;
  surface?: SurfaceHandle;
}

const DEFAULT_DURATION = 640;
const MIN_DURATION = 320;
const MAX_DURATION = 1200;
const SEED = 20261208;
const TAU = Math.PI * 2;

let sequence = 0;

function resolvePalette(host: HTMLElement, palette?: string[]): string[] {
  if (palette && palette.length) return palette.slice();
  const accent = cssColor(host, '--accent', '#0d5c50');
  return [accent, cssColor(host, '--accent-2', accent), cssColor(host, '--bg', '#0b1210')];
}

interface Speck {
  x: number;
  y: number;
  angle: number;
  radius: number;
  swirl: number;
  size: number;
  color: string;
}

function buildDissolve(overlay: HTMLElement, palette: string[], motion: MotionRuntime): Built {
  const surface = createSurface(overlay, { tier: motion.tier });
  const rand = createRandom(SEED);
  const count = scaleCount(760, motion.tier, 220, 800);
  const specks: Speck[] = [];
  for (let i = 0; i < count; i += 1) {
    specks.push({
      x: rand(),
      y: rand(),
      angle: rand() * TAU,
      radius: 0.16 + rand() * 0.6,
      swirl: (rand() - 0.5) * 1.8,
      size: 0.8 + rand() * 1.4,
      color: palette[i % palette.length],
    });
  }
  const accent2 = palette[1] ?? palette[0];

  const frame: Frame = (progress) => {
    const { ctx, width, height } = surface;
    surface.clear();
    if (!width || !height) return;
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.hypot(width, height) / 2;

    const wash = Math.sin(Math.PI * clamp((progress - 0.26) / 0.54, 0, 1));
    if (wash > 0.002) {
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
      gradient.addColorStop(0, rgba(palette[0], wash * 0.34));
      gradient.addColorStop(0.55, rgba(accent2, wash * 0.12));
      gradient.addColorStop(1, rgba(palette[0], 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    }

    const converge = easeInOut(clamp(progress / 0.55, 0, 1));
    const burst = clamp((progress - 0.55) / 0.45, 0, 1);
    const burstEase = 1 - (1 - burst) * (1 - burst);
    const base = clamp(Math.min(width, height) / 720, 0.6, 2);

    for (const speck of specks) {
      let x: number;
      let y: number;
      let alpha: number;
      if (progress <= 0.55) {
        const dx = (speck.x - 0.5) * width;
        const dy = (speck.y - 0.5) * height;
        const spin = converge * speck.swirl;
        const cos = Math.cos(spin);
        const sin = Math.sin(spin);
        const keep = 1 - converge;
        x = cx + (dx * cos - dy * sin) * keep;
        y = cy + (dx * sin + dy * cos) * keep;
        alpha = converge * 0.9;
      } else {
        const reach = speck.radius * maxR * burstEase;
        x = cx + Math.cos(speck.angle) * reach;
        y = cy + Math.sin(speck.angle) * reach;
        alpha = (1 - burst) * 0.9;
      }
      if (alpha <= 0.004) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = speck.color;
      ctx.beginPath();
      ctx.arc(x, y, speck.size * base, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  return { frame, surface };
}

interface Stroke {
  el: SVGElement;
  length: number;
  start: number;
}

function buildLines(
  overlay: HTMLElement,
  palette: string[],
  motion: MotionRuntime,
  direction: 1 | -1,
  instance: number,
): Built {
  const rect = overlay.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const rand = createRandom(SEED + 17);
  const count = scaleCount(24, motion.tier, 12, 24);
  const pad = Math.max(width, height) * 0.06;
  const diagonal = direction === -1;

  const root = svg('svg', {
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const defs = svg('defs');
  root.append(defs);
  const strokes: Stroke[] = [];

  for (let i = 0; i < count; i += 1) {
    const x1 = -pad;
    const x2 = width + pad;
    let y1: number;
    let y2: number;
    if (diagonal) {
      y1 = -height * 0.3 + ((i + 0.5) / count) * height * 1.6;
      y2 = y1 - width * 0.55;
    } else {
      y1 = ((i + 0.5) / count) * height + (rand() - 0.5) * height * 0.012;
      y2 = y1 + (rand() - 0.5) * height * 0.05;
    }
    const gradientId = `cinematic-${instance}-stroke-${i}`;
    const gradient = svg('linearGradient', {
      id: gradientId,
      gradientUnits: 'userSpaceOnUse',
      x1,
      y1,
      x2,
      y2,
    });
    gradient.append(
      svg('stop', { offset: '0', 'stop-color': palette[i % palette.length] }),
      svg('stop', { offset: '1', 'stop-color': palette[(i + 1) % palette.length] }),
    );
    defs.append(gradient);

    const length = Math.hypot(x2 - x1, y2 - y1);
    const path = svg('path', {
      d: `M ${x1} ${y1} L ${x2} ${y2}`,
      fill: 'none',
      stroke: `url(#${gradientId})`,
      'stroke-width': 1.2 + (i % 3) * 0.4,
      'stroke-linecap': 'round',
      'stroke-dasharray': `${length} ${length}`,
      'stroke-dashoffset': length,
    });
    root.append(path);

    const order = direction === 1 ? i : count - 1 - i;
    strokes.push({ el: path, length, start: (order / count) * 0.36 });
  }

  const wash = h('div', { class: 'motion-transition__wash' });
  const washColor = rgba(palette[1] ?? palette[0], 0.16);
  Object.assign(wash.style, {
    position: 'absolute',
    inset: '0',
    pointerEvents: 'none',
    opacity: '0',
    willChange: 'transform, opacity',
    background: diagonal
      ? `linear-gradient(135deg, transparent 10%, ${washColor} 50%, transparent 90%)`
      : `linear-gradient(90deg, transparent 8%, ${washColor} 50%, transparent 92%)`,
  });
  overlay.append(wash, root);

  const frame: Frame = (progress) => {
    root.style.opacity = String(progress <= 0.7 ? 1 : clamp(1 - (progress - 0.7) / 0.3, 0, 1));
    for (const stroke of strokes) {
      const local = easeInOut(clamp((progress - stroke.start) / 0.42, 0, 1));
      stroke.el.setAttribute('stroke-dashoffset', String(stroke.length * (1 - local)));
    }
    const travel = (progress * 2 - 1) * 55;
    wash.style.opacity = String(Math.sin(Math.PI * clamp(progress, 0, 1)) * 0.9);
    wash.style.transform = diagonal
      ? `translate3d(${travel}%, ${-travel * 0.55}%, 0)`
      : `translate3d(${travel}%, 0, 0)`;
  };

  return { frame };
}

function buildCurtain(overlay: HTMLElement, palette: string[]): Built {
  const top = h('div', { class: 'motion-transition__bar motion-transition__bar--top' });
  const bottom = h('div', { class: 'motion-transition__bar motion-transition__bar--bottom' });
  const backdrop = palette[2] ?? palette[1] ?? palette[0];
  top.style.background = backdrop;
  bottom.style.background = backdrop;
  top.style.transformOrigin = 'top center';
  bottom.style.transformOrigin = 'bottom center';
  top.style.transform = 'scaleY(0)';
  bottom.style.transform = 'scaleY(0)';

  const seam = h('div', { class: 'motion-transition__seam' });
  Object.assign(seam.style, {
    position: 'absolute',
    left: '0',
    right: '0',
    top: 'calc(50% - 0.5px)',
    height: '1px',
    background: palette[0],
    boxShadow: `0 0 12px ${rgba(palette[0], 0.65)}`,
    opacity: '0',
  });
  overlay.append(top, bottom, seam);

  const frame: Frame = (progress) => {
    const close = easeInOut(clamp(progress / 0.46, 0, 1));
    const open = easeInOut(clamp((progress - 0.54) / 0.46, 0, 1));
    const scale = close * (1 - open);
    const transform = `scaleY(${scale.toFixed(4)})`;
    top.style.transform = transform;
    bottom.style.transform = transform;
    seam.style.opacity = String(clamp(scale * 1.15, 0, 1));
  };

  return { frame };
}

function buildWipe(overlay: HTMLElement, palette: string[], direction: 1 | -1): Built {
  const accent = palette[0];
  const accent2 = palette[1] ?? palette[0];
  const clear = rgba(accent, 0);
  const soft = rgba(accent, 0.34);
  const strong = rgba(accent2, 0.92);

  const panel = h('div', { class: 'motion-transition__wipe' });
  Object.assign(panel.style, {
    position: 'absolute',
    inset: '0',
    pointerEvents: 'none',
    opacity: '0',
    willChange: 'clip-path, opacity',
  });

  const edge = h('div', { class: 'motion-transition__edge' });
  Object.assign(edge.style, {
    position: 'absolute',
    top: '0',
    bottom: '0',
    width: '1px',
    background: accent,
    boxShadow: `0 0 16px ${rgba(accent, 0.75)}`,
    opacity: '0',
    willChange: 'left, opacity',
  });
  overlay.append(panel, edge);

  const frame: Frame = (progress) => {
    const headRaw = direction === 1 ? lerp(-0.35, 1.35, progress) : lerp(1.35, -0.35, progress);
    const head = clamp(headRaw, 0, 1);
    const tail = direction === 1 ? clamp(headRaw - 0.62, 0, 1) : clamp(headRaw + 0.62, 0, 1);
    const leftInset = direction === 1 ? tail : head;
    const rightInset = direction === 1 ? 1 - head : 1 - tail;
    panel.style.clipPath = `inset(0 ${(rightInset * 100).toFixed(2)}% 0 ${(leftInset * 100).toFixed(2)}%)`;

    const headPct = (head * 100).toFixed(2);
    const tailPct = (tail * 100).toFixed(2);
    const midPct = ((tail + (head - tail) * 0.55) * 100).toFixed(2);
    panel.style.background =
      direction === 1
        ? `linear-gradient(90deg, ${clear} ${tailPct}%, ${soft} ${midPct}%, ${strong} ${headPct}%)`
        : `linear-gradient(90deg, ${strong} ${headPct}%, ${soft} ${midPct}%, ${clear} ${tailPct}%)`;

    const fade = progress <= 0.82 ? 1 : clamp(1 - (progress - 0.82) / 0.18, 0, 1);
    panel.style.opacity = String(fade);
    edge.style.left = `${(head * 100).toFixed(3)}%`;
    edge.style.opacity = String(headRaw > 0 && headRaw < 1 ? fade * 0.95 : 0);
  };

  return { frame };
}

export function playCinematicTransition(options: CinematicOptions): CinematicPlayback {
  let settle: () => void = () => {};
  const done = new Promise<void>((resolve) => {
    settle = resolve;
  });

  const reduced = options.reduced === true || options.motion.reduced;
  if (reduced || !options.motion.enabled) {
    settle();
    return { done, skip: () => {}, dispose: () => {} };
  }

  const { host, motion } = options;
  const direction: 1 | -1 = options.direction === -1 ? -1 : 1;
  const instance = (sequence += 1);
  const requested = options.duration ?? DEFAULT_DURATION;
  const duration = clamp(
    Number.isFinite(requested) ? requested : DEFAULT_DURATION,
    MIN_DURATION,
    MAX_DURATION,
  );
  const palette = resolvePalette(host, options.palette);

  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const overlay = h('div', { class: 'motion-transition' });
  overlay.setAttribute('aria-hidden', 'true');
  host.append(overlay);

  let built: Built;
  try {
    switch (options.name) {
      case 'lines':
        built = buildLines(overlay, palette, motion, direction, instance);
        break;
      case 'curtain':
        built = buildCurtain(overlay, palette);
        break;
      case 'wipe':
        built = buildWipe(overlay, palette, direction);
        break;
      default:
        built = buildDissolve(overlay, palette, motion);
        break;
    }
  } catch {
    // 2D context unavailable: the DOM-only curtain still delivers a transition.
    built = buildCurtain(overlay, palette);
  }

  let ticker: MotionTicker | null = null;
  let elapsed = 0;
  let finished = false;

  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.removeEventListener('opensci:motionchange', onMotionChange);
    ticker?.dispose();
    ticker = null;
    built.surface?.dispose();
    built.surface = undefined;
    overlay.remove();
    settle();
  };

  function onMotionChange(event: Event): void {
    const detail = (event as CustomEvent<{ enabled?: boolean; reduced?: boolean }>).detail;
    if (detail?.enabled === false || detail?.reduced === true) finish();
  }

  window.addEventListener('opensci:motionchange', onMotionChange);

  built.frame(0);
  ticker = motion.add(
    `cinematic-${instance}`,
    (state: MotionState) => {
      elapsed += state.dt * 1000;
      built.frame(clamp(elapsed / duration, 0, 1));
      if (elapsed >= duration) finish();
    },
    { layer: 'interaction', ignorePause: true },
  );

  return { done, skip: finish, dispose: finish };
}
