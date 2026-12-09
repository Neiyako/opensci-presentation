import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { bySlug, fmt } from '../data';
import { foot, kicker, note, page, pageHead } from '../ui';
import scatter from '../assets/scatter-diurnal.png';

const diurnalGap = bySlug.jinan.diurnal - bySlug.qingdao.diurnal;

export const implications: SlideMeta = {
  id: 'implications',
  chapter: '启示',
  title: '三个观察口径',
  kind: '散点图版',
  transition: 'crossfade',
  notes:
    '本页约 80 秒。这张散点把年均温放在横轴、平均日较差放在纵轴。济南与青岛同省，年均温只差 0.8°C，但日较差相差 4.4°C：青岛 5.2°C、济南 9.6°C。\n\n第一次前进展开“沿海 vs 内陆”和“防暑与防寒并置”：杭州 65 个高温日 / 15 个霜冻日；济南 12 / 89。第二次展开第三个口径：日均温会掩盖日较差与极端日数，至少同时看 Tmean、Tmax、Tmin。\n\n这不是政策建议，也不是健康风险结论；它只是数据给出的三个观察口径。',
  factory: ({ root }) => {
    root.dataset.bgSystem = 'heat-bloom';
    root.append(
      page(
        pageHead('09', 'IMPLICATIONS / 启示', 'THREE LENSES'),
        h(
          'div',
          { class: 'ec-impl' },
          h(
            'div',
            { class: 'ec-impl__lead' },
            kicker('同一组数据的三种读法'),
            h(
              'h2',
              { class: 'ec-h2 ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '同一省份，两种体感；',
              h('br'),
              '同一季节，两种风险。',
            ),
            note('年均温与平均日较差；圆点标注 8 个城市查询点，济南与青岛为同省对照。'),
          ),
          h(
            'figure',
            {
              class: 'ec-plate ec-plate--scatter',
              'data-card': '',
              'data-card-kind': 'chart',
              'data-reveal': 'scale',
              'data-shape': 'plate',
              'data-grid': 'split',
              'data-span': '2',
            },
            h('img', {
              src: scatter,
              alt: '华东 8 城年均气温与平均日较差散点：青岛日较差 5.2°C，济南 9.6°C，同省相差 4.4°C。',
              'data-asset-id': 'scatter-diurnal',
              class: 'ec-plate__img',
              loading: 'eager',
            }),
            h(
              'figcaption',
              { class: 'ec-plate__caption', 'data-type-system': 'mineral-label' },
              'ERA5 / Open-Meteo · 2024 日值 · 日较差 = Tmax − Tmin 的全年平均',
            ),
          ),
          h(
            'aside',
            { class: 'ec-impl__rail' },
            h(
              'article',
              {
                class: 'ec-impl__card',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'cut-corner',
                'data-grid': 'rail',
                'data-step': '1',
                'data-step-anim': 'right',
              },
              h('span', { class: 'ec-impl__tag ec-mono', 'data-type-system': 'mineral-label' }, '01 / 海陆'),
              h('h3', { class: 'ec-impl__title ec-pingfang', 'data-type-system': 'ink-on-paper' }, '沿海 vs 内陆'),
              h(
                'p',
                { class: 'ec-impl__body ec-pingfang', 'data-type-system': 'ink-on-paper' },
                '青岛日较差 ',
                h('b', null, `${fmt(bySlug.qingdao.diurnal)}°C`),
                '，济南 ',
                h('b', null, `${fmt(bySlug.jinan.diurnal)}°C`),
                '；同省相差 ',
                h('b', null, `${fmt(diurnalGap)}°C`),
                '。',
              ),
            ),
            h(
              'article',
              {
                class: 'ec-impl__card',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'ticket',
                'data-grid': 'stack',
                'data-step': '1',
                'data-step-anim': 'right',
                'data-card-repeat': 'paired-comparison',
              },
              h('span', { class: 'ec-impl__tag ec-mono', 'data-type-system': 'mineral-label' }, '02 / 两端'),
              h('h3', { class: 'ec-impl__title ec-pingfang', 'data-type-system': 'ink-on-paper' }, '防暑与防寒并置'),
              h(
                'p',
                { class: 'ec-impl__body ec-pingfang', 'data-type-system': 'ink-on-paper' },
                '杭州 ',
                h('b', null, `${bySlug.hangzhou.hot35} 高温 / ${bySlug.hangzhou.frost} 霜冻`),
                '；济南 ',
                h('b', null, `${bySlug.jinan.hot35} / ${bySlug.jinan.frost}`),
                ' 天。',
              ),
            ),
            h(
              'article',
              {
                class: 'ec-impl__card ec-impl__card--note',
                'data-card': '',
                'data-card-kind': 'editorial',
                'data-shape': 'rule-only',
                'data-grid': 'stack',
                'data-step': '2',
                'data-step-anim': 'up',
              },
              h('span', { class: 'ec-impl__tag ec-mono', 'data-type-system': 'mineral-label' }, '03 / 口径'),
              h(
                'p',
                { class: 'ec-impl__body ec-pingfang', 'data-type-system': 'ink-on-paper' },
                '日均温会掩盖日较差与极端日数。读城市气候，至少同时看 ',
                h('b', null, 'Tmean、Tmax、Tmin'),
                '。',
              ),
              h(
                'p',
                { class: 'ec-hand', 'data-type-system': 'hand-note' },
                '不是政策建议，是观察口径。',
              ),
            ),
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '09 — LENSES'),
      ),
    );
  },
};
