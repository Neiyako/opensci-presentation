import { h } from '../../engine/src';

export function pageHead(index: string, label: string, right = ''): HTMLElement {
  return h(
    'header',
    { class: 'ec-head', 'data-type-system': 'mineral-label' },
    h(
      'span',
      { class: 'ec-head__left' },
      h('span', { class: 'ec-head__index' }, index),
      h('span', { class: 'ec-head__label' }, label),
    ),
    h('span', { class: 'ec-head__right' }, right),
  );
}

export function foot(left: string, right: string): HTMLElement {
  return h(
    'footer',
    { class: 'ec-foot', 'data-type-system': 'mineral-label' },
    h('span', null, left),
    h('span', { class: 'ec-foot__right' }, right),
  );
}

export function note(text: string, cls = ''): HTMLElement {
  return h('p', { class: `ec-note ${cls}`.trim(), 'data-type-system': 'ink-on-paper' }, text);
}

export function kicker(text: string): HTMLElement {
  return h('div', { class: 'ec-kicker', 'data-type-system': 'mineral-label' }, text);
}

export function page(head: HTMLElement, body: HTMLElement, footer: HTMLElement): HTMLElement {
  return h('div', { class: 'ec-page' }, head, body, footer);
}

export function stat(
  value: string,
  unit: string,
  label: string,
  tone: 'heat' | 'cold' | 'ink' | 'ivory' = 'ink',
): HTMLElement {
  return h(
    'div',
    { class: `ec-stat ec-stat--${tone}` },
    h(
      'span',
      { class: 'ec-stat__value', 'data-type-system': tone === 'ivory' ? 'ivory-on-noir' : 'vermilion-emphasis' },
      value,
      h('small', null, unit),
    ),
    h('span', { class: 'ec-stat__label', 'data-type-system': 'ink-on-paper' }, label),
  );
}
