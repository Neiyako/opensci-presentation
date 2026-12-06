import { h } from '../../engine/src';

export function head(opts: {
  kicker: string;
  title: string;
  lede?: string;
  index: string;
  meta?: string;
  tagText?: string;
  tagTone?: 'red' | 'sage' | 'gold' | 'dark';
}): HTMLElement {
  return h(
    'header',
    { class: 'ap-head' },
    h(
      'div',
      { class: 'ap-head__left' },
      h('div', { class: 'ap-kicker' }, opts.kicker),
      h('h1', { class: 'ap-title' }, opts.title),
      opts.lede ? h('p', { class: 'ap-lede' }, opts.lede) : null,
    ),
    h(
      'div',
      { class: 'ap-head__meta' },
      h('span', { class: 'ap-index' }, opts.index),
      opts.meta ? h('span', { class: 'ap-mono' }, opts.meta) : null,
      opts.tagText ? tag(opts.tagText, opts.tagTone ?? 'red') : null,
    ),
  );
}

export function tag(text: string, tone: 'red' | 'sage' | 'gold' | 'dark' = 'red'): HTMLElement {
  return h('span', { class: `ap-tag ap-tag--${tone}` }, text);
}

export function note(text: string): HTMLElement {
  return h(
    'p',
    { class: 'ap-note' },
    h('span', { class: 'ap-note__mark', 'aria-hidden': 'true' }, '◆'),
    h('span', null, text),
  );
}

export function stat(value: string, label: string, detail?: string): HTMLElement {
  return h(
    'div',
    { class: 'ap-stat' },
    h('strong', { class: 'ap-stat__value' }, value),
    h('span', { class: 'ap-stat__label' }, label),
    detail ? h('span', { class: 'ap-stat__detail' }, detail) : null,
  );
}

export function stamp(text: string, tone: 'red' | 'ink' = 'red'): HTMLElement {
  return h('span', { class: `ap-stamp ap-stamp--${tone}` }, text);
}
