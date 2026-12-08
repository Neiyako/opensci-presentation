import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { pageFoot, pageHead } from '../ui';

const recap: Array<[string, string, string]> = [
  ['01', '时域', '看见变化'],
  ['02', '卷积', '记住过去'],
  ['03', '频域', '拆成成分'],
  ['04', '复平面', '判断稳定'],
  ['05', '采样', '保存世界'],
  ['06', '系统', '改写输入'],
];

export const close: SlideMeta = {
  id: 'close',
  chapter: '收束',
  title: '换一个坐标，世界就换一种说法',
  kind: '结尾',
  transition: 'fade',
  notes:
    '约 50 秒。收束回开场的「六种写法」。六格不是知识点清单，而是六种提问方式：它怎么变、它记得什么、它由什么组成、它稳不稳、它能否被保存、它把输入变成什么。\n\n最后一句话：变换不是把简单问题变复杂，而是把难解的问题搬到好解的坐标里。\n\n可以按「回到开场」回到封面，作为提问环节的停留页。',
  factory: ({ root, deck }) => {
    root.dataset.style = 'solarpunk';
    const back = h('button', { class: 'sg-back', type: 'button' }, '← 回到开场');
    back.addEventListener('click', () => {
      void deck.goTo('cover');
    });

    root.append(
      h(
        'div',
        { class: 'sg-page sg-close' },
        h('div', { class: 'sg-close__circle', 'aria-hidden': 'true' }),
        h('div', { class: 'sg-close__bar', 'aria-hidden': 'true' }),
        pageHead('10', 'CLOSING / 收束', 'END · 谢谢'),
        h(
          'div',
          { class: 'sg-close__hero' },
          h(
            'h2',
            { 'data-reveal': 'clip' },
            '换一个坐标，',
            h('br'),
            '世界就换一种',
            h('em', null, '说法'),
            '。',
          ),
          h(
            'p',
            { class: 'sg-close__sub', 'data-reveal': 'up', 'data-delay': '160' },
            '变换不是把问题变复杂，',
            h('br'),
            '而是把它搬到好解的坐标里。',
          ),
        ),
        h(
          'div',
          { class: 'sg-recap' },
          ...recap.map(([no, name, line]) =>
            h(
              'div',
              { class: 'sg-recap__item' },
              h('span', { class: 'sg-recap__no' }, no),
              h('strong', null, name),
              h('span', { class: 'sg-recap__line' }, line),
            ),
          ),
        ),
        h('figure', { class: 'sg-aside-photo sg-aside-photo--solarpunk' },
          h('figcaption', null, 'REFERENCE / BOGOTÁ, COLOMBIA')),
        h(
          'footer',
          { class: 'sg-close__foot' },
          h('span', { class: 'sg-close__wave' }, 'δ(t) → h(t) → H(jω) → H(s) → x[n] → H'),
          back,
        ),
      ),
    );
  },
};
