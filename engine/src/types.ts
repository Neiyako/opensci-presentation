export type TransitionName =
  | 'none'
  | 'fade'
  | 'crossfade'
  | 'push-left'
  | 'push-up'
  | 'mask'
  | 'zoom'
  | 'blur'
  | 'spatial'
  | 'depth'
  | 'curtain'
  | 'dissolve'
  | 'lines'
  | 'wipe';

import type { MotionRuntime, QualityTier } from './motion/types';
import type { AmbientMode } from './motion/background';

export type Quality = QualityTier;

export interface SlideLifecycle {
  enter?(): void | Promise<void>;
  leave?(): void | Promise<void>;
  resize?(size: { width: number; height: number }): void;
  /** Called after a step is revealed or rewound; `step` is 0-based progress. */
  step?(step: number, direction: 'forward' | 'back'): void | Promise<void>;
  dispose?(): void;
}

export interface DeckSlideContext {
  root: HTMLElement;
  deck: DeckApi;
  signal: AbortSignal;
  reducedMotion: boolean;
  quality: Quality;
  /** Shared clock, pointer, quality tier and pause controller. */
  motion: MotionRuntime;
  slide: SlideMeta;
}

export type SlideFactory = (
  ctx: DeckSlideContext,
) => void | SlideLifecycle | Promise<void | SlideLifecycle>;

export interface SlideAmbient {
  mode: AmbientMode;
  opacity?: number;
  speed?: number;
  density?: number;
  palette?: string[];
}

export interface SlideMeta {
  id: string;
  title: string;
  chapter?: string;
  notes?: string;
  transition?: TransitionName;
  /** Short label shown in the overview, e.g. "数据图版". */
  kind?: string;
  /** Continuous ambient background for this slide (skipped on lite tier). */
  ambient?: SlideAmbient;
  /**
   * Declared animation steps. Normally auto-detected from `[data-step]`
   * attributes; declare here when a slide needs step events (e.g. a 3D camera
   * move) without hiding DOM content.
   */
  steps?: number;
  /**
   * Reveal the first fragment together with the slide transition (default
   * true). Set false when step 1 must be a deliberate surprise.
   */
  autoStep?: boolean;
  factory: SlideFactory;
}

export interface DeckOptions {
  id: string;
  title: string;
  subtitle?: string;
  theme: 'scientific' | 'robotics' | 'product' | string;
  slides: SlideMeta[];
  /** Persistent badge, e.g. "DEMO DATA / 合成数据". */
  badge?: string;
  start?: string;
}

export interface DeckApi {
  readonly options: DeckOptions;
  readonly index: number;
  readonly total: number;
  readonly current: SlideMeta | null;
  readonly canvas: HTMLElement;
  readonly reducedMotion: boolean;
  readonly quality: Quality;
  readonly motion: MotionRuntime;
  readonly motionEnabled: boolean;
  /** Global motion switch, persisted across sessions. */
  setMotion(enabled?: boolean): void;
  readonly signal: AbortSignal;
  /** Current animation step (0 = base content, before the first fragment). */
  readonly step: number;
  /** Total animation steps on the current slide. */
  readonly steps: number;
  readonly black: boolean;
  go(index: number, opts?: { user?: boolean }): Promise<void>;
  next(): Promise<void>;
  prev(): Promise<void>;
  /** Advance one fragment, or change slide when the slide is complete. */
  advance(opts?: { user?: boolean }): Promise<void>;
  /** Rewind one fragment, or change slide when at step 0. */
  retreat(opts?: { user?: boolean }): Promise<void>;
  /** Finish the active page transition immediately. */
  skipTransition(): void;
  nextStep(): Promise<boolean>;
  prevStep(): Promise<boolean>;
  finishSteps(): void;
  jumpStep(step: number): Promise<void>;
  toggleBlack(force?: boolean): void;
  goTo(id: string): Promise<void>;
  toggleNotes(force?: boolean): void;
  toggleOverview(force?: boolean): void;
  showToast(message: string): void;
  closeOverlays(): void;
}

export interface TimerState {
  running: boolean;
  elapsed: number;
  started: boolean;
}

export interface PresenterState {
  type: 'state';
  deck: string;
  title: string;
  index: number;
  total: number;
  slideTitle: string;
  chapter: string;
  notes: string;
  nextTitle: string;
  nextNotes: string;
  elapsed: number;
  running: boolean;
  timerStarted: boolean;
  step: number;
  steps: number;
  black: boolean;
  clock: string;
}

export type PresenterCommand =
  | { type: 'cmd'; cmd: 'next' | 'prev' | 'first' | 'last' }
  | { type: 'cmd'; cmd: 'advance' | 'retreat' | 'black' | 'toggle-notes' }
  | { type: 'cmd'; cmd: 'jump-step'; step: number }
  | { type: 'cmd'; cmd: 'timer:start' | 'timer:pause' | 'timer:reset' }
  | { type: 'hello' };
