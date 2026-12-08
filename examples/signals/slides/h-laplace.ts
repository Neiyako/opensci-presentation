import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawImpulseResponse, makeCanvas } from '../figures';
import type { Ink } from '../figures';
import { chip } from '../ui';

const FILM: Ink = {
  ink: '#101113',
  accent: '#B0762C',
  accent2: '#6E7F73',
  muted: '#8A8172',
  grid: 'rgba(16,17,19,0.12)',
  paper: '#EFECE6',
};

const cases = [
  { sigma: -0.6, label: 'σ = −0.6', verdict: '稳定', desc: '极点落在左半平面，包络指数衰减。' },
  { sigma: 0, label: 'σ = 0', verdict: '临界', desc: '极点停在虚轴上，等幅振荡，不收敛。' },
  { sigma: 0.3, label: 'σ = +0.3', verdict: '不稳定', desc: '极点进入右半平面，响应发散。' },
];

export const hLaplace: SlideMeta = {
  id: 'laplace',
  chapter: '复平面',
  title: '时间的痕迹 · 极点与稳定性',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 100 秒。胶片的银盐在时间里留下痕迹，极点则在复平面上留下系统的性格。切换三个 σ，观察冲激响应的包络。\n\n结论只有一句：极点实部的符号决定稳定性。虚轴是边界，临界稳定经不起扰动。\n\n色板取自胶片：相纸灰 70%、暗房棕 22%、胶片橙 8%。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'handbook';
    const canvas = makeCanvas(620, 420);
    const verdict = h('strong', { class: 'hb-verdict' }, '稳定');
    const desc = h('p', null, cases[0].desc);
    let active = 0;

    const buttons = cases.map((c, i) => {
      const b = chip(c.label, i === 0);
      b.addEventListener(
        'click',
        () => {
          active = i;
          buttons.forEach((btn, j) => {
            btn.classList.toggle('is-active', j === i);
            btn.setAttribute('aria-pressed', String(j === i));
          });
          sync();
        },
        { signal },
      );
      return b;
    });

    const sync = () => {
      const c = cases[active];
      drawImpulseResponse(canvas, c.sigma, FILM);
      verdict.textContent = c.verdict;
      verdict.dataset.state = c.verdict;
      desc.textContent = c.desc;
    };
    sync();

    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 06'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '05'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '时间的痕迹 · 极点与稳定性'),
            h('p', { class: 'hb-en' }, 'Film Archive · Poles & Stability'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '适用'),
            '复频域 / 稳定性',
            h('br'),
            '实部决定包络',
          ),
        ),
        h(
          'div',
          { class: 'hb-main' },
          h(
            'figure',
            { class: 'hb-visual hb-visual--noir' },
            h(
              'div',
              { class: 'hb-ui' },
              h(
                'div',
                { class: 'hb-ui__nav' },
                h('b', null, '35MM ARCHIVE'),
                h('span', null, '相册 · 随笔 · 器材'),
              ),
              h(
                'div',
                { class: 'hb-ui__hero' },
                h('h3', null, '时间的', h('br'), h('em', null, '痕迹')),
                h('p', null, '极点实部的符号，决定响应的命运'),
                h('span', { class: 'hb-ui__cta' }, '切换极点 →'),
              ),
            ),
            h('span', { class: 'hb-visual__badge' }, 'STABILITY'),
            h(
              'div',
              { class: 'hb-poles', 'aria-hidden': 'true' },
              h('i', { class: 'hb-poles__axis hb-poles__axis--x' }),
              h('i', { class: 'hb-poles__axis hb-poles__axis--y' }),
              h('i', { class: 'hb-poles__stable' }),
              h('i', { class: 'hb-poles__x hb-poles__x--a' }),
              h('i', { class: 'hb-poles__x hb-poles__x--b' }),
            ),
          ),
          h(
            'aside',
            { class: 'hb-side' },
            h(
              'div',
              { class: 'hb-panel' },
              h('span', { class: 'hb-panel__label' }, 'Pole placement'),
              mathBlock('H(s)=\\frac{1}{(s-\\sigma)^2+4}', false),
              h('div', { class: 'sg-seg', style: { display: 'flex', gap: '6px', marginTop: '8px' } }, ...buttons),
            ),
            h(
              'div',
              { class: 'hb-panel' },
              h('span', { class: 'hb-panel__label' }, 'Verdict'),
              verdict,
              desc,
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
            h('div', { class: 'hb-swatch__chip', style: { background: '#101113' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '70%'),
              '夜黑',
              h('i', null, '#101113'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#E9E4D9' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '22%'),
              '银幕白',
              h('i', null, '#E9E4D9'),
            ),
          ),
          h(
            'figure',
            { class: 'hb-swatch' },
            h('div', { class: 'hb-swatch__chip', style: { background: '#D2A24C' } }),
            h(
              'figcaption',
              { class: 'hb-swatch__meta' },
              h('span', { class: 'hb-swatch__pct' }, '8%'),
              '光束金',
              h('i', null, '#D2A24C'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'hb-pills' },
          h('span', { class: 'hb-pill' }, 'Laplace transform'),
          h('span', { class: 'hb-pill' }, 'pole plane'),
          h('span', { class: 'hb-pill' }, 'exponential envelope'),
          h('span', { class: 'hb-pill' }, 'BIBO stability'),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, '05 / COMPLEX PLANE'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
