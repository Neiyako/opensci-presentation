import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { bySlug } from '../data';
import { foot, kicker, note, page, pageHead } from '../ui';
import dumbbell from '../assets/dumbbell-extremes.png';

export const extremes: SlideMeta = {
  id: 'extremes',
  chapter: '极端',
  title: '高温与霜冻',
  kind: '对比图版',
  transition: 'zoom',
  notes:
    '本页约 85 秒。这张图把两种极端放在同一条零线两侧：左边是霜冻日（日最低 ≤ 0°C），右边是高温日（日最高 ≥ 35°C）。\n\n第一次前进展开霜冻侧：济南 89 天、青岛 61 天。第二次展开高温侧：杭州 65 天、福州 58 天、南昌 60 天。杭州同时有 15 个霜冻日，济南同时有 12 个高温日——同一座城市的两端都要防。\n\n不要说“杭州只有高温风险”或“青岛没有高温风险”。这里的 0 是 2024 年这 8 个查询点的 0，不是历史从未发生。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'heat-bloom';
    root.append(
      page(
        pageHead('05', 'EXTREMES / 极端', 'HOT DAYS ↔ FROST DAYS · 2024'),
        h(
          'div',
          { class: 'ec-extremes' },
          h(
            'div',
            { class: 'ec-extremes__lead' },
            kicker('一年之内的两端'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '一年之内，既有 ',
              h('em', { class: 'ec-comic ec-em' }, String(bySlug.hangzhou.hot35)),
              ' 个高温日，',
              h('br'),
              '也有 ',
              h('em', { class: 'ec-comic ec-em' }, String(bySlug.jinan.frost)),
              ' 个霜冻日。',
            ),
            note('高温日 = 日最高气温 ≥ 35°C；霜冻日 = 日最低气温 ≤ 0°C。按城市降序排列。'),
          ),
          h(
            'figure',
            {
              class: 'ec-plate ec-plate--dumbbell',
              'data-card': '',
              'data-card-kind': 'chart',
              'data-reveal': 'scale',
              'data-shape': 'plate',
              'data-grid': 'split',
              'data-span': '2',
            },
            h('img', {
              src: dumbbell,
              alt: '华东 8 城 2024 年高温日与霜冻日对比：杭州 65 个高温日、15 个霜冻日；济南 12 个高温日、89 个霜冻日。',
              'data-asset-id': 'dumbbell-extremes',
              class: 'ec-plate__img',
              loading: 'eager',
            }),
            h(
              'figcaption',
              { class: 'ec-plate__caption', 'data-type-system': 'mineral-label' },
              'ERA5 / Open-Meteo · 2024 日值 · 8 个查询点',
            ),
          ),
          h(
            'div',
            { class: 'ec-extremes__calls' },
            h(
              'article',
              {
                class: 'ec-call ec-call--wide',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'cut-corner',
                'data-grid': 'rail',
                'data-step': '2',
                'data-step-anim': 'up',
              },
              h('span', { class: 'ec-call__city ec-pingfang' }, '杭州'),
              h('span', { class: 'ec-call__num ec-comic ec-heat' }, String(bySlug.hangzhou.hot35)),
              h('span', { class: 'ec-call__unit ec-mono' }, '高温日'),
              h('span', { class: 'ec-call__sub ec-pingfang' }, `同时有 ${bySlug.hangzhou.frost} 个霜冻日`),
            ),
            h(
              'article',
              {
                class: 'ec-call ec-call--frost',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'ticket',
                'data-grid': 'stack',
                'data-step': '1',
                'data-step-anim': 'left',
                'data-card-repeat': 'paired-extremes',
              },
              h('span', { class: 'ec-call__city ec-pingfang' }, '济南'),
              h('span', { class: 'ec-call__num ec-comic ec-cold' }, String(bySlug.jinan.frost)),
              h('span', { class: 'ec-call__unit ec-mono' }, '霜冻日'),
              h('span', { class: 'ec-call__sub ec-pingfang' }, `同时有 ${bySlug.jinan.hot35} 个高温日`),
            ),
            h(
              'div',
              { class: 'ec-call ec-call--plain', 'data-step': '1', 'data-step-anim': 'left' },
              h('span', { class: 'ec-call__city ec-pingfang' }, '青岛'),
              h('span', { class: 'ec-call__num ec-comic ec-cold' }, String(bySlug.qingdao.frost)),
              h('span', { class: 'ec-call__unit ec-mono' }, '霜冻日'),
              h('span', { class: 'ec-call__sub ec-pingfang' }, `高温日 ${bySlug.qingdao.hot35} 天`),
            ),
            h(
              'div',
              { class: 'ec-call ec-call--plain', 'data-step': '2', 'data-step-anim': 'left' },
              h('span', { class: 'ec-call__city ec-pingfang' }, '福州'),
              h('span', { class: 'ec-call__num ec-comic ec-heat' }, String(bySlug.fuzhou.hot35)),
              h('span', { class: 'ec-call__unit ec-mono' }, '高温日'),
              h('span', { class: 'ec-call__sub ec-pingfang' }, `霜冻日 ${bySlug.fuzhou.frost} 天`),
            ),
          ),
          h(
            'p',
            { class: 'ec-extremes__note ec-hand', 'data-type-system': 'hand-note' },
            '同一座城市的两端，决定了防暑与防寒不能二选一。',
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '05 — EXTREMES'),
      ),
    );
  },
};
