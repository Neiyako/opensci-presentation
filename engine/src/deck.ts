import { clamp, formatTime, h, parseHashIndex, qs } from './dom';
import { icon, type IconName } from './icons';
import { prepareReveal, prefersReducedMotion, runReveal } from './motion';
import {
  hideStep,
  prepareSteps,
  revealAllSteps,
  revealStep,
} from './steps';
import { CINEMATIC_OVERLAYS, TRANSITIONS } from './transitions';
import { playCinematicTransition } from './motion/cinematic';
import type { CinematicName, CinematicPlayback } from './motion/cinematic';
import { MotionOrchestrator } from './motion/orchestrator';
import { mountAmbient, type AmbientHandle } from './motion/background';
import { detectQualityTier, persistMotionEnabled, readMotionEnabled } from './motion/quality';
import type {
  DeckApi,
  DeckOptions,
  DeckSlideContext,
  PresenterState,
  Quality,
  SlideLifecycle,
  SlideMeta,
  TimerState,
} from './types';

interface Layer {
  def: SlideMeta;
  layer: HTMLElement;
  root: HTMLElement;
  lifecycle: SlideLifecycle;
  abort: AbortController;
  steps: number;
  autoStep: number;
  ambient: AmbientHandle | null;
}

const KEY = (id: string) => `opensci:${id}:slide`;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function clockNow(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function notesBlocks(notes: string): HTMLElement[] {
  const blocks = notes
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks.map((block) => {
    const lines = block.split('\n').map((line) => line.trim());
    if (lines.every((line) => line.startsWith('- '))) {
      return h(
        'ul',
        { class: 'deck-notes__list' },
        ...lines.map((line) => h('li', null, line.slice(2))),
      );
    }
    return h('p', null, block);
  });
}

export class Deck implements DeckApi {
  readonly options: DeckOptions;
  readonly signal: AbortSignal;
  readonly reducedMotion: boolean;
  readonly quality: Quality;
  readonly motion: MotionOrchestrator;
  readonly canvas: HTMLElement;

  private readonly mount: HTMLElement;
  private readonly lifetime = new AbortController();
  private readonly root: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly layersEl: HTMLElement;
  private readonly printMode: boolean;

  private indexValue = -1;
  private currentLayer: Layer | null = null;
  private navQueue: Promise<void> = Promise.resolve();
  private transitioning = false;
  private transitionPlayback: CinematicPlayback | null = null;
  private transitionAnims: Animation[] = [];
  private pendingNavs: Array<'next' | 'prev'> = [];

  private stepValue = 0;
  private stepTotal = 0;
  private stepQueue: Promise<boolean> = Promise.resolve(true);
  private blackValue = false;
  private readonly thumbs = new Map<number, HTMLElement>();
  private chromeTimer: number | null = null;
  private pointerStart: { x: number; y: number; t: number } | null = null;
  private suppressClickUntil = 0;

  private chapterBtn!: HTMLButtonElement;
  private chapterIndexEl!: HTMLElement;
  private chapterNameEl!: HTMLElement;
  private counterEl!: HTMLElement;
  private timerEl!: HTMLElement;
  private stepEl!: HTMLElement;
  private stepDotsEl!: HTMLElement;
  private stepLabelEl!: HTMLElement;
  private progressBar!: HTMLElement;
  private progressEl!: HTMLElement;
  private notesPanel!: HTMLElement;
  private notesContent!: HTMLElement;
  private notesBtn!: HTMLButtonElement;
  private notesTimerEl!: HTMLElement;
  private timerToggleBtn!: HTMLButtonElement;
  private overviewEl!: HTMLElement;
  private overviewGrid!: HTMLElement;
  private overviewBtn!: HTMLButtonElement;
  private menuEl!: HTMLElement;
  private helpEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private fullscreenBtn!: HTMLButtonElement;
  private blackBtn!: HTMLButtonElement;
  private blackEl!: HTMLElement;
  private mobileHint!: HTMLElement;
  private motionBtn!: HTMLButtonElement;

  private timer: TimerState = { running: false, elapsed: 0, started: false };
  private timerT0 = 0;
  private timerTick: number | null = null;
  private toastTimer: number | null = null;
  private channel: BroadcastChannel | null = null;
  private presenterWin: Window | null = null;
  private broadcastTimer: number | null = null;

  private lastWheel = 0;
  private touchStart: { x: number; y: number; t: number } | null = null;
  private scaleObserver: ResizeObserver | null = null;

  constructor(options: DeckOptions, mountEl: HTMLElement) {
    this.options = options;
    this.mount = mountEl;
    this.reducedMotion = prefersReducedMotion();
    this.quality = detectQualityTier(this.reducedMotion);
    this.motion = new MotionOrchestrator({
      tier: this.quality,
      reduced: this.reducedMotion,
      enabled: readMotionEnabled(),
    });
    this.signal = this.lifetime.signal;
    this.printMode = new URLSearchParams(location.search).has('print');

    this.root = h('div', {
      class: 'deck',
      dataset: {
        deckId: options.id,
        deckTheme: options.theme,
        animating: 'true',
        ready: 'false',
        motion: this.motion.enabled ? 'on' : 'off',
      },
    });
    this.stage = h('main', {
      class: 'deck-stage',
      id: 'deck-main',
      tabindex: '-1',
      'aria-label': `${options.title} 演示`,
    });
    this.canvas = h('div', { class: 'deck-canvas', id: 'deck-canvas' });
    this.layersEl = h('div', { class: 'deck-layers' });
    this.canvas.append(this.layersEl);
    this.stage.append(this.canvas);
    this.root.append(
      h('a', { class: 'deck-skip', href: '#deck-main' }, '跳到演示正文'),
      this.stage,
    );

    this.mount.replaceChildren(this.root);

    if (!this.printMode) {
      this.buildChrome();
      this.bindEvents();
      this.broadcastTimer = window.setInterval(() => {
        this.updateTimer();
        if (this.channel) this.broadcastState();
      }, 1000);
      this.lifetime.signal.addEventListener('abort', () => {
        if (this.broadcastTimer !== null) window.clearInterval(this.broadcastTimer);
        if (this.timerTick !== null) window.clearInterval(this.timerTick);
      });
    }
  }

  get index(): number {
    return this.indexValue;
  }

  get total(): number {
    return this.options.slides.length;
  }

  get current(): SlideMeta | null {
    return this.options.slides[this.indexValue] ?? null;
  }

  get step(): number {
    return this.stepValue;
  }

  get steps(): number {
    return this.stepTotal;
  }

  get black(): boolean {
    return this.blackValue;
  }

  async start(): Promise<void> {
    if (this.printMode) {
      await this.mountPrint();
      return;
    }

    this.buildOverviewCards();
    this.buildMenu();
    this.applyScale();

    this.scaleObserver = new ResizeObserver(() => this.applyScale());
    this.scaleObserver.observe(this.stage);
    this.lifetime.signal.addEventListener('abort', () => this.scaleObserver?.disconnect());

    const initial = this.resolveInitialIndex();
    await this.switchTo(initial, { initial: true });

    await document.fonts.ready.catch(() => undefined);
    this.applyScale();

    this.root.dataset.ready = 'true';
    document.documentElement.dataset.opensciReady = 'true';
    (window as Window & { __OPENSCI_DECK__?: Deck }).__OPENSCI_DECK__ = this;
    this.maybeShowMobileHint();
  }

  get motionEnabled(): boolean {
    return this.motion.enabled;
  }

  /** Global motion switch, persisted across sessions. */
  setMotion(enabled?: boolean): void {
    const next = enabled ?? !this.motion.enabled;
    this.motion.setEnabled(next);
    persistMotionEnabled(next);
    this.root.dataset.motion = next ? 'on' : 'off';
    this.syncMotionButton();
    this.showToast(next ? '动态效果已开启' : '动态效果已关闭');
  }

  private syncMotionButton(): void {
    if (!this.motionBtn) return;
    const on = this.motion.enabled;
    this.motionBtn.textContent = on ? '动态 ON' : '动态 OFF';
    this.motionBtn.setAttribute('aria-pressed', String(on));
  }

  /** Finish the active page transition immediately. */
  skipTransition(): void {
    this.transitionPlayback?.skip();
    this.transitionPlayback = null;
    for (const anim of this.transitionAnims.splice(0)) {
      try {
        anim.finish();
      } catch {
        anim.cancel();
      }
    }
  }

  go(index: number, opts: { user?: boolean } = {}): Promise<void> {
    return this.enqueue(() => this.switchTo(clamp(index, 0, this.total - 1), opts));
  }

  next(): Promise<void> {
    return this.enqueue(async () => {
      if (this.indexValue < this.total - 1) {
        await this.switchTo(this.indexValue + 1, { user: true });
      }
    });
  }

  prev(): Promise<void> {
    return this.enqueue(async () => {
      if (this.indexValue > 0) {
        await this.switchTo(this.indexValue - 1, { user: true });
      }
    });
  }

  async advance(opts: { user?: boolean } = {}): Promise<void> {
    if (this.transitioning) {
      this.skipTransition();
      this.pendingNavs.push('next');
      return;
    }
    if (this.stepValue < this.stepTotal) {
      // A repeated press completes the in-flight step instead of queueing
      // behind its full animation; otherwise five quick presses only reveal
      // one build step each and the deck feels stuck.
      this.finishStepAnims();
      const moved = await this.nextStep();
      if (moved) {
        if (opts.user) this.startTimer();
        return;
      }
      // The queued step was already consumed by a faster repeated press;
      // fall through so the extra press changes the slide instead of vanishing.
    }
    await this.next();
  }

  async retreat(opts: { user?: boolean } = {}): Promise<void> {
    if (this.transitioning) {
      this.skipTransition();
      this.pendingNavs.push('prev');
      return;
    }
    if (this.stepValue > 0) {
      if (this.stepValue > (this.currentLayer?.autoStep ?? 0)) this.finishStepAnims();
      const moved = await this.prevStep();
      if (moved) {
        if (opts.user) this.startTimer();
        return;
      }
      // At the base step there is nothing left to hide; the press should
      // leave the slide instead of being swallowed.
    }
    await this.prev();
  }

  private finishStepAnims(): void {
    const layer = this.currentLayer;
    if (!layer) return;
    for (const anim of layer.root.getAnimations({ subtree: true })) {
      try {
        anim.finish();
      } catch {
        // Infinite CSS animations cannot finish; leave them running.
      }
    }
  }

  nextStep(): Promise<boolean> {
    if (!this.currentLayer || this.stepValue >= this.stepTotal) {
      return Promise.resolve(false);
    }
    const layer = this.currentLayer;
    const run = (): Promise<boolean> => this.revealNextStep(layer);
    this.stepQueue = this.stepQueue.then(run, run);
    return this.stepQueue;
  }

  prevStep(): Promise<boolean> {
    if (!this.currentLayer || this.stepValue <= this.currentLayer.autoStep) {
      return Promise.resolve(false);
    }
    const layer = this.currentLayer;
    const run = (): Promise<boolean> => this.hideCurrentStep(layer);
    this.stepQueue = this.stepQueue.then(run, run);
    return this.stepQueue;
  }

  private async revealNextStep(layer: Layer): Promise<boolean> {
    if (this.currentLayer !== layer) return false;
    let target = this.stepValue + 1;
    let revealed = 0;
    while (target <= this.stepTotal && revealed === 0) {
      revealed = await revealStep(layer.root, target, { reduced: this.reducedMotion });
      // Navigation may have replaced the slide while the step animation ran;
      // the new slide owns stepValue now.
      if (this.currentLayer !== layer) return false;
      this.stepValue = target;
      if (revealed > 0) {
        try {
          await layer.lifecycle.step?.(target, 'forward');
        } catch (error) {
          console.error(`[opensci] slide "${layer.def.id}" step hook failed`, error);
        }
        if (this.currentLayer !== layer) return false;
      }
      target += 1;
    }
    this.updateStepChrome();
    this.broadcastState();
    return revealed > 0;
  }

  private async hideCurrentStep(layer: Layer): Promise<boolean> {
    if (this.currentLayer !== layer) return false;
    const target = this.stepValue;
    hideStep(layer.root, target);
    this.stepValue = Math.max(0, target - 1);
    try {
      await layer.lifecycle.step?.(this.stepValue, 'back');
    } catch (error) {
      console.error(`[opensci] slide "${layer.def.id}" step hook failed`, error);
    }
    if (this.currentLayer !== layer) return false;
    this.updateStepChrome();
    this.broadcastState();
    return true;
  }

  finishSteps(): void {
    if (!this.currentLayer || this.stepValue >= this.stepTotal) return;
    revealAllSteps(this.currentLayer.root);
    this.stepValue = this.stepTotal;
    this.updateStepChrome();
    void this.currentLayer.lifecycle.step?.(this.stepValue, 'forward');
    this.broadcastState();
  }

  async jumpStep(step: number): Promise<void> {
    const layer = this.currentLayer;
    if (!layer) return;
    const target = clamp(
      Math.floor(step),
      layer.autoStep,
      this.stepTotal,
    );
    if (target === this.stepValue) return;
    const run = async (): Promise<boolean> => {
      while (this.stepValue < target) {
        if (this.currentLayer !== layer) return false;
        await this.revealNextStep(layer);
      }
      while (this.stepValue > target) {
        if (this.currentLayer !== layer) return false;
        await this.hideCurrentStep(layer);
      }
      return true;
    };
    this.stepQueue = this.stepQueue.then(run, run);
    await this.stepQueue;
  }

  toggleBlack(force?: boolean): void {
    const active = force ?? !this.blackValue;
    this.blackValue = active;
    this.blackEl.classList.toggle('is-active', active);
    this.blackEl.hidden = !active;
    this.blackEl.setAttribute('aria-hidden', String(!active));
    this.blackBtn?.setAttribute('aria-pressed', String(active));
    if (active) this.closeOverlays();
    this.broadcastState();
  }

  goTo(id: string): Promise<void> {
    const index = this.options.slides.findIndex((slide) => slide.id === id);
    return index < 0 ? Promise.resolve() : this.go(index, { user: true });
  }

  toggleNotes(force?: boolean): void {
    const open = force ?? this.notesPanel.hidden;
    this.notesPanel.hidden = !open;
    this.notesBtn.setAttribute('aria-pressed', String(open));
    if (open) {
      this.renderNotes();
      this.overviewEl.hidden = true;
      this.overviewBtn.setAttribute('aria-pressed', 'false');
      this.bumpChrome();
    }
  }

  toggleOverview(force?: boolean): void {
    const open = force ?? this.overviewEl.hidden;
    this.overviewEl.hidden = !open;
    this.overviewBtn.setAttribute('aria-pressed', String(open));
    if (open) {
      this.notesPanel.hidden = true;
      this.notesBtn.setAttribute('aria-pressed', 'false');
      if (this.currentLayer) this.captureThumb(this.currentLayer);
      this.refreshThumbs();
      this.highlightOverview();
      this.bumpChrome();
    }
  }

  showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.hidden = false;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.hidden = true;
    }, 2600);
  }

  closeOverlays(): void {
    this.overviewEl.hidden = true;
    this.overviewBtn.setAttribute('aria-pressed', 'false');
    this.menuEl.hidden = true;
    this.chapterBtn.setAttribute('aria-expanded', 'false');
    this.helpEl.hidden = true;
    this.notesPanel.hidden = true;
    this.notesBtn.setAttribute('aria-pressed', 'false');
    this.bumpChrome();
  }

  dispose(): void {
    this.lifetime.abort();
    this.motion.dispose();
    this.scaleObserver?.disconnect();
    if (this.chromeTimer !== null) window.clearTimeout(this.chromeTimer);
    if (this.currentLayer) {
      void this.destroyLayer(this.currentLayer);
      this.currentLayer = null;
    }
    this.channel?.close();
    this.presenterWin?.close();
    this.root.remove();
  }

  // ---------------------------------------------------------------------------
  // Chrome
  // ---------------------------------------------------------------------------

  private buildChrome(): void {
    this.chapterIndexEl = h('span', { class: 'deck-chapter__index' }, '—');
    this.chapterNameEl = h('span', { class: 'deck-chapter__name' }, this.options.title);
    this.chapterBtn = h(
      'button',
      {
        class: 'deck-chapter',
        type: 'button',
        'aria-haspopup': 'true',
        'aria-expanded': 'false',
        onclick: () => this.toggleMenu(),
      },
      this.chapterIndexEl,
      this.chapterNameEl,
      icon('chevron', 14),
    );

    const wordmark = h(
      'div',
      { class: 'deck-wordmark' },
      h('span', { class: 'deck-wordmark__label' }, 'OPENSCI'),
      h('span', { class: 'deck-wordmark__title' }, this.options.subtitle || this.options.title),
    );

    const top = h('header', { class: 'deck-top' }, this.chapterBtn, wordmark);

    this.counterEl = h('span', { class: 'deck-counter', 'aria-live': 'polite' }, `01 / ${pad(this.total)}`);
    this.timerEl = h('span', { class: 'deck-timer', title: '演讲计时' }, '00:00');
    this.stepDotsEl = h('span', { class: 'deck-stepdots' });
    this.stepLabelEl = h('span', { class: 'deck-stepcount' });
    this.stepEl = h(
      'span',
      { class: 'deck-steps', hidden: true, 'aria-label': '动画步骤' },
      this.stepLabelEl,
      this.stepDotsEl,
    );
    const badge = this.options.badge
      ? h('span', { class: 'deck-badge' }, this.options.badge)
      : null;
    const meta = h('div', { class: 'deck-meta' }, this.counterEl, this.stepEl, this.timerEl, badge);

    this.notesBtn = this.actionButton('notes', '演讲者备注 (N)', () => this.toggleNotes());
    this.overviewBtn = this.actionButton('grid', '页面总览 (G)', () => this.toggleOverview());
    this.fullscreenBtn = this.actionButton('fullscreen', '全屏 (F)', () => this.toggleFullscreen());
    this.blackBtn = this.actionButton('black', '黑屏 (B)', () => this.toggleBlack());
    this.blackBtn.setAttribute('aria-pressed', 'false');
    const actions = h(
      'div',
      { class: 'deck-actions' },
      this.actionButton('prev', '上一页 (←)', () => void this.retreat({ user: true })),
      this.actionButton('next', '下一页 (→)', () => void this.advance({ user: true })),
      this.overviewBtn,
      this.notesBtn,
      this.actionButton('presenter', '演讲者窗口 (P)', () => this.openPresenter()),
      this.blackBtn,
      this.fullscreenBtn,
      this.actionButton('help', '快捷键 (?)', () => this.toggleHelp()),
    );

    this.progressBar = h('span', { class: 'deck-progress__bar' });
    this.progressEl = h(
      'div',
      {
        class: 'deck-progress',
        role: 'progressbar',
        'aria-label': '演示进度',
        'aria-valuemin': '1',
        'aria-valuemax': String(this.total),
        'aria-valuenow': '1',
      },
      this.progressBar,
    );

    const bottom = h(
      'footer',
      { class: 'deck-bottom' },
      this.progressEl,
      h('div', { class: 'deck-bottom__row' }, meta, actions),
    );

    this.notesTimerEl = h('span', { class: 'deck-notes__time' }, '00:00');
    this.timerToggleBtn = h(
      'button',
      {
        class: 'deck-mini-btn',
        type: 'button',
        'aria-label': '开始计时',
        onclick: () => this.toggleTimer(),
      },
      icon('play', 14),
    );
    const timerResetBtn = h(
      'button',
      {
        class: 'deck-mini-btn',
        type: 'button',
        'aria-label': '重置计时',
        onclick: () => this.resetTimer(),
      },
      icon('reset', 14),
    );

    this.notesContent = h('div', { class: 'deck-notes__body' });
    this.notesPanel = h(
      'aside',
      { class: 'deck-notes', hidden: true, 'aria-label': '演讲者备注' },
      h(
        'div',
        { class: 'deck-notes__head' },
        h('span', { class: 'kicker' }, 'SPEAKER NOTES / 演讲者备注'),
        h(
          'button',
          {
            class: 'deck-mini-btn',
            type: 'button',
            'aria-label': '关闭备注',
            onclick: () => this.toggleNotes(false),
          },
          icon('close', 15),
        ),
      ),
      this.notesContent,
      h(
        'div',
        { class: 'deck-notes__foot' },
        h('span', { class: 'kicker' }, 'TIMER'),
        this.notesTimerEl,
        this.timerToggleBtn,
        timerResetBtn,
      ),
    );

    this.overviewGrid = h('div', { class: 'deck-overview__grid' });
    this.overviewEl = h(
      'div',
      {
        class: 'deck-overview',
        hidden: true,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': '页面总览',
        onclick: (event: Event) => {
          if (event.target === this.overviewEl) this.toggleOverview(false);
        },
      },
      h(
        'div',
        { class: 'deck-overview__head' },
        h(
          'div',
          null,
          h('span', { class: 'kicker' }, 'OVERVIEW / 总览'),
          h('h2', { class: 'deck-overview__title' }, this.options.title),
        ),
        h(
          'button',
          {
            class: 'deck-mini-btn',
            type: 'button',
            'aria-label': '关闭总览',
            onclick: () => this.toggleOverview(false),
          },
          icon('close', 16),
        ),
      ),
      this.overviewGrid,
    );

    this.menuEl = h('nav', {
      class: 'deck-menu',
      hidden: true,
      'aria-label': '章节导航',
    });

    this.helpEl = h(
      'div',
      {
        class: 'deck-help',
        hidden: true,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': '键盘快捷键',
        onclick: (event: Event) => {
          if (event.target === this.helpEl) this.toggleHelp(false);
        },
      },
      h(
        'div',
        { class: 'deck-help__panel' },
        h(
          'div',
          { class: 'deck-help__head' },
          h('span', { class: 'kicker' }, 'KEYBOARD / 快捷键'),
          h(
            'button',
            {
              class: 'deck-mini-btn',
              type: 'button',
              'aria-label': '关闭帮助',
              onclick: () => this.toggleHelp(false),
            },
            icon('close', 16),
          ),
        ),
        this.shortcutTable(),
        h(
          'p',
          { class: 'deck-help__hint' },
          '演讲者窗口会同步当前页、下一页与备注；点击备注面板中的计时按钮可控制演讲计时。',
        ),
      ),
    );

    this.toastEl = h('div', {
      class: 'deck-toast',
      role: 'status',
      'aria-live': 'polite',
      hidden: true,
    });

    this.blackEl = h('div', {
      class: 'deck-black',
      hidden: true,
      'aria-hidden': 'true',
      onclick: () => this.toggleBlack(false),
    });

    this.mobileHint = h(
      'div',
      { class: 'deck-mobile-hint', hidden: true },
      h('span', null, '横屏观看可获得完整 16:9 演示体验'),
      h(
        'button',
        {
          class: 'deck-mini-btn',
          type: 'button',
          'aria-label': '关闭提示',
          onclick: () => {
            this.mobileHint.hidden = true;
            try {
              sessionStorage.setItem('opensci:hint:dismissed', '1');
            } catch {
              /* ignore */
            }
          },
        },
        icon('close', 14),
      ),
    );

    this.root.append(
      top,
      bottom,
      this.notesPanel,
      this.overviewEl,
      this.menuEl,
      this.helpEl,
      this.blackEl,
      this.mobileHint,
      this.toastEl,
    );
  }

  private actionButton(name: IconName, label: string, onClick: () => void): HTMLButtonElement {
    return h(
      'button',
      {
        class: 'deck-btn',
        type: 'button',
        'aria-label': label,
        title: label,
        onclick: onClick,
      },
      icon(name, 17),
    );
  }

  private shortcutTable(): HTMLElement {
    const rows: Array<[string, string]> = [
      ['→ / Space / PageDown', '下一步：先播完分步，再翻页'],
      ['← / Backspace / PageUp', '上一步：先回退分步，再翻页'],
      ['Shift + → / ←', '跳过动画直接翻页'],
      ['Home / End', '第一页 / 最后一页'],
      ['G', '页面总览'],
      ['N', '演讲者备注'],
      ['P', '演讲者窗口'],
      ['F', '全屏演示'],
      ['B', '黑屏'],
      ['T', '开始 / 暂停计时'],
      ['M', '动态效果开关'],
      ['?', '快捷键帮助'],
      ['Esc', '关闭黑屏或浮层'],
    ];
    return h(
      'dl',
      { class: 'deck-help__grid' },
      ...rows.flatMap(([keys, action]) => [
        h('dt', null, h('kbd', null, keys)),
        h('dd', null, action),
      ]),
    );
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  private enqueue(task: () => Promise<void>): Promise<void> {
    this.navQueue = this.navQueue
      .then(task)
      .catch((error: unknown) => {
        console.error('[opensci] navigation failed', error);
        this.showToast('页面切换失败，请查看控制台');
      });
    return this.navQueue;
  }

  private async switchTo(
    target: number,
    opts: { initial?: boolean; user?: boolean } = {},
  ): Promise<void> {
    if (target === this.indexValue && this.currentLayer) return;
    if (this.transitioning) return;

    const def = this.options.slides[target];
    if (!def) return;

    this.transitioning = true;
    this.motion.acquirePause('navigation');
    this.canvas.dataset.animating = 'true';

    try {
      const nextLayer = await this.mountLayer(def);
      const prevLayer = this.currentLayer;

      nextLayer.layer.classList.add('is-current');
      nextLayer.layer.style.zIndex = '2';
      if (prevLayer) {
        prevLayer.layer.classList.remove('is-current');
        prevLayer.layer.style.zIndex = '1';
      }

      this.indexValue = target;
      this.currentLayer = nextLayer;
      this.stepValue = nextLayer.autoStep;
      this.stepTotal = nextLayer.steps;
      this.writeState();
      this.updateChrome();

      const transition = def.transition ?? 'fade';
      const useMotion =
        !opts.initial && !this.reducedMotion && transition !== 'none' && Boolean(prevLayer);

      // Entrance choreography and reveal run alongside the page transition;
      // waiting for them serially doubles perceived navigation latency.
      const enterPromise = this.runEnter(nextLayer);
      const revealPromise = runReveal(nextLayer.root, {
        reduced: this.reducedMotion,
        baseDelay: opts.initial ? 120 : 80,
      });

      if (useMotion && prevLayer) {
        const spec = TRANSITIONS[transition as Exclude<typeof transition, 'none'>];
        const enterAnim = nextLayer.layer.animate(spec.enter, {
          duration: spec.duration,
          easing: spec.easing,
          fill: 'both',
        });
        const leaveAnim = prevLayer.layer.animate(spec.leave, {
          duration: spec.duration,
          easing: spec.easing,
          fill: 'both',
        });
        this.transitionAnims = [enterAnim, leaveAnim];

        let playback: CinematicPlayback | null = null;
        if (CINEMATIC_OVERLAYS.has(transition) && this.motion.enabled) {
          playback = playCinematicTransition({
            host: this.canvas,
            name: transition as CinematicName,
            motion: this.motion,
            duration: spec.duration,
          });
          this.transitionPlayback = playback;
        }

        await Promise.allSettled([
          enterAnim.finished,
          leaveAnim.finished,
          playback?.done ?? Promise.resolve(),
        ]);
        this.transitionAnims = [];
        this.transitionPlayback = null;
        enterAnim.cancel();
        leaveAnim.cancel();
        playback?.dispose();
      }

      if (prevLayer) {
        this.captureThumb(prevLayer);
        await this.destroyLayer(prevLayer);
      }

      await enterPromise;
      if (nextLayer.autoStep > 0) {
        try {
          await nextLayer.lifecycle.step?.(nextLayer.autoStep, 'forward');
        } catch (error) {
          console.error(`[opensci] slide "${nextLayer.def.id}" step hook failed`, error);
        }
      }
      await revealPromise;
      if (opts.user) this.startTimer();

      this.canvas.dataset.slide = def.id;
      this.canvas.dataset.slideIndex = String(target + 1);
      this.canvas.dataset.slideTotal = String(this.total);
      this.stage.focus({ preventScroll: true });
      this.broadcastState();
    } finally {
      this.transitioning = false;
      this.motion.releasePause('navigation');
      this.canvas.dataset.animating = 'false';
      if (this.pendingNavs.length) {
        const queued = this.pendingNavs.splice(0);
        queueMicrotask(() => {
          for (const action of queued) {
            if (action === 'next') void this.next();
            else void this.prev();
          }
        });
      }
    }
  }

  private async mountLayer(def: SlideMeta): Promise<Layer> {
    const layer = h('div', { class: 'deck-layer', dataset: { slide: def.id } });
    const root = h('section', {
      class: 'slide',
      id: `slide-${def.id}`,
      tabindex: '-1',
      'aria-label': def.title,
      dataset: { slide: def.id },
    });
    layer.append(root);
    // Attach before the factory runs so charts and WebGL can measure layout.
    this.layersEl.append(layer);
    layer.style.visibility = 'hidden';

    const abort = new AbortController();
    const ctx: DeckSlideContext = {
      root,
      deck: this,
      signal: abort.signal,
      reducedMotion: this.reducedMotion,
      quality: this.quality,
      motion: this.motion,
      slide: def,
    };

    let lifecycle: SlideLifecycle = {};
    try {
      const result = await def.factory(ctx);
      if (result && typeof result === 'object') lifecycle = result;
    } catch (error) {
      console.error(`[opensci] slide "${def.id}" failed to render`, error);
      root.replaceChildren(this.errorPanel(error));
    }

    let ambient: AmbientHandle | null = null;
    if (def.ambient && !this.printMode && this.quality !== 'lite' && !this.reducedMotion) {
      const host =
        root.querySelector<HTMLElement>('.rb-slide, .slide-inner, [data-ambient-host]') ?? root;
      try {
        ambient = mountAmbient(host, this.motion, def.ambient);
      } catch (error) {
        console.error(`[opensci] ambient background failed on "${def.id}"`, error);
      }
    }

    prepareReveal(root);
    const model = prepareSteps(root, def.steps ?? 0, def.autoStep !== false);
    const steps = model.count;
    const autoStep = def.autoStep !== false && steps > 0 ? 1 : 0;
    layer.style.visibility = '';
    return { def, layer, root, lifecycle, abort, steps, autoStep, ambient };
  }

  private async runEnter(layer: Layer): Promise<void> {
    try {
      await layer.lifecycle.enter?.();
    } catch (error) {
      console.error(`[opensci] slide "${layer.def.id}" enter hook failed`, error);
    }
  }

  private async destroyLayer(layer: Layer): Promise<void> {
    layer.ambient?.dispose();
    layer.ambient = null;
    try {
      await layer.lifecycle.leave?.();
    } catch (error) {
      console.error(`[opensci] slide "${layer.def.id}" leave hook failed`, error);
    }
    try {
      layer.lifecycle.dispose?.();
    } catch (error) {
      console.error(`[opensci] slide "${layer.def.id}" dispose hook failed`, error);
    }
    layer.abort.abort();
    layer.layer.remove();
  }

  private errorPanel(error: unknown): HTMLElement {
    const message = error instanceof Error ? error.stack || error.message : String(error);
    return h(
      'div',
      { class: 'slide-error', role: 'alert' },
      h('p', { class: 'kicker' }, 'RENDER ERROR'),
      h('h2', null, '这一页未能渲染'),
      h('pre', null, message),
      h('p', null, '请检查控制台并修复数据或组件错误；演示不会用占位内容掩盖失败。'),
    );
  }

  private resolveInitialIndex(): number {
    const fromHash = parseHashIndex(this.options.slides, location.hash);
    if (fromHash >= 0) return fromHash;

    if (this.options.start) {
      const index = this.options.slides.findIndex((slide) => slide.id === this.options.start);
      if (index >= 0) return index;
    }

    try {
      const stored = Number(sessionStorage.getItem(KEY(this.options.id)));
      if (Number.isInteger(stored) && stored >= 0 && stored < this.total) return stored;
    } catch {
      /* ignore */
    }
    return 0;
  }

  private writeState(): void {
    const def = this.current;
    if (!def) return;
    try {
      history.replaceState(null, '', `#${def.id}`);
    } catch {
      /* file:// or sandboxed */
    }
    try {
      sessionStorage.setItem(KEY(this.options.id), String(this.indexValue));
    } catch {
      /* ignore */
    }
  }

  private onHashChange = (): void => {
    if (this.printMode) return;
    const index = parseHashIndex(this.options.slides, location.hash);
    if (index >= 0 && index !== this.indexValue) {
      void this.go(index, { user: true });
    }
  };

  // ---------------------------------------------------------------------------
  // Chrome updates
  // ---------------------------------------------------------------------------

  private chapterList(): string[] {
    const chapters: string[] = [];
    for (const slide of this.options.slides) {
      const name = slide.chapter || '未分组';
      if (!chapters.includes(name)) chapters.push(name);
    }
    return chapters;
  }

  private chapterNumber(def: SlideMeta): string {
    const list = this.chapterList();
    const index = list.indexOf(def.chapter || '未分组');
    return pad(index + 1);
  }

  private updateChrome(): void {
    const def = this.current;
    if (!def) return;

    this.chapterIndexEl.textContent = `CH ${this.chapterNumber(def)}`;
    this.chapterNameEl.textContent = def.chapter || this.options.title;
    this.counterEl.textContent = `${pad(this.indexValue + 1)} / ${pad(this.total)}`;
    this.progressBar.style.width = `${((this.indexValue + 1) / this.total) * 100}%`;
    this.progressEl.setAttribute('aria-valuenow', String(this.indexValue + 1));
    this.root.style.setProperty(
      '--slide-progress',
      String((this.indexValue + 1) / this.total),
    );

    if (!this.notesPanel.hidden) this.renderNotes();
    this.highlightOverview();
    this.highlightMenu();
    this.updateStepChrome();
    this.updateTimer();
    this.broadcastState();
  }

  private updateStepChrome(): void {
    if (!this.stepEl) return;
    const total = this.stepTotal;
    this.stepEl.hidden = total <= 0;
    this.stepLabelEl.textContent = total > 0 ? `STEP ${this.stepValue}/${total}` : '';
    if (total <= 0 || total > 10) {
      this.stepDotsEl.replaceChildren();
      return;
    }
    const dots: HTMLElement[] = [];
    for (let i = 1; i <= total; i += 1) {
      const dot = h('button', {
        class: 'deck-stepdot',
        type: 'button',
        'aria-label': `跳到第 ${i} 步`,
        dataset: { step: String(i) },
        onclick: (event: Event) => {
          event.stopPropagation();
          void this.jumpStep(i);
        },
      });
      dot.classList.toggle('is-done', i <= this.stepValue);
      dot.classList.toggle('is-current', i === this.stepValue);
      if (i === this.stepValue) dot.setAttribute('aria-current', 'step');
      dots.push(dot);
    }
    this.stepDotsEl.replaceChildren(...dots);
  }

  private renderNotes(): void {
    const def = this.current;
    if (!def) return;
    const next = this.options.slides[this.indexValue + 1];
    const blocks = def.notes?.trim()
      ? notesBlocks(def.notes)
      : [
          h(
            'p',
            { class: 'deck-notes__empty' },
            '此页未填写备注。建议写下：本页要证明什么、关键数字的口径、以及进入下一页的转场句。',
          ),
        ];

    this.notesContent.replaceChildren(
      h(
        'div',
        { class: 'deck-notes__eyebrow' },
        h('span', null, def.chapter || this.options.title),
        h('span', null, `${pad(this.indexValue + 1)} / ${pad(this.total)}`),
      ),
      h('h2', { class: 'deck-notes__title' }, def.title),
      ...blocks,
      next
        ? h(
            'div',
            { class: 'deck-notes__next' },
            h('span', { class: 'kicker' }, 'NEXT / 下一页'),
            h('strong', null, next.title),
          )
        : h(
            'div',
            { class: 'deck-notes__next' },
            h('span', { class: 'kicker' }, 'NEXT / 下一页'),
            h('strong', null, '演示结束'),
          ),
    );
    this.notesContent.scrollTop = 0;
  }

  private buildOverviewCards(): void {
    const cards = this.options.slides.map((slide, index) =>
      h(
        'button',
        {
          class: 'deck-card',
          type: 'button',
          dataset: { index: String(index) },
          'aria-label': `第 ${index + 1} 页：${slide.title}`,
          onclick: () => {
            this.toggleOverview(false);
            void this.go(index, { user: true });
          },
        },
        h('span', { class: 'deck-card__thumb', 'aria-hidden': 'true' }),
        h('span', { class: 'deck-card__num' }, pad(index + 1)),
        h('span', { class: 'deck-card__chapter' }, slide.chapter || this.options.title),
        h('strong', { class: 'deck-card__title' }, slide.title),
        slide.kind ? h('span', { class: 'deck-card__kind' }, slide.kind) : h('span'),
        h('span', { class: 'deck-card__rule', 'aria-hidden': 'true' }),
      ),
    );
    this.overviewGrid.replaceChildren(...cards);
    this.refreshThumbs();
  }

  private captureThumb(layer: Layer): void {
    const index = this.options.slides.indexOf(layer.def);
    if (index < 0) return;
    const clone = layer.root.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.removeAttribute('tabindex');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('inert', '');
    for (const node of clone.querySelectorAll('canvas, video, iframe')) node.remove();
    for (const node of clone.querySelectorAll('[id]')) node.removeAttribute('id');
    for (const node of clone.querySelectorAll('button, a, input, select, textarea, [tabindex]')) {
      node.setAttribute('tabindex', '-1');
    }
    const hasScene = Boolean(layer.root.querySelector('canvas'));
    this.thumbs.set(
      index,
      h(
        'span',
        { class: 'deck-thumb__slide', dataset: { scene: hasScene ? 'true' : 'false' } },
        clone,
      ),
    );
  }

  private refreshThumbs(): void {
    const slots = Array.from(
      this.overviewGrid.querySelectorAll<HTMLElement>('.deck-card__thumb'),
    );
    slots.forEach((slot, index) => {
      const thumb = this.thumbs.get(index);
      if (thumb) {
        slot.replaceChildren(thumb);
        return;
      }
      const slide = this.options.slides[index];
      slot.replaceChildren(
        h(
          'span',
          { class: 'deck-thumb__fallback' },
          h('b', null, pad(index + 1)),
          h('i', null, slide?.kind || '未预览'),
        ),
      );
    });
  }

  private highlightOverview(): void {
    const cards = Array.from(
      this.overviewGrid.querySelectorAll<HTMLButtonElement>('.deck-card'),
    );
    for (const card of cards) {
      const isCurrent = Number(card.dataset.index) === this.indexValue;
      card.classList.toggle('is-current', isCurrent);
      if (isCurrent) card.setAttribute('aria-current', 'page');
      else card.removeAttribute('aria-current');
    }
  }

  private buildMenu(): void {
    const groups = new Map<string, Array<{ slide: SlideMeta; index: number }>>();
    this.options.slides.forEach((slide, index) => {
      const chapter = slide.chapter || '未分组';
      const list = groups.get(chapter) ?? [];
      list.push({ slide, index });
      groups.set(chapter, list);
    });

    const children: HTMLElement[] = [
      h(
        'div',
        { class: 'deck-menu__head' },
        h('span', { class: 'kicker' }, 'CHAPTERS / 章节'),
        (this.motionBtn = h(
          'button',
          {
            class: 'deck-mini-btn deck-motion-toggle',
            type: 'button',
            'aria-label': '开启动态效果',
            title: '动态效果开关 (M)',
            onclick: () => this.setMotion(),
          },
          '动态 ON',
        )),
        h(
          'button',
          {
            class: 'deck-mini-btn',
            type: 'button',
            'aria-label': '关闭章节导航',
            onclick: () => this.toggleMenu(false),
          },
          icon('close', 15),
        ),
      ),
    ];

    let chapterNo = 1;
    for (const [chapter, items] of groups) {
      children.push(
        h(
          'div',
          { class: 'deck-menu__group' },
          h(
            'div',
            { class: 'deck-menu__group-head' },
            h('span', { class: 'deck-menu__num' }, pad(chapterNo)),
            h('span', null, chapter),
          ),
          ...items.map(({ slide, index }) =>
            h(
              'button',
              {
                class: 'deck-menu__item',
                type: 'button',
                dataset: { index: String(index) },
                onclick: () => {
                  this.toggleMenu(false);
                  void this.go(index, { user: true });
                },
              },
              h('span', { class: 'deck-menu__index' }, pad(index + 1)),
              h('span', { class: 'deck-menu__title' }, slide.title),
            ),
          ),
        ),
      );
      chapterNo += 1;
    }

    this.menuEl.replaceChildren(...children);
  }

  private highlightMenu(): void {
    const items = Array.from(
      this.menuEl.querySelectorAll<HTMLButtonElement>('.deck-menu__item'),
    );
    for (const item of items) {
      item.classList.toggle('is-current', Number(item.dataset.index) === this.indexValue);
    }
  }

  private toggleMenu(force?: boolean): void {
    const open = force ?? this.menuEl.hidden;
    this.menuEl.hidden = !open;
    this.chapterBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      this.overviewEl.hidden = true;
      this.overviewBtn.setAttribute('aria-pressed', 'false');
      this.highlightMenu();
      this.bumpChrome();
    }
  }

  private toggleHelp(force?: boolean): void {
    const open = force ?? this.helpEl.hidden;
    this.helpEl.hidden = !open;
    if (open) {
      this.overviewEl.hidden = true;
      this.menuEl.hidden = true;
      this.notesPanel.hidden = true;
      this.bumpChrome();
    }
  }

  private toggleFullscreen(): void {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      this.stage.requestFullscreen?.().catch(() => {
        this.showToast('当前浏览器不允许进入全屏');
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Scale & mobile
  // ---------------------------------------------------------------------------

  private applyScale(): void {
    const rect = this.stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(rect.width / 1600, rect.height / 900);
    this.root.style.setProperty('--deck-scale', scale.toFixed(4));
    this.root.classList.toggle('is-portrait', rect.height > rect.width * 1.05);
  }

  private maybeShowMobileHint(): void {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem('opensci:hint:dismissed') === '1';
    } catch {
      /* ignore */
    }
    const portrait = window.matchMedia('(orientation: portrait) and (max-width: 820px)').matches;
    if (portrait && !dismissed) {
      this.mobileHint.hidden = false;
    }
  }

  // ---------------------------------------------------------------------------
  // Timer
  // ---------------------------------------------------------------------------

  private elapsedNow(): number {
    return this.timer.running ? performance.now() - this.timerT0 : this.timer.elapsed;
  }

  private startTimer(): void {
    if (this.timer.running) return;
    this.timer.started = true;
    this.timer.running = true;
    this.timerT0 = performance.now() - this.timer.elapsed;
    this.updateTimer();
    this.refreshTimerButton();
  }

  private pauseTimer(): void {
    if (!this.timer.running) return;
    this.timer.elapsed = performance.now() - this.timerT0;
    this.timer.running = false;
    this.updateTimer();
    this.refreshTimerButton();
  }

  private toggleTimer(): void {
    if (this.timer.running) this.pauseTimer();
    else this.startTimer();
  }

  private resetTimer(): void {
    this.timer = { running: false, elapsed: 0, started: false };
    this.updateTimer();
    this.refreshTimerButton();
  }

  private updateTimer(): void {
    const text = formatTime(this.elapsedNow());
    if (this.timerEl) this.timerEl.textContent = text;
    if (this.notesTimerEl) this.notesTimerEl.textContent = text;
  }

  private refreshTimerButton(): void {
    if (!this.timerToggleBtn) return;
    this.timerToggleBtn.replaceChildren(icon(this.timer.running ? 'pause' : 'play', 14));
    this.timerToggleBtn.setAttribute(
      'aria-label',
      this.timer.running ? '暂停计时' : '开始计时',
    );
  }

  // ---------------------------------------------------------------------------
  // Presenter window
  // ---------------------------------------------------------------------------

  private ensureChannel(): BroadcastChannel | null {
    if (this.channel) return this.channel;
    if (!('BroadcastChannel' in window)) return null;
    this.channel = new BroadcastChannel(`opensci:${this.options.id}`);
    this.channel.addEventListener('message', (event: MessageEvent) => {
      this.onPresenterMessage(event.data);
    });
    return this.channel;
  }

  private onPresenterMessage(data: unknown): void {
    if (!data || typeof data !== 'object') return;
    const message = data as { type?: string; cmd?: string; step?: number };
    if (message.type === 'hello') {
      this.broadcastState();
      return;
    }
    if (message.type !== 'cmd') return;
    switch (message.cmd) {
      case 'next':
      case 'advance':
        void this.advance({ user: true });
        break;
      case 'prev':
      case 'retreat':
        void this.retreat({ user: true });
        break;
      case 'first':
        void this.go(0, { user: true });
        break;
      case 'last':
        void this.go(this.total - 1, { user: true });
        break;
      case 'jump-step':
        if (typeof message.step === 'number') void this.jumpStep(message.step);
        break;
      case 'black':
        this.toggleBlack();
        break;
      case 'toggle-notes':
        this.toggleNotes();
        break;
      case 'timer:start':
        this.startTimer();
        break;
      case 'timer:pause':
        this.pauseTimer();
        break;
      case 'timer:reset':
        this.resetTimer();
        break;
      default:
        break;
    }
  }

  private openPresenter(): void {
    const channel = this.ensureChannel();
    if (!channel) {
      this.showToast('当前浏览器不支持演讲者窗口，已打开备注');
      this.toggleNotes(true);
      return;
    }

    const url = new URL('../../presenter.html', location.href);
    url.searchParams.set('deck', this.options.id);
    url.searchParams.set('title', this.options.title);
    const win = window.open(
      url.toString(),
      `opensci-presenter-${this.options.id}`,
      'popup=yes,width=1180,height=780',
    );

    if (!win) {
      this.showToast('演讲者窗口被浏览器拦截，已打开备注面板');
      this.toggleNotes(true);
      return;
    }

    this.presenterWin = win;
    window.setTimeout(() => {
      this.broadcastState();
      win.focus();
    }, 500);
  }

  private broadcastState(): void {
    const def = this.current;
    if (!def || !this.channel) return;
    const next = this.options.slides[this.indexValue + 1];
    const state: PresenterState = {
      type: 'state',
      deck: this.options.id,
      title: this.options.title,
      index: this.indexValue,
      total: this.total,
      slideTitle: def.title,
      chapter: def.chapter || this.options.title,
      notes: def.notes || '',
      nextTitle: next?.title || '演示结束',
      nextNotes: next?.notes || '',
      elapsed: this.elapsedNow(),
      running: this.timer.running,
      timerStarted: this.timer.started,
      step: this.stepValue,
      steps: this.stepTotal,
      black: this.blackValue,
      clock: clockNow(),
    };
    this.channel.postMessage(state);
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private bindEvents(): void {
    const { signal } = this.lifetime;

    window.addEventListener('keydown', this.onKeyDown, { signal });
    window.addEventListener('hashchange', this.onHashChange, { signal });
    window.addEventListener('resize', () => this.applyScale(), { signal });
    this.stage.addEventListener('wheel', this.onWheel, { passive: true, signal });
    this.stage.addEventListener('touchstart', this.onTouchStart, { passive: true, signal });
    this.stage.addEventListener('touchend', this.onTouchEnd, { passive: true, signal });
    this.stage.addEventListener('pointerdown', this.onPointerDown, { passive: true, signal });
    this.stage.addEventListener('click', this.onStageClick, { signal });
    this.root.addEventListener('pointermove', () => this.bumpChrome(), { passive: true, signal });

    document.addEventListener(
      'fullscreenchange',
      () => {
        const active = Boolean(document.fullscreenElement);
        this.fullscreenBtn.setAttribute('aria-label', active ? '退出全屏 (F)' : '全屏 (F)');
        this.fullscreenBtn.replaceChildren(icon(active ? 'close' : 'fullscreen', 17));
        this.setPresenting(active);
      },
      { signal },
    );

    window.addEventListener(
      'pagehide',
      () => {
        this.channel?.close();
        this.presenterWin?.close();
      },
      { signal },
    );
  }

  private isAnyOverlayOpen(): boolean {
    return (
      !this.overviewEl.hidden ||
      !this.menuEl.hidden ||
      !this.helpEl.hidden ||
      !this.notesPanel.hidden
    );
  }

  private setPresenting(active: boolean): void {
    this.root.dataset.presenting = String(active);
    if (this.chromeTimer !== null) {
      window.clearTimeout(this.chromeTimer);
      this.chromeTimer = null;
    }
    this.root.dataset.chrome = 'visible';
    if (active) this.bumpChrome();
  }

  private bumpChrome(): void {
    if (this.root.dataset.presenting !== 'true') return;
    this.root.dataset.chrome = 'visible';
    if (this.chromeTimer !== null) window.clearTimeout(this.chromeTimer);
    this.chromeTimer = window.setTimeout(() => {
      if (this.root.dataset.presenting === 'true' && !this.isAnyOverlayOpen()) {
        this.root.dataset.chrome = 'hidden';
      }
    }, 2600);
  }

  private toggleChrome(): void {
    if (this.root.dataset.presenting !== 'true') {
      this.showToast('全屏演示时 HUD 会自动隐藏；按 F 进入全屏，按 H 手动切换');
      return;
    }
    this.root.dataset.chrome =
      this.root.dataset.chrome === 'hidden' ? 'visible' : 'hidden';
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.repeat) return;
    this.bumpChrome();

    if (event.key === 'Escape') {
      if (this.blackValue) {
        this.toggleBlack(false);
        event.preventDefault();
        return;
      }
      this.closeOverlays();
      return;
    }

    if (!this.overviewEl.hidden || !this.menuEl.hidden || !this.helpEl.hidden) return;
    if (this.blackValue) {
      if (event.key.toLowerCase() === 'b') {
        this.toggleBlack(false);
        event.preventDefault();
      }
      return;
    }

    const isSpace = event.key === ' ';
    if (
      (isSpace || event.key === 'Enter') &&
      target?.closest('button, a, [role="button"], [role="slider"], [role="tab"]')
    ) {
      return;
    }

    const key = event.key.toLowerCase();
    let handled = true;

    switch (key) {
      case 'arrowright':
      case 'arrowdown':
      case 'pagedown':
      case ' ':
      case 'enter':
        if (event.shiftKey) {
          this.finishSteps();
          void this.next();
        } else {
          void this.advance({ user: true });
        }
        break;
      case 'arrowleft':
      case 'arrowup':
      case 'pageup':
      case 'backspace':
        if (event.shiftKey) void this.prev();
        else void this.retreat({ user: true });
        break;
      case 'home':
        void this.go(0, { user: true });
        break;
      case 'end':
        void this.go(this.total - 1, { user: true });
        break;
      case 'g':
      case 'o':
        this.toggleOverview();
        break;
      case 'n':
      case 's':
        this.toggleNotes();
        break;
      case 'p':
        this.openPresenter();
        break;
      case 'f':
        this.toggleFullscreen();
        break;
      case 'b':
        this.toggleBlack();
        break;
      case 't':
        this.toggleTimer();
        break;
      case 'm':
        this.setMotion();
        break;
      case 'h':
        this.toggleChrome();
        break;
      case '?':
        this.toggleHelp();
        break;
      default:
        handled = false;
    }

    if (handled) event.preventDefault();
  };

  private onWheel = (event: WheelEvent): void => {
    if (this.blackValue) return;
    if (this.isAnyOverlayOpen()) return;
    if ((event.target as HTMLElement | null)?.closest('[data-scrollable]')) return;
    if (event.ctrlKey) return;
    const now = performance.now();
    if (now - this.lastWheel < 780) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(delta) < 22) return;
    this.lastWheel = now;
    if (delta > 0) void this.advance({ user: true });
    else void this.retreat({ user: true });
  };

  private onPointerDown = (event: PointerEvent): void => {
    this.pointerStart = { x: event.clientX, y: event.clientY, t: performance.now() };
  };

  private onStageClick = (event: MouseEvent): void => {
    if (this.transitioning || this.blackValue) return;
    if (performance.now() < this.suppressClickUntil) return;
    const start = this.pointerStart;
    this.pointerStart = null;
    if (start) {
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (Math.hypot(dx, dy) > 9 || performance.now() - start.t > 720) return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target?.closest(
        'button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="slider"], [role="dialog"], [data-interactive], [data-no-advance], canvas',
      )
    ) {
      return;
    }
    if (window.getSelection()?.toString()) return;
    void this.advance({ user: true });
  };

  private onTouchStart = (event: TouchEvent): void => {
    const touch = event.changedTouches[0];
    if (!touch) return;
    this.touchStart = { x: touch.clientX, y: touch.clientY, t: performance.now() };
  };

  private onTouchEnd = (event: TouchEvent): void => {
    const start = this.touchStart;
    this.touchStart = null;
    this.suppressClickUntil = performance.now() + 650;
    if (!start) return;
    if (this.blackValue || this.isAnyOverlayOpen()) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const dt = performance.now() - start.t;
    if (dt > 900) return;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) void this.advance({ user: true });
      else void this.retreat({ user: true });
    } else if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      if (dy < 0) void this.advance({ user: true });
      else void this.retreat({ user: true });
    }
  };

  // ---------------------------------------------------------------------------
  // Print / PDF
  // ---------------------------------------------------------------------------

  private async mountPrint(): Promise<void> {
    document.documentElement.classList.add('is-print-deck');
    const pages = h('div', { class: 'deck-print' });
    this.root.replaceChildren(pages);
    this.root.classList.add('deck--print');

    for (const def of this.options.slides) {
      const page = h('section', {
        class: 'deck-print__page',
        id: `print-${def.id}`,
        'aria-label': def.title,
      });
      const layer = h('div', {
        class: 'deck-layer is-current',
        'data-slide': def.id,
        'data-slide-index': String(this.options.slides.indexOf(def) + 1),
        'data-slide-total': String(this.total),
      });
      const root = h('div', { class: 'slide' });
      layer.append(root);
      page.append(layer);
      pages.append(page);

      const abort = new AbortController();
      const ctx: DeckSlideContext = {
        root,
        deck: this,
        signal: abort.signal,
        reducedMotion: true,
        quality: 'lite',
        motion: this.motion,
        slide: def,
      };

      try {
        const result = await def.factory(ctx);
        if (result && typeof result === 'object') {
          await result.enter?.();
        }
      } catch (error) {
        console.error(`[opensci] print slide "${def.id}" failed`, error);
        root.append(this.errorPanel(error));
      }
    }

    await document.fonts.ready.catch(() => undefined);
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    window.dispatchEvent(new Event('resize'));

    const bar = h(
      'div',
      { class: 'deck-print-bar' },
      h(
        'div',
        null,
        h('strong', null, this.options.title),
        h('span', null, `${this.total} 页 · 1600×900 · 打印时请选择横向与“背景图形”`),
      ),
      h(
        'button',
        { type: 'button', onclick: () => window.print() },
        icon('print', 16),
        ' 打印 / 保存 PDF',
      ),
      h(
        'button',
        {
          type: 'button',
          onclick: () => {
            const url = new URL(location.href);
            url.searchParams.delete('print');
            location.href = url.toString();
          },
        },
        '返回演示',
      ),
    );
    document.body.append(bar);
    this.root.dataset.ready = 'true';
    document.documentElement.dataset.opensciReady = 'true';
  }
}

declare global {
  interface Window {
    __OPENSCI_DECK__?: Deck;
  }
}

export function mountDeck(options: DeckOptions, selector = '#app'): Deck {
  const mount = qs<HTMLElement>(document, selector);
  const deck = new Deck(options, mount);
  void deck.start().catch((error: unknown) => {
    console.error('[opensci] deck failed to start', error);
    mount.append(
      h(
        'div',
        { class: 'slide-error', role: 'alert' },
        h('h2', null, '演示启动失败'),
        h('pre', null, error instanceof Error ? error.stack || error.message : String(error)),
      ),
    );
  });
  return deck;
}
