import { h, mathBlock, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawSamplingTime, makeCanvas } from '../figures';
import type { Ink } from '../figures';
import { slider } from '../ui';

const UKIYO: Ink = {
  ink: '#1E4663',
  accent: '#CC3B2E',
  accent2: '#7C8F7A',
  muted: '#8A8172',
  grid: 'rgba(30,70,99,0.14)',
  paper: '#F3ECD8',
};

const wave =
  'M0,60 C50,60 70,26 110,26 S170,60 210,60 S250,94 290,94 S350,60 390,60 S430,26 470,26 S530,60 570,60 S610,94 650,94 S710,60 750,60 S790,26 830,26 S890,60 930,60 S970,94 1000,94';

const stems = [40, 130, 220, 310, 400, 490, 580, 670, 760, 850, 940].map(
  (x) => {
    const t = (x / 1000) * Math.PI * 4;
    const y = 60 - Math.sin(t) * 34;
    return { x, y };
  },
);

export const hSampling: SlideMeta = {
  id: 'sampling',
  chapter: '采样',
  title: '离散的切片 · 采样与混叠',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 110 秒。浮世绘的刻版把连续的浪切成平面色块，正好对应采样：用有限个离散点保存连续信号。\n\n信号固定 3 Hz，拖动采样率。fs 低于 6 Hz 时，出现一个更慢的假正弦，这就是混叠。强调抗混叠滤波器必须在采样之前；采样之后无法恢复。\n\n色板取自浮世绘：和纸米 70%、浮世蓝 22%、印章红 8%。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'handbook';
    const canvas = makeCanvas(700, 380);
    const fsText = h('strong', null, '4.0');
    const aliasText = h('strong', null, '1.0');
    const state = h('span', { class: 'hb-state' }, '混叠');

    const draw = (fs: number) => {
      drawSamplingTime(canvas, fs, UKIYO);
      const alias = Math.abs(3 - Math.round(3 / fs) * fs);
      fsText.textContent = fs.toFixed(1);
      aliasText.textContent = fs < 6 ? `${alias.toFixed(2)} Hz` : '—';
      state.textContent = fs < 6 ? '混叠' : '可恢复';
      state.dataset.state = fs < 6 ? 'bad' : 'good';
    };
    draw(4);

    const { wrap, input } = slider('采样率 fs', 2, 18, 0.5, 4);
    input.addEventListener(
      'input',
      () => {
        draw(Number(input.value));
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
          h('span', null, 'DESIGN HANDBOOK / 03'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '02'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '离散的切片 · 采样与混叠'),
            h('p', { class: 'hb-en' }, 'Ukiyo-e · Sampling & Aliasing'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '适用'),
            '采样 / 离散信号',
            h('br'),
            '用有限点保存连续世界',
          ),
        ),
        h(
          'div',
          { class: 'hb-main' },
          h(
            'figure',
            { class: 'hb-visual hb-visual--ukiyo' },
            h(
              'div',
              { class: 'hb-ui' },
              h(
                'div',
                { class: 'hb-ui__nav' },
                h('b', null, '浮世画廊'),
                h('span', null, '展览 · 版画 · 工艺'),
              ),
              h(
                'div',
                { class: 'hb-ui__hero' },
                h('h3', null, '离散的', h('br'), h('em', null, '切片')),
                h('p', null, '用有限个点，保存连续世界'),
                h('span', { class: 'hb-ui__cta' }, '调节采样率 →'),
              ),
            ),
            h('span', { class: 'hb-visual__badge' }, 'SAMPLING'),
            svg(
              'svg',
              {
                class: 'hb-visual__signal',
                viewBox: '0 0 1000 120',
                preserveAspectRatio: 'none',
                'aria-hidden': 'true',
              },
              svg('path', { d: wave }),
              ...stems.map(({ x, y }) =>
                svg('circle', {
                  cx: x,
                  cy: y,
                  r: 3.2,
                  fill: '#F3ECD8',
                  stroke: '#CC3B2E',
                  'stroke-width': '1.6',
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
              h('span', { class: 'hb-panel__label' }, 'Nyquist criterion'),
              mathBlock('f_s > 2 f_{\\max}', false),
              h('p', null, '采样率必须高于信号最高频率的两倍，复制谱才不会压进基带。'),
            ),
            h(
              'div',
              { class: 'hb-panel' },
              wrap,
              h(
                'div',
                { class: 'hb-readout' },
                h('span', null, 'fs'),
                fsText,
                h('span', null, 'Hz'),
                h('span', null, '·'),
                h('span', null, '混叠'),
                aliasText,
                state,
              ),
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
            h('div', { class: 'hb-swatch__chip', style: { background: '#F3ECD8' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '70%'),
              '和纸米',
              h('i', null, '#F3ECD8'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#1E4663' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '22%'),
              '浮世蓝',
              h('i', null, '#1E4663'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#CC3B2E' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '8%'),
              '印章红',
              h('i', null, '#CC3B2E'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hb-pills' },
          h('span', { class: 'hb-pill' }, 'Nyquist rate'),
          h('span', { class: 'hb-pill' }, 'aliasing'),
          h('span', { class: 'hb-pill' }, 'discrete-time sequence'),
          h('span', { class: 'hb-pill' }, 'anti-aliasing filter'),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, '02 / SAMPLING'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
