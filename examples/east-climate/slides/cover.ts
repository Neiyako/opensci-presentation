import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: '华东的 2024',
  kind: '封面',
  transition: 'none',
  ambient: { mode: 'waves', opacity: 0.32, speed: 0.4, density: 0.5, palette: ['#2e5a73', '#a97142', '#b23a2e'] },
  notes:
    '开场约 40 秒。先让标题落下，再给两个端点：青岛 14.5°C、福州 22.4°C。不要急着解释 ERA5；下一页专门交代数据边界。\n\n这一页只承担一个判断：华东的 2024 不是一个平均温度，而是一组同时成立的气候。背景的竖向色带是 14–23°C 的温度刻度，不是装饰。\n\n不要说“华东正在加速变暖”。2024 单年数据不能支持趋势判断；全球背景在第 7 页，归因边界在第 8 页。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'atlas-paper';
    root.append(
      h(
        'div',
        { class: 'ec-cover' },
        h(
          'header',
          { class: 'ec-cover__top' },
          h('span', { class: 'ec-mono' }, 'EAST CHINA / TEMPERATURE FIELD NOTE'),
          h('span', { class: 'ec-mono' }, 'ERA5 + GISTEMP · 2024'),
        ),
        h(
          'div',
          { class: 'ec-cover__hero' },
          h('div', { class: 'ec-kicker', 'data-type-system': 'mineral-label' }, '华东地区 · 2024 年气温实况'),
          h(
            'h1',
            { class: 'ec-cover__title', 'data-step': '1', 'data-step-anim': 'clip' },
            h('span', { class: 'ec-cover__line ec-songti', 'data-type-system': 'vermilion-emphasis' }, '华东的'),
            h('span', { class: 'ec-cover__line ec-comic' }, '2024'),
          ),
          h(
            'p',
            { class: 'ec-cover__sub ec-songti', 'data-type-system': 'ink-on-paper', 'data-step': '2', 'data-step-anim': 'up' },
            '一度之差，千里之别。',
          ),
          h(
            'p',
            { class: 'ec-cover__en ec-newsreader', 'data-type-system': 'ink-on-paper', 'data-step': '2', 'data-step-anim': 'up', 'data-step-delay': '90' },
            'ONE YEAR, EIGHT CLIMATES',
          ),
        ),
        h(
          'div',
          { class: 'ec-cover__lower' },
          h(
            'article',
            {
              class: 'ec-cover__titlecard',
              'data-card': '',
              'data-card-kind': 'hero',
              'data-shape': 'rule-only',
              'data-grid': 'free',
              'data-span': '2',
            },
            h(
              'p',
              { class: 'ec-cover__lede ec-pingfang', 'data-type-system': 'ink-on-paper' },
              '同一年，八个城市查询点，从青岛 ',
              h('b', null, '14.5°C'),
              ' 到福州 ',
              h('b', null, '22.4°C'),
              '；从济南 1 月 ',
              h('b', null, '−0.7°C'),
              ' 到杭州 8 月 ',
              h('b', null, '33.1°C'),
              '。',
            ),
            h(
              'p',
              { class: 'ec-hand', 'data-type-system': 'hand-note' },
              '不是一条平均线，而是一组同时成立的气候。',
            ),
          ),
          h(
            'article',
            {
              class: 'ec-cover__stat',
              'data-card': '',
              'data-card-kind': 'data',
              'data-shape': 'cut-corner',
              'data-grid': 'split',
              'data-step': '3',
              'data-step-anim': 'up',
              'data-type-system': 'ivory-on-noir',
            },
            h(
              'div',
              { class: 'ec-cover__stat-row' },
              h('span', { class: 'ec-comic ec-cover__stat-value' }, '14.5'),
              h('span', { class: 'ec-cover__stat-name' }, '青岛 / 沿海'),
              h('span', { class: 'ec-cover__stat-note' }, '年均气温 °C'),
            ),
            h(
              'div',
              { class: 'ec-cover__stat-row' },
              h('span', { class: 'ec-comic ec-cover__stat-value' }, '22.4'),
              h('span', { class: 'ec-cover__stat-name' }, '福州 / 最南'),
              h('span', { class: 'ec-cover__stat-note' }, '南北差 7.9°C'),
            ),
          ),
          h(
            'article',
            {
              class: 'ec-cover__note',
              'data-card': '',
              'data-card-kind': 'editorial',
              'data-shape': 'ticket',
              'data-grid': 'stack',
              'data-step': '3',
              'data-step-anim': 'fade',
            },
            h('span', { class: 'ec-kai', 'data-type-system': 'hand-note' }, '南北之差'),
            h('span', { class: 'ec-cover__note-value ec-comic' }, '7.9'),
            h('span', { class: 'ec-cover__note-unit ec-mono' }, '°C / ANNUAL MEAN'),
          ),
        ),
        h(
          'footer',
          { class: 'ec-cover__foot' },
          h('span', { class: 'ec-inter ec-foot__inter' }, 'A data-led field note on temperature.'),
          h('span', { class: 'ec-mono' }, 'OPENSCI PRESENTATION · REAL DATA'),
          h('span', { class: 'ec-mono' }, '01 / 10'),
        ),
        h('div', { class: 'ec-cover__scale', 'aria-hidden': 'true' }, ...['14.5', '18.2', '22.4'].map((value, index) =>
          h('span', { class: 'ec-cover__scale-tick', style: { top: `${18 + index * 31}%` } }, value),
        )),
      ),
    );
  },
};
