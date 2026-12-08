import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { CELESTIAL } from '../palette';

export const fourierAct: SlideMeta = {
  id: 'fourier-act',
  chapter: '频谱',
  title: '任何信号，都是正弦的合唱',
  kind: '章节',
  transition: 'mask',
  notes:
    '约 35 秒。这是一页章节转折，不承载数据。全屏深靛蓝与金色，是为了让观众从方格纸的推导节奏里出来。\n\n只说一句：把时间轴换成分量轴，复杂的波形就变成一组简单的加法。底部频谱柱是装饰性的示意，不是某个具体信号的测量结果，不要报具体数值。',
  factory: ({ root }) => {
    root.dataset.style = 'celestial-chart';
    const bars = Array.from({ length: 56 }, (_, i) => {
      const k = i + 1;
      const hgt = 8 + Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.31)) * 150 * (1 / Math.sqrt(k));
      return h('i', { style: { height: `${hgt.toFixed(1)}px` } });
    });

    root.append(
      h(
        'div',
        { class: 'sg-page sg-act sg-act--fourier' },
        h(
          'header',
          { class: 'sg-act__head' },
          h('span', null, 'ACT 03 / FREQUENCY'),
          h('span', { class: 'sg-mono' }, 'X(jω) = ∫ x(t)e^{−jωt}dt'),
        ),
        h(
          'div',
          { class: 'sg-act__hero' },
          h('span', { class: 'sg-act__no' }, '03'),
          h(
            'h2',
            { 'data-reveal': 'clip' },
            '任何信号，',
            h('br'),
            '都是正弦的',
            h('em', null, '合唱'),
            '。',
          ),
          h(
            'p',
            { class: 'sg-act__sub', 'data-reveal': 'up', 'data-delay': '160' },
            '傅里叶变换做的事只有一件：把时间轴，换成分量轴。',
          ),
        ),
        h('div', { class: 'sg-act__spectrum', 'aria-hidden': 'true' }, ...bars),
        h(
          'figure',
          { class: 'sg-plate sg-plate--stars' },
          h('figcaption', null, 'CELESTIAL MAP / PUBLIC DOMAIN'),
        ),
        h(
          'footer',
          { class: 'sg-act__foot' },
          h('span', null, '时域看形状'),
          h('span', { class: 'sg-mono' }, '→'),
          h('span', null, '频域看成分'),
        ),
      ),
    );
  },
};
