import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { foot, kicker, note, page, pageHead } from '../ui';

const ledger = [
  {
    tag: 'CITY / 城市',
    title: 'ERA5 再分析，不是气象站',
    body: 'Open-Meteo 历史天气 API，model=ERA5；9 km 网格。按 8 个城市坐标提取 2024 年逐日气温。',
    meta: '2024-01-01 → 2024-12-31 · Asia/Shanghai',
    shape: 'ticket',
    grid: 'rail',
  },
  {
    tag: 'BOUNDARY / 边界',
    title: '示意性省界，不是官方地图',
    body: 'Natural Earth 1:10m admin-1；仅用于定位与阅读，不作为行政边界依据。',
    meta: 'Public domain · schematic',
    shape: 'cut-corner',
    grid: 'split',
  },
  {
    tag: 'GLOBAL / 全球',
    title: 'GISTEMP 提供的是背景',
    body: 'NASA GISS 陆海年均距平，基准期 1951–1980。它说明全球平均，不直接归因到某一座城市。',
    meta: '1880–2025 · annual mean',
    shape: 'rule-only',
    grid: 'stack',
  },
];

export const method: SlideMeta = {
  id: 'method',
  chapter: '证据',
  title: '数据与方法',
  kind: '证据账本',
  transition: 'fade',
  notes:
    '本页约 75 秒。先定边界，再谈发现。三个来源：城市气温是 ERA5 再分析，不是气象站；边界是 Natural Earth 示意性数据；全球背景是 NASA GISTEMP。\n\n第一次前进展开“能说”，第二次展开“不能说”。如果时间紧，只讲“不能说”的三项：长期趋势、热岛归因、官方边界。\n\n不要把 ERA5 说成观测站数据。也不要用 2024 单年推断华东长期变暖速率。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'atlas-paper';
    root.append(
      page(
        pageHead('02', 'DATA / 数据与方法', 'EVIDENCE LEDGER'),
        h(
          'div',
          { class: 'ec-method' },
          h(
            'div',
            { class: 'ec-method__intro' },
            kicker('先定证据，再谈结论'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '先说清楚：',
              h('br'),
              '这张图能说什么，',
              h('br'),
              '不能说什么。',
            ),
            note(
              '所有数字来自 examples/east-climate/data/stats.json；绘图脚本只读本地缓存，不访问网络。',
            ),
          ),
          h(
            'div',
            { class: 'ec-method__ledger', 'data-reveal': 'up' },
            ...ledger.map((item, index) =>
              h(
                'article',
                {
                  class: `ec-ledger ec-ledger--${index + 1}`,
                  'data-card': '',
                  'data-card-kind': 'evidence',
                  'data-shape': item.shape,
                  'data-grid': item.grid,
                  ...(index === 0 ? { 'data-span': '2' } : {}),
                  ...(index > 0 ? { 'data-card-repeat': 'ledger-row-rhythm' } : {}),
                },
                h('span', { class: 'ec-ledger__tag ec-mono', 'data-type-system': 'mineral-label' }, item.tag),
                h('h3', { class: 'ec-ledger__title ec-pingfang', 'data-type-system': 'ink-on-paper' }, item.title),
                h('p', { class: 'ec-ledger__body ec-pingfang', 'data-type-system': 'ink-on-paper' }, item.body),
                h('span', { class: 'ec-ledger__meta ec-mono', 'data-type-system': 'mineral-label' }, item.meta),
              ),
            ),
          ),
          h(
            'div',
            { class: 'ec-method__claims', 'data-reveal': 'up' },
            h(
              'article',
              {
                class: 'ec-claim ec-claim--yes',
              },
              h('span', { class: 'ec-claim__label ec-mono', 'data-type-system': 'mineral-label' }, '可以说的'),
              h(
                'ul',
                { class: 'ec-claim__list ec-pingfang', 'data-type-system': 'ink-on-paper' },
                h('li', null, '2024 年这 8 个查询点的年均、月均、日值极值与日数'),
                h('li', null, '它们在空间、季节、日尺度上的差异'),
                h('li', null, '可复算的 stats.json 与 6 张图版'),
              ),
            ),
            h(
              'article',
              {
                class: 'ec-claim ec-claim--no',
              },
              h('span', { class: 'ec-claim__label ec-mono', 'data-type-system': 'mineral-label' }, '不能说的'),
              h(
                'ul',
                { class: 'ec-claim__list ec-pingfang', 'data-type-system': 'ink-on-paper' },
                h('li', null, '华东长期趋势：2024 单年不能代替气候序列'),
                h('li', null, '城市热岛归因：ERA5 网格值没有分离下垫面'),
                h('li', null, '站点观测与官方行政边界'),
              ),
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '02 — DATA'),
      ),
    );
  },
};
