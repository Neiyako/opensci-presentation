import { h, shaderBackground } from '../../../engine/src';
import type { SceneHandle, SlideMeta } from '../../../engine/src';
import { foot, page, pageHead } from '../ui';

const tropes = [
  ['标题 + 三张圆角卡片', '任何主题都能塞进去'],
  ['紫蓝渐变与玻璃拟态', '像 2021 年的产品页'],
  ['每一页同一种淡入', '动效没有表达变化'],
];

export const statement: SlideMeta = {
  id: 'statement',
  chapter: '问题',
  title: '模板的问题不是丑',
  kind: '论点',
  transition: 'push-left',
  notes:
    '本页约 75 秒。先给出 through-line：模板的问题不是丑，是它可以属于任何内容。按四次前进：先亮出测试规则，再逐个划掉三个套路；引文在进入页面时就已落下。\n\n三个被划掉的套路只作为判断标准，不针对任何具体作品。划掉它们的原因是“可替换”，不是审美偏好。\n\n底部一句话是本 deck 的完整论点：如果去掉 Logo 和标题，页面仍然只能属于这个内容，才算设计成立。下一页把这个判断做成可操作的测试。\n\n背景不是装饰：一层慢速色场使用印刷调色板，但被纸色蒙版压住；颜色可以属于任何 deck，只有论点决定页面属于谁。步骤推进时色场只改变混合比例，不改变正文对比度。',
  factory: (ctx) => {
    const { root } = ctx;
    let field: SceneHandle | null = null;

    const surface = h('div', { class: 'pf-statement' });
    const fieldHost = h('div', { class: 'pf-statement__field', 'aria-hidden': 'true' });
    const scrim = h('div', { class: 'pf-statement__scrim', 'aria-hidden': 'true' });
    const stamp = h('div', { class: 'pf-statement__stamp' }, 'ANTI-TEMPLATE');

    const quote = h('blockquote', { class: 'pf-quote', 'data-reveal': 'up' },
      '模板的问题不是丑，',
      h('br'),
      '是它可以属于',
      h('em', null, '任何内容'),
      '。',
    );

    const rule = h(
      'p',
      { class: 'pf-statement__note', 'data-step': '1', 'data-step-anim': 'up' },
      '遮住 Logo 和标题。如果页面立刻和别的 deck 一样，它就是模板。',
    );

    const rejected = h(
      'div',
      { class: 'pf-tropes' },
      ...tropes.map(([title, why], index) =>
        h(
          'div',
          {
            class: 'pf-trope',
            'data-step': String(index + 2),
            'data-step-anim': 'up',
            'data-step-delay': String(index * 40),
          },
          h('span', { class: 'pf-trope__mark' }, '×'),
          h(
            'div',
            null,
            h('strong', { class: 'pf-trope__title' }, title),
            h('span', { class: 'pf-trope__why' }, why),
          ),
        ),
      ),
    );

    surface.append(
      fieldHost,
      scrim,
      h(
        'div',
        { class: 'pf-statement__quote-wrap' },
        stamp,
        quote,
      ),
      rule,
      rejected,
    );

    root.append(
      page(
        pageHead('02', 'THROUGH-LINE / 论点'),
        surface,
        foot('演示不是模板 / OPENSCI PRESENTATION', '02 — PROBLEM'),
      ),
    );

    return {
      enter: () => {
        field = shaderBackground(ctx, fieldHost, {
          palette: ['#00468b', '#e64b35', '#332288'],
          speed: 0.55,
          parallax: false,
          className: 'pf-statement__scene',
          ariaLabel: '印刷调色板色场',
        });
      },
      step: (count) => {
        field?.setProgress(Math.min(1, Math.max(0, count / 4)));
        stamp.textContent =
          count === 0 ? 'ANTI-TEMPLATE' : count === 1 ? 'TEST / 遮住品牌' : `REJECTED ${count - 1} / 3`;
      },
      leave: () => field?.setActive(false),
      dispose: () => field?.dispose(),
    };
  },
};
