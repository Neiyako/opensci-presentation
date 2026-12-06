import { h } from '../../engine/src';

export function head(options: {
  no: string;
  kicker: string;
  title: string;
  lede?: string;
  right?: HTMLElement;
}): HTMLElement {
  return h(
    'header',
    { class: 'rb-head' },
    h(
      'div',
      { class: 'rb-head__left' },
      h('div', { class: 'rb-kicker' }, options.kicker),
      h('h1', { class: 'rb-title' }, options.title),
      options.lede ? h('p', { class: 'rb-lede' }, options.lede) : null,
    ),
    h(
      'div',
      { class: 'rb-head__meta' },
      h('span', { class: 'rb-index' }, options.no),
      h('span', { class: 'rb-mono' }, 'ORCA-1 / SYSTEMS'),
      options.right ?? null,
    ),
  );
}

export function tag(text: string, tone: 'cyan' | 'amber' | 'red' | 'green' = 'cyan'): HTMLElement {
  return h('span', { class: `rb-tag rb-tag--${tone}` }, text);
}

export function note(text: string): HTMLElement {
  return h(
    'div',
    { class: 'rb-note' },
    h('span', { class: 'rb-note__mark', 'aria-hidden': 'true' }, '◈'),
    h('span', null, text),
  );
}

export function stat(value: string, label: string, detail?: string): HTMLElement {
  return h(
    'div',
    { class: 'rb-stat' },
    h('span', { class: 'rb-stat__value' }, value),
    h('span', { class: 'rb-stat__label' }, label),
    detail ? h('span', { class: 'rb-stat__detail' }, detail) : null,
  );
}

export function stamp(text: string, tone: 'paper' | 'amber' | 'cyan' = 'paper'): HTMLElement {
  return h('span', { class: `rb-stamp rb-stamp--${tone}` }, text);
}
