import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { head, note, stamp, stat } from '../ui';

export const problem: SlideMeta = {
  id: 'problem',
  chapter: '问题',
  title: '文献不是不够，是连不起来',
  kind: '问题陈述',
  transition: 'mask',
  notes:
    '本页约 90 秒。不要从「信息过载」讲起，那个说法太泛。具体说：材料散在 9 个工具里，读完之后只剩下文件名。\n\n三个数字是演示估算，用来描述问题规模；不要说成行业统计。\n\n让观众看右侧的「材料残片」：同一篇论文的 PDF、批注、聊天记录和笔记，彼此没有连接。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'ap-slide ap-problem' },
        head({
          kicker: '01 / THE GAP',
          title: '文献不是不够，是连不起来',
          lede: '研究者并不缺材料。缺的是一条能回到「为什么读它」的路径。',
          index: '01',
          meta: 'PROBLEM / SYNTHETIC SURVEY',
          tagText: 'DEMO ESTIMATE',
          tagTone: 'red',
        }),
        h(
          'div',
          { class: 'ap-problem__body' },
          h(
            'section',
            { class: 'ap-problem__left' },
            h(
              'blockquote',
              { class: 'ap-problem__quote' },
              '读到第 40 篇时，',
              h('br'),
              h('em', null, '你已经不记得'),
              h('br'),
              '第 7 篇为什么重要。',
            ),
            h(
              'div',
              { class: 'ap-problem__tax' },
              h('span', { class: 'ap-kicker' }, 'CONTEXT TAX / 上下文税'),
              h(
                'div',
                { class: 'ap-problem__taxrow' },
                h('div', null, h('strong', null, '收集'), h('span', null, '保存 40 条链接')),
                h('i', { 'aria-hidden': 'true' }, '→'),
                h('div', null, h('strong', null, '遗忘'), h('span', null, '7 天后只剩标题')),
                h('i', { 'aria-hidden': 'true' }, '→'),
                h('div', null, h('strong', null, '重找'), h('span', null, '再打开 9 个工具')),
              ),
            ),
            h(
              'div',
              { class: 'ap-problem__stats' },
              stat('9', '个工具', 'PDF、笔记、聊天、云盘……'),
              stat('41%', '时间用于找回上下文', '演示估算，非行业统计'),
              stat('3.2 h', '每周重复整理', '演示估算，非行业统计'),
            ),
            h(
              'div',
              { class: 'ap-problem__stamprow' },
              stamp('SYNTHETIC SURVEY / 38 RESPONSES'),
              h('span', { class: 'ap-hand' }, '问题不在输入，在回收。'),
            ),
          ),
          h(
            'section',
            { class: 'ap-problem__right', 'aria-label': '散落的材料示意' },
            h(
              'div',
              { class: 'ap-fragment ap-fragment--pdf' },
              h('span', { class: 'ap-fragment__tag' }, 'PDF / 12'),
              h('strong', null, 'Attention Is All You Need'),
              h('span', null, '高亮 6 处 · 批注 2 条'),
              h('i', { class: 'ap-fragment__line' }),
              h('i', { class: 'ap-fragment__line ap-fragment__line--short' }),
            ),
            h(
              'div',
              { class: 'ap-fragment ap-fragment--note' },
              h('span', { class: 'ap-fragment__tag' }, 'NOTE / 04'),
              h('strong', null, '「空间记忆」'),
              h('span', null, '和上周那篇综述有什么关系？'),
            ),
            h(
              'div',
              { class: 'ap-fragment ap-fragment--chat' },
              h('span', { class: 'ap-fragment__tag' }, 'CHAT / 昨天'),
              h('span', null, '“你上次说的那个眼动实验，是哪篇？”'),
              h('strong', null, '“不记得了，翻一下云盘。”'),
            ),
            h(
              'div',
              { class: 'ap-fragment ap-fragment--bookmark' },
              h('span', { class: 'ap-fragment__tag' }, 'BOOKMARK'),
              h('strong', null, 'zotero://select/items/0_9XK2'),
              h('span', null, '链接已失效 · 无上下文'),
            ),
            svg(
              'svg',
              {
                class: 'ap-problem__thread',
                viewBox: '0 0 600 480',
                'aria-hidden': 'true',
              },
              svg('path', {
                d: 'M 150 110 C 260 150, 320 120, 380 210 S 470 330, 300 370',
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': '1',
                'stroke-dasharray': '4 6',
              }),
              svg('path', {
                d: 'M 80 300 C 180 250, 250 300, 300 370',
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': '1',
                'stroke-dasharray': '4 6',
              }),
            ),
            h(
              'div',
              { class: 'ap-problem__cut' },
              h('span', { class: 'ap-mono' }, 'WHERE IS THE ARGUMENT?'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, '9 TOOLS / 1 QUESTION'),
          note('工具数量、时间占比与样本量均为演示数据，用于说明问题结构。'),
          h('span', { class: 'ap-mono' }, '02 / 11'),
        ),
      ),
    );
  },
};
