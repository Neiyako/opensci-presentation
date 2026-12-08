import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import monet from '../../../references/style-atlas/assets/monet-waterlily.webp';
import ukiyo from '../../../references/style-atlas/assets/ukiyo-e-woodblock.webp';
import botanical from '../../../references/style-atlas/assets/botanical-herbarium.webp';
import screenprint from '../../../references/style-atlas/assets/french-cafe-screenprint.webp';
import film from '../../../references/style-atlas/assets/analog-film-editorial.webp';
import bauhaus from '../../../references/style-atlas/assets/constructivist-agitprop.webp';

const cards = [
  ['01', '时域', '连续时间', '每个瞬间都有定义。', monet, ['#F4F5F0', '#4A746E', '#B898C8']],
  ['02', '采样', '离散切片', '两倍频率，是保存世界的底线。', ukiyo, ['#F3ECD8', '#1E4663', '#CC3B2E']],
  ['03', '卷积', '系统的记忆', '翻转、平移、相乘、积分。', botanical, ['#F6F2E7', '#2A4D3E', '#C98A2E']],
  ['04', '频域', '正弦的合唱', '复杂是一组简单的和。', screenprint, ['#FBF0EA', '#6B1D2F', '#2B7BBB']],
  ['05', '复平面', '稳定性的地图', '实部决定衰减还是发散。', film, ['#EFECE6', '#3B312B', '#E06D3B']],
  ['06', '系统', '几何的语法', '三种操作，一套框图。', bauhaus, ['#EFECE4', '#252629', '#E8A817']],
] as const;

export const hRecap: SlideMeta = {
  id: 'recap',
  chapter: '回顾',
  title: '六种写法 · 一页索引',
  kind: '回顾',
  transition: 'push-left',
  notes:
    '约 60 秒。把六章压成一页索引：每一格保留图像、概念、一句话和色板。\n\n提醒观众：这六者不是六个孤立知识点，而是同一对象的六种坐标。时域与频域是一对变换，卷积连接系统与时间，复平面把稳定性变成几何，采样把连续搬到离散，系统把一切写成框图。',
  factory: ({ root }) => {
    root.dataset.style = 'handbook';
    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'DESIGN HANDBOOK / 08'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no' }, '07'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '六种写法 · 一页索引'),
            h('p', { class: 'hb-en' }, 'Index of Grammars'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '用法'),
            '结尾回顾 / 提问停留页',
          ),
        ),
        h(
          'div',
          { class: 'hb-recap' },
          ...cards.map(([no, zh, sub, desc, img, colors]) =>
            h(
              'article',
              { class: 'hb-recap__card' },
              h('div', {
                class: 'hb-recap__img',
                style: { backgroundImage: `url(${img})` },
              }),
              h(
                'div',
                { class: 'hb-recap__body' },
                h('span', { class: 'hb-panel__label' }, no),
                h('h3', null, zh),
                h('p', null, sub, ' · ', desc),
                h(
                  'div',
                  { class: 'hb-recap__swatches' },
                  ...colors.map((c) => h('i', { style: { background: c } })),
                ),
              ),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, 'INDEX · 01—06'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
