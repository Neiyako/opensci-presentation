export type TransitionName =
  | 'none'
  | 'fade'
  | 'push-left'
  | 'push-up'
  | 'mask'
  | 'zoom'
  | 'blur'
  | 'spatial';

export type Quality = 'high' | 'low';

export interface SlideLifecycle {
  enter?(): void | Promise<void>;
  leave?(): void | Promise<void>;
  resize?(size: { width: number; height: number }): void;
  dispose?(): void;
}

export interface DeckSlideContext {
  root: HTMLElement;
  deck: DeckApi;
  signal: AbortSignal;
  reducedMotion: boolean;
  quality: Quality;
  slide: SlideMeta;
}

export type SlideFactory = (
  ctx: DeckSlideContext,
) => void | SlideLifecycle | Promise<void | SlideLifecycle>;

export interface SlideMeta {
  id: string;
  title: string;
  chapter?: string;
  notes?: string;
  transition?: TransitionName;
  /** Short label shown in the overview, e.g. "数据图版". */
  kind?: string;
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
  readonly signal: AbortSignal;
  go(index: number, opts?: { user?: boolean }): Promise<void>;
  next(): Promise<void>;
  prev(): Promise<void>;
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
}

export type PresenterCommand =
  | { type: 'cmd'; cmd: 'next' | 'prev' | 'first' | 'last' }
  | { type: 'cmd'; cmd: 'timer:start' | 'timer:pause' | 'timer:reset' }
  | { type: 'hello' };
