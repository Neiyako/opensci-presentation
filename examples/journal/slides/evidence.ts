import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { foot, note, page, pageHead } from '../ui';

type Status = 'implemented' | 'limited' | 'not-claimed' | 'not-run';

const rows: Array<{
  claim: string;
  evidence: string;
  status: Status;
  label: string;
  confidence: string;
}> = [
  {
    claim: '21 个 skills 与按需加载的参考库',
    evidence: 'SKILL.md / skills/ / references/',
    status: 'implemented',
    label: 'IMPLEMENTED',
    confidence: 'HIGH',
  },
  {
    claim: '三套可运行的完整基准 deck',
    evidence: 'examples/ scientific · robotics · product',
    status: 'implemented',
    label: 'IMPLEMENTED',
    confidence: 'HIGH',
  },
  {
    claim: '1600×900 固定画布与自适应缩放',
    evidence: 'engine/src/deck.ts · tokens.css',
    status: 'implemented',
    label: 'IMPLEMENTED',
    confidence: 'HIGH',
  },
  {
    claim: '静态构建可离线运行',
    evidence: 'vite.config.ts · 本地字体 · 无运行时 API',
    status: 'implemented',
    label: 'IMPLEMENTED',
    confidence: 'HIGH',
  },
  {
    claim: 'Playwright 截图与 100 分 rubric',
    evidence: 'scripts/qa.mjs · references/qa/',
    status: 'not-run',
    label: 'NOT RUN HERE',
    confidence: 'SCOPE',
  },
  {
    claim: 'PDF / 打印与交互态完全保真',
    evidence: 'README 明确列出打印限制',
    status: 'limited',
    label: 'LIMITED',
    confidence: 'NAMED',
  },
  {
    claim: '性能提升、观众效果或商业结果',
    evidence: '没有测量，也没有客户数据',
    status: 'not-claimed',
    label: 'NOT CLAIMED',
    confidence: 'NONE',
  },
];

function stepOf(status: Status): number {
  if (status === 'implemented') return 0;
  if (status === 'not-claimed') return 2;
  return 1;
}

export const evidence: SlideMeta = {
  id: 'evidence',
  chapter: '证据',
  title: '证据账本',
  kind: '卡片墙',
  transition: 'fade',
  notes:
    '本页约 85 秒。进入页面先看 4 条 IMPLEMENTED；第一次前进展开 LIMITED 与 NOT RUN，第二次展开 NOT CLAIMED，第三次展开状态图例。这是整套系统最重要的页面之一：每个主张都要标出证据状态。\n\nIMPLEMENTED 表示仓库里能指到文件。LIMITED 表示能力存在但有明确边界，例如 PDF 导出不是矢量文档。NOT RUN HERE 表示脚本存在，但本 deck 没有跑完整 QA，不能当成 PASS。NOT CLAIMED 表示我们没有任何性能或商业结果数据，不编。\n\n不要把这四类混成“基本完成”。下一页专门讲验收词。',
  factory: ({ root }) => {
    root.append(
      page(
        pageHead('07', 'EVIDENCE LEDGER / 证据账本', 'CLAIM → SOURCE → STATUS'),
        h(
          'div',
          { class: 'pf-evidence' },
          h(
            'div',
            { class: 'pf-evidence__head' },
            h(
              'p',
              { class: 'pf-evidence__lede', 'data-reveal': 'up' },
              '没有来源的主张，不上页面；',
              h('br'),
              '没有运行的检查，不叫通过。',
            ),
            note('状态分类为 implemented / limited / not claimed / not run；本页不是验收结论。'),
          ),
          h(
            'div',
            { class: 'pf-ledger', role: 'list', 'aria-label': '证据账本', 'data-reveal': 'up' },
            ...rows.map((row, index) => {
              const step = stepOf(row.status);
              const prior = rows
                .slice(0, index)
                .filter((candidate) => stepOf(candidate.status) === step).length;
              return h(
                'article',
                {
                  class: `pf-ledger__card pf-ledger__card--${row.status}`,
                  role: 'listitem',
                  ...(step > 0
                    ? {
                        'data-step': String(step),
                        'data-step-anim': 'up',
                        'data-step-delay': String(prior * 60),
                      }
                    : {}),
                },
                h(
                  'div',
                  { class: 'pf-ledger__top' },
                  h(
                    'span',
                    { class: `pf-status pf-status--${row.status}` },
                    h('i'),
                    row.label,
                  ),
                  h('span', { class: 'pf-ledger__conf' }, row.confidence),
                ),
                h('h3', { class: 'pf-ledger__claim' }, row.claim),
                h('p', { class: 'pf-ledger__source' }, row.evidence),
              );
            }),
          ),
          h(
            'div',
            { class: 'pf-legend', 'data-step': '3', 'data-step-anim': 'fade' },
            ...([
              ['IMPLEMENTED', '仓库中可指认的实现'],
              ['LIMITED', '能力存在，边界明确'],
              ['NOT RUN', '未执行，不是通过'],
              ['NOT CLAIMED', '没有数据，不作主张'],
            ] as Array<[string, string]>).map(([term, desc]) =>
              h(
                'div',
                { class: 'pf-legend__item' },
                h('span', { class: 'pf-legend__term' }, term),
                h('span', { class: 'pf-legend__desc' }, desc),
              ),
            ),
          ),
        ),
        foot('演示不是模板 / OPENSCI PRESENTATION', '07 — EVIDENCE'),
      ),
    );
  },
};
