import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createStage } from '../../../engine/src';
import { buildWaveField } from '../sx-scene';

const icons: Record<string, SVGElement> = {
  time: svg(
    'svg',
    { viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('path', { d: 'M2 20 C7 8 12 8 17 20 S27 32 32 20 S37 14 39 17' }),
  ),
  sampling: svg(
    'svg',
    { viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('path', { d: 'M2 20 C8 6 14 6 20 20 S32 34 38 20' }),
    svg('path', { d: 'M8 20 V12 M16 20 V28 M24 20 V14 M32 20 V26', 'stroke-width': '1' }),
    svg('circle', { cx: 8, cy: 12, r: 1.4, fill: 'currentColor' }),
    svg('circle', { cx: 16, cy: 28, r: 1.4, fill: 'currentColor' }),
    svg('circle', { cx: 24, cy: 14, r: 1.4, fill: 'currentColor' }),
    svg('circle', { cx: 32, cy: 26, r: 1.4, fill: 'currentColor' }),
  ),
  convolution: svg(
    'svg',
    { viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('rect', { x: 4, y: 8, width: 20, height: 12 }),
    svg('path', { d: 'M10 32 C18 32 20 20 26 20 S36 32 38 32' }),
    svg('path', { d: 'M4 26 H24 V20 H10 Z', fill: 'currentColor', 'fill-opacity': '0.18', stroke: 'none' }),
  ),
  frequency: svg(
    'svg',
    { viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('path', { d: 'M4 34 V22 M10 34 V12 M16 34 V26 M22 34 V17 M28 34 V28 M34 34 V21' }),
  ),
  laplace: svg(
    'svg',
    { viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('path', { d: 'M20 4 V36 M4 20 H36', 'stroke-dasharray': '2 3' }),
    svg('path', { d: 'M13 13 L19 19 M19 13 L13 19 M25 25 L31 31 M31 25 L25 31' }),
  ),
  systems: svg(
    'svg',
    { viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('rect', { x: 4, y: 13, width: 12, height: 14 }),
    svg('path', { d: 'M16 20 H24' }),
    svg('path', { d: 'M21 17 l3 3 -3 3' }),
    svg('circle', { cx: 31, cy: 20, r: 6 }),
  ),
};

const chapters: Array<[string, string, string]> = [
  ['01', '时域', 'time'],
  ['02', '采样', 'sampling'],
  ['03', '卷积', 'convolution'],
  ['04', '频域', 'frequency'],
  ['05', '复平面', 'laplace'],
  ['06', '系统', 'systems'],
];

export const sxCover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: '同一个世界，六种写法',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 40 秒。右侧是由约四千五百个点构成的实时三维波场，随演讲时间缓慢起伏；它不是视频，也不是贴图，而是 Three.js 实时计算。\n\n这场汇报的主张：信号与系统是同一对象的六种坐标。不要逐条念目录。让标题先落下。\n\n六种背景只使用三套渐变：深海青绿、洋红蓝紫、黑金红棕。封面的青绿与橙金会贯穿全场的强调色。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    root.dataset.style = 'sx';

    const canvas = h('canvas', {
      class: 'sx-cover__canvas',
      'aria-hidden': 'true',
      'data-bleed': 'decorative',
    }) as HTMLCanvasElement;
    let stage: ReturnType<typeof createStage> | null = null;
    try {
      stage = createStage(ctx, canvas, {
        fov: 40,
        position: [0, 2.6, 6.6],
        target: [0, 0.2, 0],
        controls: false,
        background: null,
      });
      const field = buildWaveField();
      stage.scene.add(field.group);
      stage.setOnFrame((_dt, elapsed) => field.update(reducedMotion ? 0.6 : elapsed));
      stage.render();
      if (!reducedMotion) stage.start();
    } catch (error) {
      console.warn('[signals] WebGL scene unavailable, using gradient fallback', error);
    }

    root.append(
      h(
        'div',
        { class: 'sx-page sx-cover' },
        h('div', { class: 'sx-cover__scene', 'aria-hidden': 'true' }, canvas),
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'OPENSCI · 课程汇报'),
          h('span', null, 'SIGNALS & SYSTEMS / THREE-POINT-OH'),
        ),
        h(
          'div',
          { class: 'sx-cover__hero' },
          h('p', { class: 'sx-cover__kicker' }, 'SIX NOTATIONS / 六种表示'),
          h(
            'h1',
            { class: 'sx-cover__title' },
            h('span', null, '同一个世界，'),
            h('span', null, h('em', null, '六种写法')),
          ),
          h(
            'p',
            { class: 'sx-cover__sub' },
            '换一个坐标，看见另一种秩序。',
            h('br'),
            '从时域到频域，从复平面到离散序列。',
          ),
        ),
        h(
          'nav',
          { class: 'sx-cover__chapters', 'aria-label': '汇报目录' },
          ...chapters.map(([no, label, icon]) =>
            h(
              'div',
              { class: 'sx-chapter' },
              icons[icon],
              h(
                'div',
                null,
                h('b', null, no),
                h('span', null, label),
              ),
            ),
          ),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--cartography',
            style: { right: '40px', top: '80px', width: '300px', height: '190px', transform: 'rotate(2.4deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 02'),
          h('span', { class: 'sx-plate__caption' }, 'CARTOGRAPHIC SURVEY', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--notebook',
            style: { left: '640px', bottom: '196px', width: '150px', height: '98px', transform: 'rotate(-2.4deg)' },
          },
          h('span', { class: 'sx-plate__no' }, '02b'),
        ),
        h(
          'footer',
          { class: 'sx-cover__foot' },
          h('span', null, 'δ(t) → h(t) → H(jω) → H(s) → x[n]'),
          h('span', null, '← → 翻页 · G 总览 · S 讲稿'),
        ),
      ),
    );

    return {
      dispose() {
        stage?.dispose();
      },
    };
  },
};
