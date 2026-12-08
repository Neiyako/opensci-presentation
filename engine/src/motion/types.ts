/**
 * Motion Engine — shared contracts.
 *
 * The engine has one clock and one pointer source. Every animated surface
 * (Canvas 2D, SVG, Three.js) registers a ticker with the orchestrator instead
 * of owning a requestAnimationFrame loop, so pause / resume / reduced-motion /
 * quality tier / visibility all have a single source of truth.
 */

export type QualityTier = 'high' | 'balanced' | 'lite';

/** Motion hierarchy. Each slide should have at most one `primary` surface. */
export type MotionLayer = 'primary' | 'secondary' | 'ambient' | 'interaction';

export interface MotionState {
  /** Milliseconds since the previous frame, already scaled by timeScale. */
  dt: number;
  /** Scaled elapsed time in seconds. */
  elapsed: number;
  reduced: boolean;
  tier: QualityTier;
  width: number;
  height: number;
  pointer: PointerState;
}

export interface PointerState {
  /** Normalized viewport coordinates, -1..1 on both axes. */
  x: number;
  y: number;
  /** Pixel coordinates in the viewport. */
  px: number;
  py: number;
  /** Pixels per second. */
  vx: number;
  vy: number;
  down: boolean;
  active: boolean;
}

export interface TickerOptions {
  layer?: MotionLayer;
  /** Higher runs first. Primary = 80, secondary = 50, ambient = 20, interaction = 90. */
  priority?: number;
  /** Start paused; call resume() when the surface becomes visible. */
  paused?: boolean;
  /** Keep running while navigation/overlay pauses are active (transitions). */
  ignorePause?: boolean;
}

export interface MotionTicker {
  readonly id: string;
  readonly layer: MotionLayer;
  readonly playing: boolean;
  play(): void;
  pause(): void;
  dispose(): void;
}

export interface MotionStats {
  fps: number;
  active: number;
  total: number;
  tier: QualityTier;
  enabled: boolean;
  reduced: boolean;
  timeScale: number;
  layers: Record<MotionLayer, number>;
}

/**
 * The runtime handed to every motion component. `Deck` implements this; the
 * gallery creates its own instance.
 */
export interface MotionRuntime {
  readonly tier: QualityTier;
  readonly reduced: boolean;
  readonly enabled: boolean;
  readonly timeScale: number;
  readonly fps: number;
  readonly pointer: PointerState;
  add(id: string, update: (state: MotionState) => void, options?: TickerOptions): MotionTicker;
  acquirePause(reason: string): void;
  releasePause(reason: string): void;
  setEnabled(enabled: boolean): void;
  setTimeScale(value: number): void;
  setTier(tier: QualityTier): void;
  setReduced(reduced: boolean): void;
  stats(): MotionStats;
  dispose(): void;
}

export interface Rect {
  width: number;
  height: number;
}

export interface MotionComponent {
  play(): void;
  pause(): void;
  reset(): void;
  dispose(): void;
  readonly playing: boolean;
}
