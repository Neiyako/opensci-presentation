import { clamp, h } from '../dom';
import { createRandom, easeInOut, flowAngle, hash2, lerp, wrap } from './noise';
import { scaleCount, TIER_LIMITS } from './quality';
import { createSurface, cssColor } from './surface';
import type { SurfaceHandle } from './surface';
import type { MotionComponent, MotionLayer, MotionRuntime, MotionState, MotionTicker } from './types';

export type ParticleMode = 'ambient' | 'flow' | 'network' | 'morph' | 'interactive' | 'scientific';

export interface MorphConfig {
  shape: 'sphere' | 'ring' | 'grid' | 'wave' | 'text' | 'custom';
  text?: string;
  points?: ReadonlyArray<readonly [number, number]>;
  hold?: number;
  duration?: number;
}

export interface ScientificData {
  points?: Array<{ x: number; y: number; vx?: number; vy?: number; weight?: number }>;
  vectors?: Array<{ x: number; y: number; angle: number; magnitude?: number }>;
  sweep?: boolean;
  label?: string;
}

export interface ParticleConfig {
  mode?: ParticleMode;
  count?: number;
  size?: number;
  opacity?: number;
  palette?: string[];
  speed?: number;
  direction?: number;
  noise?: number;
  linkDistance?: number;
  linkOpacity?: number;
  lifetime?: readonly [number, number];
  interaction?: 'none' | 'repel' | 'attract' | 'orbit';
  interactionRadius?: number;
  mouseStrength?: number;
  morph?: MorphConfig;
  data?: ScientificData;
  trails?: number;
  seed?: number;
  className?: string;
}

export interface ParticleHandle extends MotionComponent {
  readonly mode: ParticleMode;
  readonly count: number;
  setConfig(patch: Partial<ParticleConfig>): void;
  setMode(mode: ParticleMode): void;
  burst(x?: number, y?: number): void;
}

const TAU = Math.PI * 2;
const DEFAULT_SEED = 20261208;

type InteractionKind = 'none' | 'repel' | 'attract' | 'orbit';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number;
  phase: number;
  tone: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface Link {
  a: number;
  b: number;
}

interface Signal {
  a: number;
  b: number;
  t: number;
}

interface SciPoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  weight: number;
}

interface SciVector {
  x: number;
  y: number;
  angle: number;
  magnitude: number;
}

interface ModeDefaults {
  count: number;
  size: number;
  opacity: number;
  speed: number;
  noise: number;
  linkDistance: number;
  linkOpacity: number;
  trails: number;
  interaction: InteractionKind;
  interactionRadius: number;
  mouseStrength: number;
}

const MODE_DEFAULTS: Record<ParticleMode, ModeDefaults> = {
  ambient: {
    count: 380, size: 1.6, opacity: 0.7, speed: 0.55, noise: 1,
    linkDistance: 110, linkOpacity: 0.32, trails: 0,
    interaction: 'none', interactionRadius: 170, mouseStrength: 1,
  },
  flow: {
    count: 420, size: 1.35, opacity: 0.8, speed: 1, noise: 1,
    linkDistance: 110, linkOpacity: 0.32, trails: 0.4,
    interaction: 'none', interactionRadius: 170, mouseStrength: 1,
  },
  network: {
    count: 240, size: 1.7, opacity: 0.85, speed: 1, noise: 1,
    linkDistance: 112, linkOpacity: 0.34, trails: 0,
    interaction: 'none', interactionRadius: 170, mouseStrength: 1,
  },
  morph: {
    count: 480, size: 1.5, opacity: 0.85, speed: 1, noise: 1,
    linkDistance: 110, linkOpacity: 0.3, trails: 0,
    interaction: 'none', interactionRadius: 170, mouseStrength: 1,
  },
  interactive: {
    count: 320, size: 1.8, opacity: 0.78, speed: 0.8, noise: 1,
    linkDistance: 110, linkOpacity: 0.3, trails: 0,
    interaction: 'repel', interactionRadius: 180, mouseStrength: 1.35,
  },
  scientific: {
    count: 320, size: 1.5, opacity: 0.85, speed: 1, noise: 1,
    linkDistance: 110, linkOpacity: 0.3, trails: 0,
    interaction: 'none', interactionRadius: 170, mouseStrength: 1,
  },
};

interface ResolvedSettings {
  mode: ParticleMode;
  count: number;
  size: number;
  opacity: number;
  palette: string[];
  speed: number;
  direction: number;
  noise: number;
  linkDistance: number;
  linkOpacity: number;
  lifetime: [number, number];
  interaction: InteractionKind;
  interactionRadius: number;
  mouseStrength: number;
  trails: number;
  seed: number;
}

let instanceCount = 0;

export function createParticles(
  host: HTMLElement,
  motion: MotionRuntime,
  config: ParticleConfig = {},
): ParticleHandle {
  const id = `particles-${(instanceCount += 1)}`;
  let userConfig: ParticleConfig = { ...config };
  let disposed = false;
  let playing = true;
  let ticker: MotionTicker | null = null;
  let surface: SurfaceHandle | null = null;
  let rebuilding = false;
  let width = 1;
  let height = 1;
  let scale = 1;
  let cachedTier = motion.tier;
  let cachedReduced = motion.reduced;
  let rand = createRandom(userConfig.seed ?? DEFAULT_SEED);
  let particles: Particle[] = [];
  let links: Link[] = [];
  let signals: Signal[] = [];
  const buckets: number[][] = [[], [], [], [], [], []];
  let morphKey = '';
  let shapeA: Float32Array | null = null;
  let shapeB: Float32Array | null = null;
  let time = 0;
  let frameCount = 0;
  let lastDt = 1 / 60;
  let rectLeft = 0;
  let rectTop = 0;
  let rectScaleX = 1;
  let rectScaleY = 1;
  let sciPoints: SciPoint[] = [];
  let sciVectors: SciVector[] = [];
  let sciLabel = '';
  let synthetic = false;
  let sciMoves = false;
  let sweepAngle = -Math.PI / 2;
  let badge: HTMLElement | null = null;
  let hostFont = 'sans-serif';
  let hostMono = 'monospace';
  let themePalette: string[] | null = null;
  const ripples = new Set<HTMLDivElement>();

  function mode(): ParticleMode {
    return userConfig.mode ?? 'ambient';
  }

  function canvasClass(): string {
    return userConfig.className ? `motion-surface ${userConfig.className}` : 'motion-surface';
  }

  function defaultPalette(): string[] {
    if (!themePalette) {
      const accent = cssColor(host, '--accent', '#0d5c50');
      const accent2 = cssColor(host, '--accent-2', accent);
      const fg = cssColor(host, '--fg', '#e8dfc9');
      themePalette = [accent, accent2, fg];
    }
    return themePalette;
  }

  function resolveCount(): number {
    const current = mode();
    const base = Math.max(160, userConfig.count ?? MODE_DEFAULTS[current].count);
    return scaleCount(base, motion.tier, 40);
  }

  function resolveSettings(): ResolvedSettings {
    const current = mode();
    const defaults = MODE_DEFAULTS[current];
    const palette = userConfig.palette && userConfig.palette.length ? userConfig.palette : defaultPalette();
    const rawLife = userConfig.lifetime;
    const lifetime: [number, number] =
      rawLife && rawLife[1] > rawLife[0]
        ? [Math.max(0.5, rawLife[0]), Math.max(0.6, rawLife[1])]
        : [8, 16];
    return {
      mode: current,
      count: resolveCount(),
      size: clamp(userConfig.size ?? defaults.size, 0.2, 16),
      opacity: clamp(userConfig.opacity ?? defaults.opacity, 0, 1),
      palette,
      speed: clamp(userConfig.speed ?? defaults.speed, 0, 8),
      direction: ((userConfig.direction ?? 0) * Math.PI) / 180,
      noise: clamp(userConfig.noise ?? defaults.noise, 0.2, 4),
      linkDistance: Math.max(16, userConfig.linkDistance ?? defaults.linkDistance),
      linkOpacity: clamp(userConfig.linkOpacity ?? defaults.linkOpacity, 0, 1),
      lifetime,
      interaction: userConfig.interaction ?? defaults.interaction,
      interactionRadius: Math.max(20, userConfig.interactionRadius ?? defaults.interactionRadius),
      mouseStrength: clamp(userConfig.mouseStrength ?? defaults.mouseStrength, 0, 8),
      trails: clamp(userConfig.trails ?? defaults.trails, 0, 1),
      seed: Number.isFinite(userConfig.seed) ? (userConfig.seed as number) : DEFAULT_SEED,
    };
  }

  function pickColor(s: ResolvedSettings, tone: number): string {
    const palette = s.palette;
    if (!palette.length) return '#888888';
    return palette[Math.min(palette.length - 1, Math.floor(tone * palette.length))];
  }

  function makeParticle(s: ResolvedSettings, initial: boolean): Particle {
    const depth = 0.25 + rand() * 0.75;
    const maxLife = Math.max(1, s.lifetime[0] + rand() * (s.lifetime[1] - s.lifetime[0]));
    const particle: Particle = {
      x: rand() * width,
      y: rand() * height,
      vx: 0,
      vy: 0,
      depth,
      phase: rand() * TAU,
      tone: rand(),
      radius: 0.7 + rand() * 0.6,
      life: initial ? (0.15 + rand() * 0.85) * maxLife : maxLife,
      maxLife,
      color: '',
    };
    particle.color = pickColor(s, particle.tone);
    if (s.mode === 'network') {
      particle.vx = (rand() - 0.5) * 26;
      particle.vy = (rand() - 0.5) * 26;
    }
    return particle;
  }

  function applyPalette(s: ResolvedSettings): void {
    for (const particle of particles) particle.color = pickColor(s, particle.tone);
  }

  function lifeAlpha(particle: Particle): number {
    const fade = Math.min(0.8, particle.maxLife * 0.22);
    const remaining = Math.min(particle.life, particle.maxLife - particle.life);
    return clamp(remaining / Math.max(0.001, fade), 0, 1);
  }

  function respawn(particle: Particle, s: ResolvedSettings): void {
    particle.x = rand() * width;
    particle.y = rand() * height;
    particle.maxLife = Math.max(1, s.lifetime[0] + rand() * (s.lifetime[1] - s.lifetime[0]));
    particle.life = particle.maxLife;
    particle.phase = rand() * TAU;
    particle.tone = rand();
    particle.color = pickColor(s, particle.tone);
  }

  function ageParticles(dt: number, s: ResolvedSettings): void {
    for (const particle of particles) {
      particle.life -= dt;
      if (particle.life <= 0) respawn(particle, s);
    }
  }

  function setCount(target: number, sx = 1, sy = 1): void {
    if (sx !== 1 || sy !== 1) {
      for (const particle of particles) {
        particle.x *= sx;
        particle.y *= sy;
      }
    }
    const size = Math.max(0, Math.round(target));
    const changed = size !== particles.length;
    if (size < particles.length) {
      particles.length = size;
    } else if (size > particles.length) {
      const s = resolveSettings();
      while (particles.length < size) particles.push(makeParticle(s, true));
    }
    if (changed) {
      morphKey = '';
      links = [];
      signals = signals.filter((signal) => signal.a < size && signal.b < size);
    }
  }

  function linkDistancePx(s: ResolvedSettings): number {
    return s.linkDistance * clamp(scale, 0.55, 1.7);
  }

  function gridKey(gx: number, gy: number): number {
    return (gx + 4096) * 8192 + (gy + 4096);
  }

  function refreshRect(): void {
    const rect = host.getBoundingClientRect();
    rectLeft = rect.left;
    rectTop = rect.top;
    rectScaleX = width / Math.max(1, rect.width);
    rectScaleY = height / Math.max(1, rect.height);
  }

  function refreshFonts(): void {
    const computed = getComputedStyle(host);
    hostFont = computed.getPropertyValue('--font-display').trim() || computed.fontFamily || 'sans-serif';
    hostMono = computed.getPropertyValue('--font-mono').trim() || 'monospace';
  }
  function handleResize(w: number, h: number): void {
    if (disposed || !w || !h) return;
    const sx = width > 1 ? w / width : 1;
    const sy = height > 1 ? h / height : 1;
    width = w;
    height = h;
    scale = clamp(Math.min(w, h) / 900, 0.4, 2.2);
    const s = resolveSettings();
    setCount(s.count, sx, sy);
    morphKey = '';
    refreshRect();
    refreshFonts();
    if (!rebuilding && s.mode === 'scientific' && !userConfig.data) buildScientific(s);
    if (!rebuilding && cachedReduced && surface) drawFrame(s, true);
  }

  function rebuildSurface(): void {
    if (disposed) return;
    rebuilding = true;
    const next = createSurface(host, {
      tier: cachedTier,
      className: canvasClass(),
      onResize: handleResize,
    });
    const old = surface;
    surface = next;
    rebuilding = false;
    old?.dispose();
  }

  function jitter(seed: number, amount: number): number {
    return (hash2(seed + 1, 71) - 0.5) * 2 * amount;
  }

  function sampleTextPositions(text: string): Array<[number, number]> {
    const probe = document.createElement('canvas').getContext('2d');
    if (!probe) return [];
    const maxWidth = Math.min(width * 0.74, 1400);
    let size = clamp(Math.min(width, height) * 0.42, 40, 240);
    const font = (): string => `700 ${size}px ${hostFont}`;
    probe.font = font();
    let measured = probe.measureText(text);
    if (measured.width > maxWidth && measured.width > 1) {
      size = Math.max(20, size * (maxWidth / measured.width));
      probe.font = font();
      measured = probe.measureText(text);
    }
    const cw = Math.max(8, Math.min(1600, Math.ceil(measured.width * 1.08) + 8));
    const ch = Math.max(8, Math.min(600, Math.ceil(size * 1.5)));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.clearRect(0, 0, cw, ch);
    // White is an alpha mask only; it never reaches the visible surface.
    ctx.fillStyle = '#fff';
    ctx.font = font();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cw / 2, ch / 2);
    let data: ImageData;
    try {
      data = ctx.getImageData(0, 0, cw, ch);
    } catch {
      return [];
    }
    const step = Math.max(2, Math.floor(Math.sqrt((cw * ch) / 9000)));
    const fit = Math.min((width * 0.8) / cw, (height * 0.62) / ch, 1.4);
    const points: Array<[number, number]> = [];
    for (let y = 0; y < ch; y += step) {
      for (let x = 0; x < cw; x += step) {
        if (data.data[(y * cw + x) * 4 + 3] > 128) {
          points.push([width / 2 + (x - cw / 2) * fit, height / 2 + (y - ch / 2) * fit]);
        }
      }
    }
    return points;
  }

  function buildShape(shape: MorphConfig['shape'], n: number): Float32Array {
    const out = new Float32Array(n * 2);
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.max(24, Math.min(width, height) * 0.34);
    if (shape === 'ring') {
      const golden = Math.PI * (3 - Math.sqrt(5));
      const tube = 0.42;
      for (let i = 0; i < n; i += 1) {
        const u = i * golden;
        const v = i * golden * 1.7;
        const ringX = (1 + tube * Math.cos(v)) * Math.cos(u);
        const ringY = (1 + tube * Math.cos(v)) * Math.sin(u) * 0.38 + tube * Math.sin(v) * 0.95;
        out[i * 2] = cx + ringX * radius * 0.92;
        out[i * 2 + 1] = cy + ringY * radius * 0.92;
      }
      return out;
    }
    if (shape === 'grid') {
      const cols = Math.max(2, Math.round(Math.sqrt(n)));
      const rows = Math.max(1, Math.ceil(n / cols));
      const span = radius * 1.7;
      const cellX = span / Math.max(1, cols - 1);
      const cellY = span / Math.max(1, rows - 1);
      for (let i = 0; i < n; i += 1) {
        const gx = i % cols;
        const gy = Math.floor(i / cols);
        out[i * 2] = cx + (gx - (cols - 1) / 2) * cellX + jitter(i, 0.6);
        out[i * 2 + 1] = cy + (gy - (rows - 1) / 2) * cellY + jitter(i + 13, 0.6);
      }
      return out;
    }
    if (shape === 'wave') {
      const cols = Math.max(3, Math.round(Math.sqrt(n * 1.7)));
      const rows = Math.max(1, Math.ceil(n / cols));
      for (let i = 0; i < n; i += 1) {
        const u = (i % cols) / Math.max(1, cols - 1);
        const v = Math.floor(i / cols) / Math.max(1, rows - 1);
        out[i * 2] = cx + (u - 0.5) * radius * 2.5;
        out[i * 2 + 1] =
          cy + (v - 0.5) * radius * 1.5 + Math.sin(u * Math.PI * 3 + v * 2.2) * radius * 0.26;
      }
      return out;
    }
    if (shape === 'text') {
      const text = userConfig.morph?.text?.trim() || 'OpenSci';
      const samples = sampleTextPositions(text);
      if (!samples.length) return buildShape('sphere', n);
      for (let i = 0; i < n; i += 1) {
        const sample = samples[i % samples.length];
        out[i * 2] = sample[0] + jitter(i + 3, 1.6 * scale);
        out[i * 2 + 1] = sample[1] + jitter(i + 29, 1.6 * scale);
      }
      return out;
    }
    if (shape === 'custom') {
      const points = userConfig.morph?.points ?? [];
      if (!points.length) return buildShape('sphere', n);
      const extent = radius * 2;
      for (let i = 0; i < n; i += 1) {
        const point = points[i % points.length];
        out[i * 2] = cx + (clamp(point[0], 0, 1) - 0.5) * extent + jitter(i + 5, 0.8 * scale);
        out[i * 2 + 1] =
          cy + (clamp(point[1], 0, 1) - 0.5) * extent + jitter(i + 31, 0.8 * scale);
      }
      return out;
    }
    const golden = Math.PI * (3 - Math.sqrt(5));
    const tilt = 0.42;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    for (let i = 0; i < n; i += 1) {
      const y = 1 - ((i + 0.5) / Math.max(1, n)) * 2;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const angle = i * golden;
      const x0 = Math.cos(angle) * ring;
      const z0 = Math.sin(angle) * ring;
      out[i * 2] = cx + (x0 * cosT + z0 * sinT) * radius;
      out[i * 2 + 1] = cy + y * radius;
    }
    return out;
  }

  function secondaryShape(shape: MorphConfig['shape']): MorphConfig['shape'] {
    if (shape === 'sphere') return 'ring';
    if (shape === 'ring') return 'sphere';
    if (shape === 'grid') return 'wave';
    if (shape === 'wave') return 'grid';
    return 'sphere';
  }

  function ensureShapes(s: ResolvedSettings): void {
    if (s.mode !== 'morph') return;
    const morph = userConfig.morph;
    const shape = morph?.shape ?? 'sphere';
    const text = morph?.text ?? '';
    const pointCount = morph?.points?.length ?? 0;
    const key = `${particles.length}|${Math.round(width)}|${Math.round(height)}|${shape}|${text}|${pointCount}|${
      TIER_LIMITS[cachedTier].morph ? 1 : 0
    }`;
    if (morphKey === key && shapeA && shapeA.length === particles.length * 2) return;
    morphKey = key;
    const n = particles.length;
    if (!n) {
      shapeA = null;
      shapeB = null;
      return;
    }
    shapeA = buildShape(shape, n);
    shapeB = TIER_LIMITS[cachedTier].morph ? buildShape(secondaryShape(shape), n) : shapeA;
  }

  function cycleMix(t: number): number {
    const hold = Math.max(0.2, (userConfig.morph?.hold ?? 1400) / 1000);
    const duration = Math.max(0.3, (userConfig.morph?.duration ?? 1800) / 1000);
    const cycle = 2 * (hold + duration);
    const local = ((t % cycle) + cycle) % cycle;
    if (local < duration) return easeInOut(local / duration);
    if (local < duration + hold) return 1;
    if (local < duration * 2 + hold) return easeInOut(1 - (local - duration - hold) / duration);
    return 0;
  }
  function updateAmbient(s: ResolvedSettings, dt: number, t: number): void {
    const factor = clamp(scale, 0.6, 1.8);
    const noiseScale = clamp(s.noise, 0.3, 3);
    for (const particle of particles) {
      const angle =
        flowAngle(particle.x, particle.y, t * 0.14 + particle.phase * 0.05, 0.0021 / noiseScale) +
        particle.phase * 0.02 +
        s.direction * 0.22;
      const speed = (6 + particle.depth * 16) * s.speed * factor;
      particle.x = wrap(particle.x + Math.cos(angle) * speed * dt, -30, width + 30);
      particle.y = wrap(particle.y + Math.sin(angle) * speed * dt, -30, height + 30);
    }
    ageParticles(dt, s);
  }

  function updateFlow(s: ResolvedSettings, dt: number, t: number): void {
    const factor = clamp(scale, 0.6, 1.8);
    const noiseScale = clamp(s.noise, 0.3, 3);
    const timeFactor = 0.45 + noiseScale * 0.35;
    for (const particle of particles) {
      const angle =
        flowAngle(particle.x, particle.y, t * timeFactor, 0.0042 / noiseScale) + s.direction;
      const speed = (18 + particle.depth * 54) * s.speed * factor;
      particle.x = wrap(particle.x + Math.cos(angle) * speed * dt, -8, width + 8);
      particle.y = wrap(particle.y + Math.sin(angle) * speed * dt, -8, height + 8);
    }
    ageParticles(dt, s);
  }

  function updateInteractive(s: ResolvedSettings, dt: number, t: number): void {
    if (frameCount % 40 === 0) refreshRect();
    const factor = clamp(scale, 0.6, 1.6);
    const pointer = motion.pointer;
    const px = (pointer.px - rectLeft) * rectScaleX;
    const py = (pointer.py - rectTop) * rectScaleY;
    const radius = Math.max(40, s.interactionRadius * factor);
    const radius2 = radius * radius;
    const active = pointer.active && s.interaction !== 'none';
    for (const particle of particles) {
      const angle =
        flowAngle(particle.x, particle.y, t * 0.1 + particle.phase * 0.06, 0.0024) +
        s.direction * 0.2;
      const drift = (5 + particle.depth * 11) * s.speed * factor;
      const driftX = Math.cos(angle) * drift;
      const driftY = Math.sin(angle) * drift;
      if (active) {
        const dx = particle.x - px;
        const dy = particle.y - py;
        const distance2 = dx * dx + dy * dy;
        if (distance2 < radius2) {
          const distance = Math.max(0.001, Math.sqrt(distance2));
          const falloff = 1 - distance / radius;
          const nx = dx / distance;
          const ny = dy / distance;
          if (s.interaction === 'repel') {
            particle.vx += nx * falloff * s.mouseStrength * 1400 * dt;
            particle.vy += ny * falloff * s.mouseStrength * 1400 * dt;
          } else if (s.interaction === 'attract') {
            particle.vx -= nx * falloff * s.mouseStrength * 1000 * dt;
            particle.vy -= ny * falloff * s.mouseStrength * 1000 * dt;
          } else {
            particle.vx -= ny * falloff * s.mouseStrength * 1600 * dt;
            particle.vy += nx * falloff * s.mouseStrength * 1600 * dt;
          }
        }
      }
      const damping = Math.exp(-dt * 1.7);
      particle.vx *= damping;
      particle.vy *= damping;
      const speed = Math.hypot(particle.vx, particle.vy);
      if (speed > 900) {
        particle.vx = (particle.vx / speed) * 900;
        particle.vy = (particle.vy / speed) * 900;
      }
      particle.x = wrap(particle.x + (driftX + particle.vx) * dt, -20, width + 20);
      particle.y = wrap(particle.y + (driftY + particle.vy) * dt, -20, height + 20);
    }
    ageParticles(dt, s);
  }

  function updateSignals(s: ResolvedSettings, dt: number): void {
    if (!links.length || particles.length < 2) {
      signals = [];
      return;
    }
    const target = Math.min(18, Math.max(2, Math.round(particles.length / 22)));
    while (signals.length < target) {
      const link = links[Math.floor(rand() * links.length)];
      signals.push({ a: link.a, b: link.b, t: rand() });
    }
    if (signals.length > target) signals.length = target;
    const speedPx = 70 * Math.max(0.4, s.speed) * clamp(scale, 0.6, 1.6);
    for (const signal of signals) {
      const a = particles[signal.a];
      const b = particles[signal.b];
      if (!a || !b) {
        signal.t = 1;
        continue;
      }
      const distance = Math.hypot(b.x - a.x, b.y - a.y);
      signal.t += (dt * speedPx) / Math.max(24, distance);
      if (signal.t >= 1) {
        const link = links[Math.floor(rand() * links.length)];
        signal.a = link.a;
        signal.b = link.b;
        signal.t = 0;
      }
    }
  }

  function updateNetwork(s: ResolvedSettings, dt: number, t: number): void {
    for (const particle of particles) {
      const steer = Math.sin(t * 0.35 + particle.phase * 1.7) * 8;
      particle.vx += Math.cos(particle.phase + t * 0.11) * steer * dt;
      particle.vy += Math.sin(particle.phase + t * 0.09) * steer * dt;
      const maxSpeed = 34 * Math.max(0.4, s.speed);
      const speed = Math.hypot(particle.vx, particle.vy);
      if (speed > maxSpeed) {
        particle.vx = (particle.vx / speed) * maxSpeed;
        particle.vy = (particle.vy / speed) * maxSpeed;
      }
      particle.x += particle.vx * s.speed * dt;
      particle.y += particle.vy * s.speed * dt;
      const margin = 14;
      if (particle.x < margin) {
        particle.x = margin;
        particle.vx = Math.abs(particle.vx);
      } else if (particle.x > width - margin) {
        particle.x = Math.max(margin, width - margin);
        particle.vx = -Math.abs(particle.vx);
      }
      if (particle.y < margin) {
        particle.y = margin;
        particle.vy = Math.abs(particle.vy);
      } else if (particle.y > height - margin) {
        particle.y = Math.max(margin, height - margin);
        particle.vy = -Math.abs(particle.vy);
      }
    }
    links = [];
    const limit = TIER_LIMITS[cachedTier].links;
    if (limit <= 0 || particles.length < 2) {
      signals = [];
      return;
    }
    const cell = Math.max(20, linkDistancePx(s));
    const grid = new Map<number, number[]>();
    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      const key = gridKey(Math.floor(particle.x / cell), Math.floor(particle.y / cell));
      const bucket = grid.get(key);
      if (bucket) bucket.push(i);
      else grid.set(key, [i]);
    }
    const distance = linkDistancePx(s);
    const distance2 = distance * distance;
    const maxDegree = Math.max(2, Math.round(5 * limit));
    const maxLinks = Math.round(particles.length * 6);
    for (let i = 0; i < particles.length && links.length < maxLinks; i += 1) {
      const particle = particles[i];
      const gx = Math.floor(particle.x / cell);
      const gy = Math.floor(particle.y / cell);
      let degree = 0;
      for (let ox = -1; ox <= 1 && degree < maxDegree; ox += 1) {
        for (let oy = -1; oy <= 1 && degree < maxDegree; oy += 1) {
          const bucket = grid.get(gridKey(gx + ox, gy + oy));
          if (!bucket) continue;
          for (const j of bucket) {
            if (j <= i) continue;
            const other = particles[j];
            const dx = other.x - particle.x;
            const dy = other.y - particle.y;
            if (dx * dx + dy * dy > distance2) continue;
            if (hash2(i + 1, j + 1) > limit) continue;
            links.push({ a: i, b: j });
            degree += 1;
            if (degree >= maxDegree || links.length >= maxLinks) break;
          }
        }
      }
    }
    updateSignals(s, dt);
  }

  function updateMorph(s: ResolvedSettings, dt: number, t: number): void {
    ensureShapes(s);
    const a = shapeA;
    const b = shapeB;
    if (!a || !b) return;
    const mix = TIER_LIMITS[cachedTier].morph ? cycleMix(t) : 0;
    const ease = 1 - Math.exp(-dt * 6);
    const wobble = 1.2 * scale;
    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      const targetX = lerp(a[i * 2], b[i * 2], mix) + Math.sin(t * 0.7 + particle.phase) * wobble;
      const targetY =
        lerp(a[i * 2 + 1], b[i * 2 + 1], mix) +
        Math.cos(t * 0.63 + particle.phase * 1.3) * wobble;
      particle.x += (targetX - particle.x) * ease;
      particle.y += (targetY - particle.y) * ease;
    }
  }

  function sweepEnabled(): boolean {
    if (mode() !== 'scientific') return false;
    const data = userConfig.data;
    return data ? Boolean(data.sweep) : true;
  }

  function updateScientific(s: ResolvedSettings, dt: number, t: number): void {
    if (sweepEnabled()) sweepAngle += dt * 0.85 * Math.max(0.1, s.speed);
    if (!sciMoves) return;
    for (const point of sciPoints) {
      point.x = wrap(point.x + point.vx * dt, 0, 1);
      point.y = wrap(point.y + point.vy * dt, 0, 1);
    }
  }

  function makeFit(values: number[]): (value: number) => number {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const value of values) {
      if (!Number.isFinite(value)) continue;
      if (value < min) min = value;
      if (value > max) max = value;
    }
    if (!Number.isFinite(min) || !Number.isFinite(max) || max - min < 1e-9) {
      return () => 0.5;
    }
    if (min >= 0 && max <= 1) return (value) => clamp(value, 0, 1);
    const span = max - min;
    return (value) => clamp((value - min) / span, 0, 1);
  }

  function buildSyntheticField(s: ResolvedSettings): void {
    const local = createRandom(s.seed ^ 0x5eed1234);
    const count = Math.max(120, Math.min(900, s.count));
    sciPoints = [];
    for (let i = 0; i < count; i += 1) {
      const x = local();
      const y = local();
      const dx = x - 0.5;
      const dy = y - 0.5;
      sciPoints.push({
        x,
        y,
        vx: -dy * 0.07 + (local() - 0.5) * 0.02,
        vy: dx * 0.07 + (local() - 0.5) * 0.02,
        weight: 0.3 + local() * 0.7,
      });
    }
    const aspect = width / Math.max(1, height);
    const cols = clamp(Math.round(Math.sqrt(count / 14) * Math.max(0.7, Math.min(2, aspect))), 4, 9);
    const rows = clamp(Math.round(cols / Math.max(0.6, aspect)), 3, 8);
    sciVectors = [];
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        const x = (gx + 0.5) / cols;
        const y = (gy + 0.5) / rows;
        const angle = Math.atan2(0.5 - y, 0.5 - x) + Math.PI / 2 + (local() - 0.5) * 0.9;
        sciVectors.push({ x, y, angle, magnitude: 0.35 + local() * 0.65 });
      }
    }
    sciMoves = true;
    sweepAngle = -Math.PI / 2;
  }

  function buildScientific(s: ResolvedSettings): void {
    if (s.mode !== 'scientific') {
      sciPoints = [];
      sciVectors = [];
      sciLabel = '';
      synthetic = false;
      sciMoves = false;
      syncBadge(false);
      return;
    }
    const data = userConfig.data;
    if (data) {
      synthetic = false;
      const rawPoints = data.points ?? [];
      const rawVectors = data.vectors ?? [];
      const xs: number[] = [];
      const ys: number[] = [];
      for (const point of rawPoints) {
        xs.push(point.x);
        ys.push(point.y);
      }
      for (const vector of rawVectors) {
        xs.push(vector.x);
        ys.push(vector.y);
      }
      const fitX = makeFit(xs);
      const fitY = makeFit(ys);
      sciPoints = rawPoints.map((point) => ({
        x: fitX(point.x),
        y: fitY(point.y),
        vx: point.vx ?? 0,
        vy: point.vy ?? 0,
        weight: clamp(point.weight ?? 0.5, 0, 1),
      }));
      sciVectors = rawVectors.map((vector) => ({
        x: fitX(vector.x),
        y: fitY(vector.y),
        angle: vector.angle,
        magnitude: clamp(vector.magnitude ?? 0.6, 0, 2),
      }));
      sciMoves = sciPoints.some(
        (point) => Math.abs(point.vx) > 1e-9 || Math.abs(point.vy) > 1e-9,
      );
      sciLabel = data.label ?? '';
    } else {
      synthetic = true;
      buildSyntheticField(s);
      sciLabel = '';
    }
    syncBadge(synthetic);
  }

  function syncBadge(show: boolean): void {
    if (disposed) return;
    if (show) {
      if (!badge) {
        badge = h('div', { class: 'motion-badge', text: 'SIMULATED / 演示模拟' });
        host.append(badge);
      }
    } else if (badge) {
      badge.remove();
      badge = null;
    }
  }

  function step(s: ResolvedSettings, dt: number, t: number): void {
    if (s.mode === 'ambient') {
      updateAmbient(s, dt, t);
    } else if (s.mode === 'flow') {
      updateFlow(s, dt, t);
    } else if (s.mode === 'network') {
      updateNetwork(s, dt, t);
    } else if (s.mode === 'morph') {
      updateMorph(s, dt, t);
    } else if (s.mode === 'interactive') {
      updateInteractive(s, dt, t);
    } else {
      updateScientific(s, dt, t);
    }
  }
  function dot(x: number, y: number, radius: number, color: string, alpha: number): void {
    if (!surface) return;
    const ctx = surface.ctx;
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.2, radius), 0, TAU);
    ctx.fill();
  }

  function drawArrow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    length: number,
    color: string,
    alpha: number,
  ): void {
    const headX = x + Math.cos(angle) * length;
    const headY = y + Math.sin(angle) * length;
    const head = Math.max(2.5, length * 0.24);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(headX, headY);
    ctx.moveTo(headX, headY);
    ctx.lineTo(headX - Math.cos(angle - 0.5) * head, headY - Math.sin(angle - 0.5) * head);
    ctx.moveTo(headX, headY);
    ctx.lineTo(headX - Math.cos(angle + 0.5) * head, headY - Math.sin(angle + 0.5) * head);
    ctx.stroke();
  }

  function drawAmbient(s: ResolvedSettings): void {
    const t = time;
    for (const particle of particles) {
      const breath = 0.55 + 0.45 * Math.sin(t * 0.55 + particle.phase);
      const pulse = 0.85 + 0.28 * Math.sin(t * 0.4 + particle.phase * 1.6);
      const alpha = s.opacity * breath * lifeAlpha(particle) * (0.4 + particle.depth * 0.6);
      const radius = s.size * scale * particle.radius * pulse * (0.6 + particle.depth * 0.7);
      dot(particle.x, particle.y, radius, particle.color, alpha);
    }
  }

  function drawFlow(s: ResolvedSettings): void {
    for (const particle of particles) {
      const alpha = s.opacity * lifeAlpha(particle) * (0.45 + particle.depth * 0.55);
      const radius = s.size * scale * particle.radius * (0.55 + particle.depth * 0.7);
      dot(particle.x, particle.y, radius, particle.color, alpha);
    }
  }

  function drawNetwork(s: ResolvedSettings): void {
    if (!surface) return;
    const ctx = surface.ctx;
    const limit = TIER_LIMITS[cachedTier].links;
    if (limit > 0 && links.length) {
      for (const bucket of buckets) bucket.length = 0;
      const distance = linkDistancePx(s);
      const base = clamp(s.linkOpacity, 0, 1);
      for (const link of links) {
        const a = particles[link.a];
        const b = particles[link.b];
        if (!a || !b) continue;
        const fade = clamp(1 - Math.hypot(b.x - a.x, b.y - a.y) / distance, 0, 1);
        const level = Math.min(5, Math.floor(fade * 6));
        buckets[level].push(a.x, a.y, b.x, b.y);
      }
      ctx.strokeStyle = s.palette[0] ?? '#888888';
      ctx.lineWidth = Math.max(0.35, 0.7 * scale);
      for (let level = 0; level < 6; level += 1) {
        const coords = buckets[level];
        if (!coords.length) continue;
        ctx.globalAlpha = base * (0.18 + 0.82 * ((level + 1) / 6));
        ctx.beginPath();
        for (let i = 0; i < coords.length; i += 4) {
          ctx.moveTo(coords[i], coords[i + 1]);
          ctx.lineTo(coords[i + 2], coords[i + 3]);
        }
        ctx.stroke();
      }
    }
    const t = time;
    for (const particle of particles) {
      const pulse = 0.75 + 0.25 * Math.sin(t * 1.1 + particle.phase);
      const alpha = s.opacity * pulse * (0.5 + particle.depth * 0.5);
      const radius = s.size * scale * particle.radius * (0.75 + 0.3 * pulse);
      dot(particle.x, particle.y, radius, particle.color, alpha);
    }
    if (limit > 0) {
      const signalColor = s.palette[1] ?? s.palette[0] ?? '#888888';
      for (const signal of signals) {
        const a = particles[signal.a];
        const b = particles[signal.b];
        if (!a || !b) continue;
        dot(lerp(a.x, b.x, signal.t), lerp(a.y, b.y, signal.t), 1.5 * scale + 0.4, signalColor, 0.95);
      }
    }
  }

  function drawMorph(s: ResolvedSettings): void {
    const t = time;
    const wobble = 1.1 * scale;
    for (const particle of particles) {
      const x = particle.x + Math.sin(t * 0.75 + particle.phase) * wobble;
      const y = particle.y + Math.cos(t * 0.6 + particle.phase * 1.4) * wobble;
      const alpha = s.opacity * (0.5 + particle.depth * 0.5);
      const radius = s.size * scale * particle.radius * (0.75 + particle.depth * 0.35);
      dot(x, y, radius, particle.color, alpha);
    }
  }

  function drawScientific(s: ResolvedSettings): void {
    if (!surface) return;
    const ctx = surface.ctx;
    const pad = Math.min(width, height) * 0.06 + 6;
    const innerW = Math.max(1, width - pad * 2);
    const innerH = Math.max(1, height - pad * 2);
    const mapX = (value: number): number => pad + value * innerW;
    const mapY = (value: number): number => pad + value * innerH;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.hypot(width, height) * 0.5;
    const sweep = sweepEnabled();
    const accent = s.palette[0] ?? '#888888';
    const accent2 = s.palette[1] ?? accent;
    if (sweep) {
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, sweepAngle - 0.55, sweepAngle);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(0.5, 0.9 * scale);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * radius, cy + Math.sin(sweepAngle) * radius);
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(0.5, 0.9 * scale);
    for (let i = 0; i < sciVectors.length; i += 1) {
      const vector = sciVectors[i];
      const angle = synthetic ? vector.angle + Math.sin(time * 0.35 + i * 0.8) * 0.2 : vector.angle;
      const length = (10 + vector.magnitude * 34) * scale;
      drawArrow(
        ctx,
        mapX(vector.x),
        mapY(vector.y),
        angle,
        length,
        accent2,
        0.32 + vector.magnitude * 0.25,
      );
    }
    for (const point of sciPoints) {
      const x = mapX(point.x);
      const y = mapY(point.y);
      const velocity = Math.hypot(point.vx, point.vy);
      if (velocity > 0.0005) {
        const angle = Math.atan2(point.vy, point.vx);
        const length = (9 + Math.min(26, velocity * 260)) * scale;
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(0.4, 0.7 * scale);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
        ctx.stroke();
      }
      const difference = sweep
        ? Math.abs(wrap(Math.atan2(y - cy, x - cx) - sweepAngle, -Math.PI, Math.PI))
        : Math.PI;
      const glow = sweep ? Math.max(0, 1 - difference / 0.5) : 0;
      const alpha = clamp(s.opacity * (0.3 + point.weight * 0.6) + glow * 0.5, 0, 1);
      const dotRadius = s.size * scale * (0.55 + point.weight * 1.1) * (1 + glow * 0.7);
      dot(x, y, dotRadius, glow > 0.35 ? accent2 : accent, alpha);
    }
    if (sciLabel) {
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = s.palette[2] ?? accent;
      ctx.font = `${Math.max(9, Math.round(10 * scale + 6))}px ${hostMono}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(sciLabel, pad, Math.max(8, pad * 0.3));
    }
  }

  function drawFrame(s: ResolvedSettings, forceClear: boolean): void {
    if (disposed || !surface) return;
    const ctx = surface.ctx;
    const trail = s.mode === 'flow' && !forceClear ? s.trails * TIER_LIMITS[cachedTier].trails : 0;
    if (trail > 0) {
      const tau = 0.09 + trail * 0.5;
      const alpha = clamp(1 - Math.exp(-lastDt / tau), 0.015, 0.5);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.clearRect(0, 0, width, height);
    }
    ctx.globalAlpha = 1;
    if (s.mode === 'ambient' || s.mode === 'interactive') drawAmbient(s);
    else if (s.mode === 'flow') drawFlow(s);
    else if (s.mode === 'network') drawNetwork(s);
    else if (s.mode === 'morph') drawMorph(s);
    else drawScientific(s);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function layerFor(current: ParticleMode): MotionLayer {
    if (current === 'interactive') return 'interaction';
    if (current === 'ambient') return 'ambient';
    return 'secondary';
  }

  function releaseTicker(): void {
    if (!ticker) return;
    ticker.dispose();
    ticker = null;
  }

  function ensureTicker(): void {
    if (disposed || cachedReduced || ticker) return;
    ticker = motion.add(id, update, { layer: layerFor(mode()), paused: !playing });
  }

  function update(state: MotionState): void {
    if (disposed || cachedReduced) return;
    if (state.reduced) {
      cachedReduced = true;
      releaseTicker();
      renderStaticFrame();
      return;
    }
    const dt = Math.min(0.1, Math.max(0, state.dt));
    const s = resolveSettings();
    if (dt > 0) {
      lastDt = dt;
      time += dt;
      frameCount += 1;
      step(s, dt, time);
      drawFrame(s, false);
    } else {
      drawFrame(s, true);
    }
  }

  function renderStaticFrame(): void {
    if (disposed || !surface) return;
    const s = resolveSettings();
    for (let i = 0; i < 60; i += 1) {
      time += 1 / 60;
      step(s, 1 / 60, time);
    }
    lastDt = 1 / 60;
    drawFrame(s, true);
  }

  function resetParticles(): void {
    if (disposed) return;
    const s = resolveSettings();
    rand = createRandom(s.seed >>> 0);
    time = 0;
    frameCount = 0;
    lastDt = 1 / 60;
    sweepAngle = -Math.PI / 2;
    particles = [];
    for (let i = 0; i < s.count; i += 1) particles.push(makeParticle(s, true));
    applyPalette(s);
    morphKey = '';
    links = [];
    signals = [];
    ensureShapes(s);
    buildScientific(s);
    if (cachedReduced) renderStaticFrame();
    else drawFrame(s, true);
  }

  function applyConfig(patch: Partial<ParticleConfig>): void {
    if (disposed) return;
    const previousMode = mode();
    const previousSeed = userConfig.seed ?? DEFAULT_SEED;
    const hadPalette = userConfig.palette !== undefined;
    userConfig = { ...userConfig, ...patch };
    if (surface && 'className' in patch) surface.el.className = canvasClass();
    if ('palette' in patch && patch.palette === undefined) themePalette = null;
    const nextMode = mode();
    if (nextMode !== previousMode) {
      resetParticles();
      releaseTicker();
      ensureTicker();
      return;
    }
    const s = resolveSettings();
    if ((userConfig.seed ?? DEFAULT_SEED) !== previousSeed) {
      resetParticles();
      return;
    }
    if ('palette' in patch || (hadPalette && userConfig.palette === undefined)) {
      applyPalette(s);
    }
    if (s.count !== particles.length) setCount(s.count);
    if ('morph' in patch) {
      morphKey = '';
      ensureShapes(s);
    }
    if ('data' in patch) buildScientific(s);
    if ('lifetime' in patch) {
      const middle = (s.lifetime[0] + s.lifetime[1]) / 2;
      for (const particle of particles) {
        particle.maxLife = middle;
        particle.life = Math.min(particle.life, middle);
      }
    }
    if (cachedReduced) renderStaticFrame();
    else if (!playing) drawFrame(s, true);
  }

  function addRipple(x: number, y: number, radius: number): void {
    const ripple = document.createElement('div');
    ripple.className = 'motion-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    host.append(ripple);
    ripples.add(ripple);
    const cleanup = (): void => {
      ripple.remove();
      ripples.delete(ripple);
    };
    if (typeof ripple.animate !== 'function') {
      cleanup();
      return;
    }
    const animation = ripple.animate(
      [
        { transform: 'scale(0.4)', opacity: 0.8 },
        { transform: `scale(${Math.max(2, (radius * 2) / 12)})`, opacity: 0 },
      ],
      { duration: 680, easing: 'ease-out' },
    );
    animation.finished.then(cleanup).catch(cleanup);
  }

  function burst(x?: number, y?: number): void {
    if (disposed) return;
    const s = resolveSettings();
    const originX = x ?? width / 2;
    const originY = y ?? height / 2;
    const radius = Math.max(40, s.interactionRadius * clamp(scale, 0.6, 1.5));
    const ring = radius * 0.62;
    const band = Math.max(12, radius * 0.34);
    for (const particle of particles) {
      const dx = particle.x - originX;
      const dy = particle.y - originY;
      const distance = Math.hypot(dx, dy);
      if (distance > radius) continue;
      const offset = (distance - ring) / band;
      const falloff = Math.exp(-offset * offset);
      if (falloff < 0.02) continue;
      const nx = distance > 0.001 ? dx / distance : Math.cos(particle.phase);
      const ny = distance > 0.001 ? dy / distance : Math.sin(particle.phase);
      const force = falloff * 520 * Math.max(0.4, s.mouseStrength);
      particle.vx += nx * force - ny * force * 0.15;
      particle.vy += ny * force + nx * force * 0.15;
    }
    if (!motion.reduced) addRipple(originX, originY, radius);
    if (cachedReduced) renderStaticFrame();
  }

  function onPointerDown(event: PointerEvent): void {
    if (disposed) return;
    const s = resolveSettings();
    if (s.mode !== 'interactive' || s.interaction === 'none') return;
    const rect = host.getBoundingClientRect();
    burst(event.clientX - rect.left, event.clientY - rect.top);
  }

  function onMotionChange(): void {
    if (disposed) return;
    let changed = false;
    if (motion.tier !== cachedTier) {
      changed = true;
      cachedTier = motion.tier;
      rebuildSurface();
      const s = resolveSettings();
      setCount(s.count);
      morphKey = '';
      ensureShapes(s);
      if (s.mode === 'scientific') buildScientific(s);
    }
    if (motion.reduced !== cachedReduced) {
      changed = true;
      cachedReduced = motion.reduced;
      if (cachedReduced) releaseTicker();
      else ensureTicker();
    }
    if (changed && cachedReduced) renderStaticFrame();
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    playing = false;
    window.removeEventListener('opensci:motionchange', onMotionChange);
    host.removeEventListener('pointerdown', onPointerDown);
    releaseTicker();
    if (badge) {
      badge.remove();
      badge = null;
    }
    for (const ripple of ripples) ripple.remove();
    ripples.clear();
    if (surface) {
      surface.dispose();
      surface = null;
    }
    particles = [];
    links = [];
    signals = [];
    sciPoints = [];
    sciVectors = [];
    shapeA = null;
    shapeB = null;
  }

  surface = createSurface(host, {
    tier: cachedTier,
    className: canvasClass(),
    onResize: handleResize,
  });
  refreshFonts();
  host.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('opensci:motionchange', onMotionChange);
  resetParticles();
  ensureTicker();

  const handle: ParticleHandle = {
    get mode() {
      return mode();
    },
    get count() {
      return particles.length;
    },
    get playing() {
      return playing;
    },
    play() {
      if (disposed) return;
      playing = true;
      ensureTicker();
      if (ticker) ticker.play();
    },
    pause() {
      if (disposed) return;
      playing = false;
      if (ticker) ticker.pause();
    },
    reset() {
      if (disposed) return;
      resetParticles();
    },
    dispose,
    setConfig(patch) {
      applyConfig(patch);
    },
    setMode(next) {
      applyConfig({ mode: next });
    },
    burst,
  };
  return handle;
}
