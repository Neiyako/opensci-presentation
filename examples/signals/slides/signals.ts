import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawDelta, drawPhasor, drawStep, makeCanvas } from '../figures';
import { NOTEBOOK } from '../palette';
import { chip, note, pageFoot, pageHead } from '../ui';

export const signals: SlideMeta = {
  id: 'signals',
  chapter: '信号',
  title: '信号：函数，还是序列？',
  kind: '概念',
  transition: 'push-left',
  notes:
    '约 90 秒。先建立三个基本信号，再说明连续与离散的区别不是精度，而是数学对象：一个用积分，一个用求和。\n\n冲激不是「一个很高的窄脉冲」这么简单；它的定义是面积为 1、其余处为零的广义函数。它是系统的探针，也是卷积的核。\n\n阶跃的导数是冲激，复指数是傅里叶与拉普拉斯共同的语言。右侧三张图可以切换连续/离散，让学生看到 stem 与曲线的对应。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'field-notebook';

    const mode = { discrete: false };
    const canvases = [makeCanvas(300, 190), makeCanvas(300, 190), makeCanvas(300, 190)];
    const drawAll = () => {
      drawDelta(canvases[0], mode.discrete, NOTEBOOK);
      drawStep(canvases[1], mode.discrete, NOTEBOOK);
      drawPhasor(canvases[2], mode.discrete, NOTEBOOK);
    };
    drawAll();

    const btnC = chip('连续时间', true);
    const btnD = chip('离散时间', false);
    const setMode = (discrete: boolean) => {
      mode.discrete = discrete;
      btnC.classList.toggle('is-active', !discrete);
      btnD.classList.toggle('is-active', discrete);
      btnC.setAttribute('aria-pressed', String(!discrete));
      btnD.setAttribute('aria-pressed', String(discrete));
      drawAll();
    };
    btnC.addEventListener('click', () => setMode(false), { signal });
    btnD.addEventListener('click', () => setMode(true), { signal });

    const rows = [
      {
        name: '单位冲激',
        tex: '\\delta(t),\\;\\delta[n]',
        body: '只在一点非零，权重为 1。它不是「很窄的脉冲」，而是系统的探针。',
        fig: canvases[0],
      },
      {
        name: '单位阶跃',
        tex: 'u(t),\\;u[n]',
        body: '从 0 到 1 的开关。对它求导得到冲激；对连续信号积分，就是累积。',
        fig: canvases[1],
      },
      {
        name: '复指数',
        tex: 'e^{j\\omega t}',
        body: '复平面上的匀速圆周运动。实部是余弦，虚部是正弦，频率是转速。',
        fig: canvases[2],
      },
    ];

    root.append(
      h(
        'div',
        { class: 'sg-page sg-signals' },
        pageHead('03', 'SIGNALS / 信号'),
        h(
          'div',
          { class: 'sg-signals__head' },
          h('h2', { class: 'sg-title' }, '信号：函数，还是', h('em', null, '序列？')),
          h('div', { class: 'sg-seg' }, btnC, btnD),
        ),
        h(
          'div',
          { class: 'sg-signals__rows' },
          ...rows.map((r) =>
            h(
              'div',
              { class: 'sg-sig-row', 'data-reveal': 'up' },
              h(
                'div',
                { class: 'sg-sig-row__text' },
                h('h3', null, r.name),
                mathBlock(r.tex, false),
                h('p', null, r.body),
              ),
              r.fig,
            ),
          ),
        ),
        note(
          '连续与离散不是精度差别，而是两种数学对象：一个用积分，一个用求和。',
        ),
        pageFoot('同一个世界，六种写法 / 信号与系统', '03 — SIGNALS'),
      ),
    );
  },
};
