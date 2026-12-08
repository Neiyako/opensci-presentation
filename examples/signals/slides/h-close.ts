import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';

const colors = ['#4A746E', '#1E4663', '#2A4D3E', '#6B1D2F', '#3B312B', '#252629'];

export const hClose: SlideMeta = {
  id: 'close',
  chapter: '收束',
  title: '换一个坐标，世界就换一种说法',
  kind: '结尾',
  transition: 'fade',
  notes:
    '约 40 秒。收束回「六种写法」。变换不是把简单问题变复杂，而是把难解的问题搬到好解的坐标里。\n\n六个色点是六章的视觉记忆：睡莲青、浮世蓝、森林绿、酒红、暗房棕、建筑灰。可以停在这一页进入提问。',
  factory: ({ root, deck }) => {
    root.dataset.style = 'handbook';
    const back = h('button', { class: 'hb-back', type: 'button' }, '← 回到封面');
    back.addEventListener('click', () => {
      void deck.goTo('cover');
    });

    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 09'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '08'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '换一个坐标，世界就换一种说法'),
            h('p', { class: 'hb-en' }, 'Change the Coordinate, Change the Language'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '结束'),
            '谢谢',
          ),
        ),
        h(
          'div',
          { class: 'hb-close__hero' },
          h(
            'h2',
            null,
            '换一个坐标，',
            h('br'),
            '世界就换一种',
            h('em', null, '说法'),
            '。',
          ),
          h(
            'p',
            { class: 'hb-close__sub' },
            '变换不是把问题变复杂，而是把它搬到好解的坐标里。',
            h('br'),
            '时域、频谱、复平面、离散域——六种写法，同一束信号。',
          ),
          h(
            'div',
            { class: 'hb-close__row', 'aria-hidden': 'true' },
            ...colors.map((c) => h('i', { style: { background: c } })),
          ),
        ),
        h(
          'footer',
          { class: 'hb-close__foot' },
          h('span', null, 'END / THANK YOU · SIGNALS & SYSTEMS'),
          back,
        ),
      ),
    );
  },
};
