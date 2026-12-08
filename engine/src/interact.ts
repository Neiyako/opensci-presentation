import { h } from './dom';
import './styles/interact.css';

let uid = 0;
const nextId = (prefix: string): string => `ix-${prefix}-${(uid += 1)}`;

function nodeOf(value: Node | string): Node {
  return typeof value === 'string' ? document.createTextNode(value) : value;
}

/* ------------------------------------------------------------------ tabs */

export interface TabItem {
  id: string;
  label: string;
  panel: Node | string;
}

export interface TabsOptions {
  label: string;
  items: TabItem[];
  initial?: number;
  onChange?: (item: TabItem, index: number) => void;
}

export interface TabsApi {
  el: HTMLElement;
  select(index: number, focus?: boolean): void;
  current(): number;
}

export function tabs(options: TabsOptions): TabsApi {
  const root = h('div', {
    class: 'ix-tabs',
    'data-interactive': '',
    role: 'tablist',
    'aria-label': options.label,
  });
  const buttons: HTMLButtonElement[] = [];
  const panels: HTMLElement[] = [];
  const group = nextId('tabs');
  let current = -1;

  const select = (index: number, focus = false): void => {
    const next = Math.max(0, Math.min(options.items.length - 1, index));
    if (next === current) return;
    current = next;
    buttons.forEach((button, i) => {
      const active = i === current;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      button.classList.toggle('is-active', active);
      panels[i].hidden = !active;
    });
    if (focus) buttons[current]?.focus();
    options.onChange?.(options.items[current], current);
  };

  options.items.forEach((item, index) => {
    const tabId = `${group}-tab-${index}`;
    const panelId = `${group}-panel-${index}`;
    const button = h(
      'button',
      {
        class: 'ix-tab',
        type: 'button',
        role: 'tab',
        id: tabId,
        'aria-controls': panelId,
        'aria-selected': 'false',
        tabindex: '-1',
        onclick: () => select(index),
        onkeydown: (event: Event) => {
          const key = (event as KeyboardEvent).key;
          if (key === 'ArrowRight' || key === 'ArrowDown') {
            event.preventDefault();
            select((current + 1) % buttons.length, true);
          } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
            event.preventDefault();
            select((current - 1 + buttons.length) % buttons.length, true);
          } else if (key === 'Home') {
            event.preventDefault();
            select(0, true);
          } else if (key === 'End') {
            event.preventDefault();
            select(buttons.length - 1, true);
          }
        },
      },
      item.label,
    );
    const panel = h(
      'div',
      {
        class: 'ix-panel',
        role: 'tabpanel',
        id: panelId,
        'aria-labelledby': tabId,
        tabindex: '0',
        hidden: true,
      },
      nodeOf(item.panel),
    );
    buttons.push(button);
    panels.push(panel);
    root.append(button, panel);
  });

  select(options.initial ?? 0);

  return { el: root, select, current: () => current };
}

/* ------------------------------------------------------------- disclosure */

export function disclosure(options: {
  summary: string;
  body: Node | string;
  open?: boolean;
}): HTMLElement {
  const details = h(
    'details',
    { class: 'ix-disclosure', 'data-interactive': '', open: Boolean(options.open) },
    h('summary', { class: 'ix-disclosure__summary' }, options.summary),
    h('div', { class: 'ix-disclosure__body' }, nodeOf(options.body)),
  );
  return details;
}

/* ---------------------------------------------------------- reveal answer */

export interface RevealApi {
  el: HTMLElement;
  reveal(): void;
  hide(): void;
}

export function revealAnswer(options: {
  prompt: string;
  answer: Node | string;
  hint?: string;
}): RevealApi {
  const answerId = nextId('answer');
  const panel = h(
    'div',
    { class: 'ix-reveal__panel', id: answerId, hidden: true, 'aria-live': 'polite' },
    nodeOf(options.answer),
  );
  const button = h(
    'button',
    {
      class: 'ix-reveal__button',
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': answerId,
      onclick: () => {
        const open = panel.hidden;
        panel.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? '收起答案' : options.prompt;
        root.dataset.state = open ? 'revealed' : 'hidden';
        if (open) button.focus({ preventScroll: true });
      },
    },
    options.prompt,
  );
  const root = h(
    'div',
    { class: 'ix-reveal', 'data-interactive': '', 'data-state': 'hidden' },
    options.hint ? h('p', { class: 'ix-reveal__hint' }, options.hint) : null,
    button,
    panel,
  );
  return {
    el: root,
    reveal: () => {
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      button.textContent = '收起答案';
      root.dataset.state = 'revealed';
    },
    hide: () => {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      button.textContent = options.prompt;
      root.dataset.state = 'hidden';
    },
  };
}

/* ---------------------------------------------------------------- ranges */

export interface RangeOptions {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  format?: (value: number) => string;
  onInput?: (value: number) => void;
}

export interface RangeApi {
  el: HTMLElement;
  input: HTMLInputElement;
  output: HTMLElement;
  value(): number;
  set(value: number): void;
}

export function rangeControl(options: RangeOptions): RangeApi {
  const format = options.format ?? ((value: number) => String(value));
  const output = h('output', { class: 'ix-range__value', 'aria-live': 'polite' });
  const input = h('input', {
    class: 'ix-range__input',
    type: 'range',
    min: String(options.min),
    max: String(options.max),
    step: String(options.step ?? 1),
    value: String(options.value),
    'aria-label': options.label,
    oninput: () => {
      const value = Number(input.value);
      output.textContent = format(value);
      options.onInput?.(value);
    },
  }) as HTMLInputElement;
  output.textContent = format(options.value);
  const root = h(
    'div',
    { class: 'ix-range', 'data-interactive': '' },
    h(
      'div',
      { class: 'ix-range__head' },
      h('span', { class: 'ix-range__label' }, options.label),
      output,
    ),
    input,
  );
  return {
    el: root,
    input,
    output,
    value: () => Number(input.value),
    set: (value: number) => {
      input.value = String(value);
      output.textContent = format(Number(input.value));
      options.onInput?.(Number(input.value));
    },
  };
}

/* --------------------------------------------------------------- compare */

export interface CompareOptions {
  before: { src: string; alt: string; label?: string };
  after: { src: string; alt: string; label?: string };
  initial?: number;
  label?: string;
}

export function compareSlider(options: CompareOptions): HTMLElement {
  const initial = Math.max(0, Math.min(100, options.initial ?? 50));
  const beforeLabel = options.before.label ?? 'Before';
  const afterLabel = options.after.label ?? 'After';
  const rangeId = nextId('compare');
  const root = h('figure', {
    class: 'ix-compare',
    'data-interactive': '',
    style: { '--ix-pos': `${initial}%` },
  });
  root.append(
    h('img', {
      class: 'ix-compare__img ix-compare__img--before',
      src: options.before.src,
      alt: options.before.alt,
      loading: 'lazy',
    }),
    h(
      'span',
      { class: 'ix-compare__clip' },
      h('img', {
        class: 'ix-compare__img',
        src: options.after.src,
        alt: options.after.alt,
        loading: 'lazy',
      }),
    ),
    h('span', { class: 'ix-compare__line', 'aria-hidden': 'true' }),
    h('span', { class: 'ix-compare__tag ix-compare__tag--before' }, beforeLabel),
    h('span', { class: 'ix-compare__tag ix-compare__tag--after' }, afterLabel),
    h('input', {
      class: 'ix-compare__range',
      type: 'range',
      min: '0',
      max: '100',
      step: '1',
      value: String(initial),
      id: rangeId,
      'aria-label': options.label ?? '拖动比较前后状态',
      oninput: (event: Event) => {
        const value = (event.target as HTMLInputElement).value;
        root.style.setProperty('--ix-pos', `${value}%`);
      },
    }),
  );
  return root;
}

/* --------------------------------------------------------------- hotspots */

export interface Hotspot {
  x: number;
  y: number;
  label: string;
  body: Node | string;
}

export function hotspots(options: {
  src: string;
  alt: string;
  points: Hotspot[];
}): HTMLElement {
  const root = h('figure', { class: 'ix-hotspots', 'data-interactive': '' });
  const pins: HTMLButtonElement[] = [];
  const pops: HTMLElement[] = [];
  const closeAll = (): void => {
    pins.forEach((pin) => pin.setAttribute('aria-expanded', 'false'));
    pops.forEach((pop) => {
      pop.hidden = true;
      pop.classList.remove('is-open');
    });
  };
  root.append(
    h('img', {
      class: 'ix-hotspots__img',
      src: options.src,
      alt: options.alt,
      loading: 'lazy',
    }),
  );
  options.points.forEach((point, index) => {
    const popId = nextId('hotspot');
    const pop = h(
      'span',
      { class: 'ix-hotspot__pop', id: popId, role: 'dialog', 'aria-label': point.label, hidden: true },
      h('strong', null, point.label),
      h('span', null, nodeOf(point.body)),
    );
    const pin = h(
      'button',
      {
        class: 'ix-hotspot',
        type: 'button',
        style: { left: `${point.x}%`, top: `${point.y}%` },
        'aria-label': `${index + 1}. ${point.label}`,
        'aria-expanded': 'false',
        'aria-controls': popId,
        onclick: (event: Event) => {
          event.stopPropagation();
          const open = pin.getAttribute('aria-expanded') !== 'true';
          closeAll();
          if (open) {
            pin.setAttribute('aria-expanded', 'true');
            pop.hidden = false;
            pop.classList.add('is-open');
          }
        },
        onkeydown: (event: Event) => {
          if ((event as KeyboardEvent).key === 'Escape') {
            event.preventDefault();
            closeAll();
            (event.target as HTMLElement).focus();
          }
        },
      },
      String(index + 1),
    );
    pins.push(pin);
    pops.push(pop);
    root.append(h('span', { class: 'ix-hotspot__anchor', style: { left: `${point.x}%`, top: `${point.y}%` } }, pin, pop));
  });
  return root;
}

/* ---------------------------------------------------------------- lightbox */

export interface LightboxApi {
  open(src: string, alt: string, caption?: string): void;
  close(): void;
  el: HTMLDialogElement;
}

let sharedLightbox: LightboxApi | null = null;

export function lightbox(): LightboxApi {
  if (sharedLightbox) return sharedLightbox;
  const image = h('img', { class: 'ix-lightbox__img', alt: '' });
  const caption = h('p', { class: 'ix-lightbox__caption' });
  const closeBtn = h(
    'button',
    { class: 'ix-lightbox__close', type: 'button', 'aria-label': '关闭大图' },
    '×',
  );
  const dialog = h(
    'dialog',
    { class: 'ix-lightbox', 'data-interactive': '' },
    h('div', { class: 'ix-lightbox__frame' }, image, caption, closeBtn),
  ) as HTMLDialogElement;
  closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.body.append(dialog);

  sharedLightbox = {
    el: dialog,
    open: (src, alt, text) => {
      image.src = src;
      image.alt = alt;
      caption.textContent = text ?? '';
      caption.hidden = !text;
      if (!dialog.open) dialog.showModal();
    },
    close: () => dialog.close(),
  };
  return sharedLightbox;
}

/* ---------------------------------------------------------------- stepper */

export interface StepItem {
  title: string;
  body: Node | string;
}

export interface StepperOptions {
  label: string;
  steps: StepItem[];
  initial?: number;
  onChange?: (index: number) => void;
}

export interface StepperApi {
  el: HTMLElement;
  go(index: number): void;
  current(): number;
}

export function stepper(options: StepperOptions): StepperApi {
  let current = options.initial ?? 0;
  const counter = h('span', { class: 'ix-stepper__count', 'aria-live': 'polite' });
  const panel = h('div', { class: 'ix-stepper__panel', 'aria-live': 'polite' });
  const tabsRow = h('div', { class: 'ix-stepper__row', role: 'tablist', 'aria-label': options.label });
  const buttons: HTMLButtonElement[] = [];
  const root = h('div', { class: 'ix-stepper', 'data-interactive': '' });

  const prev = h(
    'button',
    { class: 'ix-stepper__nav', type: 'button', 'aria-label': '上一步' },
    '←',
  );
  const next = h(
    'button',
    { class: 'ix-stepper__nav', type: 'button', 'aria-label': '下一步' },
    '→',
  );

  const go = (index: number): void => {
    const nextIndex = Math.max(0, Math.min(options.steps.length - 1, index));
    current = nextIndex;
    const item = options.steps[current];
    counter.textContent = `${current + 1} / ${options.steps.length} · ${item.title}`;
    panel.replaceChildren(nodeOf(item.body));
    buttons.forEach((button, i) => {
      const active = i === current;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    prev.disabled = current === 0;
    next.disabled = current === options.steps.length - 1;
    options.onChange?.(current);
  };

  options.steps.forEach((step, index) => {
    const button = h(
      'button',
      {
        class: 'ix-stepper__tab',
        type: 'button',
        role: 'tab',
        'aria-selected': 'false',
        tabindex: '-1',
        onclick: () => go(index),
      },
      h('span', { class: 'ix-stepper__num' }, String(index + 1).padStart(2, '0')),
      h('span', null, step.title),
    ) as HTMLButtonElement;
    buttons.push(button);
    tabsRow.append(button);
  });

  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  root.append(
    h('div', { class: 'ix-stepper__head' }, counter, h('div', { class: 'ix-stepper__navs' }, prev, next)),
    tabsRow,
    panel,
  );
  go(current);

  return { el: root, go, current: () => current };
}

/* --------------------------------------------------------------- timeline */

export interface TimelineItem {
  id: string;
  label: string;
  meta?: string;
  body: Node | string;
}

export interface TimelineOptions {
  label: string;
  items: TimelineItem[];
  initial?: number;
  onChange?: (item: TimelineItem, index: number) => void;
}

export function timeline(options: TimelineOptions): HTMLElement {
  let current = options.initial ?? 0;
  const detail = h('div', { class: 'ix-timeline__detail', 'aria-live': 'polite' });
  const track = h('div', { class: 'ix-timeline__track', role: 'tablist', 'aria-label': options.label });
  const buttons: HTMLButtonElement[] = [];

  const select = (index: number): void => {
    current = Math.max(0, Math.min(options.items.length - 1, index));
    const item = options.items[current];
    detail.replaceChildren(
      h('strong', null, item.label),
      ...(item.meta ? [h('span', { class: 'ix-timeline__meta' }, item.meta)] : []),
      h('div', { class: 'ix-timeline__body' }, nodeOf(item.body)),
    );
    buttons.forEach((button, i) => {
      const active = i === current;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    options.onChange?.(item, current);
  };

  options.items.forEach((item, index) => {
    const button = h(
      'button',
      {
        class: 'ix-timeline__item',
        type: 'button',
        role: 'tab',
        'aria-selected': 'false',
        tabindex: '-1',
        onclick: () => select(index),
        onkeydown: (event: Event) => {
          if ((event as KeyboardEvent).key === 'ArrowRight') {
            event.preventDefault();
            select((current + 1) % buttons.length);
            buttons[current].focus();
          } else if ((event as KeyboardEvent).key === 'ArrowLeft') {
            event.preventDefault();
            select((current - 1 + buttons.length) % buttons.length);
            buttons[current].focus();
          }
        },
      },
      h('span', { class: 'ix-timeline__dot', 'aria-hidden': 'true' }),
      h('span', { class: 'ix-timeline__label' }, item.label),
      item.meta ? h('span', { class: 'ix-timeline__year' }, item.meta) : null,
    ) as HTMLButtonElement;
    buttons.push(button);
    track.append(button);
  });
  select(current);
  return h(
    'div',
    { class: 'ix-timeline', 'data-interactive': '' },
    track,
    detail,
  );
}
