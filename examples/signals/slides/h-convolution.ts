import { h, mathBlock, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { slider } from '../ui';

const curve =
  'M0,104 C40,104 70,70 110,52 C150,34 190,30 240,36 C300,44 340,66 400,80 C470,96 520,100 580,102 C660,104 740,104 820,104 S960,104 1000,104';

export const hConvolution: SlideMeta = {
  id: 'convolution',
  chapter: '卷积',
  title: '系统的标本 · 卷积',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 110 秒。植物标本页的语法是「解剖」：把系统拆成可观察的器官。卷积也做同一件事——把系统对输入的响应拆成翻转、平移、相乘、积分四步。\n\n拖动 t，右侧读数是重叠面积。强调 h(t) 是系统的完整档案；知道它，就能算任何输入的输出。\n\n色板取自植物标本：标本白 70%、森林绿 22%、琥珀金 8%。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'handbook';
    const value = h('strong', null, '0.349');
    const marker = { x: 380, y: 62 };
    const dot = svg('circle', {
      cx: marker.x,
      cy: marker.y,
      r: 4.5,
      fill: '#C98A2E',
      stroke: '#F6F2E7',
      'stroke-width': '2',
    });

    const conv = (v: number) => {
      const a = Math.max(0, v - 1);
      const b = Math.max(0, v);
      return 0.5 * (Math.exp(-2 * a) - Math.exp(-2 * b));
    };

    const sync = (t: number) => {
      value.textContent = conv(t).toFixed(3);
      const x = 30 + (t / 3) * 940;
      const y = 104 - conv(t) * 150;
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(Math.max(18, Math.min(104, y))));
    };
    sync(0.6);

    const { wrap, input } = slider('重叠位置 t', 0, 3, 0.01, 0.6);
    input.addEventListener('input', () => sync(Number(input.value)), { signal });

    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 04'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '03'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '系统的标本 · 卷积'),
            h('p', { class: 'hb-en' }, 'Herbarium · Convolution'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '适用'),
            'LTI 系统 / 冲激响应',
            h('br'),
            '翻转 · 平移 · 相乘 · 积分',
          ),
        ),
        h(
          'div',
          { class: 'hb-main' },
          h(
            'figure',
            { class: 'hb-visual hb-visual--botanical' },
            h(
              'div',
              { class: 'hb-ui' },
              h(
                'div',
                { class: 'hb-ui__nav' },
                h('b', null, 'Herbarium'),
                h('span', null, '图鉴 · 专栏 · 笔记'),
              ),
              h(
                'div',
                { class: 'hb-ui__hero' },
                h('h3', null, '系统的', h('br'), h('em', null, '标本')),
                h('p', null, '把系统拆成可观察的响应'),
                h('span', { class: 'hb-ui__cta' }, '拖动重叠位置 →'),
              ),
            ),
            h('span', { class: 'hb-visual__badge' }, 'CONVOLUTION'),
            svg(
              'svg',
              {
                class: 'hb-visual__signal',
                viewBox: '0 0 1000 120',
                preserveAspectRatio: 'none',
                'aria-hidden': 'true',
              },
              svg('path', { d: curve }),
              dot,
            ),
          ),
          h(
            'aside',
            { class: 'hb-side' },
            h(
              'div',
              { class: 'hb-panel' },
              h('span', { class: 'hb-panel__label' }, 'Convolution integral'),
              mathBlock('y(t)=\\int x(\\tau)\\,h(t-\\tau)\\,d\\tau', false),
              h('p', null, '输出是输入与冲激响应的加权叠加。h(t) 是系统的完整档案。'),
            ),
            h(
              'div',
              { class: 'hb-panel' },
              h('span', { class: 'hb-panel__label' }, 'Four moves'),
              h(
                'div',
                { class: 'hb-steps' },
                ...['翻转', '平移', '相乘', '积分'].map((s, i) =>
                  h(
                    'div',
                    { class: 'hb-step-mini' },
                    h('b', null, `0${i + 1}`),
                    s,
                  ),
                ),
              ),
              h('div', { class: 'hb-readout' }, h('span', null, 'y(t)'), value),
            ),
            h('div', { class: 'hb-panel' }, wrap),
          ),
        ),
        h(
          'div',
          { class: 'hb-swatches' },
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#F6F2E7' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '70%'),
              '标本白',
              h('i', null, '#F6F2E7'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#2A4D3E' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '22%'),
              '森林绿',
              h('i', null, '#2A4D3E'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#C98A2E' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '8%'),
              '琥珀金',
              h('i', null, '#C98A2E'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hb-pills' },
          h('span', { class: 'hb-pill' }, 'LTI system'),
          h('span', { class: 'hb-pill' }, 'impulse response h(t)'),
          h('span', { class: 'hb-pill' }, 'convolution integral'),
          h('span', { class: 'hb-pill' }, 'weighted memory'),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, '03 / CONVOLUTION'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
