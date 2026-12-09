import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { foot, kicker, note, page, pageHead } from '../ui';

const boundaries = [
  {
    tag: '01 / TEMPORAL',
    title: '一年 ≠ 趋势',
    body: '2024 单年不能推断华东长期变暖速率。长期背景在第 7 页的全球序列里；城市尺度需要多年序列。',
    shape: 'rule-only',
    grid: 'rail',
    step: '1',
  },
  {
    tag: '02 / INSTRUMENT',
    title: '再分析 ≠ 站点',
    body: 'ERA5 是 9 km 网格再分析，不是气象站观测。城市热岛、下垫面与局地环流没有在本数据中分离。',
    shape: 'cut-corner',
    grid: 'split',
    step: '2',
  },
  {
    tag: '03 / ATTRIBUTION',
    title: '全球 ≠ 地方归因',
    body: 'GISTEMP 是全球陆海平均。它不能把某城某日的高温直接归因于全球变暖，也不能替代地方归因研究。',
    shape: 'ticket',
    grid: 'stack',
    step: '3',
  },
];

export const limits: SlideMeta = {
  id: 'limits',
  chapter: '边界',
  title: '证据边界',
  kind: '声明',
  transition: 'blur',
  notes:
    '本页约 80 秒。这是整套汇报的“刹车页”。三次前进分别展开三条边界：一年不等于趋势；再分析不等于站点；全球不等于地方归因。\n\n如果只能讲一条，讲第三条：全球距平不能直接解释某城某日的高温。第 7 页给的是背景，不是归因。\n\n不要用“基本可以说明”来软化边界。这里的结论是：可以描述 2024 年 8 个查询点的结构，不能声称长期趋势或地方归因。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'monsoon-night';
    root.append(
      page(
        pageHead('08', 'LIMITS / 证据边界', 'CLAIM BOUNDARY'),
        h(
          'div',
          { class: 'ec-limits' },
          h(
            'div',
            { class: 'ec-limits__lead' },
            kicker('先把边界说满'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti ec-on-dark', 'data-type-system': 'ivory-on-noir', 'data-reveal': 'clip' },
              '这些图能证明什么，',
              h('br'),
              '不能证明什么。',
            ),
            note(
              '三条边界不是免责声明，是这张图的读数方式。',
              'ec-note--on-dark',
            ),
          ),
          h(
            'div',
            { class: 'ec-limits__grid', 'data-reveal': 'up' },
            ...boundaries.map((item, index) =>
              h(
                'article',
                {
                  class: `ec-limit ec-limit--${index + 1}`,
                  'data-card': '',
                  'data-card-kind': 'editorial',
                  'data-shape': item.shape,
                  'data-grid': item.grid,
                  ...(index === 1 ? { 'data-span': '2' } : {}),
                },
                h('span', { class: 'ec-limit__tag', 'data-type-system': 'ivory-on-noir' }, item.tag),
                h('h3', { class: 'ec-limit__title ec-songti', 'data-type-system': 'vermilion-emphasis' }, item.title),
                h('p', { class: 'ec-limit__body ec-pingfang', 'data-type-system': 'ivory-on-noir' }, item.body),
                h('span', { class: 'ec-limit__mark ec-comic', 'aria-hidden': 'true' }, '×'),
              ),
            ),
          ),
          h(
            'p',
            {
              class: 'ec-limits__verdict ec-songti',
              'data-type-system': 'ivory-on-noir',
              'data-step': '1',
              'data-step-anim': 'up',
            },
            '所以，这份汇报的结论只到描述层：2024 年这 8 个查询点的气温结构。',
          ),
          h(
            'div',
            { class: 'ec-limits__foot' },
            h(
              'p',
              { class: 'ec-limits__can ec-pingfang', 'data-type-system': 'ivory-on-noir' },
              h('b', null, '可以说的：'),
              '2024 年 8 个查询点的年均、月均、日值极值与日数。',
            ),
            h(
              'p',
              { class: 'ec-limits__cannot ec-pingfang', 'data-type-system': 'ivory-on-noir' },
              h('b', null, '不可以说的：'),
              '华东长期趋势；城市热岛归因；站点观测；官方边界。',
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '08 — LIMITS'),
      ),
    );
  },
};
