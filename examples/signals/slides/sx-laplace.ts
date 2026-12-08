import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawImpulseResponse, drawPolePlane, makeCanvas } from '../figures';
import type { Ink } from '../figures';

const LAPLACE_INK: Ink = {
  ink: '#F2E6CC',
  accent: '#E8B45A',
  accent2: '#8FD8C3',
  muted: '#B9A67E',
  grid: 'rgba(210, 162, 76, 0.22)',
  paper: '#0D0C0A',
};

const STATES = [
  { sigma: -0.6, label: 'σ = −0.6', state: '稳定', desc: '极点落在左半平面，冲激响应 e^{σt} 随时间衰减。' },
  { sigma: 0, label: 'σ = 0', state: '临界', desc: '极点在虚轴上，响应等幅振荡，不衰减也不发散。' },
  { sigma: 0.35, label: 'σ = +0.35', state: '不稳定', desc: '极点越过虚轴，响应指数发散，系统失去有界输出。' },
];

export const sxLaplace: SlideMeta = {
  id: 'laplace',
  chapter: '复平面',
  title: '复平面 · 稳定性的几何',
  kind: '概念',
  transition: 'fade',
  notes:
    '约 100 秒。左边是 s 平面，一对共轭极点；右边是同一个极点对应的冲激响应。\n\n按三个按钮：σ = −0.6 时极点在左半平面，响应衰减；σ = 0 时贴在虚轴上，等幅振荡；σ = +0.35 时越过虚轴，响应发散。稳定性不是算出来的，是「看」出来的：极点在哪一半平面。\n\n黑金配色取自老式示波器与铜版画，屏幕扫描线只是气氛。',
  factory: ({ root }) => {
    root.dataset.style = 'sx';

    const plane = makeCanvas(500, 440);
    const response = makeCanvas(620, 420);
    drawPolePlane(plane, -0.6, LAPLACE_INK);
    drawImpulseResponse(response, -0.6, LAPLACE_INK);

    const verdict = h('div', { class: 'sx-verdict', 'data-state': '稳定' }, '稳定');
    const desc = h('p', { class: 'sx-pole__desc' }, STATES[0].desc);

    const buttons = STATES.map((item, index) => {
      const button = h(
        'button',
        {
          class: `sx-btn${index === 0 ? ' is-active' : ''}`,
          type: 'button',
          onclick: () => {
            drawPolePlane(plane, item.sigma, LAPLACE_INK);
            drawImpulseResponse(response, item.sigma, LAPLACE_INK);
            verdict.textContent = item.state;
            verdict.dataset.state = item.state;
            desc.textContent = item.desc;
            buttons.forEach((b, i) => b.classList.toggle('is-active', i === index));
          },
        },
        item.label,
      );
      return button;
    });

    root.append(
      h(
        'div',
        { class: 'sx-page sx-pole' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / 05'),
          h('span', null, 'LAPLACE · s 平面'),
        ),
        h(
          'div',
          { class: 'sx-pole__head' },
          h('h2', null, '复平面'),
          h('span', null, 'STABILITY IS GEOMETRY · 左半平面 = 稳定'),
        ),
        h(
          'div',
          { class: 'sx-pole__frame' },
          h('div', { class: 'sx-pole__scene' }, plane),
          h('div', { class: 'sx-pole__response' }, response),
        ),
        h(
          'div',
          { class: 'sx-pole__bottom' },
          verdict,
          desc,
          h('div', { class: 'sx-pole__buttons' }, ...buttons),
          h('div', { class: 'sx-pole__math' }, mathBlock('\\sigma < 0 \\;\\Longleftrightarrow\\; \\text{stable}', false)),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--noir',
            style: { right: '34px', top: '8px', width: '300px', height: '190px', transform: 'rotate(1.6deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 06'),
          h('span', { class: 'sx-plate__caption' }, 'FILM NOIR TITLE', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--analog',
            style: {
              left: '72px',
              bottom: '128px',
              width: '150px',
              height: '190px',
              transform: 'rotate(-2.4deg)',
              backgroundPosition: '42% 46%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '06b'),
        ),
      ),
    );
  },
};
