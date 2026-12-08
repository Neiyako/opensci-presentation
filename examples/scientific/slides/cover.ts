import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { waterColumnFigure } from '../figures';
import { dataNote } from '../ui';

function depthScale(): HTMLElement {
  return h(
    'div',
    { class: 'sci-depth', 'aria-hidden': 'true' },
    ...['0', '10', '20', '30', '40'].map((depth) =>
      h(
        'div',
        { class: 'sci-depth__tick' },
        h('span', null, depth),
        h('i', null),
      ),
    ),
  );
}

function strata(): SVGElement {
  const el = svg('svg', {
    class: 'sci-strata',
    viewBox: '0 0 760 900',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const layers = [
    {
      d: 'M 0 596 C 132 570 214 610 338 590 C 470 570 568 592 760 566 L 760 900 L 0 900 Z',
      fill: '#0d5c50',
      opacity: 0.07,
    },
    {
      d: 'M 0 650 C 150 622 240 664 372 642 C 512 620 628 646 760 622 L 760 900 L 0 900 Z',
      fill: '#0d5c50',
      opacity: 0.06,
    },
    {
      d: 'M 0 714 C 130 690 250 730 386 706 C 522 684 640 710 760 688 L 760 900 L 0 900 Z',
      fill: '#a8641f',
      opacity: 0.06,
    },
    {
      d: 'M 0 792 C 160 766 260 804 402 782 C 544 760 650 788 760 766 L 760 900 L 0 900 Z',
      fill: '#8b2f2b',
      opacity: 0.05,
    },
  ];
  el.append(
    ...layers.map((layer) =>
      svg('path', {
        d: layer.d,
        fill: layer.fill,
        opacity: layer.opacity,
      }),
    ),
    ...[
      [520, 660],
      [566, 684],
      [610, 648],
      [500, 716],
      [660, 720],
      [548, 748],
    ].map(([cx, cy]) =>
      svg('circle', { cx, cy, r: 3.4, fill: '#0d5c50', opacity: 0.28 }),
    ),
  );
  return el;
}

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: '潮汐边缘的微塑料',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 45 秒。先不要解释方法和数字，只把问题写成一句话：颗粒进入河口之后，停在哪里？\n\n明确说明这是演示研究：所有测量值由确定性合成数据生成，用于展示呈现方式，不能作为真实观测引用。\n\n视觉上让标题和沉积层纹理承担情绪，右侧的图只做概念提示，不要求观众读细节。下一页从“为什么垂向分布重要”切入。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'sci-cover' },
        h('div', { class: 'grain', 'aria-hidden': 'true' }),
        strata(),
        depthScale(),
        h('div', { class: 'sci-cover__issue' }, 'ISSUE 04 / TIDAL EDGE'),
        h(
          'div',
          { class: 'stamp sci-cover__stamp' },
          'FIELD NOTE · 04',
          h('br'),
          'TIDAL EDGE',
        ),
        h(
          'div',
          { class: 'sci-cover__rust-note' },
          h('span', null, 'FIELD SAMPLE'),
          h('strong', null, '0–40 CM'),
        ),
        h(
          'div',
          { class: 'sci-cover__meta' },
          h('span', { class: 'kicker' }, 'ENVIRONMENTAL FLUID DYNAMICS'),
          h('span', { class: 'mono' }, 'OPENSCI · DEMO STUDY · 2026'),
        ),
        h(
          'div',
          { class: 'sci-cover__main' },
          h(
            'div',
            { class: 'sci-cover__title' },
            h('div', { class: 'kicker kicker--plain' }, '01 — TIDAL EDGE / 潮汐边缘'),
            h(
              'h1',
              { class: 'display sci-cover__h1', 'data-step': '1', 'data-step-anim': 'clip' },
              '潮汐边缘的',
              h('br'),
              h('em', null, '微塑料'),
            ),
            h(
              'p',
              { class: 'sci-cover__sub', 'data-step': '2', 'data-step-anim': 'up' },
              '河口沉积物中微塑料的垂向迁移与滞留机制',
            ),
            h(
              'p',
              {
                class: 'mono sci-cover__en',
                'data-step': '2',
                'data-step-anim': 'up',
                'data-step-delay': '90',
              },
              'VERTICAL TRANSPORT AND RETENTION OF MICROPLASTICS IN ESTUARINE SEDIMENTS',
            ),
            h(
              'div',
              {
                class: 'sci-cover__hand',
                'data-step': '1',
                'data-step-anim': 'fade',
                'data-step-delay': '140',
              },
              '颗粒停下来了吗？',
              h('span', null, '↓ 这是全部问题的起点'),
            ),
          ),
          h(
            'aside',
            { class: 'sci-cover__aside', 'data-step': '3', 'data-step-anim': 'clip' },
            h('div', { class: 'tape tape--wide', 'aria-hidden': 'true' }),
            h('div', { class: 'rule--short' }),
            h('div', { class: 'kicker kicker--muted' }, 'GRAPHICAL ABSTRACT'),
            waterColumnFigure({ width: 300, height: 414 }),
            h(
              'p',
              { class: 'small' },
              '盐跃层附近，絮凝后的细颗粒改变沉降路径；潮汐相位决定它们最终停留在哪一层。',
            ),
            dataNote(),
          ),
        ),
        h(
          'footer',
          { class: 'sci-cover__foot', 'data-step': '4', 'data-step-anim': 'up' },
          h('span', null, 'OPENSCI COASTAL SYSTEMS LAB'),
          h('span', null, '演示研究 · 合成数据'),
          h('span', null, '11 SLIDES / 18 MIN'),
        ),
      ),
    );
  },
};
