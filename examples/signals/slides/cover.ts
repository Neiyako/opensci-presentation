import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { makeCanvas, drawOscilloscope } from '../figures';
import { TERMINAL } from '../palette';

const chapters: Array<[string, string]> = [
  ['01', '信号'],
  ['02', '卷积'],
  ['03', '频谱'],
  ['04', '复平面'],
  ['05', '采样'],
  ['06', '系统'],
];

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: '同一个世界，六种写法',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 45 秒。先不解释课程内容，只给出这场汇报的主张：信号与系统不是一堆变换公式，而是六种描述同一个对象的坐标。\n\n封面背景是实时绘制的示波器波形，由三个正弦叠加；它不是装饰，是后面频域一章的伏笔。\n\n不要逐条念目录。让标题落下，直接进入下一页的六副眼镜。',
  factory: ({ root, reducedMotion, signal }) => {
    root.dataset.style = 'terminal-mainframe';

    const canvas = makeCanvas(1480, 560);
    let raf = 0;
    let phase = 0.8;
    const loop = () => {
      phase += 0.005;
      drawOscilloscope(canvas, phase, TERMINAL);
      raf = requestAnimationFrame(loop);
    };
    drawOscilloscope(canvas, phase, TERMINAL);
    if (!reducedMotion) loop();
    signal.addEventListener('abort', () => cancelAnimationFrame(raf));

    root.append(
      h(
        'div',
        { class: 'sg-page sg-cover' },
        h('div', { class: 'sg-cover__screen', 'aria-hidden': 'true' }, canvas),
        h(
          'header',
          { class: 'sg-cover__top' },
          h('span', null, 'OPENSCI · 课程汇报'),
          h('span', { class: 'sg-mono' }, 'SIGNALS & SYSTEMS / 12 SLIDES'),
        ),
        h(
          'div',
          { class: 'sg-cover__hero' },
          h('p', { class: 'sg-kicker', 'data-reveal': 'up' }, 'SIX NOTATIONS / 六种表示'),
          h(
            'h1',
            { class: 'sg-cover__title', 'data-reveal': 'clip' },
            h('span', { class: 'sg-cover__line' }, '同一个世界，'),
            h('span', { class: 'sg-cover__line sg-cover__line--accent' }, '六种写法'),
          ),
          h(
            'p',
            { class: 'sg-cover__sub', 'data-reveal': 'up', 'data-delay': '180' },
            '换一个坐标，看见另一种秩序。',
            h('br'),
            h('span', { class: 'sg-cover__sub-en' }, 'ONE SIGNAL · SIX COORDINATES'),
          ),
        ),
        h(
          'nav',
          { class: 'sg-cover__index', 'aria-label': '汇报目录', 'data-reveal': 'up' },
          ...chapters.map(([no, label]) =>
            h(
              'span',
              { class: 'sg-cover__index-item' },
              h('span', { class: 'sg-cover__index-no' }, no),
              h('span', { class: 'sg-cover__index-label' }, label),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'sg-cover__foot' },
          h('span', { class: 'sg-mono' }, 'δ(t) → h(t) → H(jω) → H(s) → x[n]'),
          h('span', { class: 'sg-mono' }, '← → 翻页 · G 总览 · S 讲稿'),
        ),
      ),
    );
    return {
      dispose() {
        cancelAnimationFrame(raf);
      },
    };
  },
};
