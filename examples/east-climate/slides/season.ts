import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { bySlug, cities, fmt } from '../data';
import { foot, kicker, note, page, pageHead } from '../ui';
import calendar from '../assets/calendar-monthly.png';

const janGap = bySlug.fuzhou.jan - bySlug.jinan.jan;
const julGap = Math.max(...cities.map((city) => city.monthly[6])) - Math.min(...cities.map((city) => city.monthly[6]));
const rangeMin = Math.min(...Object.values(bySlug).map((city) => city.annual_range));
const rangeMax = Math.max(...Object.values(bySlug).map((city) => city.annual_range));

export const season: SlideMeta = {
  id: 'season',
  chapter: '季节',
  title: '季节结构',
  kind: '热力日历',
  transition: 'push-left',
  notes:
    '本页约 80 秒。看这张 8×12 的月均气温日历：纵轴从北到南，横轴 1–12 月。颜色越蓝越冷，越红越热。\n\n第一次前进展开 1 月的两个端点：济南 -0.7°C、福州 12.7°C，同月相差 13.4°C。第二次展开年温差：福州 19.3°C 最小，济南 28.9°C 最大。\n\n注意：这是 2024 年的月均，不是多年气候态。济南 6 月 28.3°C 是它 2024 年的全年最高月均，杭州 8 月 33.1°C 是八城最高月均；不要把它们说成历史极值。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'atlas-paper';
    root.append(
      page(
        pageHead('04', 'SEASON / 季节', 'MONTHLY MEAN · 2024'),
        h(
          'div',
          { class: 'ec-season' },
          h(
            'div',
            { class: 'ec-season__lead' },
            kicker('季节结构'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '同一个月，',
              h('br'),
              '八座城市过着不同的季节。',
            ),
            note('月均气温，按纬度从北到南排列；每个格子是 2024 年该月的日均值。'),
          ),
          h(
            'figure',
            {
              class: 'ec-plate ec-plate--calendar',
              'data-card': '',
              'data-card-kind': 'chart',
              'data-reveal': 'scale',
              'data-shape': 'plate',
              'data-grid': 'split',
              'data-span': '2',
            },
            h('img', {
              src: calendar,
              alt: '华东 8 城 2024 年月均气温日历：济南 1 月 -1°C，杭州 8 月 33°C，福州 1 月 13°C。',
              'data-asset-id': 'calendar-monthly',
              class: 'ec-plate__img',
              loading: 'eager',
            }),
            h(
              'figcaption',
              { class: 'ec-plate__caption', 'data-type-system': 'mineral-label' },
              'ERA5 / Open-Meteo · 2024 日值月均 · 8 个查询点',
            ),
          ),
          h(
            'aside',
            { class: 'ec-season__rail' },
            h(
              'article',
              {
                class: 'ec-season__pair',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'cut-corner',
                'data-grid': 'rail',
                'data-step': '1',
                'data-step-anim': 'right',
              },
              h('span', { class: 'ec-season__pair-label ec-mono', 'data-type-system': 'mineral-label' }, '1 月 / JAN'),
              h(
                'div',
                { class: 'ec-season__pair-row' },
                h('span', { class: 'ec-season__pair-city ec-pingfang' }, '济南'),
                h('span', { class: 'ec-season__pair-value ec-comic ec-cold' }, fmt(bySlug.jinan.jan)),
                h('span', { class: 'ec-season__pair-unit ec-mono' }, '°C'),
              ),
              h(
                'div',
                { class: 'ec-season__pair-row' },
                h('span', { class: 'ec-season__pair-city ec-pingfang' }, '福州'),
                h('span', { class: 'ec-season__pair-value ec-comic ec-heat' }, fmt(bySlug.fuzhou.jan)),
                h('span', { class: 'ec-season__pair-unit ec-mono' }, '°C'),
              ),
              h(
                'p',
                { class: 'ec-season__pair-gap ec-pingfang' },
                '同月相差 ',
                h('b', null, `${fmt(janGap)}°C`),
                '。',
              ),
            ),
            h(
              'article',
              {
                class: 'ec-season__range',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'ticket',
                'data-grid': 'stack',
                'data-step': '2',
                'data-step-anim': 'up',
              },
              h('span', { class: 'ec-season__range-label ec-mono', 'data-type-system': 'mineral-label' }, 'ANNUAL RANGE / 年温差'),
              h(
                'div',
                { class: 'ec-season__range-row' },
                h('span', { class: 'ec-pingfang' }, '福州'),
                h('span', { class: 'ec-comic ec-heat' }, fmt(rangeMin)),
                h('span', { class: 'ec-mono' }, '°C 最小'),
              ),
              h(
                'div',
                { class: 'ec-season__range-row' },
                h('span', { class: 'ec-pingfang' }, '济南'),
                h('span', { class: 'ec-comic ec-cold' }, fmt(rangeMax)),
                h('span', { class: 'ec-mono' }, '°C 最大'),
              ),
              h(
                'p',
                { class: 'ec-hand', 'data-type-system': 'hand-note' },
                '越往北，年温差越大。',
              ),
            ),
            h(
              'p',
              { class: 'ec-season__note ec-hand', 'data-type-system': 'hand-note' },
              '南北差在冬天最大：1 月 ',
              h('b', null, `${fmt(janGap)}°C`),
              '，7 月 ',
              h('b', null, `${fmt(julGap)}°C`),
              '。',
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '04 — SEASON'),
      ),
    );
  },
};
