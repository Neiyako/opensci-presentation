import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { pageFoot, pageHead } from '../ui';

function filterDiagram(): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 240 90', class: 'sg-sys-diagram', 'aria-hidden': 'true' },
    svg('path', { d: 'M8 45 H64', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('rect', { x: 64, y: 22, width: 84, height: 46, fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }),
    svg('path', { d: 'M148 45 H232', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('path', { d: 'M222 39 l10 6 -10 6', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('text', { x: 106, y: 51, 'text-anchor': 'middle', 'font-size': '13', fill: 'currentColor', 'font-family': 'monospace' }, 'H(jω)'),
  );
}

function feedbackDiagram(): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 240 110', class: 'sg-sys-diagram', 'aria-hidden': 'true' },
    svg('path', { d: 'M8 42 H52', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('circle', { cx: 60, cy: 42, r: 9, fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }),
    svg('path', { d: 'M69 42 H96', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('rect', { x: 96, y: 20, width: 68, height: 44, fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }),
    svg('path', { d: 'M164 42 H232', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('path', { d: 'M222 36 l10 6 -10 6', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('path', { d: 'M190 42 V86 H60 V51', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('text', { x: 130, y: 47, 'text-anchor': 'middle', 'font-size': '12', fill: 'currentColor', 'font-family': 'monospace' }, 'G(s)'),
    svg('text', { x: 46, y: 30, 'font-size': '11', fill: 'currentColor', 'font-family': 'monospace' }, '+'),
  );
}

function modulationDiagram(): SVGElement {
  return svg(
    'svg',
    { viewBox: '0 0 240 90', class: 'sg-sys-diagram', 'aria-hidden': 'true' },
    svg('path', { d: 'M8 45 H52', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('circle', { cx: 62, cy: 45, r: 13, fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }),
    svg('path', { d: 'M52 35 l20 20 M72 35 l-20 20', stroke: 'currentColor', 'stroke-width': '1.6' }),
    svg('path', { d: 'M75 45 H150', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('path', { d: 'M62 58 V86 H18 V62', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-dasharray': '4 4', fill: 'none' }),
    svg('path', { d: 'M150 45 H232', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('path', { d: 'M222 39 l10 6 -10 6', stroke: 'currentColor', 'stroke-width': '2', fill: 'none' }),
    svg('text', { x: 18, y: 80, 'font-size': '11', fill: 'currentColor', 'font-family': 'monospace' }, 'cos ω_ct'),
  );
}

const blocks: Array<{ en: string; zh: string; body: string; fig: () => SVGElement; tone: string }> = [
  {
    en: 'FILTER',
    zh: '滤波',
    body: '决定哪些频率通过。低通留下缓慢变化，高通留下边缘，带通只留一段。',
    fig: filterDiagram,
    tone: 'ochre',
  },
  {
    en: 'FEEDBACK',
    zh: '反馈',
    body: '用输出修正输入。它带来精度，也带来稳定性问题——所以我们要看极点。',
    fig: feedbackDiagram,
    tone: 'red',
  },
  {
    en: 'MODULATION',
    zh: '调制',
    body: '把信号搬到另一个频段。通信、雷达、音频，都靠这一次频谱搬家。',
    fig: modulationDiagram,
    tone: 'blue',
  },
];

export const systems: SlideMeta = {
  id: 'systems',
  chapter: '系统',
  title: '系统：把变化写成框图',
  kind: '综合',
  transition: 'push-left',
  notes:
    '约 80 秒。把前面五幕收束到工程语言：不论滤波器、反馈回路还是调制器，都被写成「输入 → 系统 → 输出」的框图。\n\n三种操作共用一套表示：频率选择性、反馈修正、频段搬移。它们的数学核心仍然是卷积、传递函数与极点。\n\n这页使用包豪斯几何，是因为框图本身就是几何：方块、圆、箭头。不要把它讲成设计史。',
  factory: ({ root }) => {
    root.dataset.style = 'bauhaus-geometric';
    root.append(
      h(
        'div',
        { class: 'sg-page sg-systems' },
        h('div', { class: 'sg-systems__block', 'aria-hidden': 'true' }),
        pageHead('09', 'SYSTEMS / 系统语言'),
        h(
          'div',
          { class: 'sg-systems__head' },
          h('h2', { class: 'sg-title' }, '系统：把变化写成', h('em', null, '框图')),
          h('p', { class: 'sg-mono' }, 'INPUT  →  SYSTEM  →  OUTPUT'),
        ),
        h(
          'div',
          { class: 'sg-systems__grid' },
          ...blocks.map((b, i) =>
            h(
              'article',
              { class: `sg-sys-card sg-sys-card--${b.tone}`, 'data-reveal': 'up', 'data-delay': String(i * 90) },
              h(
                'div',
                { class: 'sg-sys-card__top' },
                h('span', { class: 'sg-sys-card__no' }, `0${i + 1}`),
                h('span', { class: 'sg-sys-card__en' }, b.en),
              ),
              h('h3', null, b.zh),
              b.fig(),
              h('p', null, b.body),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sg-systems__thesis' },
          h('span', null, '滤波'),
          h('i', { 'aria-hidden': 'true' }),
          h('span', null, '反馈'),
          h('i', { 'aria-hidden': 'true' }),
          h('span', null, '调制'),
          h('strong', null, '同一套语言'),
        ),
        pageFoot('同一个世界，六种写法 / 信号与系统', '09 — SYSTEMS'),
      ),
    );
  },
};
