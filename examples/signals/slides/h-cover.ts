import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import monet from '../../../references/style-atlas/assets/monet-waterlily.webp';
import ukiyo from '../../../references/style-atlas/assets/ukiyo-e-woodblock.webp';
import botanical from '../../../references/style-atlas/assets/botanical-herbarium.webp';
import screenprint from '../../../references/style-atlas/assets/french-cafe-screenprint.webp';
import film from '../../../references/style-atlas/assets/film-noir-title.webp';
import bauhaus from '../../../references/style-atlas/assets/constructivist-agitprop.webp';

const minis: Array<[string, string, string]> = [
  ['01', '时域 · 莫奈', monet],
  ['02', '采样 · 浮世绘', ukiyo],
  ['03', '卷积 · 植物志', botanical],
  ['04', '频域 · 丝网印', screenprint],
  ['05', '复平面 · 光影', film],
  ['06', '系统 · 包豪斯', bauhaus],
];

export const hCover: SlideMeta = {
  id: 'cover',
  chapter: '封面',
  title: '同一个世界，六种写法',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 40 秒。这场汇报的形式和内容是一件事：六种视觉语言对应六种信号表示。\n\n封面六张图都是公共领域的真实素材（莫奈、浮世绘、植物标本、法式丝网、胶片、包豪斯），它们不是装饰，而是每一章将要使用的视觉语法。\n\n不要逐张介绍图片。只说明：同一个信号，换一种语言，就换一种看世界的方式。',
  factory: ({ root }) => {
    root.dataset.style = 'handbook';
    root.append(
      h(
        'div',
        { class: 'hb-page hb-cover' },
        h(
          'header',
          { class: 'hb-cover__head' },
          h('span', null, 'SIGNALS & SYSTEMS / DESIGN HANDBOOK'),
          h('span', null, 'VOL. 01 · 六种写法 · 2026'),
        ),
        h(
          'div',
          { class: 'hb-cover__hero' },
          h('span', { class: 'hb-cover__no' }, '00'),
          h(
            'div',
            null,
            h(
              'h1',
              null,
              '同一个世界，',
              h('br'),
              h('em', null, '六种写法'),
            ),
            h('p', { class: 'hb-cover__en' }, 'One Signal, Six Visual Languages'),
          ),
          h(
            'p',
            { class: 'hb-cover__note' },
            h('b', null, '适用'),
            '课程汇报 / 信号与系统',
            h('br'),
            '连续与离散 · 卷积 · 频谱 · 复平面 · 系统',
          ),
        ),
        h(
          'div',
          { class: 'hb-cover__grid' },
          ...minis.map(([no, label, img]) =>
            h(
              'div',
              { class: 'hb-mini' },
              h('div', {
                class: 'hb-mini__img',
                style: { backgroundImage: `url(${img})` },
              }),
              h(
                'div',
                { class: 'hb-mini__label' },
                h('span', null, label),
                h('i', null, no),
              ),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'hb-cover__foot' },
          h('span', null, 'TIME → SAMPLING → CONVOLUTION → FREQUENCY → COMPLEX → SYSTEM'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, '← → 翻页'),
        ),
      ),
    );
  },
};
