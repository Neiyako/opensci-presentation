import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { fmt, gistemp } from '../data';
import { foot, kicker, note, page, pageHead } from '../ui';
import stripes from '../assets/gistemp-stripes.png';

const warmest = gistemp.top[0];
const second = gistemp.top[1];

export const global: SlideMeta = {
  id: 'global',
  chapter: '全球背景',
  title: '146 年序列',
  kind: '长序列',
  transition: 'depth',
  ambient: { mode: 'waves', opacity: 0.38, speed: 0.35, density: 0.45, palette: ['#e0b36a', '#b23a2e', '#2e5a73'] },
  notes:
    '本页约 85 秒。把 2024 放回 1880–2025 的全球陆海年均距平序列：2024 年 +1.28°C，是序列最暖年；2025 年 +1.19°C，排第二。1975–2025 的线性趋势约 +0.207°C/10 年。\n\n第一次前进展开趋势数字，第二次展开“全球 ≠ 地方归因”的边界。不要用这张图说“华东某城的高温由全球变暖造成”；它提供的是背景，不是归因。\n\n底部条纹是同一组年均距平的逐年色带，不是装饰；颜色越暖，距平越高。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'monsoon-night';
    root.append(
      page(
        pageHead('07', 'GLOBAL / 全球背景', 'GISTEMP v4 · 1880–2025'),
        h(
          'div',
          { class: 'ec-global' },
          h(
            'div',
            { class: 'ec-global__lead' },
            kicker('全球背景'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti ec-on-dark', 'data-type-system': 'ivory-on-noir', 'data-reveal': 'clip' },
              '把 2024 放回 146 年，',
              h('br'),
              '它站在序列的顶端。',
            ),
            note(
              'NASA GISTEMP v4 陆海年均距平；基准期 1951–1980。',
              'ec-note--on-dark',
            ),
          ),
          h(
            'figure',
            {
              class: 'ec-plate ec-plate--global',
              'data-card': '',
              'data-card-kind': 'chart',
              'data-reveal': 'scale',
              'data-shape': 'plate',
              'data-grid': 'split',
              'data-span': '2',
            },
            h('img', {
              src: stripes,
              alt: '全球 1880–2025 年均气温距平：2024 年 +1.28°C 为最暖年，2025 年 +1.19°C 为第二；底部为逐年升温条纹。',
              'data-asset-id': 'gistemp-stripes',
              class: 'ec-plate__img',
              loading: 'eager',
            }),
            h(
              'figcaption',
              { class: 'ec-plate__caption ec-plate__caption--dark', 'data-type-system': 'ivory-on-noir' },
              'NASA GISTEMP v4 · 陆海年均距平 · 基准期 1951–1980',
            ),
          ),
          h(
            'aside',
            { class: 'ec-global__rail' },
            h(
              'article',
              {
                class: 'ec-global__stat ec-global__stat--focal',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'cut-corner',
                'data-grid': 'rail',
              },
              h('span', { class: 'ec-global__label', 'data-type-system': 'ivory-on-noir' }, '2024 / 最暖年'),
              h('span', { class: 'ec-global__value ec-comic ec-heat-on-dark' }, `+${fmt(warmest.anomaly, 2)}`),
              h('span', { class: 'ec-global__unit', 'data-type-system': 'ivory-on-noir' }, '°C 距平'),
            ),
            h(
              'article',
              {
                class: 'ec-global__stat',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'ticket',
                'data-grid': 'stack',
              },
              h('span', { class: 'ec-global__label', 'data-type-system': 'ivory-on-noir' }, '2025 / 第二'),
              h('span', { class: 'ec-global__value ec-comic ec-ochre-on-dark' }, `+${fmt(second.anomaly, 2)}`),
              h('span', { class: 'ec-global__unit', 'data-type-system': 'ivory-on-noir' }, '°C 距平'),
            ),
            h(
              'article',
              {
                class: 'ec-global__trend',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'rule-only',
                'data-grid': 'stack',
                'data-step': '1',
                'data-step-anim': 'up',
              },
              h('span', { class: 'ec-global__label', 'data-type-system': 'ivory-on-noir' }, '1975–2025 / 线性趋势'),
              h('span', { class: 'ec-global__value ec-comic ec-on-dark' }, `+${fmt(gistemp.slope_1975_2025, 3)}`),
              h('span', { class: 'ec-global__unit', 'data-type-system': 'ivory-on-noir' }, '°C / 10 年'),
            ),
            h(
              'p',
              { class: 'ec-global__caveat ec-hand', 'data-type-system': 'hand-note', 'data-step': '2', 'data-step-anim': 'fade' },
              '全球距平是背景，不是地方归因。',
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '07 — GLOBAL'),
      ),
    );
  },
};
