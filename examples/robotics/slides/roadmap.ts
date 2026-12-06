import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { ROADMAP } from '../data';
import { note, tag } from '../ui';

export const roadmap: SlideMeta = {
  id: 'roadmap',
  chapter: '结论',
  title: '先失效安全，再追求性能',
  kind: '路线与结论',
  transition: 'spatial',
  notes:
    '本页约 90 秒。先把结论说清楚：先让系统失效安全，再让它跑得更快。\n\n路线图四个阶段中，只有“实验室验证”是当前状态；现场中试与认证都还没有发生。不要把路线图说成已完成。\n\n最后一句留给观众：让机器先看见，再行动；让系统先失效安全，再追求性能。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'rb-slide rb-road-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '10 / ROADMAP & CLOSE'),
            h('h1', { class: 'rb-title' }, '先失效安全，再追求性能'),
            h(
              'p',
              { class: 'rb-lede' },
              '系统的价值不在于跑得多快，而在于失效时仍然可预测、可恢复、可接管。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '10'),
            h('span', { class: 'rb-mono' }, 'ROADMAP / 2026–2027'),
            tag('CURRENT: LAB', 'amber'),
          ),
        ),
        h(
          'div',
          { class: 'rb-road__body' },
          h(
            'section',
            { class: 'rb-road__left' },
            h(
              'blockquote',
              { class: 'rb-road__quote' },
              '让机器先看见，再行动；',
              h('br'),
              '让系统先失效安全，再追求性能。',
            ),
            h(
              'div',
              { class: 'rb-road__takeaways' },
              h(
                'div',
                { class: 'rb-road__takeaway' },
                h('span', { class: 'rb-kicker' }, '01 / SAFETY'),
                h('strong', null, '默认安全态'),
                h('p', null, '任何一层失效，都落到制动或降级，而不是继续赌概率。'),
              ),
              h(
                'div',
                { class: 'rb-road__takeaway' },
                h('span', { class: 'rb-kicker' }, '02 / EVIDENCE'),
                h('strong', null, '先边界，后指标'),
                h('p', null, '仿真、实验室、现场是三种证据；不能混着说。'),
              ),
              h(
                'div',
                { class: 'rb-road__takeaway' },
                h('span', { class: 'rb-kicker' }, '03 / NEXT'),
                h('strong', null, '补热管理与天气'),
                h('p', null, '这两项决定系统能否从“可演示”走到“可连续运行”。'),
              ),
            ),
            h('div', { class: 'rb-road__stamp rb-stamp rb-stamp--amber' }, 'NOT FIELD DEPLOYED'),
          ),
          h(
            'section',
            { class: 'rb-road__right' },
            h(
              'ol',
              { class: 'rb-road__timeline' },
              ...ROADMAP.map((phase) =>
                h(
                  'li',
                  { class: `rb-phase rb-phase--${phase.state}` },
                  h('span', { class: 'rb-phase__dot', 'aria-hidden': 'true' }),
                  h('span', { class: 'rb-phase__period' }, phase.period),
                  h(
                    'div',
                    { class: 'rb-phase__main' },
                    h('h3', null, phase.title),
                    h('p', null, phase.body),
                  ),
                  h('span', { class: 'rb-phase__state' }, phase.state === 'done' ? 'DONE' : phase.state === 'current' ? 'NOW' : 'NEXT'),
                ),
              ),
            ),
            h(
              'div',
              { class: 'rb-road__log' },
              h('div', null, h('strong', null, '不承诺 L4'), h('span', null, '当前只做有监督的巡检闭环。')),
              h('div', null, h('strong', null, '不用仿真替代现场'), h('span', null, '仿真只用于回归，不用于对外承诺。')),
              h('div', null, h('strong', null, '认证前不谈量产'), h('span', null, '现场中试与认证仍是未完成项。')),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'rb-road__close' },
          h('span', { class: 'rb-kicker' }, 'CLOSING / 一句话'),
          h(
            'p',
            null,
            '把巡检变成一条',
            h('em', null, '可复位的链路'),
            '，',
            h('br'),
            '而不是一台需要被照顾的机器。',
          ),
          note('ORCA-1 为演示系统；路线图中的现场中试与认证尚未发生。'),
        ),
        h('div', { class: 'rb-road__year', 'aria-hidden': 'true' }, '2026 → 2027'),
      ),
    );
  },
};
