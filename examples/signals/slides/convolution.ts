import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawConvolution, makeCanvas } from '../figures';
import { CYANOTYPE } from '../palette';
import { pageFoot, pageHead, note, slider } from '../ui';

const steps: Array<[string, string]> = [
  ['1', '翻转'],
  ['2', '平移'],
  ['3', '相乘'],
  ['4', '积分'],
];

export const convolution: SlideMeta = {
  id: 'convolution',
  chapter: '卷积',
  title: '卷积：系统对过去的加权记忆',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 110 秒。这是全场第一个交互页。拖动滑块，t 增大时，翻转后的 h(t−τ) 向右平移，重叠面积先升后降。\n\n要讲清一个容易误解的点：卷积不是「两个函数相乘」，而是翻转、平移、相乘、积分四步。下方曲线 y(t) 是每一帧重叠面积连起来的轨迹。\n\n例子用矩形脉冲与指数衰减：人话就是「系统对刚过去的输入记得最清楚，越久越模糊」。不要在这里展开卷积定理，下一页频域再说。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'cyanotype-field';

    const canvas = makeCanvas(1200, 430);
    const t0 = 0.6;
    const draw = (t: number) => drawConvolution(canvas, t, CYANOTYPE);
    draw(t0);

    const { wrap, input, read } = slider('重叠位置 t', 0, 3, 0.01, t0);
    const yVal = h('strong', { class: 'sg-readout__value' }, '');
    const sync = () => {
      const t = Number(input.value);
      read.textContent = t.toFixed(2);
      const a = Math.max(0, t - 1);
      const b = Math.max(0, t);
      const y = 0.5 * (Math.exp(-2 * a) - Math.exp(-2 * b));
      yVal.textContent = y.toFixed(3);
      draw(t);
    };
    sync();
    input.addEventListener('input', sync, { signal });

    root.append(
      h(
        'div',
        { class: 'sg-page sg-conv' },
        pageHead('04', 'CONVOLUTION / 卷积'),
        h(
          'div',
          { class: 'sg-conv__head' },
          h('h2', { class: 'sg-title' }, '卷积：系统对过去的', h('em', null, '加权记忆')),
          mathBlock('y(t)=\\int_{-\\infty}^{\\infty} x(\\tau)\\,h(t-\\tau)\\,d\\tau', false),
        ),
        h(
          'div',
          { class: 'sg-conv__body' },
          h(
            'aside',
            { class: 'sg-conv__steps' },
            h('p', { class: 'sg-conv__steps-label' }, '四步，不是一步'),
            ...steps.map(([no, name]) =>
              h(
                'div',
                { class: 'sg-step' },
                h('span', { class: 'sg-step__no' }, no),
                h('span', { class: 'sg-step__name' }, name),
              ),
            ),
            h(
              'div',
              { class: 'sg-readout' },
              h('span', { class: 'sg-readout__label' }, 'y(t)'),
              yVal,
            ),
            h(
              'figure',
              { class: 'sg-aside-photo sg-aside-photo--cyanotype' },
              h('figcaption', null, 'REFERENCE / ANNA ATKINS, 1843'),
            ),
          ),
          h(
            'div',
            { class: 'sg-conv__stage' },
            canvas,
            h('div', { class: 'sg-conv__slider' }, wrap),
          ),
        ),
        note('冲激响应 h(t) 是系统的完整档案：知道它，就能算出任何输入的输出。'),
        pageFoot('同一个世界，六种写法 / 信号与系统', '04 — CONVOLUTION'),
      ),
    );
  },
};
