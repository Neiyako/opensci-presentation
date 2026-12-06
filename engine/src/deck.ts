import { clamp, formatTime, h, parseHashIndex, qs } from './dom';
import { icon, type IconName } from './icons';
import { prepareReveal, prefersReducedMotion, runReveal } from './motion';
import { TRANSITIONS } from './transitions';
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
}

const KEY = (id: string) => `opensci:${id}:slide`;

function detectQuality(reduced: boolean): Quality {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (reduced || nav.connection?.saveData) return 'low';
  if ((nav.hardwareConcurrency ?? 8) <= 4) return 'low';
  if ((nav.deviceMemory ?? 8) <= 4) return 'low';
  return 'high';
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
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

  private chapterBtn!: HTMLButtonElement;
  private chapterIndexEl!: HTMLElement;
  private chapterNameEl!: HTMLElement;
  private counterEl!: HTMLElement;
  private timerEl!: HTMLElement;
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
  private mobileHint!: HTMLElement;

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
    this.quality = detectQuality(this.reducedMotion);
    this.signal = this.lifetime.signal;
    this.printMode = new URLSearchParams(location.search).has('print');

    this.root = h('div', {
      class: 'deck',
      dataset: {
        deckId: options.id,
        deckTheme: options.theme,
        animating: 'true',
        ready: 'false',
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
    }
  }

  toggleOverview(force?: boolean): void {
    const open = force ?? this.overviewEl.hidden;
    this.overviewEl.hidden = !open;
    this.overviewBtn.setAttribute('aria-pressed', String(open));
    if (open) {
      this.notesPanel.hidden = true;
      this.notesBtn.setAttribute('aria-pressed', 'false');
      this.highlightOverview();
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
  }

  dispose(): void {
    this.lifetime.abort();
    this.scaleObserver?.disconnect();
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
    const badge = this.options.badge
      ? h('span', { class: 'deck-badge' }, this.options.badge)
      : null;
    const meta = h('div', { class: 'deck-meta' }, this.counterEl, this.timerEl, badge);

    this.notesBtn = this.actionButton('notes', '演讲者备注 (S)', () => this.toggleNotes());
    this.overviewBtn = this.actionButton('grid', '页面总览 (G)', () => this.toggleOverview());
    this.fullscreenBtn = this.actionButton('fullscreen', '全屏 (F)', () => this.toggleFullscreen());
    const actions = h(
      'div',
      { class: 'deck-actions' },
      this.actionButton('prev', '上一页 (←)', () => this.prev()),
      this.actionButton('next', '下一页 (→)', () => this.next()),
      this.overviewBtn,
      this.notesBtn,
      this.actionButton('presenter', '演讲者窗口 (P)', () => this.openPresenter()),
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
      ['→ / Space / PageDown', '下一页'],
      ['← / PageUp', '上一页'],
      ['Home / End', '第一页 / 最后一页'],
      ['G', '页面总览'],
      ['S', '演讲者备注'],
      ['P', '演讲者窗口'],
      ['F', '全屏'],
      ['T', '开始 / 暂停计时'],
      ['?', '快捷键帮助'],
      ['Esc', '关闭浮层'],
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
      this.writeState();
      this.updateChrome();

      const transition = def.transition ?? 'fade';
      const useMotion =
        !opts.initial && !this.reducedMotion && transition !== 'none' && Boolean(prevLayer);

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
        await Promise.allSettled([enterAnim.finished, leaveAnim.finished]);
        enterAnim.cancel();
        leaveAnim.cancel();
      }

      if (prevLayer) await this.destroyLayer(prevLayer);

      await this.runEnter(nextLayer);
      await runReveal(nextLayer.root, {
        reduced: this.reducedMotion,
        baseDelay: opts.initial ? 120 : 80,
      });

      if (opts.user) this.startTimer();

      this.canvas.dataset.slide = def.id;
      this.canvas.dataset.slideIndex = String(target + 1);
      this.canvas.dataset.slideTotal = String(this.total);
      this.stage.focus({ preventScroll: true });
      this.broadcastState();
    } finally {
      this.transitioning = false;
      this.canvas.dataset.animating = 'false';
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

    prepareReveal(root);
    layer.style.visibility = '';
    return { def, layer, root, lifecycle, abort };
  }

  private async runEnter(layer: Layer): Promise<void> {
    try {
      await layer.lifecycle.enter?.();
    } catch (error) {
      console.error(`[opensci] slide "${layer.def.id}" enter hook failed`, error);
    }
  }

  private async destroyLayer(layer: Layer): Promise<void> {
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
    this.updateTimer();
    this.broadcastState();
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
        h('span', { class: 'deck-card__num' }, pad(index + 1)),
        h('span', { class: 'deck-card__chapter' }, slide.chapter || this.options.title),
        h('strong', { class: 'deck-card__title' }, slide.title),
        slide.kind ? h('span', { class: 'deck-card__kind' }, slide.kind) : h('span'),
        h('span', { class: 'deck-card__rule', 'aria-hidden': 'true' }),
      ),
    );
    this.overviewGrid.replaceChildren(...cards);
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
    }
  }

  private toggleHelp(force?: boolean): void {
    const open = force ?? this.helpEl.hidden;
    this.helpEl.hidden = !open;
    if (open) {
      this.overviewEl.hidden = true;
      this.menuEl.hidden = true;
      this.notesPanel.hidden = true;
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
    const message = data as { type?: string; cmd?: string };
    if (message.type !== 'cmd') return;
    switch (message.cmd) {
      case 'next':
        void this.next();
        break;
      case 'prev':
        void this.prev();
        break;
      case 'first':
        void this.go(0, { user: true });
        break;
      case 'last':
        void this.go(this.total - 1, { user: true });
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

    document.addEventListener(
      'fullscreenchange',
      () => {
        const active = Boolean(document.fullscreenElement);
        this.fullscreenBtn.setAttribute('aria-label', active ? '退出全屏 (F)' : '全屏 (F)');
        this.fullscreenBtn.replaceChildren(icon(active ? 'close' : 'fullscreen', 17));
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

  private onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.repeat) return;

    if (event.key === 'Escape') {
      this.closeOverlays();
      return;
    }

    if (!this.overviewEl.hidden || !this.menuEl.hidden || !this.helpEl.hidden) return;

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
      case 'n':
        void this.next();
        break;
      case 'arrowleft':
      case 'arrowup':
      case 'pageup':
      case 'b':
        void this.prev();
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
      case 's':
        this.toggleNotes();
        break;
      case 'p':
        this.openPresenter();
        break;
      case 'f':
        this.toggleFullscreen();
        break;
      case 't':
        this.toggleTimer();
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
    if (!this.overviewEl.hidden || !this.menuEl.hidden || !this.helpEl.hidden) return;
    if ((event.target as HTMLElement | null)?.closest('[data-scrollable]')) return;
    if (event.ctrlKey) return;
    const now = performance.now();
    if (now - this.lastWheel < 780) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(delta) < 22) return;
    this.lastWheel = now;
    if (delta > 0) void this.next();
    else void this.prev();
  };

  private onTouchStart = (event: TouchEvent): void => {
    const touch = event.changedTouches[0];
    if (!touch) return;
    this.touchStart = { x: touch.clientX, y: touch.clientY, t: performance.now() };
  };

  private onTouchEnd = (event: TouchEvent): void => {
    const start = this.touchStart;
    this.touchStart = null;
    if (!start) return;
    if (!this.overviewEl.hidden || !this.menuEl.hidden || !this.helpEl.hidden) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const dt = performance.now() - start.t;
    if (dt > 900) return;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) void this.next();
      else void this.prev();
    } else if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      if (dy < 0) void this.next();
      else void this.prev();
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
        quality: 'low',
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
