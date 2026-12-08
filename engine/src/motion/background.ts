/**
 * Ambient backgrounds — nine continuous, low-frequency backdrop modes that stay
 * readable behind slide text. Every frame is driven by the shared MotionRuntime.
 */

import type { MotionComponent, MotionRuntime, MotionState, MotionTicker } from './types';
import { createSurface, cssColor, rgba, type SurfaceHandle } from './surface';
import { TIER_LIMITS, dprCap, scaleCount } from './quality';
import { clamp } from '../dom';
import { createRandom, fbm, valueNoise, wrap } from './noise';

export type AmbientMode =
  | 'fluid'
  | 'blobs'
  | 'grid'
  | 'waves'
  | 'nebula'
  | 'lightfield'
  | 'noise'
  | 'aurora'
  | 'mesh';

export interface AmbientOptions {
  mode?: AmbientMode;
  palette?: string[];
  opacity?: number;
  speed?: number;
  density?: number;
  blend?: 'screen' | 'normal' | 'soft-light';
  vignette?: boolean;
  className?: string;
}

export interface AmbientHandle extends MotionComponent {
  readonly mode: AmbientMode;
  setMode(mode: AmbientMode): void;
  setProgress(value: number): void;
}

const MODES: readonly AmbientMode[] = [
  'fluid',
  'blobs',
  'grid',
  'waves',
  'nebula',
  'lightfield',
  'noise',
  'aurora',
  'mesh',
];

const EXPENSIVE = new Set<AmbientMode>(['fluid', 'nebula', 'mesh']);
const STATIC_TIME = 9.4;
const PROGRESS_SPAN = 120;

type Rgb = [number, number, number];

interface CoarseBuffer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  phase: number;
  color: Rgb;
}

interface MeshPoint {
  x: number;
  y: number;
  sigma2: number;
  color: Rgb;
}

let instanceSeq = 0;

function isAmbientMode(value: unknown): value is AmbientMode {
  return typeof value === 'string' && (MODES as readonly string[]).includes(value);
}

function toRgb(color: string): Rgb {
  const value = color.trim();
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .slice(0, 3)
        .split('')
        .map((c) => c + c)
        .join('');
    }
    const n = Number.parseInt(hex.slice(0, 6), 16);
    if (Number.isFinite(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const match = value.match(/\d+(\.\d+)?/g);
  if (match && match.length >= 3) {
    return [Number(match[0]), Number(match[1]), Number(match[2])];
  }
  return [128, 148, 168];
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function samplePalette(stops: Rgb[], t: number): Rgb {
  if (stops.length === 1) return stops[0];
  const scaled = clamp(t, 0, 1) * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.floor(scaled));
  return mixRgb(stops[index], stops[index + 1], scaled - index);
}

function buildPaletteLut(stops: Rgb[]): Uint8ClampedArray {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i += 1) {
    const color = samplePalette(stops, i / 255);
    lut[i * 3] = color[0];
    lut[i * 3 + 1] = color[1];
    lut[i * 3 + 2] = color[2];
  }
  return lut;
}

function colorString(color: Rgb, alpha: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${clamp(alpha, 0, 1)})`;
}

function resolvePalette(host: HTMLElement, palette?: string[]): Rgb[] {
  const source =
    palette && palette.length
      ? palette
      : [
          cssColor(host, '--accent', '#5b8def'),
          cssColor(host, '--accent-2', '#c98a4b'),
          cssColor(host, '--accent-3', '#8d6a9f'),
        ];
  return source.map(toRgb);
}

class AmbientBackground implements AmbientHandle {
  private readonly host: HTMLElement;
  private readonly motion: MotionRuntime;
  private readonly wrapper: HTMLElement | null;
  private readonly canvasClass: string;
  private readonly id: string;
  private readonly speed: number;
  private readonly density: number;
  private readonly vignette: boolean;
  private readonly blend: string;
  private readonly paletteStops: Rgb[];
  private readonly paletteLut: Uint8ClampedArray;
  private readonly vignetteColor: string;
  private readonly grainColor: Rgb;
  private surface: SurfaceHandle;
  private surfaceTier: MotionRuntime['tier'];
  private ticker: MotionTicker | null = null;
  private modeValue: AmbientMode;
  private progressValue = 0;
  private localTime = 0;
  private userPaused = false;
  private disposed = false;
  private coarse: CoarseBuffer | null = null;
  private stars: Star[] | null = null;
  private starsTier: MotionRuntime['tier'] | null = null;
  private grain: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null = null;

  constructor(
    host: HTMLElement,
    motion: MotionRuntime,
    options: AmbientOptions,
    wrapper: HTMLElement | null,
    canvasClass: string,
  ) {
    this.host = host;
    this.motion = motion;
    this.wrapper = wrapper;
    this.canvasClass = canvasClass;
    this.id = `opensci-ambient-${++instanceSeq}`;
    this.modeValue = isAmbientMode(options.mode) ? options.mode : 'fluid';
    this.speed = clamp(options.speed ?? 1, 0, 4);
    this.density = clamp(options.density ?? 1, 0.1, 2);
    this.vignette = options.vignette !== false;
    this.blend = options.blend ?? 'normal';
    this.paletteStops = resolvePalette(host, options.palette);
    this.paletteLut = buildPaletteLut(this.paletteStops);
    this.vignetteColor = cssColor(host, '--bg', '#0b0c0b');
    this.grainColor = toRgb(cssColor(host, '--fg', '#dfe7ea'));
    this.surfaceTier = motion.tier;
    this.surface = this.createSurfaceFor(motion.tier);
    if (!wrapper && options.opacity !== undefined) {
      this.surface.el.style.opacity = String(options.opacity);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('opensci:motionchange', this.onMotionChange);
    }
    this.syncTicker();
    this.render(this.idleTime());
  }

  get mode(): AmbientMode {
    return this.modeValue;
  }

  get playing(): boolean {
    return !this.disposed && this.ticker !== null;
  }

  setMode(mode: AmbientMode): void {
    if (this.disposed || !isAmbientMode(mode) || mode === this.modeValue) return;
    this.modeValue = mode;
    this.coarse = null;
    this.stars = null;
    this.syncTicker();
    this.render(this.idleTime());
  }

  setProgress(value: number): void {
    if (this.disposed) return;
    this.progressValue = clamp(Number.isFinite(value) ? value : 0, 0, 1);
    this.render(this.idleTime());
  }

  play(): void {
    if (this.disposed) return;
    this.userPaused = false;
    this.syncTicker();
    this.render(this.idleTime());
  }

  pause(): void {
    if (this.disposed) return;
    this.userPaused = true;
    this.dropTicker();
  }

  reset(): void {
    if (this.disposed) return;
    this.progressValue = 0;
    this.localTime = 0;
    this.render(this.idleTime());
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('opensci:motionchange', this.onMotionChange);
    }
    this.dropTicker();
    this.surface.dispose();
    this.coarse = null;
    this.stars = null;
    this.grain = null;
    if (this.wrapper) this.wrapper.remove();
  }

  private readonly update = (state: MotionState): void => {
    this.localTime += state.dt;
    this.render(this.progressValue * PROGRESS_SPAN + this.localTime * this.speed);
  };

  private readonly onMotionChange = (): void => {
    if (this.disposed) return;
    const tier = this.motion.tier;
    if (tier !== this.surfaceTier) {
      this.surface.dispose();
      this.surfaceTier = tier;
      this.surface = this.createSurfaceFor(tier);
      this.coarse = null;
      this.stars = null;
    }
    this.syncTicker();
    this.render(this.idleTime());
  };

  private createSurfaceFor(tier: MotionRuntime['tier']): SurfaceHandle {
    const surface = createSurface(this.host, {
      tier,
      className: this.canvasClass,
      maxDpr: dprCap(tier),
      onResize: () => {
        this.coarse = null;
        if (this.disposed || this.ticker || !this.surface) return;
        this.render(this.idleTime());
      },
    });
    surface.el.style.mixBlendMode = this.blend;
    return surface;
  }

  private syncTicker(): void {
    if (this.disposed) return;
    const staticOnly =
      this.motion.reduced || (this.motion.tier === 'lite' && EXPENSIVE.has(this.modeValue));
    if (!this.userPaused && !staticOnly) {
      if (!this.ticker) this.ticker = this.motion.add(this.id, this.update, { layer: 'ambient' });
    } else {
      this.dropTicker();
    }
  }

  private dropTicker(): void {
    if (this.ticker) {
      this.ticker.dispose();
      this.ticker = null;
    }
  }

  private idleTime(): number {
    const progress = this.progressValue * PROGRESS_SPAN;
    return progress + (this.localTime > 0 ? this.localTime * this.speed : STATIC_TIME);
  }

  private render(t: number): void {
    if (this.disposed) return;
    const { ctx, width, height } = this.surface;
    if (width < 2 || height < 2) return;
    ctx.clearRect(0, 0, width, height);
    if (this.motion.tier === 'lite' && EXPENSIVE.has(this.modeValue)) {
      this.paintLiteGradient(ctx, width, height);
    } else {
      this.paintMode(this.modeValue, ctx, width, height, t);
    }
    if (this.vignette) this.paintVignette(ctx, width, height);
  }

  private paintMode(
    mode: AmbientMode,
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    t: number,
  ): void {
    switch (mode) {
      case 'fluid':
        this.paintFluid(ctx, w, h, t);
        return;
      case 'blobs':
        this.paintBlobs(ctx, w, h, t);
        return;
      case 'grid':
        this.paintGrid(ctx, w, h, t);
        return;
      case 'waves':
        this.paintWaves(ctx, w, h, t);
        return;
      case 'nebula':
        this.paintNebula(ctx, w, h, t);
        return;
      case 'lightfield':
        this.paintLightfield(ctx, w, h, t);
        return;
      case 'noise':
        this.paintNoise(ctx, w, h, t);
        return;
      case 'aurora':
        this.paintAurora(ctx, w, h, t);
        return;
      case 'mesh':
        this.paintMesh(ctx, w, h, t);
        return;
      default:
        this.paintLiteGradient(ctx, w, h);
    }
  }

  private ensureCoarse(capScale = 1): CoarseBuffer | null {
    const width = this.surface.width;
    const height = this.surface.height;
    if (width < 2 || height < 2) return null;
    const tier = this.motion.tier;
    const base = tier === 'high' ? 176 : tier === 'balanced' ? 120 : 72;
    const cap = base * capScale;
    const ratio = Math.min(1, cap / Math.max(width, height));
    const bw = Math.max(24, Math.round(width * ratio));
    const bh = Math.max(16, Math.round(height * ratio));
    if (this.coarse && this.coarse.width === bw && this.coarse.height === bh) return this.coarse;
    const canvas = document.createElement('canvas');
    canvas.width = bw;
    canvas.height = bh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    this.coarse = { canvas, ctx, width: bw, height: bh };
    return this.coarse;
  }

  private blit(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.coarse) return;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.coarse.canvas, 0, 0, w, h);
  }

  private ensureStars(): void {
    if (this.stars && this.starsTier === this.motion.tier) return;
    const random = createRandom(7319);
    const count = scaleCount(140, this.motion.tier, 24, 600);
    const stops = this.paletteStops;
    this.stars = Array.from({ length: count }, () => ({
      x: random(),
      y: random(),
      radius: 0.4 + random() * 1.3,
      alpha: 0.12 + random() * 0.4,
      phase: random() * Math.PI * 2,
      color: stops[Math.floor(random() * stops.length)],
    }));
    this.starsTier = this.motion.tier;
  }

  private paintVignette(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const inner = Math.min(w, h) * 0.42;
    const outer = Math.hypot(w, h) * 0.62;
    const gradient = ctx.createRadialGradient(w / 2, h / 2, inner, w / 2, h / 2, outer);
    gradient.addColorStop(0, rgba(this.vignetteColor, 0));
    gradient.addColorStop(1, rgba(this.vignetteColor, 0.5));
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private paintLiteGradient(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const stops = this.paletteStops;
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, colorString(stops[0], 0.24));
    gradient.addColorStop(0.5, colorString(stops[1 % stops.length], 0.16));
    gradient.addColorStop(1, colorString(stops[2 % stops.length], 0.12));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    const radius = Math.max(w, h) * 0.7;
    const glow = ctx.createRadialGradient(w * 0.4, h * 0.42, 0, w * 0.4, h * 0.42, radius);
    glow.addColorStop(0, colorString(stops[0], 0.16));
    glow.addColorStop(1, colorString(stops[0], 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  private paintFluid(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const buffer = this.ensureCoarse();
    if (!buffer) return;
    const { ctx: bctx, width: bw, height: bh } = buffer;
    const image = bctx.createImageData(bw, bh);
    const data = image.data;
    const lut = this.paletteLut;
    const octaves = this.motion.tier === 'high' ? 3 : 2;
    const drift = t * 0.018;
    for (let y = 0; y < bh; y += 1) {
      const ny = (y / bh) * 2.4;
      for (let x = 0; x < bw; x += 1) {
        const nx = (x / bw) * 2.4;
        // fbm interpolates a 2x2 value-noise lattice per octave, so the warp stays organic.
        const q1 = fbm(nx * 1.3 + drift, ny * 1.3 + 1.7, octaves);
        const q2 = fbm(nx * 1.3 + 5.2, ny * 1.3 - drift * 0.8, octaves);
        const field = fbm(
          nx * 1.8 + (q1 - 0.5) * 2.1 + drift * 0.6,
          ny * 1.8 + (q2 - 0.5) * 2.1,
          octaves,
        );
        const graded = clamp((field - 0.12) * 1.42, 0, 1);
        const li = Math.round(graded * 255) * 3;
        const index = (y * bw + x) * 4;
        data[index] = lut[li];
        data[index + 1] = lut[li + 1];
        data[index + 2] = lut[li + 2];
        data[index + 3] = Math.round(90 + field * 80);
      }
    }
    bctx.putImageData(image, 0, 0);
    this.blit(ctx, w, h);
  }

  private paintBlobs(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const tierDensity = TIER_LIMITS[this.motion.tier].particles;
    const count = clamp(Math.round(2 + tierDensity * (1 + 2 * this.density)), 3, 5);
    const radiusBase = Math.min(w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i += 1) {
      const nx = fbm(i * 7.3 + 1.1, t * 0.035 + i * 2.7, 2);
      const ny = fbm(i * 3.9 + 8.2, t * 0.03 + i * 1.3, 2);
      const cx = w * (0.18 + 0.64 * nx);
      const cy = h * (0.2 + 0.6 * ny);
      const radius = radiusBase * (0.3 + 0.18 * valueNoise(i * 4.7, t * 0.04));
      const color = this.paletteStops[i % this.paletteStops.length];
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      gradient.addColorStop(0, colorString(color, 0.3));
      gradient.addColorStop(0.55, colorString(color, 0.13));
      gradient.addColorStop(1, colorString(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }

  private paintGrid(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const stops = this.paletteStops;
    const horizon = h * 0.3;
    const vx = w * 0.5;
    const breathe = 1 + 0.05 * Math.sin(t * 0.14);
    const cols = this.motion.tier === 'lite' ? 8 : 12;
    const rows = this.motion.tier === 'lite' ? 5 : 8;
    ctx.save();
    ctx.lineWidth = 1;
    for (let col = 0; col <= cols; col += 1) {
      const spread = (col / cols - 0.5) * 2;
      ctx.strokeStyle = colorString(stops[col % stops.length], 0.12);
      ctx.beginPath();
      for (let s = 0; s <= 12; s += 1) {
        const depth = 1 - s / 12;
        const y = horizon + depth * (h - horizon);
        const wobble =
          (valueNoise(col * 1.7, depth * 2.2 + t * 0.05) - 0.5) * w * 0.04 * depth;
        const x = vx + spread * w * 0.62 * depth * breathe + wobble;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let row = 1; row <= rows; row += 1) {
      const k = Math.pow(row / rows, 2.2) * breathe;
      const y = horizon + k * (h - horizon);
      ctx.strokeStyle = colorString(stops[(row + 1) % stops.length], 0.1);
      ctx.beginPath();
      for (let s = 0; s <= 20; s += 1) {
        const u = s / 20;
        const sag = (fbm(u * 2.4 + row * 0.7, t * 0.045 + row, 2) - 0.5) * h * 0.02;
        const x = u * w;
        if (s === 0) ctx.moveTo(x, y + sag);
        else ctx.lineTo(x, y + sag);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private paintWaves(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const stops = this.paletteStops;
    const count = clamp(Math.round(5 + 4 * this.density), 5, 9);
    const amp = Math.min(w, h) * 0.045;
    const steps = this.motion.tier === 'lite' ? 28 : 48;
    for (let i = 0; i < count; i += 1) {
      const base = h * (0.15 + 0.7 * (i / Math.max(1, count - 1)));
      const color = stops[i % stops.length];
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const x = (s / steps) * w;
        const flow = (fbm(x * 0.0032 + i * 3.7, t * 0.05 + i * 1.9, 2) - 0.5) * 2;
        const y =
          base +
          Math.sin(x * 0.0075 + t * 0.22 + i * 0.8) * amp +
          Math.sin(x * 0.019 - t * 0.15 + i * 1.7) * amp * 0.35 +
          flow * amp * 0.9;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const stroke = ctx.createLinearGradient(0, 0, w, 0);
      stroke.addColorStop(0, colorString(color, 0.2));
      stroke.addColorStop(0.5, colorString(color, 0.38));
      stroke.addColorStop(1, colorString(color, 0.16));
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, base - amp * 2, 0, h);
      fill.addColorStop(0, colorString(color, 0.07));
      fill.addColorStop(1, colorString(color, 0));
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  private paintNebula(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const buffer = this.ensureCoarse(0.75);
    if (buffer) {
      const { ctx: bctx, width: bw, height: bh } = buffer;
      const image = bctx.createImageData(bw, bh);
      const data = image.data;
      const lut = this.paletteLut;
      const drift = t * 0.012;
      for (let y = 0; y < bh; y += 1) {
        for (let x = 0; x < bw; x += 1) {
          const u = x / bw;
          const v = y / bh;
          const n1 = fbm(u * 2.2 + drift, v * 2.2 + 3.7, 2);
          const n2 = fbm(u * 3.4 + 9.1 - drift * 0.7, v * 3.4 + drift, 2);
          const cloud = clamp((n1 * 0.65 + n2 * 0.35) * 2.1 - 0.62, 0, 1);
          const li = Math.round(clamp(n1 * 0.7 + n2 * 0.5, 0, 1) * 255) * 3;
          const index = (y * bw + x) * 4;
          data[index] = lut[li];
          data[index + 1] = lut[li + 1];
          data[index + 2] = lut[li + 2];
          data[index + 3] = Math.round(cloud * 150);
        }
      }
      bctx.putImageData(image, 0, 0);
      this.blit(ctx, w, h);
    }
    this.ensureStars();
    const stars = this.stars;
    if (!stars) return;
    const scale = clamp(Math.min(w, h) / 900, 0.6, 1.4);
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(t * 0.32 + star.phase);
      ctx.fillStyle = colorString(star.color, star.alpha * twinkle);
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.radius * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private paintLightfield(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const pools = this.motion.tier === 'lite' ? 2 : 3;
    const radius = Math.max(w, h) * 0.65;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pools; i += 1) {
      const cx = w * (0.5 + 0.32 * Math.sin(t * 0.06 + i * 2.1));
      const cy = h * (0.5 + 0.28 * Math.cos(t * 0.05 + i * 1.7));
      const r = radius * (0.75 + 0.2 * valueNoise(i * 3.3, t * 0.03));
      const color = this.paletteStops[i % this.paletteStops.length];
      const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      gradient.addColorStop(0, colorString(color, 0.24));
      gradient.addColorStop(0.55, colorString(color, 0.09));
      gradient.addColorStop(1, colorString(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  private paintNoise(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const buffer = this.ensureCoarse(0.5);
    if (buffer) {
      const { ctx: bctx, width: bw, height: bh } = buffer;
      const image = bctx.createImageData(bw, bh);
      const data = image.data;
      const lut = this.paletteLut;
      const drift = t * 0.008;
      for (let y = 0; y < bh; y += 1) {
        for (let x = 0; x < bw; x += 1) {
          const n = fbm((x / bw) * 2 + drift, (y / bh) * 2 - drift * 0.7, 2);
          const li = Math.round(clamp(n, 0, 1) * 255) * 3;
          const index = (y * bw + x) * 4;
          data[index] = lut[li];
          data[index + 1] = lut[li + 1];
          data[index + 2] = lut[li + 2];
          data[index + 3] = Math.round(26 + n * 58);
        }
      }
      bctx.putImageData(image, 0, 0);
      this.blit(ctx, w, h);
    }
    this.paintGrain(ctx, w, h, t);
  }

  private paintGrain(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const size = 96;
    if (!this.grain) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const gctx = canvas.getContext('2d');
      if (!gctx) return;
      this.grain = { canvas, ctx: gctx };
    }
    const { canvas, ctx: gctx } = this.grain;
    const fg = this.grainColor;
    const random = createRandom(20261208 + Math.floor(t * 7));
    const image = gctx.createImageData(size, size);
    const data = image.data;
    for (let i = 0; i < size * size; i += 1) {
      const index = i * 4;
      data[index] = fg[0];
      data[index + 1] = fg[1];
      data[index + 2] = fg[2];
      data[index + 3] = Math.floor(random() * 14);
    }
    gctx.putImageData(image, 0, 0);
    const pattern = ctx.createPattern(canvas, 'repeat');
    if (!pattern) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(-wrap(t * 9, 0, size), -wrap(t * 15, 0, size));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w + size, h + size);
    ctx.restore();
  }

  private paintAurora(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const stops = this.paletteStops;
    const curtains = clamp(Math.round(2 + 2 * this.density), 2, 4);
    const steps = this.motion.tier === 'lite' ? 24 : 44;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < curtains; i += 1) {
      const color = stops[i % stops.length];
      const phase = i * 4.7;
      ctx.beginPath();
      for (let s = 0; s <= steps; s += 1) {
        const u = s / steps;
        const top = h * (0.06 + 0.42 * fbm(u * 2.4 + phase, t * 0.028 + i * 2.3, 2));
        if (s === 0) ctx.moveTo(u * w, top);
        else ctx.lineTo(u * w, top);
      }
      for (let s = steps; s >= 0; s -= 1) {
        const u = s / steps;
        const top = h * (0.06 + 0.42 * fbm(u * 2.4 + phase, t * 0.028 + i * 2.3, 2));
        const thickness =
          h * (0.16 + 0.24 * fbm(u * 2.9 + phase + 5.1, t * 0.024 + i * 1.7, 2));
        ctx.lineTo(u * w, top + thickness);
      }
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, 0, 0, h);
      fill.addColorStop(0, colorString(color, 0.02));
      fill.addColorStop(0.45, colorString(color, 0.12));
      fill.addColorStop(1, colorString(color, 0.01));
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.restore();
  }

  private paintMesh(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const buffer = this.ensureCoarse(0.8);
    if (!buffer) return;
    const { ctx: bctx, width: bw, height: bh } = buffer;
    const image = bctx.createImageData(bw, bh);
    const data = image.data;
    const stops = this.paletteStops;
    const tierDensity = TIER_LIMITS[this.motion.tier].particles;
    const count = clamp(Math.round(3 + (3 + 3 * this.density) * tierDensity), 4, 9);
    const points: MeshPoint[] = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + t * 0.04;
      const orbit = 0.16 + 0.2 * valueNoise(i * 1.7, t * 0.018 + i);
      const drift = (valueNoise(i * 5.7, t * 0.024) - 0.5) * 0.2;
      const x = (0.5 + Math.cos(angle) * orbit + drift) * bw;
      const y = (0.5 + Math.sin(angle * 1.17 + i * 0.9) * orbit - drift) * bh;
      const sigma = 0.32 + 0.1 * valueNoise(i * 2.3, t * 0.03);
      points.push({ x, y, sigma2: 2 * sigma * sigma, color: stops[i % stops.length] });
    }
    for (let y = 0; y < bh; y += 1) {
      for (let x = 0; x < bw; x += 1) {
        let r = 0;
        let g = 0;
        let b = 0;
        let total = 0;
        for (const point of points) {
          const dx = (x - point.x) / bw;
          const dy = (y - point.y) / bh;
          const weight = Math.exp(-(dx * dx + dy * dy) / point.sigma2);
          r += point.color[0] * weight;
          g += point.color[1] * weight;
          b += point.color[2] * weight;
          total += weight;
        }
        const index = (y * bw + x) * 4;
        data[index] = total > 1e-8 ? Math.round(r / total) : stops[0][0];
        data[index + 1] = total > 1e-8 ? Math.round(g / total) : stops[0][1];
        data[index + 2] = total > 1e-8 ? Math.round(b / total) : stops[0][2];
        data[index + 3] = 168;
      }
    }
    bctx.putImageData(image, 0, 0);
    this.blit(ctx, w, h);
  }
}

/**
 * Attach the ambient canvas directly to `host` (gallery demos).
 */
export function ambientBackground(
  host: HTMLElement,
  motion: MotionRuntime,
  options: AmbientOptions = {},
): AmbientHandle {
  const className = options.className
    ? `motion-surface ambient-canvas ${options.className}`
    : 'motion-surface ambient-canvas';
  return new AmbientBackground(host, motion, options, null, className);
}

/**
 * Wrap the ambient canvas in `div.motion-ambient` and insert it first in `host`.
 */
export function mountAmbient(
  host: HTMLElement,
  motion: MotionRuntime,
  options: AmbientOptions = {},
): AmbientHandle {
  const wrapper = document.createElement('div');
  wrapper.className = options.className ? `motion-ambient ${options.className}` : 'motion-ambient';
  wrapper.style.setProperty('--ambient-opacity', String(options.opacity ?? 0.6));
  host.insertBefore(wrapper, host.firstChild);
  return new AmbientBackground(wrapper, motion, options, wrapper, 'motion-surface ambient-canvas');
}
