import { h } from '../../engine/src';

export const DEMO_NOTE = '本页数值来自合成演示数据，不代表真实观测或政策结论。';

export function dataNote(text = DEMO_NOTE, warn = false): HTMLElement {
  return h(
    'div',
    { class: `data-note${warn ? ' data-note--warn' : ''}` },
    h('span', { 'aria-hidden': 'true' }, '◐'),
    h('span', null, text),
  );
}

export function caption(tag: string, ...content: (Node | string)[]): HTMLElement {
  return h(
    'div',
    { class: 'fig-cap' },
    h('span', { class: 'tag tag--accent' }, tag),
    ...content,
  );
}

export function stat(value: string, label: string, note?: string): HTMLElement {
  return h(
    'div',
    { class: 'stat' },
    h('div', { class: 'stat__value' }, value),
    h('div', { class: 'stat__label' }, label),
    note ? h('div', { class: 'stat__note' }, note) : null,
  );
}

export function pageHead(options: {
  kicker: string;
  title: string;
  lede?: string;
  right?: HTMLElement;
}): HTMLElement {
  return h(
    'header',
    { class: 'sci-head' },
    h(
      'div',
      { class: 'sci-head__left' },
      h('div', { class: 'kicker' }, options.kicker),
      h('h2', { class: 'sci-head__title' }, options.title),
      options.lede ? h('p', { class: 'small sci-head__lede' }, options.lede) : null,
    ),
    options.right ? h('div', { class: 'sci-head__right' }, options.right) : null,
  );
}

export function rule(accent = false): HTMLElement {
  return h('div', { class: `rule${accent ? ' rule--accent' : ''}` });
}

export function chip(label: string, onClick: () => void, pressed = false): HTMLButtonElement {
  const button = h(
    'button',
    {
      class: 'chip',
      type: 'button',
      'aria-pressed': String(pressed),
      onclick: onClick,
    },
    label,
  );
  return button;
}
