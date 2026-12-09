import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { bySlug, cities, fmt } from '../data';
import { foot, kicker, note, page, pageHead } from '../ui';
import mapAnnual from '../assets/map-annual.png';

const range = bySlug.fuzhou.annual - bySlug.qingdao.annual;
const northToSouth = [...cities].sort((a, b) => b.lat - a.lat);
const coastGapQingdao = bySlug.jinan.annual - bySlug.qingdao.annual;
const coastGapFuzhou = bySlug.fuzhou.annual - bySlug.hangzhou.annual;

export const space: SlideMeta = {
  id: 'space',
  chapter: '空间',
  title: '南北梯度',
  kind: '地图图版',
  transition: 'spatial',
  notes:
    '本页约 85 秒。先看地图：8 个点按 2024 年均温着色，福州 22.4°C、青岛 14.5°C，南北差 7.9°C。\n\n第一次前进展开右侧排名与差值，第二次展开海岸线注记。海岸线把纬度梯度拧弯：青岛比纬度相近的济南低 0.8°C，福州比杭州高 3.2°C。\n\n不要把这 8 个点当成华东全域平均；它们是 8 个城市查询点的 ERA5 网格值。省界是示意性 Natural Earth 数据，不是官方地图。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'atlas-paper';
    root.append(
      page(
        pageHead('03', 'SPACE / 空间', 'ANNUAL MEAN · 2024'),
        h(
          'div',
          { class: 'ec-space' },
          h(
            'div',
            { class: 'ec-space__lead' },
            kicker('南北梯度'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '同一年，南北相差 ',
              h('em', { class: 'ec-comic ec-em' }, `${fmt(range)}°C`),
              '。',
            ),
            note(
              '8 个城市查询点的 2024 年均气温；圆点颜色与大小同时编码温度。',
            ),
          ),
          h(
            'figure',
            {
              class: 'ec-plate ec-plate--map',
              'data-card': '',
              'data-card-kind': 'chart',
              'data-reveal': 'scale',
              'data-shape': 'plate',
              'data-grid': 'split',
              'data-span': '2',
            },
            h(
              'div',
              { class: 'ec-plate__body' },
              h('img', {
                src: mapAnnual,
                alt: '华东地区 2024 年均气温地图：青岛 14.5°C 最低，福州 22.4°C 最高，南北差 7.9°C。',
                'data-asset-id': 'map-annual',
                class: 'ec-plate__img',
                loading: 'eager',
              }),
              h(
                'div',
                { class: 'ec-space__points', 'data-type-system': 'mineral-label' },
                h(
                  'div',
                  { class: 'ec-space__points-head ec-mono' },
                  h('span', null, 'LAT'),
                  h('span', null, 'CITY'),
                  h('span', null, 'MEAN °C'),
                ),
                ...northToSouth.map((city) =>
                  h(
                    'div',
                    { class: 'ec-space__point' },
                    h('span', { class: 'ec-space__lat ec-mono' }, `${fmt(city.lat)}°N`),
                    h('span', { class: 'ec-space__name ec-pingfang' }, city.name),
                    h('span', { class: 'ec-space__temp ec-comic' }, fmt(city.annual)),
                  ),
                ),
              ),
            ),
            h(
              'figcaption',
              { class: 'ec-plate__caption', 'data-type-system': 'mineral-label' },
              'ERA5 / Open-Meteo · 8 个查询点 · Natural Earth 示意性省界',
            ),
          ),
          h(
            'aside',
            {
              class: 'ec-space__rail',
              'data-card': '',
              'data-card-kind': 'data',
              'data-shape': 'cut-corner',
              'data-grid': 'rail',
              'data-step': '1',
              'data-step-anim': 'right',
            },
            h(
              'div',
              { class: 'ec-space__rail-row ec-space__rail-row--focal' },
              h('span', { class: 'ec-space__city ec-pingfang' }, '福州'),
              h('span', { class: 'ec-space__value ec-comic' }, fmt(bySlug.fuzhou.annual)),
              h('span', { class: 'ec-space__unit ec-mono' }, '°C'),
            ),
            h(
              'div',
              { class: 'ec-space__rail-row' },
              h('span', { class: 'ec-space__city ec-pingfang' }, '上海'),
              h('span', { class: 'ec-space__value ec-comic' }, fmt(bySlug.shanghai.annual)),
              h('span', { class: 'ec-space__unit ec-mono' }, '°C'),
            ),
            h(
              'div',
              { class: 'ec-space__rail-row' },
              h('span', { class: 'ec-space__city ec-pingfang' }, '青岛'),
              h('span', { class: 'ec-space__value ec-comic' }, fmt(bySlug.qingdao.annual)),
              h('span', { class: 'ec-space__unit ec-mono' }, '°C'),
            ),
            h(
              'div',
              { class: 'ec-space__range' },
              h('span', { class: 'ec-space__range-label ec-mono' }, 'RANGE'),
              h('span', { class: 'ec-space__range-line' }),
              h('span', { class: 'ec-space__range-value ec-comic' }, fmt(range)),
            ),
          ),
          h(
            'article',
            {
              class: 'ec-space__note',
              'data-card': '',
              'data-card-kind': 'editorial',
              'data-shape': 'rule-only',
              'data-grid': 'stack',
              'data-step': '2',
              'data-step-anim': 'up',
            },
            h(
              'p',
              { class: 'ec-space__note-text ec-pingfang', 'data-type-system': 'ink-on-paper' },
              '海岸线把梯度拧弯：青岛比纬度相近的济南低 ',
              h('b', null, `${fmt(coastGapQingdao)}°C`),
              '；福州比杭州高 ',
              h('b', null, `${fmt(coastGapFuzhou)}°C`),
              '。',
            ),
            h(
              'p',
              { class: 'ec-hand', 'data-type-system': 'hand-note' },
              '纬度不是唯一的解释。',
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '03 — SPACE'),
      ),
    );
  },
};
