import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';

const commands: Array<[string, string]> = [
  ['npm run dev', '本地预览三套基准与本 deck'],
  ['npm run qa', '逐页截图、溢出、控制台与交互检查'],
  ['npm run build', '生成可离线服务的静态产物'],
];

export const close: SlideMeta = {
  id: 'close',
  chapter: '结论',
  title: '下一套 deck，从论点开始',
  kind: '结尾',
  transition: 'fade',
  notes:
    '收尾约 45 秒。回到 through-line：演示不是模板，是一次前端交付。\n\n如果只能记住一件事：先写 claim chain，再选视觉方向；先让一页代表性内容站住，再铺满整套；最后用浏览器证据签字。\n\n本 deck 的验收状态是 CONDITIONAL_PASS：在 1600×900 开发预览中验证了全部页面、键盘与两个交互，但没有运行完整 Playwright 套件，也没有在离线构建产物上复验。这个限制必须留在页面上。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'pf-close' },
        h(
          'div',
          { class: 'pf-close__top' },
          h('span', { class: 'pf-mono' }, '10 / CONCLUSION'),
          h('span', { class: 'pf-mono' }, 'OPENSCI PRESENTATION · MIT'),
        ),
        h(
          'div',
          { class: 'pf-close__commands', 'data-reveal': 'up', 'data-delay': '120' },
          ...commands.map(([cmd, desc]) =>
            h(
              'div',
              { class: 'pf-command' },
              h('code', null, cmd),
              h('span', null, desc),
            ),
          ),
        ),
        h(
          'div',
          { class: 'pf-close__main' },
          h(
            'h2',
            { class: 'pf-close__title', 'data-reveal': 'up' },
            '下一套 deck，',
            h('br'),
            '从',
            h('em', null, '论点'),
            '开始。',
          ),
          h(
            'div',
            { class: 'pf-close__aside', 'data-reveal': 'right', 'data-delay': '160' },
            h(
              'p',
              { class: 'pf-close__sub' },
              '先写清观众要相信什么，再决定它应该长什么样。',
            ),
            h(
              'div',
              { class: 'pf-close__stamp' },
              'THIS DECK',
              h('strong', null, 'CONDITIONAL_PASS'),
            ),
            h(
              'ul',
              { class: 'pf-close__limits' },
              h('li', null, '已验证：1600×900 开发预览、全部 10 页、键盘与两个交互'),
              h('li', null, '未运行：完整 Playwright 套件'),
              h('li', null, '未验证：离线构建产物上的复验'),
            ),
            h(
              'p',
              { class: 'pf-close__src' },
              '内容事实来自仓库 README、SKILL.md、references 与目录清单；没有性能或商业结果数据。',
            ),
          ),
        ),
        h(
          'footer',
          { class: 'pf-close__foot' },
          h('span', null, 'OPENSCI PRESENTATION'),
          h('span', null, '21 SKILLS · 3 BENCHMARK DECKS · 1600×900'),
          h('span', { class: 'pf-mono' }, 'TOP-JOURNAL FIGURE / 2026'),
        ),
      ),
    );
  },
};
