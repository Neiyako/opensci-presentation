import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { dataNote } from '../ui';

const FILES: Array<[string, string]> = [
  ['examples/scientific/data.ts', '确定性合成数据生成器与模型函数'],
  ['examples/scientific/slides/*', '页面结构、图表与交互'],
  ['engine/src/*', '16:9 画布、转场、备注、演讲者窗口'],
  ['scripts/qa.mjs', 'Playwright 截图与浏览器检查'],
];

const STACK: Array<[string, string]> = [
  ['ECharts', 'Apache-2.0'],
  ['KaTeX', 'MIT'],
  ['Three.js', 'MIT'],
  ['Playwright', 'Apache-2.0'],
  ['Fontsource', 'OFL-1.1'],
];

export const repro: SlideMeta = {
  id: 'repro',
  chapter: '结论',
  title: '数据、代码与边界',
  kind: '可复现性',
  transition: 'fade',
  notes:
    '本页约 60 秒。说明三件事：数据是合成的、代码可运行、边界写清楚了。\n\n如果现场需要 PDF，在 URL 后加 ?print=1，用浏览器打印为 PDF；交互页无法完整转成 PDF，这一点要提前说明。\n\n最后致谢开源栈。不要把演示包装成已完成同行评审的研究。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'sci-repro' },
        h('div', { class: 'stamp sci-repro__stamp' }, 'REPRODUCIBLE / DEMO'),
        h(
          'section',
          { class: 'sci-repro__left' },
          h('div', { class: 'kicker' }, '11 / REPRODUCIBILITY'),
          h('h2', { class: 'h2' }, '数据、代码与边界'),
          h(
            'table',
            { class: 'table sci-repro__table' },
            h(
              'tbody',
              null,
              ...FILES.map(([file, description]) =>
                h(
                  'tr',
                  null,
                  h('td', null, h('code', { class: 'mono' }, file)),
                  h('td', null, description),
                ),
              ),
            ),
          ),
          h(
            'p',
            { class: 'small' },
            '所有数值由确定性函数生成，刷新不会改变；没有使用真实测量、受试者数据或第三方受限素材。',
          ),
          dataNote('如用于正式汇报，请替换为真实观测、真实文献与伦理审查信息。'),
          h(
            'div',
            { class: 'sci-repro__statement' },
            h('div', { class: 'rule rule--accent' }),
            h('p', null, '可复现，', h('br'), '不等于可外推。'),
          ),
        ),
        h(
          'aside',
          { class: 'sci-repro__right' },
          h(
            'div',
            { class: 'sci-repro__block' },
            h('span', { class: 'technical-label' }, 'RUN / 本地运行'),
            h(
              'pre',
              { class: 'code' },
              `npm install
npm run dev

# 离线演示
npm run build
node scripts/serve.mjs`,
            ),
          ),
          h(
            'div',
            { class: 'sci-repro__block' },
            h('span', { class: 'technical-label' }, 'EXPORT / 导出'),
            h(
              'p',
              { class: 'small' },
              '在任意演示 URL 后加 ',
              h('code', { class: 'mono' }, '?print=1'),
              '，浏览器打印为 PDF。交互页与 3D 页不会被完整转换，PDF 只作为静态备份。',
            ),
          ),
          h(
            'div',
            { class: 'sci-repro__block' },
            h('span', { class: 'technical-label' }, 'STACK / 开源依赖'),
            h(
              'div',
              { class: 'sci-repro__stack' },
              ...STACK.map(([name, license]) =>
                h(
                  'div',
                  { class: 'sci-repro__stack-row' },
                  h('span', null, name),
                  h('span', { class: 'mono' }, license),
                ),
              ),
            ),
          ),
          h(
            'div',
            { class: 'sci-repro__block' },
            h('span', { class: 'technical-label' }, 'MATERIALS / 素材'),
            h(
              'p',
              { class: 'small' },
              '合成数据、程序化图形、系统字体（Xiaolai / Songti / STHeiti）与 OFL 字体；未使用第三方受限图片。',
            ),
          ),
          h(
            'div',
            { class: 'sci-repro__block sci-repro__block--note' },
            h('span', { class: 'technical-label' }, 'NOTE / 现场'),
            h(
              'p',
              { class: 'small' },
              '交互页请现场演示；PDF 只保留静态切片，3D 与动画不进入打印模式。',
            ),
          ),
          h(
            'div',
            { class: 'sci-repro__end' },
            h('span', { class: 'tag tag--accent' }, 'MIT'),
            h('span', null, 'OpenSci Presentation · 2026'),
          ),
        ),
      ),
    );
  },
};
