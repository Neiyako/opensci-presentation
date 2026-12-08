import type { MotionComponent, MotionRuntime, MotionState, MotionTicker } from './types';
import { TIER_LIMITS, scaleCount } from './quality';
import { createSurface, cssColor, type SurfaceHandle } from './surface';
import { clamp } from '../dom';
import { createRandom, easeInOut, hash2, wrap } from './noise';

const TAU = Math.PI * 2;
const SVG_NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function nextId(prefix: string): string {
  uid += 1;
  return `motion-lines-${prefix}-${uid}`;
}

function paletteFor(host: HTMLElement, palette?: string[]): string[] {
  if (palette && palette.length) return palette;
  return [
    cssColor(host, '--accent', '#4f8f86'),
    cssColor(host, '--accent-2', '#b0824a'),
    cssColor(host, '--fg', '#c9d4e0'),
  ];
}

function canvasClass(extra?: string): string {
  return extra ? `motion-surface ${extra}` : 'motion-surface';
}

function cleanEdges(edges: Array<[number, number]>, count: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [a, b] of edges) {
    if (!Number.isInteger(a) || !Number.isInteger(b)) continue;
    if (a < 0 || b < 0 || a >= count || b >= count || a === b) continue;
    out.push([a, b]);
  }
  return out;
}

function svgHost(path: SVGPathElement): HTMLElement {
  return path.ownerSVGElement?.parentElement ?? document.documentElement;
}

export interface SvgDrawOptions {
  duration?: number;
  stagger?: number;
  easing?: (t: number) => number;
  loop?: boolean;
  onDone?: () => void;
}

interface DrawPathMeta {
  path: SVGPathElement;
  length: number;
  dasharray: string;
  dashoffset: string;
}

export function drawPaths(
  paths: SVGPathElement[],
  motion: MotionRuntime,
  options: SvgDrawOptions = {},
): MotionComponent & { replay(): void } {
  const duration = Math.max(1, options.duration ?? 1100);
  const stagger = Math.max(0, options.stagger ?? 80);
  const easing = options.easing ?? easeInOut;
  const loop = options.loop ?? false;
  const id = nextId('draw');
  const metas: DrawPathMeta[] = paths.map((path) => {
    let length = 0;
    try {
      length = Math.max(0, path.getTotalLength());
    } catch {
      length = 0;
    }
    const meta: DrawPathMeta = {
      path,
      length,
      dasharray: path.style.strokeDasharray,
      dashoffset: path.style.strokeDashoffset,
    };
    path.style.strokeDasharray = String(length);
    path.style.strokeDashoffset = String(length);
    return meta;
  });
  const span = duration + stagger * Math.max(0, metas.length - 1);

  let ticker: MotionTicker | null = null;
  let time = 0;
  let lastCycle = 0;
  let done = false;
  let desired = true;
  let disposed = false;

  const apply = (progress: number): void => {
    for (let i = 0; i < metas.length; i += 1) {
      const meta = metas[i];
      const local = clamp((progress * span - i * stagger) / duration, 0, 1);
      const eased = local >= 1 ? 1 : local <= 0 ? 0 : easing(local);
      meta.path.style.strokeDashoffset = String(meta.length * (1 - eased));
    }
  };

  const stop = (): void => {
    if (ticker) {
      ticker.dispose();
      ticker = null;
    }
  };

  const update = (state: MotionState): void => {
    if (state.reduced) {
      stop();
      time = span;
      apply(1);
      done = !loop;
      return;
    }
    time += state.dt * 1000;
    if (loop) {
      const cycle = Math.floor(time / span);
      apply((time % span) / span);
      if (cycle !== lastCycle) {
        lastCycle = cycle;
        options.onDone?.();
      }
      return;
    }
    const progress = Math.min(1, time / span);
    apply(progress);
    if (progress >= 1) {
      done = true;
      desired = false;
      if (lastCycle !== -1) {
        lastCycle = -1;
        options.onDone?.();
      }
      stop();
    }
  };

  const ensure = (): void => {
    if (disposed || ticker || !desired || done || motion.reduced) return;
    ticker = motion.add(id, update, { layer: 'secondary' });
  };

  const onMotionChange = (): void => {
    if (disposed) return;
    if (motion.reduced) {
      stop();
      time = span;
      apply(1);
      done = !loop;
    } else if (desired) {
      if (done && !loop) {
        time = 0;
        lastCycle = 0;
        done = false;
        apply(0);
      }
      ensure();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('opensci:motionchange', onMotionChange);
  }

  if (motion.reduced) {
    apply(1);
    done = !loop;
    if (options.onDone) queueMicrotask(options.onDone);
  } else {
    apply(0);
    ensure();
  }

  return {
    get playing() {
      return desired && !done && !disposed && !motion.reduced;
    },
    play() {
      if (disposed || motion.reduced) return;
      if (done || time >= span) {
        time = 0;
        lastCycle = 0;
        done = false;
        apply(0);
      }
      desired = true;
      ensure();
    },
    pause() {
      desired = false;
      stop();
    },
    reset() {
      time = span;
      apply(1);
      done = true;
      desired = false;
      lastCycle = -1;
      stop();
    },
    replay() {
      if (disposed) return;
      time = 0;
      lastCycle = 0;
      done = false;
      desired = true;
      if (motion.reduced) {
        apply(1);
        done = !loop;
        return;
      }
      apply(0);
      ensure();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      desired = false;
      stop();
      if (typeof window !== 'undefined') {
        window.removeEventListener('opensci:motionchange', onMotionChange);
      }
      for (const meta of metas) {
        meta.path.style.strokeDasharray = meta.dasharray;
        meta.path.style.strokeDashoffset = meta.dashoffset;
      }
    },
  };
}

export function flowingPath(
  path: SVGPathElement,
  motion: MotionRuntime,
  options: { speed?: number; color?: string; pulse?: boolean; dash?: number } = {},
): MotionComponent {
  const id = nextId('flow');
  const speed = Math.max(0, options.speed ?? 1);
  const dash = Math.max(1, options.dash ?? 6);
  const gap = dash * 1.7;
  const pattern = dash + gap;
  const color = options.color ?? cssColor(svgHost(path), '--accent', '#4f8f86');
  let total = 0;
  try {
    total = Math.max(0, path.getTotalLength());
  } catch {
    total = 0;
  }
  const previous = {
    dasharray: path.style.strokeDasharray,
    dashoffset: path.style.strokeDashoffset,
    stroke: path.style.stroke,
  };
  path.style.strokeDasharray = `${dash} ${gap}`;
  path.style.strokeDashoffset = '0';
  if (options.color) path.style.stroke = options.color;

  const parent: ParentNode | null = path.parentNode;
  let glow: SVGCircleElement | null = null;
  let dot: SVGCircleElement | null = null;
  if ((options.pulse ?? true) && parent) {
    glow = document.createElementNS(SVG_NS, 'circle');
    glow.setAttribute('r', '8');
    glow.setAttribute('fill', color);
    glow.setAttribute('fill-opacity', '0.14');
    glow.setAttribute('class', 'motion-flow-glow');
    glow.setAttribute('pointer-events', 'none');
    dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('r', '2.4');
    dot.setAttribute('fill', color);
    dot.setAttribute('class', 'motion-flow-dot');
    dot.setAttribute('pointer-events', 'none');
    parent.append(glow, dot);
  }

  let ticker: MotionTicker | null = null;
  let time = 0;
  let desired = true;
  let disposed = false;

  const apply = (t: number): void => {
    path.style.strokeDashoffset = String(-wrap(t * 36 * speed, 0, pattern));
    if (dot && glow && total > 0) {
      const fraction = wrap(t * 0.16 * speed + 0.12, 0, 1);
      const point = path.getPointAtLength(fraction * total);
      const cx = point.x.toFixed(2);
      const cy = point.y.toFixed(2);
      dot.setAttribute('cx', cx);
      dot.setAttribute('cy', cy);
      glow.setAttribute('cx', cx);
      glow.setAttribute('cy', cy);
    }
  };

  const stop = (): void => {
    if (ticker) {
      ticker.dispose();
      ticker = null;
    }
  };

  const update = (state: MotionState): void => {
    if (state.reduced) {
      stop();
      return;
    }
    time += state.dt;
    apply(time);
  };

  const ensure = (): void => {
    if (disposed || ticker || !desired || motion.reduced) return;
    ticker = motion.add(id, update, { layer: 'secondary' });
  };

  const onMotionChange = (): void => {
    if (disposed) return;
    if (motion.reduced) {
      stop();
      apply(time);
    } else if (desired) {
      ensure();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('opensci:motionchange', onMotionChange);
  }
  apply(0);
  ensure();

  return {
    get playing() {
      return desired && !disposed && !motion.reduced;
    },
    play() {
      if (disposed) return;
      desired = true;
      ensure();
    },
    pause() {
      desired = false;
      stop();
    },
    reset() {
      time = 0;
      apply(0);
      if (desired) ensure();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      desired = false;
      stop();
      if (typeof window !== 'undefined') {
        window.removeEventListener('opensci:motionchange', onMotionChange);
      }
      glow?.remove();
      dot?.remove();
      glow = null;
      dot = null;
      path.style.strokeDasharray = previous.dasharray;
      path.style.strokeDashoffset = previous.dashoffset;
      if (options.color) path.style.stroke = previous.stroke;
    },
  };
}

export interface NetworkLineNode {
  x: number;
  y: number;
  r?: number;
}

export interface NetworkLinesOptions {
  nodes: NetworkLineNode[];
  edges: Array<[number, number]>;
  palette?: string[];
  signals?: boolean;
  linkOpacity?: number;
  nodePulse?: boolean;
  speed?: number;
  className?: string;
  progress?: number;
}

interface NetworkPoint {
  x: number;
  y: number;
  r: number;
}

export function networkLines(
  host: HTMLElement,
  motion: MotionRuntime,
  options: NetworkLinesOptions,
): MotionComponent & {
  setEdges(edges: Array<[number, number]>): void;
  setProgress(value: number): void;
} {
  const id = nextId('network');
  const nodes = options.nodes.slice();
  let edges = cleanEdges(options.edges, nodes.length);
  const palette = paletteFor(host, options.palette);
  const linkOpacity = clamp(options.linkOpacity ?? 0.4, 0, 1);
  const pulseNodes = options.nodePulse ?? true;
  const showSignals = options.signals ?? true;
  const speed = Math.max(0, options.speed ?? 1);
  const initialProgress = clamp(options.progress ?? 1, 0, 1);
  const className = canvasClass(options.className);

  let progress = initialProgress;
  let time = 0;
  let points: NetworkPoint[] = [];
  let ticker: MotionTicker | null = null;
  let surface: SurfaceHandle | null = null;
  let desired = true;
  let disposed = false;
  let tier = motion.tier;

  const layout = (): void => {
    if (!surface) return;
    const width = surface.width;
    const height = surface.height;
    const short = Math.min(width, height);
    points = nodes.map((node) => {
      const raw = node.r ?? 3.2;
      // r <= 0.2 is read as a fraction of the short side, above that as pixels.
      const radius = raw <= 0.2 ? raw * short : raw;
      return { x: node.x * width, y: node.y * height, r: clamp(radius, 1.4, 26) };
    });
  };

  const draw = (): void => {
    const s = surface;
    if (!s) return;
    const { ctx, width, height } = s;
    ctx.clearRect(0, 0, width, height);
    const reveal = easeInOut(progress);
    if (reveal <= 0 || !points.length) return;
    const limits = TIER_LIMITS[motion.tier];
    const diagonal = Math.hypot(width, height) || 1;
    const edgeColor = palette[0];
    const signalColor = palette[1 % palette.length];

    ctx.lineCap = 'round';
    ctx.lineWidth = 1;
    ctx.strokeStyle = edgeColor;
    for (let e = 0; e < edges.length; e += 1) {
      const [a, b] = edges[e];
      const from = points[a];
      const to = points[b];
      if (!from || !to) continue;
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      const near = 1 - clamp(distance / diagonal, 0, 1);
      const jitter = 0.72 + hash2(e + 1, 9) * 0.55;
      ctx.globalAlpha = clamp(linkOpacity * reveal * (0.22 + near * 0.78) * jitter, 0, 1);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }

    if (showSignals && limits.links > 0) {
      const tail = 0.16;
      for (let e = 0; e < edges.length; e += 1) {
        if (hash2(e + 1, 5) > limits.links) continue;
        const [a, b] = edges[e];
        const from = points[a];
        const to = points[b];
        if (!from || !to) continue;
        const head = wrap(time * 0.24 + hash2(e + 1, 11), 0, 1);
        const start = Math.max(0, head - tail);
        ctx.strokeStyle = signalColor;
        for (let k = 0; k < 4; k += 1) {
          const s0 = start + ((head - start) * k) / 4;
          const s1 = start + ((head - start) * (k + 1)) / 4;
          ctx.globalAlpha = reveal * ((k + 1) / 4) * 0.7;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(from.x + (to.x - from.x) * s0, from.y + (to.y - from.y) * s0);
          ctx.lineTo(from.x + (to.x - from.x) * s1, from.y + (to.y - from.y) * s1);
          ctx.stroke();
        }
        ctx.globalAlpha = reveal * 0.95;
        ctx.fillStyle = signalColor;
        if (limits.glow) {
          ctx.shadowColor = signalColor;
          ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.arc(from.x + (to.x - from.x) * head, from.y + (to.y - from.y) * head, 1.7, 0, TAU);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.lineWidth = 1;
    }

    for (let i = 0; i < points.length; i += 1) {
      const point = points[i];
      const beat = pulseNodes ? 1 + 0.16 * Math.sin(time * 2.2 + i * 1.7) : 1;
      const color = palette[i % palette.length];
      ctx.fillStyle = color;
      ctx.globalAlpha = reveal * 0.92;
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.r * beat, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.globalAlpha = reveal * 0.2;
      ctx.beginPath();
      ctx.arc(point.x, point.y, point.r * beat + 3, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  };

  const onResize = (): void => {
    if (!surface) return;
    layout();
    draw();
  };

  const create = (): void => {
    surface = createSurface(host, { tier: motion.tier, className, onResize });
    layout();
    draw();
  };

  const stop = (): void => {
    if (ticker) {
      ticker.dispose();
      ticker = null;
    }
  };

  const update = (state: MotionState): void => {
    if (state.reduced) {
      stop();
      return;
    }
    time += state.dt * speed;
    draw();
  };

  const ensure = (): void => {
    if (disposed || ticker || !desired || motion.reduced) return;
    ticker = motion.add(id, update, { layer: 'secondary' });
  };

  const onMotionChange = (): void => {
    if (disposed) return;
    if (motion.tier !== tier) {
      tier = motion.tier;
      surface?.dispose();
      surface = null;
      create();
    }
    if (motion.reduced) {
      stop();
      draw();
    } else if (desired) {
      ensure();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('opensci:motionchange', onMotionChange);
  }
  create();
  ensure();

  return {
    get playing() {
      return desired && !disposed && !motion.reduced;
    },
    play() {
      if (disposed) return;
      desired = true;
      ensure();
    },
    pause() {
      desired = false;
      stop();
    },
    reset() {
      time = 0;
      progress = initialProgress;
      draw();
      if (desired) ensure();
    },
    setEdges(next: Array<[number, number]>) {
      edges = cleanEdges(next, nodes.length);
      draw();
    },
    setProgress(value: number) {
      progress = clamp(value, 0, 1);
      draw();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      desired = false;
      stop();
      if (typeof window !== 'undefined') {
        window.removeEventListener('opensci:motionchange', onMotionChange);
      }
      surface?.dispose();
      surface = null;
      points = [];
    },
  };
}

export type GeometricMode = 'radar' | 'grid' | 'rings' | 'scan' | 'axes';

export interface GeometricLinesOptions {
  mode: GeometricMode;
  palette?: string[];
  speed?: number;
  density?: number;
  className?: string;
  angle?: number;
  progress?: number;
}

export function geometricLines(
  host: HTMLElement,
  motion: MotionRuntime,
  options: GeometricLinesOptions,
): MotionComponent & { setProgress(value: number): void } {
  const id = nextId('geo');
  const palette = paletteFor(host, options.palette);
  const speed = Math.max(0.05, options.speed ?? 1);
  const density = clamp(options.density ?? 1, 0.25, 2.5);
  const baseAngle = options.angle ?? 0;
  const initialProgress = clamp(options.progress ?? 1, 0, 1);
  const className = canvasClass(options.className);

  const random = createRandom(0x51f15e);
  const blips = Array.from({ length: 220 }, () => ({
    angle: random() * TAU,
    radius: Math.sqrt(random()) * 0.9,
    size: 0.7 + random() * 1.6,
    tint: Math.floor(random() * 3),
  }));

  let progress = initialProgress;
  let time = 0;
  let ticker: MotionTicker | null = null;
  let surface: SurfaceHandle | null = null;
  let desired = true;
  let disposed = false;
  let tier = motion.tier;

  const drawRadar = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
    reveal: number,
  ): void => {
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.43;
    const angle = baseAngle + t * 0.9;
    const accent = palette[0];
    const dim = palette[2 % palette.length];

    ctx.lineWidth = 1;
    ctx.strokeStyle = dim;
    const spokes = Math.max(6, Math.round(12 * Math.min(1.6, density)));
    for (let i = 0; i < spokes; i += 1) {
      const a = (i / spokes) * TAU;
      ctx.globalAlpha = reveal * 0.1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.stroke();
    }

    const rings = scaleCount(Math.round(5 * density), motion.tier, 3, 9);
    for (let i = 1; i <= rings; i += 1) {
      ctx.globalAlpha = reveal * (0.08 + 0.05 * (1 - i / (rings + 1)));
      ctx.beginPath();
      ctx.arc(cx, cy, (radius * i) / rings, 0, TAU);
      ctx.stroke();
    }

    const trail = 1.25;
    const steps = 20;
    ctx.fillStyle = accent;
    for (let k = 0; k < steps; k += 1) {
      const a0 = angle - (trail * (k + 1)) / steps;
      const a1 = angle - (trail * k) / steps;
      const falloff = (1 - k / steps) ** 2;
      ctx.globalAlpha = reveal * 0.2 * falloff;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, a0, a1);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = accent;
    ctx.globalAlpha = reveal * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.stroke();

    const count = scaleCount(Math.round(60 * density), motion.tier, 8, 180);
    for (let i = 0; i < count; i += 1) {
      const blip = blips[i];
      const behind = wrap(angle - blip.angle, 0, TAU);
      const lit = behind < 2.4 ? Math.exp(-behind * 1.5) : 0;
      const distance = blip.radius * radius;
      const x = cx + Math.cos(blip.angle) * distance;
      const y = cy + Math.sin(blip.angle) * distance;
      const color = palette[blip.tint % palette.length];
      ctx.fillStyle = color;
      ctx.globalAlpha = reveal * (0.1 + lit * 0.85);
      ctx.beginPath();
      ctx.arc(x, y, blip.size + lit * 1.4, 0, TAU);
      ctx.fill();
      if (lit > 0.55) {
        ctx.strokeStyle = color;
        ctx.globalAlpha = reveal * lit * 0.35;
        ctx.beginPath();
        ctx.arc(x, y, blip.size + 4.5 * lit, 0, TAU);
        ctx.stroke();
      }
    }

    ctx.fillStyle = accent;
    ctx.globalAlpha = reveal * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.6, 0, TAU);
    ctx.fill();
  };

  const drawGrid = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
    reveal: number,
  ): void => {
    const horizon = height * 0.34;
    const rows = Math.max(4, Math.round(9 * Math.min(2, density)));
    const cols = Math.max(4, Math.round(9 * Math.min(2, density)));
    const amplitude = Math.min(width, height) * 0.014;
    const crest = wrap(t * 0.3, 0, 1) * rows;

    ctx.lineWidth = 1;
    ctx.strokeStyle = palette[0];
    for (let i = 1; i <= rows; i += 1) {
      const depth = i / rows;
      const baseY = horizon + (height - horizon) * depth ** 1.7;
      const offset = i - crest;
      const glow = Math.exp(-(offset * offset) / 2.4);
      ctx.globalAlpha = reveal * (0.055 + 0.1 * depth + 0.18 * glow);
      ctx.beginPath();
      const steps = 36;
      for (let s = 0; s <= steps; s += 1) {
        const x = (s / steps) * width;
        const y = baseY + Math.sin(x * 0.012 + t * 0.8 + i * 0.7) * amplitude * (0.35 + depth);
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = palette[2 % palette.length];
    for (let k = -cols; k <= cols; k += 1) {
      const bottomX = width / 2 + (k / cols) * width * 0.72;
      ctx.globalAlpha = reveal * (0.04 + 0.05 * (1 - Math.abs(k) / cols));
      ctx.beginPath();
      const steps = 22;
      for (let s = 0; s <= steps; s += 1) {
        const depth = (s / steps) ** 1.4;
        const x =
          width / 2 +
          (bottomX - width / 2) * depth +
          Math.sin(s * 0.55 + t * 0.7 + k * 0.45) * amplitude * depth;
        const y = horizon + (height - horizon) * depth;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = palette[1 % palette.length];
    ctx.globalAlpha = reveal * 0.22;
    ctx.beginPath();
    ctx.moveTo(width * 0.06, horizon);
    ctx.lineTo(width * 0.94, horizon);
    ctx.stroke();
  };

  const drawRings = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
    reveal: number,
  ): void => {
    const cx = width / 2;
    const cy = height / 2;
    const count = scaleCount(Math.round(7 * density), motion.tier, 4, 12);
    const base = Math.min(width, height) * 0.09;
    const step = Math.min(width, height) * 0.045;

    ctx.lineWidth = 1;
    for (let i = 0; i < count; i += 1) {
      const breathe = Math.sin(t * 0.8 + i * 0.6) * step * 0.24;
      ctx.strokeStyle = palette[i % palette.length];
      ctx.globalAlpha = reveal * Math.max(0.05, 0.3 - i * 0.022);
      ctx.beginPath();
      ctx.arc(cx, cy, base + i * step + breathe, 0, TAU);
      ctx.stroke();
    }

    const outer = base + (count - 1) * step;
    const angle = t * 0.35 + baseAngle;
    const x = cx + Math.cos(angle) * outer;
    const y = cy + Math.sin(angle) * outer;
    ctx.strokeStyle = palette[0];
    ctx.globalAlpha = reveal * 0.12;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = palette[0];
    ctx.globalAlpha = reveal * 0.65;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, TAU);
    ctx.fill();
  };

  const drawScan = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
    reveal: number,
  ): void => {
    const travel = wrap(t * 0.11, 0, 1);
    const y = height * (0.06 + 0.88 * travel);
    const accent = palette[0];

    ctx.lineWidth = 1;
    ctx.strokeStyle = accent;
    for (let k = -10; k <= 2; k += 1) {
      ctx.globalAlpha = reveal * 0.05 * Math.exp(-Math.abs(k) / 4);
      const yy = y + k * 5;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(width, yy);
      ctx.stroke();
    }
    ctx.globalAlpha = reveal * 0.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();

    const spacing = Math.max(12, Math.round(height / (26 * Math.max(0.5, density))));
    ctx.strokeStyle = palette[2 % palette.length];
    for (let yy = spacing; yy < height; yy += spacing) {
      const glow = Math.exp(-Math.abs(yy - y) / (height * 0.07));
      const length = 4 + 9 * glow;
      ctx.globalAlpha = reveal * (0.07 + 0.5 * glow);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(length, yy);
      ctx.moveTo(width, yy);
      ctx.lineTo(width - length, yy);
      ctx.stroke();
    }

    const across = Math.max(4, Math.round(10 * density));
    ctx.strokeStyle = palette[1 % palette.length];
    for (let i = 0; i <= across; i += 1) {
      const x = (i / across) * width;
      const glow = Math.exp(-Math.abs(x - width * travel) / (width * 0.08));
      const length = 3 + 6 * glow;
      ctx.globalAlpha = reveal * (0.05 + 0.3 * glow);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, length);
      ctx.moveTo(x, height);
      ctx.lineTo(x, height - length);
      ctx.stroke();
    }
  };

  const drawAxes = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    t: number,
    reveal: number,
  ): void => {
    const cx = width / 2;
    const cy = height / 2;
    const accent = palette[0];

    ctx.lineWidth = 1;
    ctx.strokeStyle = palette[2 % palette.length];
    ctx.globalAlpha = reveal * 0.4;
    ctx.beginPath();
    ctx.moveTo(width * 0.07, cy);
    ctx.lineTo(width * 0.93, cy);
    ctx.moveTo(cx, height * 0.08);
    ctx.lineTo(cx, height * 0.92);
    ctx.stroke();

    const pulseX = wrap(t * 0.19, 0.07, 0.93);
    const pulseY = wrap(t * 0.19 + 0.5, 0.08, 0.92);

    const countX = Math.max(6, Math.round(14 * Math.min(1.8, density)));
    ctx.strokeStyle = accent;
    for (let i = 0; i <= countX; i += 1) {
      const x = width * (0.07 + (i / countX) * 0.86);
      const glow = Math.exp(-Math.abs(x - width * pulseX) / (width * 0.05));
      const length = 3 + 7 * glow;
      ctx.globalAlpha = reveal * (0.12 + 0.7 * glow);
      ctx.beginPath();
      ctx.moveTo(x, cy - length);
      ctx.lineTo(x, cy + length);
      ctx.stroke();
    }

    const countY = Math.max(6, Math.round(12 * Math.min(1.8, density)));
    ctx.strokeStyle = palette[1 % palette.length];
    for (let i = 0; i <= countY; i += 1) {
      const y = height * (0.08 + (i / countY) * 0.84);
      const glow = Math.exp(-Math.abs(y - height * pulseY) / (height * 0.05));
      const length = 3 + 7 * glow;
      ctx.globalAlpha = reveal * (0.1 + 0.6 * glow);
      ctx.beginPath();
      ctx.moveTo(cx - length, y);
      ctx.lineTo(cx + length, y);
      ctx.stroke();
    }

    ctx.fillStyle = accent;
    ctx.globalAlpha = reveal * 0.9;
    ctx.beginPath();
    ctx.arc(width * pulseX, cy, 2.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, height * pulseY, 2.2, 0, TAU);
    ctx.fill();
  };

  const draw = (): void => {
    const s = surface;
    if (!s) return;
    const { ctx, width, height } = s;
    ctx.clearRect(0, 0, width, height);
    const reveal = easeInOut(progress);
    if (reveal <= 0) return;
    switch (options.mode) {
      case 'grid':
        drawGrid(ctx, width, height, time, reveal);
        break;
      case 'rings':
        drawRings(ctx, width, height, time, reveal);
        break;
      case 'scan':
        drawScan(ctx, width, height, time, reveal);
        break;
      case 'axes':
        drawAxes(ctx, width, height, time, reveal);
        break;
      default:
        drawRadar(ctx, width, height, time, reveal);
        break;
    }
    ctx.globalAlpha = 1;
  };

  const onResize = (): void => {
    if (!surface) return;
    draw();
  };

  const create = (): void => {
    surface = createSurface(host, { tier: motion.tier, className, onResize });
    draw();
  };

  const stop = (): void => {
    if (ticker) {
      ticker.dispose();
      ticker = null;
    }
  };

  const update = (state: MotionState): void => {
    if (state.reduced) {
      stop();
      return;
    }
    time += state.dt * speed;
    draw();
  };

  const ensure = (): void => {
    if (disposed || ticker || !desired || motion.reduced) return;
    ticker = motion.add(id, update, { layer: 'secondary' });
  };

  const onMotionChange = (): void => {
    if (disposed) return;
    if (motion.tier !== tier) {
      tier = motion.tier;
      surface?.dispose();
      surface = null;
      create();
    }
    if (motion.reduced) {
      stop();
      draw();
    } else if (desired) {
      ensure();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('opensci:motionchange', onMotionChange);
  }
  create();
  ensure();

  return {
    get playing() {
      return desired && !disposed && !motion.reduced;
    },
    play() {
      if (disposed) return;
      desired = true;
      ensure();
    },
    pause() {
      desired = false;
      stop();
    },
    reset() {
      time = 0;
      progress = initialProgress;
      draw();
      if (desired) ensure();
    },
    setProgress(value: number) {
      progress = clamp(value, 0, 1);
      draw();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      desired = false;
      stop();
      if (typeof window !== 'undefined') {
        window.removeEventListener('opensci:motionchange', onMotionChange);
      }
      surface?.dispose();
      surface = null;
    },
  };
}
