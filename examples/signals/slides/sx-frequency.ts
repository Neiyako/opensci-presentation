import { createStage, h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawHarmonics, drawSpectrumBars, makeCanvas } from '../figures';
import { CELESTIAL } from '../palette';
import { buildSpectralBars } from '../sx-scene';

export const sxFrequency: SlideMeta = {
  id: 'frequency',
  chapter: '频域',
  title: '频域 · 方波是一把梳子',
  kind: '概念',
  transition: 'fade',
  notes:
    '约 110 秒。左边是时域：奇次谐波一项项叠上去，方波的棱角越来越硬，但过冲始终存在——吉布斯现象。右边是同一件事的频域写法：只有 1、3、5、7… 这些位置有谱线，幅度按 1/k 衰减。\n\n拖动滑块改变项数，两边同步更新。底部是 Three.js 实时谱柱，随演讲缓慢起伏；它只是气氛，不是数据。\n\n一句话：频域不是另一个世界，它是同一信号的另一种记账方式。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    root.dataset.style = 'sx';

    const harmonics = makeCanvas(720, 430);
    const spectrum = makeCanvas(380, 430);
    drawHarmonics(harmonics, 7, CELESTIAL);
    drawSpectrumBars(spectrum, 7, CELESTIAL);

    const nOut = h('span', { class: 'sx-mono' }, '7');
    const slider = h('input', {
      class: 'sx-slider',
      type: 'range',
      min: '1',
      max: '31',
      step: '2',
      value: '7',
      'aria-label': '谐波项数',
    }) as HTMLInputElement;
    slider.addEventListener('input', () => {
      const n = Number(slider.value);
      drawHarmonics(harmonics, n, CELESTIAL);
      drawSpectrumBars(spectrum, n, CELESTIAL);
      nOut.textContent = String(n);
    });

    const stageCanvas = h('canvas', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
    let stage: ReturnType<typeof createStage> | null = null;
    try {
      stage = createStage(ctx, stageCanvas, {
        fov: 40,
        position: [0, 1.05, 3.6],
        target: [0, 0.2, 0],
        controls: false,
        background: null,
      });
      const bars = buildSpectralBars();
      stage.scene.add(bars.group);
      stage.setOnFrame((_dt, elapsed) => bars.update(reducedMotion ? 0.8 : elapsed));
      stage.render();
      if (!reducedMotion) stage.start();
    } catch (error) {
      console.warn('[signals] spectral stage unavailable', error);
    }

    root.append(
      h(
        'div',
        { class: 'sx-page sx-freq' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / 04'),
          h('span', null, 'FOURIER · 谐波'),
        ),
        h(
          'h2',
          { class: 'sx-freq__title' },
          '频域',
          h('em', null, '方波是一把梳子'),
        ),
        h('div', { class: 'sx-freq__scene' }, harmonics),
        h('div', { class: 'sx-freq__spectrum' }, spectrum),
        h('div', { class: 'sx-freq__bars' }, stageCanvas),
        h(
          'div',
          { class: 'sx-card sx-freq__panel' },
          h('span', { class: 'sx-card__label' }, 'PARTIAL SUM · 奇次谐波'),
          h('div', { class: 'sx-freq__math' }, mathBlock('x(t)=\\frac{4}{\\pi}\\sum_{k\\ \\text{odd}}\\frac{\\sin k\\omega t}{k}', false)),
          h('div', { class: 'sx-slider-row' }, h('span', null, 'N'), slider, nOut),
          h('p', null, '只取奇次项。项数越多，边沿越陡；过冲约 9%，不会消失。'),
        ),
        h(
          'div',
          { class: 'sx-hand', style: { position: 'absolute', left: '452px', top: '510px', fontSize: '28px' } },
          '棱角越硬，梳齿越密。',
        ),
        h(
          'div',
          {
            class: 'sx-plate sx-plate--round-lg mat--celestial',
            style: { right: '6px', top: '40px', transform: 'rotate(-4deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 05'),
          h('span', { class: 'sx-plate__caption' }, 'CELESTIAL CHART', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--midcentury',
            style: {
              right: '30px',
              top: '316px',
              width: '130px',
              height: '166px',
              transform: 'rotate(3deg)',
              backgroundPosition: '40% 40%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '05b'),
        ),
      ),
    );

    return {
      dispose() {
        stage?.dispose();
      },
    };
  },
};
