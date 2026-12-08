import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';

const systems = [
  { no: '01', en: 'FILTER', zh: '滤波', body: '决定哪些频率通过。低通留下缓慢，高通留下边缘。' },
  { no: '02', en: 'FEEDBACK', zh: '反馈', body: '用输出修正输入。带来精度，也带来稳定性问题。' },
  { no: '03', en: 'MODULATION', zh: '调制', body: '把信号搬到另一个频段。通信与雷达的起点。' },
];

export const hSystems: SlideMeta = {
  id: 'systems',
  chapter: '系统',
  title: '几何的语法 · 系统',
  kind: '综合',
  transition: 'push-left',
  notes:
    '约 80 秒。包豪斯的几何语法对应系统框图：输入、方块、箭头、输出。滤波、反馈、调制三种操作，共用一套表示。\n\n它们的数学核心仍然是卷积、传递函数与极点。不要把这页讲成设计史，几何只是让结构可见。\n\n色板取自包豪斯：石膏白 70%、建筑灰 22%、原色黄 8%。',
  factory: ({ root }) => {
    root.dataset.style = 'handbook';
    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 07'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '06'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '几何的语法 · 系统'),
            h('p', { class: 'hb-en' }, 'Bauhaus · Systems'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '适用'),
            '系统 / 框图',
            h('br'),
            '输入 → 系统 → 输出',
          ),
        ),
        h(
          'div',
          { class: 'hb-main' },
          h(
            'figure',
            { class: 'hb-visual hb-visual--bauhaus' },
            h(
              'div',
              { class: 'hb-ui' },
              h(
                'div',
                { class: 'hb-ui__nav' },
                h('b', null, 'BAUHAUS LAB'),
                h('span', null, 'Works · Grid · Exhibition'),
              ),
              h(
                'div',
                { class: 'hb-ui__hero' },
                h('h3', null, '系统的', h('br'), h('em', null, '语法')),
                h('p', null, '方块、圆、箭头：三种操作，一套语言'),
                h('span', { class: 'hb-ui__cta' }, '查看三种操作 →'),
              ),
            ),
            h('span', { class: 'hb-visual__badge' }, 'SYSTEMS'),
            svg(
              'svg',
              {
                class: 'hb-visual__signal',
                viewBox: '0 0 1000 120',
                preserveAspectRatio: 'none',
                'aria-hidden': 'true',
              },
              svg('rect', { x: 30, y: 40, width: 120, height: 52, fill: 'none', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M150 66 H250', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M238 60 l12 6 -12 6', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2', fill: 'none' }),
              svg('circle', { cx: 300, cy: 66, r: 24, fill: 'none', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M324 66 H410', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M398 60 l12 6 -12 6', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2', fill: 'none' }),
              svg('rect', { x: 470, y: 40, width: 120, height: 52, fill: 'none', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M590 66 H700', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M688 60 l12 6 -12 6', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2', fill: 'none' }),
              svg('circle', { cx: 760, cy: 66, r: 18, fill: 'none', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M778 66 H900', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2' }),
              svg('path', { d: 'M888 60 l12 6 -12 6', stroke: 'rgba(255,255,255,0.9)', 'stroke-width': '2', fill: 'none' }),
            ),
          ),
          h(
            'aside',
            { class: 'hb-side' },
            ...systems.map((s) =>
              h(
                'div',
                { class: 'hb-sys' },
                h('span', { class: 'hb-sys__no' }, s.no),
                h(
                  'div',
                  null,
                  h('span', { class: 'hb-panel__label' }, s.en),
                  h('h3', null, s.zh),
                  h('p', null, s.body),
                ),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hb-swatches' },
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#EFECE4' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '70%'),
              '石膏白',
              h('i', null, '#EFECE4'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#252629' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '22%'),
              '建筑灰',
              h('i', null, '#252629'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#E8A817' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '8%'),
              '原色黄',
              h('i', null, '#E8A817'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hb-pills' },
          h('span', { class: 'hb-pill' }, 'block diagram'),
          h('span', { class: 'hb-pill' }, 'frequency-selective filter'),
          h('span', { class: 'hb-pill' }, 'negative feedback'),
          h('span', { class: 'hb-pill' }, 'modulation & mixing'),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, '06 / SYSTEMS'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
