import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawHarmonics, makeCanvas } from '../figures';
import type { Ink } from '../figures';
import { slider } from '../ui';

const PRINT: Ink = {
  ink: '#6B1D2F',
  accent: '#2B7BBB',
  accent2: '#E8B44A',
  muted: '#8A8172',
  grid: 'rgba(107,29,47,0.12)',
  paper: '#FBF0EA',
};

export const hFrequency: SlideMeta = {
  id: 'frequency',
  chapter: '频域',
  title: '正弦的合唱 · 傅里叶级数',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 110 秒。法式丝网印的叠色与频谱是同一件事：复杂图形由几层简单的色版叠出来，复杂波形由几层简单的正弦叠出来。\n\n拖动项数，时域轮廓很快接近方波，但跳变处的 9% 过冲不会消失。这是截断的代价，不是计算错误。\n\n色板取自法式丝网：奶油白 70%、暗酒红 22%、海盐蓝 8%。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'handbook';
    const canvas = makeCanvas(720, 430);
    const value = h('strong', null, '9');
    const draw = (n: number) => {
      drawHarmonics(canvas, n, PRINT);
      value.textContent = String(n);
    };
    draw(9);

    const { wrap, input } = slider('奇次谐波项数 n', 1, 49, 2, 9);
    input.addEventListener(
      'input',
      () => {
        const n = Number(input.value);
        draw(n);
      },
      { signal },
    );

    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 05'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '04'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '正弦的合唱 · 傅里叶级数'),
            h('p', { class: 'hb-en' }, 'Screenprint · Fourier Series'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '适用'),
            '频域 / 谐波',
            h('br'),
            '复杂 = 一组简单的和',
          ),
        ),
        h(
          'div',
          { class: 'hb-main' },
          h(
            'figure',
            { class: 'hb-visual hb-visual--screenprint' },
            h(
              'div',
              { class: 'hb-ui' },
              h(
                'div',
                { class: 'hb-ui__nav' },
                h('b', null, 'Le Salon'),
                h('span', null, '活动 · 播客 · 期刊'),
              ),
              h(
                'div',
                { class: 'hb-ui__hero' },
                h('h3', null, '正弦的', h('br'), h('em', null, '合唱')),
                h('p', null, '复杂波形，是一组简单的和'),
                h('span', { class: 'hb-ui__cta' }, '增加谐波 →'),
              ),
            ),
            h('span', { class: 'hb-visual__badge' }, 'FOURIER'),
            h(
              'div',
              { class: 'hb-spectrum', 'aria-hidden': 'true' },
              ...Array.from({ length: 26 }, (_, i) =>
                h('i', {
                  style: {
                    height: `${18 + (1 / Math.sqrt(i + 1)) * 64 + (i % 3) * 4}px`,
                  },
                }),
              ),
            ),
          ),
          h(
            'aside',
            { class: 'hb-side' },
            h(
              'div',
              { class: 'hb-panel' },
              h('span', { class: 'hb-panel__label' }, 'Partial sum'),
              mathBlock('S_N(t)=\\frac{4}{\\pi}\\sum_{k\\ odd}^{N}\\frac{\\sin kt}{k}', false),
              h('p', null, '只取奇次谐波。幅度按 1/k 衰减，跳变处保留约 9% 的吉布斯过冲。'),
            ),
            h(
              'div',
              { class: 'hb-panel' },
              h('div', { class: 'hb-readout' }, h('span', null, '前 n 项'), value),
              wrap,
            ),
            h('div', { class: 'hb-panel hb-panel--tight' }, canvas),
          ),
        ),
        h(
          'div',
          { class: 'hb-swatches' },
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#FBF0EA' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '70%'),
              '奶油白',
              h('i', null, '#FBF0EA'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#6B1D2F' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '22%'),
              '暗酒红',
              h('i', null, '#6B1D2F'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#2B7BBB' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '8%'),
              '海盐蓝',
              h('i', null, '#2B7BBB'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hb-pills' },
          h('span', { class: 'hb-pill' }, 'Fourier series'),
          h('span', { class: 'hb-pill' }, 'odd harmonics'),
          h('span', { class: 'hb-pill' }, '1/k roll-off'),
          h('span', { class: 'hb-pill' }, 'Gibbs overshoot'),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, '04 / FREQUENCY DOMAIN'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
