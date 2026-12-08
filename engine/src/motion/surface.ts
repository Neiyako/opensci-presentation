import type { QualityTier } from './types';
import { dprCap } from './quality';

export interface SurfaceOptions {
  className?: string;
  tier?: QualityTier;
  /** Called after the backing store is resized. */
  onResize?: (width: number, height: number) => void;
  /** Extra DPR cap on top of the tier cap. */
  maxDpr?: number;
}

export interface SurfaceHandle {
  el: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  resize(): void;
  clear(): void;
  dispose(): void;
}

/**
 * A canvas that exactly covers its host and keeps a capped device-pixel ratio.
 * All motion components share this so DPR, resize and teardown behave the same.
 */
export function createSurface(host: HTMLElement, options: SurfaceOptions = {}): SurfaceHandle {
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const canvas = document.createElement('canvas');
  canvas.className = options.className ?? 'motion-surface';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  host.append(canvas);

  const tier = options.tier ?? 'balanced';
  let width = 0;
  let height = 0;
  let dpr = 1;
  let raf = 0;

  const resize = (): void => {
    const rect = host.getBoundingClientRect();
    // Use layout size, not the transformed rect: decks scale a 1600x900 canvas
    // with transform, and a backing store sized from the visual rect would be
    // stretched and misaligned.
    const w = Math.max(1, Math.round(host.clientWidth || rect.width));
    const h = Math.max(1, Math.round(host.clientHeight || rect.height));
    dpr = Math.min(dprCap(tier), options.maxDpr ?? 2);
    if (w === width && h === height && canvas.width === Math.round(w * dpr)) return;
    width = w;
    height = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    options.onResize?.(width, height);
  };

  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(resize);
  });
  observer.observe(host);
  resize();

  return {
    el: canvas,
    ctx,
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    get dpr() {
      return dpr;
    },
    resize,
    clear: () => ctx.clearRect(0, 0, width, height),
    dispose: () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      canvas.remove();
    },
  };
}

/** Sample a CSS custom property from the host, with a fallback. */
export function cssColor(host: HTMLElement, name: string, fallback: string): string {
  const value = getComputedStyle(host).getPropertyValue(name).trim();
  return value || fallback;
}

/** Parse `#rgb`, `#rrggbb` or `rgb()` into 0-255 channels. */
export function rgba(color: string, alpha = 1): string {
  const trimmed = color.trim();
  if (trimmed.startsWith('#')) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    const n = Number.parseInt(hex, 16);
    if (Number.isFinite(n)) {
      return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
    }
  }
  if (trimmed.startsWith('rgb')) {
    return trimmed.replace(/^rgba?\(/, 'rgba(').replace(/\)$/, `, ${alpha})`);
  }
  return trimmed;
}

export function mixColor(a: string, b: string, t: number): string {
  const parse = (value: string): [number, number, number] => {
    if (value.startsWith('#')) {
      let hex = value.slice(1);
      if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
      const n = Number.parseInt(hex, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const match = value.match(/\d+(\.\d+)?/g);
    return match ? [Number(match[0]), Number(match[1]), Number(match[2])] : [255, 255, 255];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(r1 + (r2 - r1) * k)}, ${Math.round(g1 + (g2 - g1) * k)}, ${Math.round(
    b1 + (b2 - b1) * k,
  )})`;
}

export function withAlpha(color: string, alpha: number): string {
  return rgba(color, alpha);
}
