import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { pageFoot, pageHead, hand } from '../ui';

const lenses: Array<[string, string, string, string, string, string]> = [
  ['01', 'TIME', '时域', 'x(t)', '它随时间怎样变化。最直观，也最容易被采样精度误导。', 'notebook'],
  ['02', 'CONVOLUTION', '卷积', 'y = x ∗ h', '系统如何记住过去。冲激响应就是系统的完整档案。', 'cyanotype'],
  ['03', 'FREQUENCY', '频域', 'X(jω)', '它由哪些正弦组成。时间轴换成频率轴，复杂变成加法。', 'celestial'],
  ['04', 'COMPLEX', '复频域', 'H(s)', '它为什么会稳定。极点落在左半平面，响应才会衰减。', 'deco'],
  ['05', 'SAMPLING', '采样', 'x[n]', '它能否被完整保存。低于两倍最高频率，就会出现混叠。', 'riso'],
  ['06', 'SYSTEM', '系统', 'H', '它把输入变成什么。滤波、反馈、调制，都是同一套语言。', 'bauhaus'],
];

export const map: SlideMeta = {
  id: 'map',
  chapter: '总览',
  title: '六副眼镜，同一个信号',
  kind: '总览',
  transition: 'push-left',
  notes:
    '约 70 秒。这页是全场的结构承诺：后面每一幕换一种视觉风格，不是为了好看，而是在演示「换坐标」这件事本身。\n\n强调六者不是并列的知识点：时域与频域是一对傅里叶变换，卷积连接系统与时间，复频域把稳定性变成几何，采样把连续世界搬到离散世界。\n\n可以说：如果只记住一句话，就是最后那行手写——表示不是答案，表示是选择。',
  factory: ({ root }) => {
    root.dataset.style = 'memphis-postmodern';
    root.append(
      h(
        'div',
        { class: 'sg-page sg-map' },
        pageHead('02', 'ORIENTATION / 总览'),
        h(
          'div',
          { class: 'sg-map__head' },
          h('h2', { class: 'sg-title' }, '六副眼镜，', h('em', null, '同一个信号')),
          hand('换一副，就换一个问题。'),
        ),
        h(
          'div',
          { class: 'sg-map__grid' },
          ...lenses.map(([no, en, zh, tex, desc, thumb], i) =>
            h(
              'article',
              { class: `sg-lens sg-lens--${(i % 3) + 1}`, 'data-reveal': 'up' },
              h(
                'div',
                { class: 'sg-lens__top' },
                h('span', { class: 'sg-lens__no' }, no),
                h('span', { class: 'sg-lens__en' }, en),
              ),
              h('h3', { class: 'sg-lens__title' }, zh),
              h('p', { class: 'sg-lens__tex sg-mono' }, tex),
              h('div', { class: `sg-lens__thumb sg-lens__thumb--${thumb}`, 'aria-hidden': 'true' }),
              h('p', { class: 'sg-lens__desc' }, desc),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sg-map__thesis' },
          h('span', { class: 'sg-mono' }, 'x(t)  ⇄  X(jω)  ⇄  H(s)  ⇄  x[n]'),
          h('strong', null, '同一个对象，六种表示。'),
        ),
        pageFoot('同一个世界，六种写法 / 信号与系统', '02 — ORIENTATION'),
      ),
    );
  },
};
