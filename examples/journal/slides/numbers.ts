import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { foot, note, page, pageHead } from '../ui';

const stats: Array<[string, string, string]> = [
  ['21', 'skills（1 主 + 20 专项）', 'SKILLS'],
  ['15', '视觉风格', 'REFERENCES'],
  ['30', '布局模式', 'REFERENCES'],
  ['20', '调色板', 'REFERENCES'],
  ['25', '动效模式', 'REFERENCES'],
  ['25', '交互模式', 'REFERENCES'],
  ['12', '图示结构', 'REFERENCES'],
  ['10', '3D 模式', 'REFERENCES'],
  ['3', '完整基准 deck', 'EXAMPLES'],
  ['1600×900', '固定逻辑画布', 'ENGINE'],
];

export const numbers: SlideMeta = {
  id: 'numbers',
  chapter: '系统',
  title: '系统规模',
  kind: '数据',
  transition: 'fade',
  notes:
    '本页约 50 秒。这些数字全部来自 README 与目录清单，不是性能测量，也不是使用量统计。\n\n讲一个判断：21 个 skill 不是每轮都加载。系统按需读取命中的参考，避免把整组目录常驻上下文。规模是目录的规模，不是每次调用的成本。\n\n“3 套完整基准 deck”是唯一可以点开验证的交付物；下一页展示它们。',
  factory: ({ root }) => {
    root.append(
      page(
        pageHead('05', 'SCALE / 目录规模', 'README + DIRECTORY LISTING'),
        h(
          'div',
          { class: 'pf-numbers' },
          h(
            'div',
            { class: 'pf-bento' },
            h(
              'div',
              { class: 'pf-bento__head', 'data-reveal': 'up' },
              h(
                'h2',
                { class: 'pf-h2' },
                '规模不是卖点。',
                h('br'),
                h('em', null, '按需加载'),
                '才是。',
              ),
              note(
                '数字来自仓库 README 与目录清单；它们是目录规模，不是性能、质量或使用量测量。',
              ),
            ),
            ...stats.map(([value, label, source], index) =>
              h(
                'div',
                {
                  class: `pf-stat pf-stat--c${index % 6} pf-stat--r${index % 4}`,
                },
                h('span', { class: 'pf-stat__value' }, value),
                h('span', { class: 'pf-stat__label' }, label),
                h('span', { class: 'pf-stat__source' }, source),
              ),
            ),
          ),
          h(
            'div',
            { class: 'pf-numbers__foot' },
            h('span', null, '参考库按 slide 需要读取；不把整组技能塞进上下文。'),
            h('span', { class: 'pf-mono' }, 'LOAD ON DEMAND / NOT UP FRONT'),
          ),
        ),
        foot('演示不是模板 / OPENSCI PRESENTATION', '05 — SCALE'),
      ),
    );
  },
};
