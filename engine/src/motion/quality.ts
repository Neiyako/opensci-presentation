import type { QualityTier } from './types';

export interface TierLimits {
  /** Multiplier applied to every particle count. */
  particles: number;
  /** Device pixel ratio cap for 2D canvases. */
  dpr: number;
  /** Render ambient background surfaces. */
  ambient: boolean;
  /** Allow WebGL scenes. */
  webgl: boolean;
  /** Maximum simultaneous Three.js stages per slide. */
  maxWebgl: number;
  /** Connection-line density multiplier (0 disables). */
  links: number;
  /** Allow morph-target particle mode. */
  morph: boolean;
  /** Allow post-processing-like blur / large glows. */
  glow: boolean;
  /** Trail persistence multiplier for flow fields. */
  trails: number;
}

export const TIER_LIMITS: Record<QualityTier, TierLimits> = {
  high: {
    particles: 1,
    dpr: 2,
    ambient: true,
    webgl: true,
    maxWebgl: 2,
    links: 1,
    morph: true,
    glow: true,
    trails: 1,
  },
  balanced: {
    particles: 0.55,
    dpr: 1.5,
    ambient: true,
    webgl: true,
    maxWebgl: 1,
    links: 0.65,
    morph: true,
    glow: false,
    trails: 0.75,
  },
  lite: {
    particles: 0.3,
    dpr: 1,
    ambient: false,
    webgl: false,
    maxWebgl: 0,
    links: 0,
    morph: false,
    glow: false,
    trails: 0,
  },
};

export const TIER_STORAGE_KEY = 'opensci:motion-tier';
export const MOTION_STORAGE_KEY = 'opensci:motion-enabled';

export function isQualityTier(value: unknown): value is QualityTier {
  return value === 'high' || value === 'balanced' || value === 'lite';
}

/** Explicit override: `?motion=lite`, `?tier=high`, then localStorage. */
export function readQualityOverride(): QualityTier | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('tier') ?? params.get('motion');
    if (isQualityTier(fromUrl)) return fromUrl;
    const stored = window.localStorage.getItem(TIER_STORAGE_KEY);
    if (isQualityTier(stored)) return stored;
  } catch {
    /* private mode */
  }
  return null;
}

export function detectQualityTier(reduced = false): QualityTier {
  if (reduced) return 'lite';
  const override = readQualityOverride();
  if (override) return override;
  if (typeof navigator === 'undefined') return 'balanced';
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return 'lite';
  if ((nav.hardwareConcurrency ?? 8) <= 4) return 'lite';
  if ((nav.deviceMemory ?? 8) <= 4) return 'lite';
  if (typeof window !== 'undefined') {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse || window.innerWidth < 900) return 'balanced';
  }
  return 'high';
}

export function readMotionEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('motion') === 'off') return false;
    if (params.get('motion') === 'on') return true;
    return window.localStorage.getItem(MOTION_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function persistMotionEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(MOTION_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* ignore */
  }
}

export function persistTier(tier: QualityTier): void {
  try {
    window.localStorage.setItem(TIER_STORAGE_KEY, tier);
  } catch {
    /* ignore */
  }
}

export function tierValue<K extends keyof TierLimits>(tier: QualityTier, key: K): TierLimits[K] {
  return TIER_LIMITS[tier][key];
}

/** Scale a base particle count for a tier, clamped to a safe range. */
export function scaleCount(base: number, tier: QualityTier, min = 24, max = 12000): number {
  return Math.round(Math.max(min, Math.min(max, base * TIER_LIMITS[tier].particles)));
}

export function dprCap(tier: QualityTier): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, TIER_LIMITS[tier].dpr);
}
