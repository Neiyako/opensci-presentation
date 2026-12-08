import type { PointerState, MotionLayer, MotionRuntime, MotionState, MotionStats, MotionTicker, TickerOptions } from './types';

const LAYER_PRIORITY: Record<MotionLayer, number> = {
  interaction: 90,
  primary: 80,
  secondary: 50,
  ambient: 20,
};

interface TickerRecord {
  id: string;
  layer: MotionLayer;
  priority: number;
  update: (state: MotionState) => void;
  paused: boolean;
  ignorePause: boolean;
  disposed: boolean;
  failures: number;
}

export interface OrchestratorOptions {
  tier?: MotionRuntime['tier'];
  reduced?: boolean;
  enabled?: boolean;
  timeScale?: number;
  /** Attach global pointer listeners (default true). */
  pointer?: boolean;
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * One requestAnimationFrame loop for every motion surface.
 *
 * Pause is expressed as named reasons so independent owners (deck navigation,
 * slide visibility, black screen, user toggle) cannot resume each other
 * accidentally. The loop stops entirely when nothing is registered.
 */
export class MotionOrchestrator implements MotionRuntime {
  readonly pointer: PointerState = {
    x: 0,
    y: 0,
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
    down: false,
    active: false,
  };

  private tierValue: MotionRuntime['tier'];
  private reducedValue: boolean;
  private enabledValue: boolean;
  private timeScaleValue: number;
  private readonly records = new Map<string, TickerRecord>();
  private readonly pauseReasons = new Map<string, number>();
  private raf = 0;
  private running = false;
  private last = 0;
  private elapsed = 0;
  private fpsValue = 60;
  private fpsFrames = 0;
  private fpsSince = 0;
  private readonly detach: Array<() => void> = [];
  private readonly hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';

  constructor(options: OrchestratorOptions = {}) {
    this.tierValue = options.tier ?? 'balanced';
    this.reducedValue = options.reduced ?? false;
    this.enabledValue = options.enabled ?? true;
    this.timeScaleValue = options.timeScale ?? 1;

    if (this.hasDom && options.pointer !== false) {
      this.attachPointer();
      const onVisibility = (): void => {
        if (document.hidden) this.stop();
        else this.start();
      };
      document.addEventListener('visibilitychange', onVisibility);
      this.detach.push(() => document.removeEventListener('visibilitychange', onVisibility));

      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = (): void => this.setReduced(query.matches);
      query.addEventListener?.('change', onChange);
      this.detach.push(() => query.removeEventListener?.('change', onChange));
    }
  }

  get tier(): MotionRuntime['tier'] {
    return this.tierValue;
  }

  get reduced(): boolean {
    return this.reducedValue;
  }

  get enabled(): boolean {
    return this.enabledValue;
  }

  get timeScale(): number {
    return this.timeScaleValue;
  }

  get fps(): number {
    return this.fpsValue;
  }

  add(id: string, update: (state: MotionState) => void, options: TickerOptions = {}): MotionTicker {
    const layer = options.layer ?? 'secondary';
    const record: TickerRecord = {
      id,
      layer,
      priority: options.priority ?? LAYER_PRIORITY[layer],
      update,
      paused: options.paused ?? false,
      ignorePause: options.ignorePause ?? false,
      disposed: false,
      failures: 0,
    };
    const existing = this.records.get(id);
    if (existing) {
      existing.update = update;
      existing.layer = record.layer;
      existing.priority = record.priority;
      existing.paused = record.paused;
      existing.ignorePause = record.ignorePause;
      existing.disposed = false;
    } else {
      this.records.set(id, record);
    }
    this.start();
    return {
      id,
      layer,
      get playing() {
        return !record.paused && !record.disposed;
      },
      play: () => this.resume(id),
      pause: () => this.pause(id),
      dispose: () => this.remove(id),
    };
  }

  pause(id: string): void {
    const record = this.records.get(id);
    if (record) record.paused = true;
    this.stopIfIdle();
  }

  resume(id: string): void {
    const record = this.records.get(id);
    if (record) {
      record.paused = false;
      record.failures = 0;
    }
    this.start();
  }

  acquirePause(reason: string): void {
    this.pauseReasons.set(reason, (this.pauseReasons.get(reason) ?? 0) + 1);
    this.stop();
  }

  releasePause(reason: string): void {
    const count = this.pauseReasons.get(reason) ?? 0;
    if (count <= 1) this.pauseReasons.delete(reason);
    else this.pauseReasons.set(reason, count - 1);
    this.start();
  }

  setEnabled(enabled: boolean): void {
    this.enabledValue = enabled;
    if (enabled) this.start();
    else this.stop();
    this.emitChange();
  }

  setTimeScale(value: number): void {
    this.timeScaleValue = Math.max(0, Math.min(8, value));
  }

  setTier(tier: MotionRuntime['tier']): void {
    if (this.tierValue === tier) return;
    this.tierValue = tier;
    this.emitChange();
  }

  setReduced(reduced: boolean): void {
    if (this.reducedValue === reduced) return;
    this.reducedValue = reduced;
    this.emitChange();
  }

  stats(): MotionStats {
    const layers: Record<MotionLayer, number> = {
      primary: 0,
      secondary: 0,
      ambient: 0,
      interaction: 0,
    };
    let active = 0;
    for (const record of this.records.values()) {
      if (record.disposed) continue;
      layers[record.layer] += 1;
      if (!record.paused && !this.isBlocked()) active += 1;
    }
    return {
      fps: this.fpsValue,
      active,
      total: this.records.size,
      tier: this.tierValue,
      enabled: this.enabledValue,
      reduced: this.reducedValue,
      timeScale: this.timeScaleValue,
      layers,
    };
  }

  dispose(): void {
    this.stop();
    this.records.clear();
    for (const detach of this.detach.splice(0)) detach();
    this.pauseReasons.clear();
  }

  private remove(id: string): void {
    const record = this.records.get(id);
    if (record) record.disposed = true;
    this.records.delete(id);
    if (!this.records.size) this.stop();
    else this.stopIfIdle();
  }

  /** Stop the shared rAF loop when every ticker is paused or disposed. */
  private stopIfIdle(): void {
    for (const record of this.records.values()) {
      if (!record.disposed && !record.paused) return;
    }
    this.stop();
  }

  private isBlocked(): boolean {
    if (!this.enabledValue) return true;
    if (this.hasDom && document.hidden) return true;
    if (!this.pauseReasons.size) return false;
    // A transition overlay keeps its own ticker alive through navigation pauses.
    for (const record of this.records.values()) {
      if (!record.disposed && !record.paused && record.ignorePause) return false;
    }
    return true;
  }

  private start(): void {
    if (this.running || !this.hasDom || this.isBlocked()) return;
    if (!this.records.size) return;
    this.running = true;
    this.last = now();
    this.fpsSince = this.last;
    this.fpsFrames = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  private stop(): void {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private loop = (frame: number): void => {
    if (!this.running) return;
    const raw = Math.max(0, (frame - this.last) / 1000);
    this.last = frame;
    const dt = Math.min(raw, 0.05) * this.timeScaleValue;
    this.elapsed += dt;

    const state: MotionState = {
      dt,
      elapsed: this.elapsed,
      reduced: this.reducedValue,
      tier: this.tierValue,
      width: this.hasDom ? window.innerWidth : 0,
      height: this.hasDom ? window.innerHeight : 0,
      pointer: this.pointer,
    };

    const paused = this.pauseReasons.size > 0;
    const ordered = Array.from(this.records.values())
      .filter((record) => !record.disposed && !record.paused && (!paused || record.ignorePause))
      .sort((a, b) => b.priority - a.priority);

    if (!ordered.length) {
      this.stop();
      return;
    }

    for (const record of ordered) {
      try {
        record.update(state);
      } catch (error) {
        record.failures += 1;
        console.error(`[opensci] motion ticker "${record.id}" failed`, error);
        if (record.failures >= 3) {
          record.paused = true;
          console.error(`[opensci] motion ticker "${record.id}" paused after repeated failures`);
        }
      }
    }

    this.fpsFrames += 1;
    if (frame - this.fpsSince >= 500) {
      this.fpsValue = Math.round((this.fpsFrames * 1000) / (frame - this.fpsSince));
      this.fpsFrames = 0;
      this.fpsSince = frame;
    }

    this.raf = requestAnimationFrame(this.loop);
  };

  private emitChange(): void {
    if (!this.hasDom) return;
    window.dispatchEvent(
      new CustomEvent('opensci:motionchange', {
        detail: {
          tier: this.tierValue,
          reduced: this.reducedValue,
          enabled: this.enabledValue,
          timeScale: this.timeScaleValue,
        },
      }),
    );
  }

  private attachPointer(): void {
    let lastX = 0;
    let lastY = 0;
    let lastT = now();

    const onMove = (event: PointerEvent): void => {
      const t = now();
      const dt = Math.max(8, t - lastT) / 1000;
      this.pointer.vx = (event.clientX - lastX) / dt;
      this.pointer.vy = (event.clientY - lastY) / dt;
      lastX = event.clientX;
      lastY = event.clientY;
      lastT = t;
      this.pointer.px = event.clientX;
      this.pointer.py = event.clientY;
      this.pointer.x = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.pointer.y = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.pointer.active = true;
    };
    const onDown = (): void => {
      this.pointer.down = true;
    };
    const onUp = (): void => {
      this.pointer.down = false;
    };
    const onLeave = (): void => {
      this.pointer.active = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave, { passive: true });
    this.detach.push(() => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.removeEventListener('pointerleave', onLeave);
    });
  }
}
