import { h } from '../../engine/src';

export function kicker(text: string): HTMLElement {
  return h('p', { class: 'sg-kicker' }, text);
}

export function pageHead(index: string, label: string, right = '信号与系统 · 课程汇报'): HTMLElement {
  return h(
    'header',
    { class: 'sg-head' },
    h(
      'span',
      { class: 'sg-head__left' },
      h('span', { class: 'sg-head__index' }, index),
      h('span', { class: 'sg-head__label' }, label),
    ),
    h('span', { class: 'sg-head__right' }, right),
  );
}

export function pageFoot(left: string, right: string): HTMLElement {
  return h(
    'footer',
    { class: 'sg-foot' },
    h('span', null, left),
    h('span', { class: 'sg-foot__right' }, right),
  );
}

export function note(text: string): HTMLElement {
  return h('p', { class: 'sg-note' }, text);
}

export function hand(text: string): HTMLElement {
  return h('span', { class: 'sg-hand' }, text);
}

export function figure(caption: string, ...children: (Node | string)[]): HTMLElement {
  return h(
    'figure',
    { class: 'sg-figure' },
    h('div', { class: 'sg-figure__stage' }, ...children),
    h('figcaption', { class: 'sg-figure__cap' }, caption),
  );
}

export function chip(text: string, active = false): HTMLButtonElement {
  return h(
    'button',
    { class: `sg-chip${active ? ' is-active' : ''}`, type: 'button', 'aria-pressed': String(active) },
    text,
  );
}

export function slider(
  label: string,
  min: number,
  max: number,
  step: number,
  value: number,
): { wrap: HTMLElement; input: HTMLInputElement; read: HTMLElement } {
  const input = h('input', {
    class: 'sg-slider',
    type: 'range',
    min: String(min),
    max: String(max),
    step: String(step),
    value: String(value),
    'aria-label': label,
  }) as HTMLInputElement;
  const read = h('span', { class: 'sg-slider__read' }, String(value));
  const wrap = h(
    'label',
    { class: 'sg-slider-row' },
    h('span', { class: 'sg-slider__label' }, label),
    input,
    read,
  );
  return { wrap, input, read };
}
