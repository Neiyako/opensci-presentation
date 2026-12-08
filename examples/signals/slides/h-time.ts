import { h, mathBlock, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';

const path =
  'M0,58 C40,58 52,18 84,18 S126,58 160,58 S194,98 230,98 S272,58 306,58 S340,18 376,18 S418,58 452,58 S486,98 520,98 S560,58 596,58 S632,18 668,18 S710,58 744,58 S778,98 814,98 S856,58 890,58 S926,18 962,18 S1004,58 1000,58';

export const hTime: SlideMeta = {
  id: 'time',
  chapter: '时域',
  title: '连续时间 · 水面的连续波形',
  kind: '章节',
  transition: 'fade',
  notes:
    '约 90 秒。以莫奈的睡莲作为「连续时间」的视觉隐喻：水面在每一个瞬间都有值，波形也一样。\n\n这一页采用杂志跨页：图像占左侧，文字纸片压住图像右缘，像一篇艺术评论。强调：连续不是「采样得很密」，而是在每个实数时刻都有定义。\n\n色板取自莫奈：柔雾白 70%、睡莲青 22%、丁香紫 8%。',
  factory: ({ root }) => {
    root.dataset.style = 'handbook';
    root.append(
      h(
        'div',
        { class: 'hb-page hb-time' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 02'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '01'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '连续时间 · 水面的连续波形'),
            h('p', { class: 'hb-en' }, 'Monet Waterlily · Continuous Time'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '适用'),
            '时域 / 连续信号',
            h('br'),
            '每个瞬间都有定义',
          ),
        ),
        h(
          'div',
          { class: 'hb-mag' },
          h(
            'figure',
            { class: 'hb-mag__plate hb-visual--monet' },
            h(
              'div',
              { class: 'hb-ui' },
              h(
                'div',
                { class: 'hb-ui__nav' },
                h('b', null, 'Giverny Studio'),
                h('span', null, 'Exhibitions · Works · Journal'),
              ),
              h(
                'div',
                { class: 'hb-ui__hero' },
                h('h3', null, '连续的', h('br'), h('em', null, '时间')),
                h('p', null, 'x(t) 在每一个实数时刻都有定义'),
              ),
            ),
            h('span', { class: 'hb-visual__badge' }, 'CONTINUOUS-TIME'),
            svg(
              'svg',
              {
                class: 'hb-visual__signal',
                viewBox: '0 0 1000 116',
                preserveAspectRatio: 'none',
                'aria-hidden': 'true',
              },
              svg('path', { d: path }),
            ),
          ),
          h(
            'div',
            { class: 'hb-mag__col' },
            h('p', { class: 'hb-mag__kicker' }, 'FIELD NOTE / 01'),
            h('h3', { class: 'hb-mag__title' }, '连续的', h('em', null, '时间')),
            h(
              'p',
              { class: 'hb-mag__body' },
              '水面在每一个瞬间都有值。连续信号也一样：不是「采样得密」，而是处处有定义。',
            ),
            h('div', { class: 'hb-mag__math' }, mathBlock('x(t),\\quad t\\in\\mathbb{R}', false)),
            h(
              'div',
              { class: 'hb-probes' },
              h('p', null, h('b', null, 'δ(t)'), ' 冲激 · 系统的探针'),
              h('p', null, h('b', null, 'u(t)'), ' 阶跃 · 从 0 到 1'),
              h('p', null, h('b', null, 'e^{jωt}'), ' 复指数 · 频域语言'),
            ),
            h(
              'div',
              { class: 'hb-mag__palette' },
              h(
                'div',
                null,
                h('i', { style: { background: '#F4F5F0' } }),
                h('span', null, '70% 柔雾白 · #F4F5F0'),
              ),
              h(
                'div',
                null,
                h('i', { style: { background: '#4A746E' } }),
                h('span', null, '22% 睡莲青 · #4A746E'),
              ),
              h(
                'div',
                null,
                h('i', { style: { background: '#B898C8' } }),
                h('span', null, '8% 丁香紫 · #B898C8'),
              ),
            ),
          ),
          h(
            'div',
            { class: 'hb-mag__caption' },
            h('span', null, 'PLATE 01 / CLAUDE MONET · PUBLIC DOMAIN'),
          ),
        ),
        h(
          'div',
          { class: 'hb-pills' },
          h('span', { class: 'hb-pill' }, 'continuous-time signal'),
          h('span', { class: 'hb-pill' }, 'unit impulse δ(t)'),
          h('span', { class: 'hb-pill' }, 'complex exponential'),
          h('span', { class: 'hb-pill' }, 'function of a real variable'),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, '01 / TIME DOMAIN'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
