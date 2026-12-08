import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawAliasing, drawSamplingTime, makeCanvas } from '../figures';
import { RISO } from '../palette';
import { pageFoot, pageHead, slider } from '../ui';

const SIGNAL_HZ = 3;

export const sampling: SlideMeta = {
  id: 'sampling',
  chapter: '采样',
  title: '当采样跟不上变化',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 120 秒。信号固定为 3 Hz，拖动采样率。fs 高于 6 Hz 时，采样点能唯一确定原正弦；低于 6 Hz 时，出现一个更慢的「假正弦」，这就是混叠。\n\n右侧频谱图显示复制谱：采样会在 k·fs 处复制频谱。复制谱一旦和基带重叠，就无法区分原频率与折叠频率。\n\n要澄清：抗混叠滤波器必须在采样之前，采样之后再去滤波已经无法恢复。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'risograph-zine';

    const timeCanvas = makeCanvas(700, 380);
    const aliasCanvas = makeCanvas(540, 360);
    const fs0 = 4;
    const state = h('strong', { class: 'sg-sampling__state' }, '');
    const aliasText = h('span', { class: 'sg-readout__value' }, '');
    const fsText = h('span', { class: 'sg-readout__value' }, '');

    const draw = (fs: number) => {
      drawSamplingTime(timeCanvas, fs, RISO);
      drawAliasing(aliasCanvas, fs, RISO);
      const forced = Math.abs(SIGNAL_HZ - Math.round(SIGNAL_HZ / fs) * fs);
      const aliased = fs < 2 * SIGNAL_HZ;
      fsText.textContent = `${fs.toFixed(1)} Hz`;
      aliasText.textContent = aliased ? `${forced.toFixed(2)} Hz` : '无（可恢复）';
      state.textContent = aliased ? '混叠' : '可恢复';
      state.dataset.state = aliased ? 'bad' : 'good';
    };
    draw(fs0);

    const { wrap, input, read } = slider('采样率 fs', 2, 18, 0.5, fs0);
    const sync = () => {
      const fs = Number(input.value);
      read.textContent = fs.toFixed(1);
      draw(fs);
    };
    input.addEventListener('input', sync, { signal });

    root.append(
      h(
        'div',
        { class: 'sg-page sg-sampling' },
        pageHead('08', 'NYQUIST / 采样定理'),
        h(
          'div',
          { class: 'sg-sampling__head' },
          h(
            'div',
            null,
            h('h2', { class: 'sg-title' }, '当采样', h('em', null, '跟不上'), '变化'),
            mathBlock('f_s > 2 f_{\\max}\\quad\\Longleftrightarrow\\quad \\text{可以无失真重建}', false),
          ),
          h(
            'div',
            { class: 'sg-sampling__controls' },
            wrap,
            h(
              'div',
              { class: 'sg-sampling__reads' },
              h('span', { class: 'sg-readout' }, h('em', null, 'fs'), fsText),
              h('span', { class: 'sg-readout' }, h('em', null, '混叠频率'), aliasText),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sg-sampling__body' },
          h(
            'div',
            { class: 'sg-sampling__panel' },
            timeCanvas,
            h('p', { class: 'sg-figcap' }, '实线：3 Hz 原信号 · 圆点：采样点 · 虚线：重建'),
          ),
          h(
            'div',
            { class: 'sg-sampling__panel sg-sampling__panel--narrow' },
            aliasCanvas,
            h('p', { class: 'sg-figcap' }, '频谱复制：重叠处，两个频率变得不可区分'),
          ),
          h(
            'aside',
            { class: 'sg-sampling__aside' },
            h('span', { class: 'sg-sampling__label' }, '奈奎斯特判据'),
            state,
            h('p', null, '采样率低于信号最高频率的两倍，复制谱就会压进基带。'),
            h('p', { class: 'sg-sampling__mono' }, 'f_alias = | f − fs |'),
          ),
        ),
        h(
          'div',
          { class: 'sg-facts' },
          h('div', null, h('b', null, 'f = 3 Hz'), h('span', null, '连续信号，固定不变')),
          h('div', null, h('b', null, '奈奎斯特'), h('span', null, 'fs 必须大于 6 Hz')),
          h('div', null, h('b', null, '若 fs < 6 Hz'), h('span', null, '高频折叠成低频，无法区分')),
        ),
        pageFoot('同一个世界，六种写法 / 信号与系统', '08 — SAMPLING'),
      ),
    );
  },
};
