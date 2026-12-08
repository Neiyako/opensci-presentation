import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import type { Ink } from '../figures';
import { drawAliasing, drawSamplingTime, makeCanvas } from '../figures';

const UKIYO_INK: Ink = {
  ink: '#F6ECD8',
  accent: '#E8603C',
  accent2: '#E8C675',
  muted: '#9FB0C8',
  grid: 'rgba(246, 236, 216, 0.10)',
  paper: '#0A1E38',
};

export const sxSampling: SlideMeta = {
  id: 'sampling',
  chapter: '采样',
  title: '采样 · 把连续折成序列',
  kind: '概念',
  transition: 'fade',
  notes:
    '约 100 秒。整页是浮世绘语言：普鲁士蓝与朱红的渐变、青海波纹样、三件木版画素材。素材只做装饰，波形数据才是主角。\n\n拖动滑块，采样率从 2 Hz 推到 16 Hz。当 fs 低于 6 Hz，右边的小图会显示频谱复制折叠回来，下面的虚线重建出一条完全错误的慢波——这就是混叠。\n\n不要先讲公式。先让观众看见「采样点连错了」。再把奈奎斯特条件写在底部横带上。连续波形是 3 Hz 正弦，所以 2fmax = 6 Hz。',
  factory: ({ root }) => {
    root.dataset.style = 'sx';

    const wave = makeCanvas(700, 380);
    const alias = makeCanvas(540, 360);
    drawSamplingTime(wave, 4, UKIYO_INK);
    drawAliasing(alias, 4, UKIYO_INK);

    const readout = h('strong', null, '4.0');
    const state = h('span', { class: 'sx-state', 'data-state': 'bad' }, '混叠');
    const verdict = h(
      'p',
      { class: 'sx-sampling__verdict' },
      '采样点连成了一条更慢的波。',
    );

    const slider = h('input', {
      class: 'sx-slider',
      type: 'range',
      min: '2',
      max: '16',
      step: '0.5',
      value: '4',
      'aria-label': '采样率 fs',
    }) as HTMLInputElement;

    const redraw = (fs: number) => {
      drawSamplingTime(wave, fs, UKIYO_INK);
      drawAliasing(alias, fs, UKIYO_INK);
      readout.textContent = fs.toFixed(1);
      const ok = fs >= 6;
      state.textContent = ok ? '可重建' : '混叠';
      state.dataset.state = ok ? 'ok' : 'bad';
      verdict.textContent = ok
        ? '采样点足以还原原来的 3 Hz 正弦。'
        : '采样点连成了一条更慢的波。';
    };
    slider.addEventListener('input', () => redraw(Number(slider.value)));

    root.append(
      h(
        'div',
        { class: 'sx-page sx-sampling' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / 02'),
          h('span', null, 'SAMPLING · 离散化'),
        ),
        h(
          'h2',
          { class: 'sx-sampling__title' },
          '采样',
          h('em', null, '折成序列'),
        ),
        h('div', { class: 'sx-sampling__plot' }, wave),
        h(
          'div',
          { class: 'sx-card sx-card--ticket sx-sampling__panel' },
          h('span', { class: 'sx-card__label' }, 'SAMPLING RATE · fs'),
          h(
            'div',
            { class: 'sx-sampling__read' },
            h('span', null, 'fmax = 3 Hz · 奈奎斯特 6 Hz'),
            h('span', null, readout, h('small', null, ' Hz')),
          ),
          slider,
          h(
            'div',
            { class: 'sx-sampling__read' },
            state,
            h('span', { class: 'sx-mono' }, 'fs ≥ 2fmax ?'),
          ),
          verdict,
        ),
        h(
          'div',
          { class: 'sx-sampling__aliasing' },
          alias,
          h('div', { class: 'sx-caption' }, 'SPECTRUM COPIES · 频谱复制与折叠'),
        ),
        h(
          'div',
          { class: 'sx-sampling__band' },
          h('i', null),
          h('span', null, 'NYQUIST–SHANNON · 采样定理：fs ≥ 2 fmax'),
          h('span', { style: { left: 'auto', right: '72px' } }, 'fmax = 3 Hz'),
        ),
        h(
          'div',
          {
            class: 'sx-plate sx-plate--arch mat--ukiyo',
            style: { right: '10px', top: '80px', width: '300px', height: '370px', transform: 'rotate(-2.2deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 03'),
          h('span', { class: 'sx-plate__caption' }, 'UKIYO-E WOODBLOCK', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
      ),
    );
  },
};
