import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createStage, webglAvailable } from '../../../engine/src';
import type { Stage } from '../../../engine/src';
import { buildField } from '../scene';

const contents: Array<[string, string]> = [
  ['01', '问题'],
  ['02', '反模板'],
  ['03', '流水线'],
  ['04', '规模'],
  ['05', '基准'],
  ['06', '证据'],
  ['07', '验收'],
  ['08', '运行时'],
  ['09', '结论'],
];

const palette: string[] = [
  '#e64b35',
  '#332288',
  '#00468b',
  '#bc3c29',
  '#1f77b4',
  '#e69f00',
  '#86cbd0',
  '#f7da72',
  '#ebbdbf',
  '#999999',
];

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: '演示不是模板',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 40 秒。只讲一句：这套系统的目标不是把 PPT 做得更漂亮，而是把演示当成一次前端交付。\n\n背景是可实时旋转的三维粒子场，不是视频或静态图；它只承担空间感，不承担论证。所有事实来自仓库 README、SKILL.md、references 与目录清单。\n\n不要先解释 21 个 skill。让标题先落下，下一页再拆模板的问题。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    let stage: Stage | null = null;

    const canvas = h('canvas', {
      class: 'pf-cover__scene',
      'aria-hidden': 'true',
      'data-bleed': 'decorative',
    }) as HTMLCanvasElement;

    root.append(
      h(
        'div',
        { class: 'pf-cover' },
        canvas,
        h('div', { class: 'pf-cover__fallback', 'aria-hidden': 'true' }),
        h('span', { class: 'pf-cover__scene-tag' }, 'LIVE 3D FIELD'),
        h(
          'header',
          { class: 'pf-cover__top' },
          h('span', { class: 'pf-mono' }, 'OPENSCI PRESENTATION'),
          h('span', { class: 'pf-mono' }, 'SYSTEM DEMO · 10 SLIDES · 15 MIN'),
        ),
        h(
          'div',
          { class: 'pf-cover__hero' },
          h(
            'div',
            { class: 'pf-kicker', 'data-reveal': 'up' },
            'A DECK IS A FRONTEND ARTIFACT',
          ),
          h(
            'h1',
            {
              class: 'pf-cover__title',
              'data-reveal': 'clip',
              'data-step': '1',
              'data-step-anim': 'clip',
            },
            h('span', { class: 'pf-cover__line' }, '演示'),
            h(
              'span',
              { class: 'pf-cover__line' },
              h('span', { class: 'pf-strike' }, '不是'),
              h('em', null, '模板'),
            ),
          ),
          h(
            'p',
            {
              class: 'pf-cover__sub',
              'data-reveal': 'up',
              'data-delay': '220',
              'data-step': '2',
              'data-step-anim': 'up',
            },
            '把论点、证据、设计与运行时，',
            h('br'),
            '放进同一条交付流水线。',
          ),
          h(
            'p',
            {
              class: 'pf-cover__en mono',
              'data-reveal': 'up',
              'data-delay': '300',
              'data-step': '2',
              'data-step-anim': 'up',
              'data-step-delay': '110',
            },
            'CLAIM → EVIDENCE → GRAMMAR → RUNTIME → VERDICT',
          ),
        ),
        h(
          'nav',
          {
            class: 'pf-cover__index',
            'aria-label': '演示目录',
            'data-reveal': 'up',
            'data-step': '3',
            'data-step-anim': 'up',
          },
          ...contents.map(([no, label], index) =>
            h(
              'span',
              { class: 'pf-cover__index-item' },
              index > 0 ? h('i', { class: 'pf-cover__index-dot', 'aria-hidden': 'true' }) : null,
              h('span', { class: 'pf-cover__index-no' }, no),
              h('span', { class: 'pf-cover__index-label' }, label),
            ),
          ),
        ),
        h(
          'div',
          { class: 'pf-palette', 'data-step': '4', 'data-step-anim': 'fade' },
          h('span', { class: 'pf-palette__label' }, 'PALETTE / 顶刊图版'),
          h(
            'div',
            { class: 'pf-palette__chips', 'aria-hidden': 'true' },
            ...palette.map((hex) =>
              h('i', { class: 'pf-palette__chip', style: { background: hex } }),
            ),
          ),
          h(
            'span',
            { class: 'pf-palette__legend' },
            'NATURE · SCIENCE · LANCET · NEJM · CELL · WONG',
          ),
        ),
        h(
          'footer',
          { class: 'pf-cover__foot', 'data-step': '4', 'data-step-anim': 'fade' },
          h('span', null, 'OPENSCI PRESENTATION · MIT'),
          h('span', { class: 'pf-mono' }, 'JOURNAL 01 / TOP-JOURNAL FIGURE'),
          h('span', { class: 'pf-mono' }, '2026'),
        ),
      ),
    );

    const mount = (): void => {
      if (!webglAvailable()) {
        root.classList.add('is-fallback');
        return;
      }
      stage = createStage(ctx, canvas, {
        fov: 36,
        position: [0.4, 0.3, 7.6],
        target: [0, 0, 0],
        controls: false,
        background: null,
      });
      const field = buildField();
      stage.scene.add(field.group);
      stage.setOnFrame((_dt, elapsed) => {
        field.update(reducedMotion ? 1.8 : elapsed);
      });
      stage.start();
    };

    return {
      enter: mount,
      leave: () => stage?.stop(),
    };
  },
};
