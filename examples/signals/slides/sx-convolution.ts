import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawConvolution, makeCanvas } from '../figures';
import type { Ink } from '../figures';


const CONV_INK: Ink = {
  ink: '#FFF3DA',
  accent: '#FFC46B',
  accent2: '#8FD8C3',
  muted: '#C9A97A',
  grid: 'rgba(255, 200, 120, 0.12)',
  paper: '#2A1A06',
};

const convValue = (t: number) => {
  const a = Math.max(0, t - 1);
  const b = Math.max(0, t);
  return 0.5 * (Math.exp(-2 * a) - Math.exp(-2 * b));
};

export const sxConvolution: SlideMeta = {
  id: 'convolution',
  chapter: '卷积',
  title: '卷积 · 翻转、平移、叠加',
  kind: '概念',
  transition: 'fade',
  notes:
    '约 100 秒。卷积最容易被讲成公式，其实它是一个动作：把 h 翻转，沿着 τ 轴平移 t，再看两块波形重叠的面积。\n\n拖动滑块，重叠加亮的部分就是 y(t)。下面的曲线不是另算的，它是每一帧重叠面积的轨迹。\n\nx(τ) 是宽 1 的矩形，h(τ) 是衰减指数；它们的卷积先升后降，在 t=1 处达到峰值。左侧三步是同一动作的三个瞬间。',
  factory: ({ root }) => {
    root.dataset.style = 'sx';

    const scene = makeCanvas(1200, 430);
    drawConvolution(scene, 0.8, CONV_INK);

    const tOut = h('span', { class: 'sx-mono' }, '0.80');
    const yOut = h('span', { class: 'sx-mono' }, convValue(0.8).toFixed(3));

    const slider = h('input', {
      class: 'sx-slider',
      type: 'range',
      min: '0',
      max: '2.2',
      step: '0.01',
      value: '0.8',
      'aria-label': '平移量 t',
    }) as HTMLInputElement;

    slider.addEventListener('input', () => {
      const t = Number(slider.value);
      drawConvolution(scene, t, CONV_INK);
      tOut.textContent = t.toFixed(2);
      yOut.textContent = convValue(t).toFixed(3);
    });

    root.append(
      h(
        'div',
        { class: 'sx-page sx-conv' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / 03'),
          h('span', null, 'CONVOLUTION · 重叠'),
        ),
        h(
          'h2',
          { class: 'sx-conv__title' },
          '卷积',
          h('em', null, '翻转 · 平移 · 叠加'),
        ),
        h('p', { class: 'sx-conv__en' }, 'y(t) = ∫ x(τ) h(t−τ) dτ'),
        h('div', { class: 'sx-conv__scene' }, scene),
        h(
          'div',
          { class: 'sx-conv__steps' },
          h('div', { class: 'sx-step sx-card--slip' }, h('b', null, 'STEP 01'), h('span', null, '翻转 h(τ)')),
          h('div', { class: 'sx-step sx-card--ticket' }, h('b', null, 'STEP 02'), h('span', null, '平移 t')),
          h('div', { class: 'sx-step sx-card--cut' }, h('b', null, 'STEP 03'), h('span', null, '相乘积分')),
        ),
        h(
          'div',
          { class: 'sx-card sx-card--paper sx-card--cut sx-conv__panel' },
          h('span', { class: 'sx-card__label' }, 'OVERLAP AREA · y(t)'),
          h('div', { class: 'sx-conv__value' }, yOut),
          h('div', { class: 'sx-slider-row' }, h('span', null, 't'), slider, tOut),
          h('p', { class: 'sx-conv__note' }, '拖动滑块：两段波形的重叠面积，就是这一时刻的输出。'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--herbarium',
            style: { right: '40px', top: '44px', width: '250px', height: '340px', transform: 'rotate(2deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 04'),
          h('span', { class: 'sx-plate__caption' }, 'BOTANICAL HERBARIUM', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--engraving',
            style: {
              left: '1244px',
              top: '252px',
              width: '140px',
              height: '180px',
              transform: 'rotate(-3deg)',
              backgroundPosition: '40% 50%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '04b'),
        ),
        h(
          'div',
          { class: 'sx-hand', style: { position: 'absolute', left: '700px', top: '508px', fontSize: '28px' } },
          '重叠的部分，才有输出。',
        ),
      ),
    );
  },
};
