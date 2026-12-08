import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { foot, note, page, pageHead } from '../ui';

function miniChart(): SVGElement {
  return svg(
    'svg',
    { class: 'pf-mini-chart', viewBox: '0 0 340 150', 'aria-hidden': 'true' },
    svg('line', { x1: 0, y1: 126, x2: 340, y2: 126, stroke: 'var(--rule-strong)' }),
    svg('line', { x1: 0, y1: 18, x2: 0, y2: 126, stroke: 'var(--rule-strong)' }),
    svg('path', {
      d: 'M 8 104 L 58 92 L 108 98 L 158 66 L 208 74 L 258 40 L 332 26',
      fill: 'none',
      stroke: 'var(--accent)',
      'stroke-width': '2.4',
    }),
    ...[
      [58, 92],
      [158, 66],
      [258, 40],
      [332, 26],
    ].map(([cx, cy]) => svg('circle', { cx, cy, r: 3.4, fill: 'var(--accent)' })),
    svg('line', {
      x1: 158,
      y1: 66,
      x2: 158,
      y2: 126,
      stroke: 'var(--accent-2)',
      'stroke-dasharray': '3 4',
    }),
    svg(
      'text',
      { x: 174, y: 48, class: 'pf-mini-chart__label' },
      '盐跃层 / 停留时间增加',
    ),
  );
}

export const antiTemplate: SlideMeta = {
  id: 'anti-template',
  chapter: '问题',
  title: '反模板测试',
  kind: '交互',
  transition: 'fade',
  notes:
    '本页约 80 秒。左边 A 在进入时已经可见；按一次前进展示右边 B，再按一次给出范围说明。\n\n先让观众看两页：左边是常见模板，右边是内容驱动的页面。\n\n点击“移除品牌层”。左边的三张卡片立刻失去身份，右边仍然能读出“垂向分布 + 盐跃层 + 一个异常点”。这就是测试的操作方式：不是问好不好看，而是问遮住品牌后还剩下什么信息。\n\n需要说明：这是判断方法的演示，不是对真实作品的评审。右侧曲线为示意图形，不是数据。',
  factory: ({ root }) => {
    const state = h('span', { class: 'pf-toggle__state' }, '完整页面');
    const toggle = h(
      'button',
      {
        class: 'pf-toggle',
        type: 'button',
        'aria-pressed': 'false',
      },
      h('span', { class: 'pf-toggle__dot', 'aria-hidden': 'true' }),
      h('span', null, '移除 Logo 与标题'),
      state,
    );

    const test = h(
      'div',
      { class: 'pf-test' },
      h(
        'figure',
        { class: 'pf-test__case' },
        h(
          'div',
          { class: 'pf-mock pf-mock--template', 'aria-label': '通用模板示意' },
          h(
            'div',
            { class: 'pf-mock__brand' },
            h('span', { class: 'pf-mock__logo' }, 'NORTHWIND'),
            h('span', { class: 'pf-mock__meta' }, '2026 年度汇报'),
          ),
          h(
            'div',
            { class: 'pf-mock__hero' },
            h('span', { class: 'pf-mock__hero-line' }),
            h('span', { class: 'pf-mock__hero-line pf-mock__hero-line--short' }),
          ),
          h(
            'div',
            { class: 'pf-mock__cards' },
            ...['增长', '效率', '体验'].map((label) =>
              h(
                'div',
                { class: 'pf-mock__card' },
                h('i', { class: 'pf-mock__card-dot' }),
                h('strong', null, label),
                h('span', null, '一句话结论'),
              ),
            ),
          ),
        ),
        h(
          'figcaption',
          { class: 'pf-test__cap' },
          h('span', { class: 'pf-test__tag' }, 'A / 通用模板'),
          h('span', null, '移除品牌后，三张卡片可以属于任何汇报。'),
        ),
      ),
      h(
        'figure',
        { class: 'pf-test__case', 'data-step': '1', 'data-step-anim': 'right' },
        h(
          'div',
          { class: 'pf-mock pf-mock--content', 'aria-label': '内容驱动页面示意' },
          h(
            'div',
            { class: 'pf-mock__brand' },
            h('span', { class: 'pf-mock__logo' }, 'TIDAL EDGE / 04'),
            h('span', { class: 'pf-mock__meta' }, 'FIG. 1 · 垂向剖面'),
          ),
          h(
            'div',
            { class: 'pf-mock__content-body' },
            h(
              'div',
              { class: 'pf-mock__content-title' },
              '颗粒停在',
              h('br'),
              '哪一层？',
            ),
            miniChart(),
            h(
              'div',
              { class: 'pf-mock__content-notes' },
              h('span', null, '10–15 cm'),
              h('span', null, '絮凝'),
              h('span', null, '再悬浮'),
            ),
          ),
        ),
        h(
          'figcaption',
          { class: 'pf-test__cap' },
          h('span', { class: 'pf-test__tag' }, 'B / 内容驱动'),
          h('span', null, '移除品牌后，图表、标注与结论仍然成立。'),
        ),
      ),
    );

    toggle.addEventListener('click', () => {
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', String(on));
      test.classList.toggle('is-brandless', on);
      state.textContent = on ? '已移除品牌层' : '完整页面';
    });

    const scope = note('示意图形不是数据；本页只演示判断方法，不对任何真实作品作评审。');
    scope.dataset.step = '2';
    scope.dataset.stepAnim = 'fade';

    root.append(
      page(
        pageHead('03', 'ANTI-TEMPLATE TEST / 反模板测试'),
        h(
          'div',
          { class: 'pf-testpage' },
          h(
            'div',
            { class: 'pf-testpage__intro' },
            h(
              'p',
              { class: 'pf-lede' },
              '遮住品牌层，再看页面还剩下什么。',
            ),
            toggle,
          ),
          test,
          scope,
        ),
        foot('演示不是模板 / OPENSCI PRESENTATION', '03 — TEST'),
      ),
    );
  },
};
