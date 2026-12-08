import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawDelta, drawOscilloscope, drawPhasor, drawStep, makeCanvas } from '../figures';
import { CYANOTYPE } from '../palette';

export const sxTime: SlideMeta = {
  id: 'time',
  chapter: '时域',
  title: '连续时间 · 每个瞬间都有值',
  kind: '章节',
  transition: 'fade',
  notes:
    '约 90 秒。整页只有一件主视觉：一条连续波形。它不是装饰，而是「连续」本身的定义——在每一个实数时刻，函数都有值。\n\n右侧三张探针卡分别对应 δ(t)、u(t)、e^{jωt}：冲激是系统的探针，阶跃是从无到有，复指数是频域的语言。三张卡故意错位，像随手钉在页面边缘的标本。\n\n右下角的莫奈是装饰贴纸，被框在圆形里，只提示「连续的水面」，不承担任何信息。',
  factory: ({ root }) => {
    root.dataset.style = 'sx';

    const scope = makeCanvas(1480, 560);
    drawOscilloscope(scope, 0.6, CYANOTYPE);

    const delta = makeCanvas(300, 190);
    drawDelta(delta, false, CYANOTYPE);
    const step = makeCanvas(300, 190);
    drawStep(step, false, CYANOTYPE);
    const phasor = makeCanvas(300, 190);
    drawPhasor(phasor, false, CYANOTYPE);

    const probe = (title: string, body: string, canvas: HTMLCanvasElement, shape: string) =>
      h(
        'div',
        { class: `sx-probe ${shape}` },
        h('div', { class: 'sx-probe__plot' }, canvas),
        h(
          'div',
          null,
          h('h4', null, title),
          h('p', null, body),
        ),
      );

    root.append(
      h(
        'div',
        { class: 'sx-page sx-time' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / 01'),
          h('span', null, 'TIME DOMAIN · 连续'),
        ),
        h('div', { class: 'sx-time__scene' }, scope),
        h('span', { class: 'sx-hand', style: { position: 'absolute', left: '686px', top: '486px', fontSize: '30px' } },
          '不是「采样得密」，而是处处有定义'),
        h(
          'h2',
          { class: 'sx-time__title' },
          '连续时间',
          h('br'),
          h('em', null, '每个瞬间'),
        ),
        h('p', { class: 'sx-time__meta' }, 'CONTINUOUS-TIME SIGNAL · x(t), t ∈ ℝ'),
        h('div', { class: 'sx-time__formula' }, mathBlock('x(t),\\quad t\\in\\mathbb{R}', false)),
        h(
          'div',
          { class: 'sx-time__cards' },
          probe('δ(t)', '冲激 · 系统的探针', delta, 'sx-card--slip'),
          probe('u(t)', '阶跃 · 从 0 到 1', step, 'sx-card--pill'),
          probe('e^{jωt}', '复指数 · 频域语言', phasor, 'sx-card--cut'),
        ),
        h(
          'div',
          {
            class: 'sx-plate sx-plate--round sx-plate--round-lg mat--monet',
            style: { right: '64px', top: '456px', transform: 'rotate(2deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 01'),
          h('span', { class: 'sx-plate__caption' }, 'CLAUDE MONET · WATER LILIES', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--ink',
            style: {
              left: '1176px',
              top: '556px',
              width: '150px',
              height: '200px',
              transform: 'rotate(-3.4deg)',
              backgroundPosition: '50% 50%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '01b'),
        ),
      ),
    );
  },
};
