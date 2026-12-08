import { h } from '../../engine/src';

export function crops(): HTMLElement {
  return h(
    'div',
    { class: 'pf-crops', 'aria-hidden': 'true' },
    h('i', { class: 'pf-crops__mark pf-crops__mark--tl' }),
    h('i', { class: 'pf-crops__mark pf-crops__mark--tr' }),
    h('i', { class: 'pf-crops__mark pf-crops__mark--bl' }),
    h('i', { class: 'pf-crops__mark pf-crops__mark--br' }),
  );
}

export function pageHead(index: string, label: string, right?: string): HTMLElement {
  return h(
    'header',
    { class: 'pf-head' },
    h(
      'span',
      { class: 'pf-head__left' },
      h('span', { class: 'pf-head__index' }, index),
      h('span', { class: 'pf-head__label' }, label),
    ),
    h('span', { class: 'pf-head__right' }, right ?? 'OPENSCI · SYSTEM DEMO'),
  );
}

export function foot(left: string, right: string): HTMLElement {
  return h(
    'footer',
    { class: 'pf-foot' },
    h('span', null, left),
    h('span', { class: 'pf-foot__right' }, right),
  );
}

export function note(text: string): HTMLElement {
  return h('p', { class: 'pf-note' }, text);
}

export function kicker(text: string): HTMLElement {
  return h('div', { class: 'pf-kicker' }, text);
}

export function page(
  head: HTMLElement,
  body: HTMLElement,
  footer: HTMLElement,
): HTMLElement {
  return h('div', { class: 'pf-page' }, head, body, footer);
}
