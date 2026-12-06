import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { WORKFLOW } from '../data';
import { head, note, stamp } from '../ui';

export const workflow: SlideMeta = {
  id: 'workflow',
  chapter: '演示',
  title: '从 40 篇文献到 1 页论证',
  kind: '工作流',
  transition: 'push-up',
  notes:
    '本页约 90 秒。把「深度阅读」翻译成一条可验收的生产线：40 篇输入、126 条关系、12 个主题、1 页论证。\n\n重点不是数字，而是每一段都能回到来源；反例不会被自动消失。\n\n这些数量是演示项目规模，不是客户成果。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'ap-slide ap-workflow' },
        head({
          kicker: '06 / THE WORKFLOW',
          title: '从 40 篇文献到 1 页论证',
          lede: '不是更快地读完，而是让读完的东西留在一条可回溯的链上。',
          index: '06',
          meta: 'WORKFLOW / DEMO PROJECT',
          tagText: 'SYNTHETIC PROJECT',
          tagTone: 'sage',
        }),
        h(
          'div',
          { class: 'ap-workflow__body' },
          h(
            'div',
            { class: 'ap-workflow__rail' },
            ...WORKFLOW.map((step, index) =>
              h(
                'article',
                { class: 'ap-wfstep' },
                h('span', { class: 'ap-wfstep__no' }, `0${index + 1}`),
                h(
                  'div',
                  { class: 'ap-wfstep__value' },
                  h('strong', null, step.count),
                  h('span', null, step.unit),
                ),
                h('h2', null, step.label),
                h('p', null, step.note),
                index < WORKFLOW.length - 1
                  ? h('span', { class: 'ap-wfstep__arrow', 'aria-hidden': 'true' }, '→')
                  : null,
              ),
            ),
          ),
          h(
            'div',
            { class: 'ap-workflow__bottom' },
            h(
              'blockquote',
              { class: 'ap-workflow__quote' },
              '“每一句都能回到来源，',
              h('br'),
              h('em', null, '包括不同意的那一篇'),
              '。”',
            ),
            h(
              'div',
              { class: 'ap-workflow__compare' },
              h(
                'div',
                { class: 'ap-compare ap-compare--before' },
                h('span', { class: 'ap-kicker' }, 'BEFORE / 现在'),
                h('strong', null, '文件夹 + 记忆'),
                h('p', null, '重新打开 9 个工具，靠标题猜上下文。'),
                h('span', { class: 'ap-compare__meta' }, 'COST / 每次 12 分钟（演示）'),
              ),
              h(
                'div',
                { class: 'ap-compare ap-compare--after' },
                h('span', { class: 'ap-kicker' }, 'AFTER / 使用 Aperture'),
                h('strong', null, '关系 + 引用链'),
                h('p', null, '沿着一条边回到原句，反例与支持同时可见。'),
                h('span', { class: 'ap-compare__meta' }, 'GAIN / 一次点击回溯'),
              ),
            ),
            h(
              'div',
              { class: 'ap-workflow__trace' },
              h('span', { class: 'ap-kicker' }, 'TRACE / 一条可回溯链'),
              ...['原文段落', '批注', '关系', '论证段'].flatMap((label, index) =>
                index === 0
                  ? [h('span', { class: 'ap-trace__item' }, label)]
                  : [
                      h('i', { class: 'ap-trace__arrow', 'aria-hidden': 'true' }, '→'),
                      h('span', { class: 'ap-trace__item' }, label),
                    ],
              ),
            ),
            h(
              'div',
              { class: 'ap-workflow__stamprow' },
              stamp('DEMO PROJECT / NOT A CASE STUDY', 'ink'),
              h('span', { class: 'ap-hand' }, '省下的不是阅读时间，是找回上下文。'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, '40 PAPERS → 126 EDGES → 12 THEMES → 1 ARGUMENT'),
          note('数量为演示项目规模；不代表真实客户成果或效率提升。'),
          h('span', { class: 'ap-mono' }, '07 / 11'),
        ),
      ),
    );
  },
};
