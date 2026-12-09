import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { bySlug, fmt } from '../data';
import { foot, kicker, note, page, pageHead } from '../ui';
import series from '../assets/series-shanghai.png';

const shanghai = bySlug.shanghai;

export const daily: SlideMeta = {
  id: 'daily',
  chapter: '日尺度',
  title: '上海日序列',
  kind: '时间序列',
  transition: 'push-up',
  notes:
    '本页约 80 秒。月均会把波动抹平；把上海 2024 年展开到每一天，能看到两次“换季”式的跳变。\n\n第一次前进展开 31 日滑动最高 31.5°C（7 月 31 日）和最低 5.3°C（1 月 25 日）。第二次展开日极值：日最高 37.8°C（8 月 1 日），日最低 -4.8°C（1 月 23 日）。\n\n注意：上海不是八城里最热或最冷的城市；用上海是因为它有完整日值，能把“日均温掩盖的日际波动”讲清楚。不要把 37.8°C 说成上海历史极值。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'atlas-paper';
    root.append(
      page(
        pageHead('06', 'DAILY / 日尺度', 'SHANGHAI · 2024'),
        h(
          'div',
          { class: 'ec-daily' },
          h(
            'div',
            { class: 'ec-daily__lead' },
            kicker('日际波动'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '把一年展开到每一天，',
              h('br'),
              '波动比月均更诚实。',
            ),
            note('上海 2024 日值；浅色带为日最低—最高气温，深线为 31 日滑动平均。'),
          ),
          h(
            'figure',
            {
              class: 'ec-plate ec-plate--series',
              'data-card': '',
              'data-card-kind': 'chart',
              'data-reveal': 'scale',
              'data-shape': 'plate',
              'data-grid': 'split',
              'data-span': '2',
            },
            h('img', {
              src: series,
              alt: '上海 2024 日气温序列：31 日滑动最高 31.5°C（7 月 31 日），最低 5.3°C（1 月 25 日），日最高 37.8°C，日最低 -4.8°C。',
              'data-asset-id': 'series-shanghai',
              class: 'ec-plate__img',
              loading: 'eager',
            }),
            h(
              'figcaption',
              { class: 'ec-plate__caption', 'data-type-system': 'mineral-label' },
              'ERA5 / Open-Meteo · 上海查询点 · 非气象站观测',
            ),
          ),
          h(
            'aside',
            {
              class: 'ec-daily__rail',
              'data-card': '',
              'data-card-kind': 'data',
              'data-shape': 'cut-corner',
              'data-grid': 'rail',
              'data-step': '1',
              'data-step-anim': 'right',
            },
            h(
              'div',
              { class: 'ec-daily__stat' },
              h('span', { class: 'ec-daily__stat-label ec-mono', 'data-type-system': 'mineral-label' }, '31 日滑动最高'),
              h('span', { class: 'ec-daily__stat-value ec-comic ec-heat' }, fmt(shanghai.rolling_max)),
              h('span', { class: 'ec-daily__stat-unit ec-mono' }, '°C'),
              h('span', { class: 'ec-daily__stat-date ec-pingfang' }, shanghai.rolling_max_date),
            ),
            h(
              'div',
              { class: 'ec-daily__stat' },
              h('span', { class: 'ec-daily__stat-label ec-mono', 'data-type-system': 'mineral-label' }, '31 日滑动最低'),
              h('span', { class: 'ec-daily__stat-value ec-comic ec-cold' }, fmt(shanghai.rolling_min)),
              h('span', { class: 'ec-daily__stat-unit ec-mono' }, '°C'),
              h('span', { class: 'ec-daily__stat-date ec-pingfang' }, shanghai.rolling_min_date),
            ),
            h(
              'div',
              { class: 'ec-daily__stat', 'data-step': '2', 'data-step-anim': 'up' },
              h('span', { class: 'ec-daily__stat-label ec-mono', 'data-type-system': 'mineral-label' }, '日最高 / 日最低'),
              h('span', { class: 'ec-daily__stat-value ec-comic ec-heat' }, fmt(shanghai.tmax_max)),
              h('span', { class: 'ec-daily__stat-unit ec-mono' }, '°C'),
              h('span', { class: 'ec-daily__stat-date ec-pingfang' }, shanghai.tmax_max_date),
            ),
            h(
              'div',
              { class: 'ec-daily__stat', 'data-step': '2', 'data-step-anim': 'up' },
              h('span', { class: 'ec-daily__stat-label ec-mono', 'data-type-system': 'mineral-label' }, '日最低'),
              h('span', { class: 'ec-daily__stat-value ec-comic ec-cold' }, fmt(shanghai.tmin_min)),
              h('span', { class: 'ec-daily__stat-unit ec-mono' }, '°C'),
              h('span', { class: 'ec-daily__stat-date ec-pingfang' }, shanghai.tmin_min_date),
            ),
          ),
          h(
            'article',
            {
              class: 'ec-daily__note',
              'data-card': '',
              'data-card-kind': 'editorial',
              'data-shape': 'rule-only',
              'data-grid': 'stack',
            },
            h(
              'p',
              { class: 'ec-daily__note-text ec-pingfang', 'data-type-system': 'ink-on-paper' },
              '上海年均 ',
              h('b', null, `${fmt(shanghai.annual)}°C`),
              '，但 31 日滑动在 ',
              h('b', null, `${fmt(shanghai.rolling_min)}°C`),
              ' 与 ',
              h('b', null, `${fmt(shanghai.rolling_max)}°C`),
              ' 之间移动；月均只有一个数，日值有 366 个。',
            ),
            h(
              'p',
              { class: 'ec-hand', 'data-type-system': 'hand-note' },
              '平均温度会藏住极端。',
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '06 — DAILY'),
      ),
    );
  },
};
