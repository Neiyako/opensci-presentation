import { clamp } from '../dom';
import type { MotionRuntime, MotionTicker } from './types';

const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const REVEAL_DURATION = 560;
const NEAR_VIEWPORT = 0.5;
const PIN_DISTANCE = 320;

let scrollSequence = 0;

export interface ScrollTargetOptions {
  parallax?: number;
  translateY?: readonly [number, number];
  scale?: readonly [number, number];
  rotate?: number;
  opacity?: readonly [number, number];
  start?: number;
  end?: number;
  onProgress?: (p: number) => void;
}

export interface ScrollController {
  add(el: HTMLElement, options?: ScrollTargetOptions): { dispose(): void };
  timeline(
    el: HTMLElement,
    keyframes: Array<{ at: number; apply: (progress: number) => void }>,
  ): { dispose(): void };
  reveal(
    selector: string,
    options?: { stagger?: number; y?: number; once?: boolean; root?: ParentNode },
  ): { dispose(): void };
  pin(el: HTMLElement, options?: { distance?: number; className?: string }): { dispose(): void };
  readonly progress: number;
  refresh(): void;
  dispose(): void;
}

interface TimelineFrame {
  at: number;
  apply: (progress: number) => void;
}

interface TargetRecord {
  el: HTMLElement;
  options: ScrollTargetOptions;
  frames: TimelineFrame[] | null;
  prevTransform: string;
  prevOpacity: string;
  wroteTransform: boolean;
  wroteOpacity: boolean;
  lastP: number;
  disposed: boolean;
}

interface RevealItem {
  el: HTMLElement;
  anim: Animation | null;
  revealed: boolean;
}

interface RevealGroup {
  finish(): void;
  dispose(): void;
}

interface PinRecord {
  el: HTMLElement;
  parent: HTMLElement;
  distance: number;
  customClass: string | null;
  addedTrack: boolean;
  addedTarget: boolean;
  addedCustom: boolean;
  prevParentPosition: string;
  prevParentMinHeight: string;
  prevPosition: string;
  prevTop: string;
  prevZIndex: string;
  disposed: boolean;
}

const NOOP_DISPOSABLE: { dispose(): void } = { dispose: () => undefined };

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function remap(raw: number, start: number, end: number): number {
  const span = end - start;
  if (span <= 0) return raw >= start ? 1 : 0;
  return clamp((raw - start) / span, 0, 1);
}

function rawProgress(rect: DOMRect, viewport: number): number {
  return clamp((viewport - rect.top) / Math.max(1, viewport + rect.height), 0, 1);
}

function dispatchTimeline(frames: readonly TimelineFrame[], p: number): void {
  if (!frames.length) return;
  const last = frames[frames.length - 1];
  if (p >= last.at) {
    last.apply(1);
    return;
  }
  const first = frames[0];
  if (p < first.at) {
    first.apply(0);
    return;
  }
  let index = 0;
  while (index + 1 < frames.length && frames[index + 1].at <= p) index += 1;
  const lower = frames[index];
  const upper = frames[index + 1];
  const span = upper.at - lower.at;
  lower.apply(span > 0 ? clamp((p - lower.at) / span, 0, 1) : 1);
}

class ScrollMotionController implements ScrollController {
  private readonly motion: MotionRuntime;
  private readonly root: ParentNode | null;
  private readonly tickerId: string;
  private ticker: MotionTicker | null = null;
  private progressValue = 0;
  private dirty = true;
  private disposed = false;
  private readonly targets: TargetRecord[] = [];
  private readonly reveals: RevealGroup[] = [];
  private readonly pins: PinRecord[] = [];
  private readonly appliedTy = new WeakMap<HTMLElement, number>();
  private observer: ResizeObserver | null = null;

  constructor(motion: MotionRuntime, options: { root?: HTMLElement | null } = {}) {
    this.motion = motion;
    this.root = options.root ?? null;
    this.tickerId = `scroll-motion-${++scrollSequence}`;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    this.progressValue = this.readDocumentProgress();
    window.addEventListener('scroll', this.handleScroll, { passive: true });
    window.addEventListener('opensci:motionchange', this.handleMotionChange);
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(this.handleResize);
      this.observer.observe(document.documentElement);
    }
    this.pulse();
  }

  get progress(): number {
    return this.progressValue;
  }

  add(el: HTMLElement, options: ScrollTargetOptions = {}): { dispose(): void } {
    if (this.disposed) return NOOP_DISPOSABLE;
    const record: TargetRecord = {
      el,
      options,
      frames: null,
      prevTransform: el.style.transform,
      prevOpacity: el.style.opacity,
      wroteTransform: false,
      wroteOpacity: false,
      lastP: -1,
      disposed: false,
    };
    this.targets.push(record);
    this.dirty = true;
    this.pulse();
    return { dispose: () => this.removeTarget(record) };
  }

  timeline(
    el: HTMLElement,
    keyframes: Array<{ at: number; apply: (progress: number) => void }>,
  ): { dispose(): void } {
    if (this.disposed) return NOOP_DISPOSABLE;
    const frames: TimelineFrame[] = keyframes.slice().sort((a, b) => a.at - b.at);
    if (!frames.length) return NOOP_DISPOSABLE;
    const record: TargetRecord = {
      el,
      options: {},
      frames,
      prevTransform: el.style.transform,
      prevOpacity: el.style.opacity,
      wroteTransform: false,
      wroteOpacity: false,
      lastP: -1,
      disposed: false,
    };
    this.targets.push(record);
    if (this.motion.reduced) {
      if (typeof window !== 'undefined') {
        const viewport = Math.max(1, window.innerHeight || 0);
        dispatchTimeline(frames, this.elementProgress(el, viewport, 0, 1));
      }
    } else {
      this.dirty = true;
      this.pulse();
    }
    return { dispose: () => this.removeTarget(record) };
  }

  reveal(
    selector: string,
    options: { stagger?: number; y?: number; once?: boolean; root?: ParentNode } = {},
  ): { dispose(): void } {
    if (this.disposed || typeof document === 'undefined') return NOOP_DISPOSABLE;
    const scope: ParentNode = options.root ?? this.root ?? document;
    const elements = Array.from(scope.querySelectorAll<HTMLElement>(selector));
    if (!elements.length) return NOOP_DISPOSABLE;

    const stagger = options.stagger ?? 60;
    const y = options.y ?? 24;
    const once = options.once ?? true;
    const useAnimations = !this.motion.reduced && typeof IntersectionObserver !== 'undefined';

    const items: RevealItem[] = elements.map((el, index) => {
      if (!useAnimations) return { el, anim: null, revealed: true };
      const anim = el.animate(
        [
          { opacity: 0, transform: `translateY(${y}px)` },
          { opacity: 1, transform: 'translateY(0px)' },
        ],
        { duration: REVEAL_DURATION, delay: index * stagger, easing: EASE_OUT, fill: 'both' },
      );
      // Start hidden; the observer plays it once the element enters the viewport.
      anim.pause();
      anim.finished.catch(() => undefined);
      return { el, anim, revealed: false };
    });

    let observer: IntersectionObserver | null = null;
    let closed = false;

    const group: RevealGroup = {
      finish: () => {
        observer?.disconnect();
        observer = null;
        for (const item of items) {
          item.revealed = true;
          item.anim?.cancel();
          item.anim = null;
        }
      },
      dispose: () => {
        if (closed) return;
        closed = true;
        observer?.disconnect();
        observer = null;
        for (const item of items) {
          item.anim?.cancel();
          item.anim = null;
        }
        const index = this.reveals.indexOf(group);
        if (index >= 0) this.reveals.splice(index, 1);
      },
    };

    const play = (item: RevealItem): void => {
      const anim = item.anim;
      if (!anim || closed) return;
      if (!item.revealed) {
        item.revealed = true;
        anim.play();
        if (once) {
          anim.finished
            .then(() => {
              if (closed) return;
              anim.cancel();
              if (item.anim === anim) item.anim = null;
            })
            .catch(() => undefined);
        }
        return;
      }
      if (!once) anim.play();
    };

    if (useAnimations) {
      const lookup = new Map<Element, RevealItem>();
      for (const item of items) lookup.set(item.el, item);
      observer = new IntersectionObserver(
        (entries) => {
          if (closed) return;
          for (const entry of entries) {
            const item = lookup.get(entry.target);
            if (!item) continue;
            if (entry.isIntersecting) {
              if (once) observer?.unobserve(entry.target);
              play(item);
            } else if (!once && item.revealed) {
              const anim = item.anim;
              if (anim) {
                anim.pause();
                anim.currentTime = 0;
              }
            }
          }
        },
        { threshold: 0, rootMargin: '0px 0px -10% 0px' },
      );
      for (const item of items) observer.observe(item.el);
    }

    this.reveals.push(group);
    return { dispose: group.dispose };
  }

  pin(el: HTMLElement, options: { distance?: number; className?: string } = {}): { dispose(): void } {
    if (this.disposed || typeof window === 'undefined') return NOOP_DISPOSABLE;
    const parent = el.parentElement;
    if (!parent) return NOOP_DISPOSABLE;
    const record: PinRecord = {
      el,
      parent,
      distance: options.distance ?? PIN_DISTANCE,
      customClass: options.className ?? null,
      addedTrack: !parent.classList.contains('motion-pin-track'),
      addedTarget: !el.classList.contains('motion-pin-target'),
      addedCustom: false,
      prevParentPosition: parent.style.position,
      prevParentMinHeight: parent.style.minHeight,
      prevPosition: el.style.position,
      prevTop: el.style.top,
      prevZIndex: el.style.zIndex,
      disposed: false,
    };
    if (window.getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    parent.classList.add('motion-pin-track');
    el.classList.add('motion-pin-target');
    if (record.customClass) {
      record.addedCustom = !el.classList.contains(record.customClass);
      el.classList.add(record.customClass);
    }
    el.style.position = 'sticky';
    el.style.top = '0';
    el.style.zIndex = '1';
    this.pins.push(record);
    this.sizePin(record);
    return { dispose: () => this.removePin(record) };
  }

  refresh(): void {
    if (this.disposed) return;
    this.progressValue = this.readDocumentProgress();
    if (typeof window !== 'undefined') {
      for (const record of this.pins) this.sizePin(record);
      if (this.motion.reduced) {
        const viewport = Math.max(1, window.innerHeight || 0);
        for (const record of this.targets) {
          if (record.disposed || !record.frames) continue;
          dispatchTimeline(record.frames, this.elementProgress(record.el, viewport, 0, 1));
        }
        return;
      }
    }
    this.dirty = true;
    this.pulse();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.ticker?.dispose();
    this.ticker = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.handleScroll);
      window.removeEventListener('opensci:motionchange', this.handleMotionChange);
    }
    this.observer?.disconnect();
    this.observer = null;
    for (const record of this.targets.slice()) this.removeTarget(record);
    for (const group of this.reveals.slice()) group.dispose();
    for (const record of this.pins.slice()) this.removePin(record);
  }

  private readonly handleScroll = (): void => {
    if (this.disposed) return;
    this.progressValue = this.readDocumentProgress();
    this.dirty = true;
    this.pulse();
  };

  private readonly handleResize = (): void => {
    if (this.disposed) return;
    for (const record of this.pins) this.sizePin(record);
    this.progressValue = this.readDocumentProgress();
    this.dirty = true;
    this.pulse();
  };

  private readonly handleMotionChange = (): void => {
    if (this.disposed) return;
    this.progressValue = this.readDocumentProgress();
    if (this.motion.reduced) {
      this.ticker?.pause();
      for (const record of this.targets) {
        if (record.disposed || record.frames) continue;
        this.restoreTarget(record);
        record.lastP = -1;
      }
      const viewport = typeof window === 'undefined' ? 1 : Math.max(1, window.innerHeight || 0);
      for (const record of this.targets) {
        if (record.disposed || !record.frames) continue;
        dispatchTimeline(record.frames, this.elementProgress(record.el, viewport, 0, 1));
      }
      for (const group of this.reveals.slice()) group.finish();
      return;
    }
    this.dirty = true;
    this.pulse();
  };

  private readonly frame = (): void => {
    if (this.disposed) return;
    if (!this.dirty || this.motion.reduced) {
      this.ticker?.pause();
      return;
    }
    this.dirty = false;
    this.progressValue = this.readDocumentProgress();
    const viewport = Math.max(1, window.innerHeight || 0);
    const records: TargetRecord[] = [];
    const values: number[] = [];
    for (const record of this.targets) {
      if (record.disposed || !record.el.isConnected) continue;
      const p = this.measure(record, viewport);
      if (p === null) continue;
      record.lastP = p;
      records.push(record);
      values.push(p);
    }
    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      const p = values[index];
      if (record.frames) dispatchTimeline(record.frames, p);
      else this.applyTransform(record, p);
      record.options.onProgress?.(p);
    }
  };

  private pulse(): void {
    if (this.disposed || this.motion.reduced) return;
    this.ensureTicker()?.play();
  }

  private ensureTicker(): MotionTicker | null {
    if (this.disposed || this.motion.reduced) return null;
    if (!this.ticker) {
      this.ticker = this.motion.add(this.tickerId, this.frame, { layer: 'ambient', paused: true });
    }
    return this.ticker;
  }

  private readDocumentProgress(): number {
    if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return clamp(window.scrollY / scrollable, 0, 1);
  }

  private elementProgress(el: HTMLElement, viewport: number, start: number, end: number): number {
    return remap(rawProgress(el.getBoundingClientRect(), viewport), start, end);
  }

  private measure(record: TargetRecord, viewport: number): number | null {
    const el = record.el;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    const margin = viewport * NEAR_VIEWPORT;
    if (rect.bottom < -margin || rect.top > viewport + margin) return null;
    // getBoundingClientRect includes our own centered transform; recover the layout box.
    const height = el.offsetHeight || rect.height;
    const top = rect.top + (rect.height - height) / 2 - (this.appliedTy.get(el) ?? 0);
    const raw = clamp((viewport - top) / Math.max(1, viewport + height), 0, 1);
    const p = remap(raw, record.options.start ?? 0, record.options.end ?? 1);
    if (Math.abs(p - record.lastP) < 1e-4) return null;
    return p;
  }

  private applyTransform(record: TargetRecord, p: number): void {
    const { el, options } = record;
    const translate = options.translateY;
    const scale = options.scale;
    const opacity = options.opacity;
    const parallax = options.parallax ?? 0;
    const rotate = options.rotate ?? 0;
    let ty = 0;
    if (translate !== undefined || parallax !== 0 || scale !== undefined || rotate !== 0) {
      if (translate !== undefined) ty = mix(translate[0], translate[1], p);
      else if (parallax !== 0) ty = (0.5 - p) * parallax;
      const parts = [`translate3d(0px, ${round(ty, 2)}px, 0)`];
      if (scale !== undefined) parts.push(`scale(${round(mix(scale[0], scale[1], p), 4)})`);
      if (rotate !== 0) parts.push(`rotate(${round(rotate * p, 3)}deg)`);
      el.style.transform = parts.join(' ');
      record.wroteTransform = true;
    }
    this.appliedTy.set(el, ty);
    if (opacity !== undefined) {
      el.style.opacity = String(round(mix(opacity[0], opacity[1], p), 4));
      record.wroteOpacity = true;
    }
  }

  private restoreTarget(record: TargetRecord): void {
    if (record.wroteTransform) {
      record.el.style.transform = record.prevTransform;
      record.wroteTransform = false;
      this.appliedTy.delete(record.el);
    }
    if (record.wroteOpacity) {
      record.el.style.opacity = record.prevOpacity;
      record.wroteOpacity = false;
    }
  }

  private removeTarget(record: TargetRecord): void {
    if (record.disposed) return;
    record.disposed = true;
    this.restoreTarget(record);
    const index = this.targets.indexOf(record);
    if (index >= 0) this.targets.splice(index, 1);
  }

  private sizePin(record: PinRecord): void {
    if (record.disposed) return;
    record.parent.style.minHeight = `${record.el.offsetHeight + record.distance}px`;
  }

  private removePin(record: PinRecord): void {
    if (record.disposed) return;
    record.disposed = true;
    record.parent.style.position = record.prevParentPosition;
    record.parent.style.minHeight = record.prevParentMinHeight;
    record.el.style.position = record.prevPosition;
    record.el.style.top = record.prevTop;
    record.el.style.zIndex = record.prevZIndex;
    if (record.addedTrack) record.parent.classList.remove('motion-pin-track');
    if (record.addedTarget) record.el.classList.remove('motion-pin-target');
    if (record.addedCustom && record.customClass) record.el.classList.remove(record.customClass);
    const index = this.pins.indexOf(record);
    if (index >= 0) this.pins.splice(index, 1);
  }
}

export function createScrollMotion(
  motion: MotionRuntime,
  options: { root?: HTMLElement | null } = {},
): ScrollController {
  return new ScrollMotionController(motion, options);
}
