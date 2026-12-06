import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { note, stamp } from '../ui';

export const close: SlideMeta = {
  id: 'close',
  chapter: '结尾',
  title: '让论证重新可见',
  kind: '愿景与融资',
  transition: 'fade',
  notes:
    '本页约 70 秒。先回到愿景：让论证重新可见。\n\n再讲钱的用途：产品与关系模型、设计与前端、早期研究伙伴。数字是演示融资方案，不是真实融资。\n\n最后一句留白：我们不是在做一个更好的笔记工具，而是在换一个知识单位。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'ap-slide ap-close' },
        h(
          'div',
          { class: 'ap-close__top' },
          h('span', { class: 'ap-kicker' }, '10 / CLOSING'),
          h('span', { class: 'ap-mono' }, 'APERTURE / SEED 2026'),
        ),
        h(
          'div',
          { class: 'ap-close__body' },
          h(
            'div',
            { class: 'ap-close__left' },
            h(
              'h1',
              { class: 'ap-close__title' },
              '让论证',
              h('br'),
              h('em', null, '重新可见'),
              h('span', { class: 'ap-close__period' }, '。'),
            ),
            h(
              'p',
              { class: 'ap-close__bodytext' },
              '知识工作不应该以「找到文件」结束。它应该以「知道它为什么在这里」结束。',
            ),
            h(
              'div',
              { class: 'ap-close__ask' },
              h('span', { class: 'ap-kicker' }, 'THE ASK / 演示融资方案'),
              h('strong', null, '$4M'),
              h('span', null, 'SEED / 18 MONTHS'),
            ),
            h(
              'div',
              { class: 'ap-close__use' },
              h('div', null, h('strong', null, '55%'), h('span', null, '产品与关系模型')),
              h('div', null, h('strong', null, '30%'), h('span', null, '设计 / 前端')),
              h('div', null, h('strong', null, '15%'), h('span', null, '研究伙伴')),
            ),
            h(
              'div',
              { class: 'ap-close__stamprow' },
              stamp('DEMO ASK / NOT A REAL ROUND', 'ink'),
              h('span', { class: 'ap-hand' }, '不是更好的 PPT，是下一张桌子。'),
            ),
          ),
          h(
            'div',
            { class: 'ap-close__right' },
            h(
              'div',
              { class: 'ap-close__milestones' },
              h('span', { class: 'ap-kicker' }, '18-MONTH MILESTONES'),
              ...[
                ["Q2'26", '关系抽取 v1', '支持 3 类关系与引用回溯'],
                ["Q3'26", '团队图谱', '多人批注、权限与审计'],
                ["Q4'26", '综合画布', '从节点到一页草稿'],
                ["Q1'27", '研究伙伴', '3 个实验室试点（目标，不是已签）'],              ].map(([quarter, title, body]) => (
                h('div', { class: 'ap-milestone' },
                  h('span', { class: 'ap-milestone__q' }, quarter),
                  h('div', null,
                    h('strong', null, title),
                    h('span', null, body),
                  ),
                )
              )),
            ),
            h(
              'div',
              { class: 'ap-close__must' },
              h('span', { class: 'ap-kicker' }, 'WHAT MUST BE TRUE / 三个前提'),
              h('p', null, h('strong', null, '01'), '3 个研究伙伴愿意共同定义工作流。'),
              h('p', null, h('strong', null, '02'), '关系抽取在真实材料上达到可接受精度。'),
              h('p', null, h('strong', null, '03'), '团队版能在 2 周内完成首次协作。'),
            ),
            h(
              'div',
              { class: 'ap-close__quote' },
              h('span', { class: 'ap-kicker' }, 'CLOSING / 一句话'),
              h(
                'p',
                null,
                '我们不是在做一个更好的笔记工具，',
                h('br'),
                '而是在换一个知识单位：',
                h('em', null, '从页面到关系'),
                '。',
              ),
            ),
          ),
        ),        h(
          'div',
          { class: 'ap-close__foot' },
          h('span', { class: 'ap-mono' }, 'APERTURE / SPATIAL KNOWLEDGE WORKBENCH'),
          note('本页融资额、用途与里程碑均为演示方案，不构成真实融资要约或承诺。'),
          h('span', { class: 'ap-mono' }, '11 / 11'),
        ),
        h('div', { class: 'ap-close__year', 'aria-hidden': 'true' }, '2026'),
      ),
    );
  },
};
