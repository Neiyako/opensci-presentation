import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawHarmonics, drawSpectrumBars, makeCanvas } from '../figures';
import { CELESTIAL } from '../palette';
import { pageFoot, pageHead, slider } from '../ui';

export const fourierBuild: SlideMeta = {
  id: 'fourier-build',
  chapter: '频谱',
  title: '方波，是无穷个正弦的和',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 120 秒。拖动滑块增加奇次谐波，时域轮廓迅速接近方波，但跳变处的过冲始终存在。\n\n关键区分：9% 的吉布斯过冲不是「算错了」，而是有限项截断的必然结果。增加项数只会让过冲更窄，不会让它消失。\n\n右侧频谱用 1/k 衰减解释为什么高频项越来越不重要，但也正是这些项负责跳变的陡峭边缘。不要声称「无穷项就等于方波」而不提收敛条件。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'celestial-chart';

    const timeCanvas = makeCanvas(720, 430);
    const freqCanvas = makeCanvas(380, 430);
    const nInit = 9;
    const draw = (n: number) => {
      drawHarmonics(timeCanvas, n, CELESTIAL);
      drawSpectrumBars(freqCanvas, n, CELESTIAL);
    };
    draw(nInit);

    const { wrap, input, read } = slider('奇次谐波项数 n', 1, 49, 2, nInit);
    const cap = h('strong', { class: 'sg-readout__value' }, `n = ${nInit}`);
    const sync = () => {
      const n = Number(input.value);
      read.textContent = String(n);
      cap.textContent = `n = ${n}`;
      draw(n);
    };
    input.addEventListener('input', sync, { signal });

    root.append(
      h(
        'div',
        { class: 'sg-page sg-fourier' },
        pageHead('05', 'FOURIER SERIES / 频谱', '课程汇报 · 频域'),
        h(
          'div',
          { class: 'sg-fourier__head' },
          h(
            'div',
            null,
            h('h2', { class: 'sg-title' }, '方波，是', h('em', null, '无穷个正弦'), '的和'),
            mathBlock('S_N(t)=\\frac{4}{\\pi}\\sum_{k\\ \\mathrm{odd}}^{N}\\frac{\\sin kt}{k}', false),
          ),
          h(
            'div',
            { class: 'sg-fourier__controls' },
            wrap,
            h('span', { class: 'sg-readout' }, cap),
          ),
        ),
        h(
          'div',
          { class: 'sg-fourier__body' },
          h(
            'div',
            { class: 'sg-fourier__panel' },
            timeCanvas,
            h('p', { class: 'sg-figcap' }, '虚线：理想方波 · 实线：前 n 项部分和'),
          ),
          h(
            'div',
            { class: 'sg-fourier__panel sg-fourier__panel--narrow' },
            freqCanvas,
            h('p', { class: 'sg-figcap' }, '奇次谐波幅度按 1/k 衰减'),
          ),
        ),
        h(
          'div',
          { class: 'sg-fourier__notes' },
          h('p', null, h('strong', null, '轮廓很快出现，'), '前几项就能看出方波的骨架。'),
          h('p', null, h('strong', null, '过冲不会消失，'), '跳变处约 9% 的吉布斯过冲，是截断的代价。'),
          h('p', null, h('strong', null, '高频负责边缘，'), '幅度小，却决定波形跳得有多陡。'),
        ),
        pageFoot('同一个世界，六种写法 / 信号与系统', '05 — FOURIER'),
      ),
    );
  },
};
