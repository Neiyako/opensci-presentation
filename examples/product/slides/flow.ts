import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { STEPS } from '../data';
import { head, note, tag } from '../ui';

export const flow: SlideMeta = {
  id: 'flow',
  chapter: '产品',
  title: '捕捉、连接、组成',
  kind: '三步交互',
  transition: 'push-left',
  notes:
    '本页约 90 秒。三步不是流程口号，是三种降低摩擦的动作。\n\n点 01 / 02 / 03，右侧会显示每一步真实发生的对象变化：材料、关系、论证。\n\n强调「组成」这一步：引用和反例是自动跟随的，不是最后手工补的。',
  factory: ({ root }) => {
    const stage = h('div', { class: 'ap-flow__stage' });
    const metric = h('strong', { class: 'ap-flow__metric' });
    const caption = h('p', { class: 'ap-flow__caption' });
    const buttons = new Map<string, HTMLButtonElement>();

    function render(id: string): void {
      const step = STEPS.find((s) => s.id === id);
      if (!step) return;
      buttons.forEach((button, key) => {
        button.classList.toggle('is-active', key === id);
        button.setAttribute('aria-pressed', String(key === id));
      });
      metric.textContent = step.metric;
      caption.textContent = step.body;
      stage.dataset.step = id;
      stage.replaceChildren(
        h(
          'div',
          { class: 'ap-flow__cards' },
          ...step.cards.map((label, index) =>
            h(
              'div',
              { class: `ap-flow__card ap-flow__card--${index + 1}` },
              h('span', { class: 'ap-mono' }, `0${index + 1}`),
              h('strong', null, label),
              h('i', { 'aria-hidden': 'true' }),
            ),
          ),
        ),
        h(
          'div',
          { class: 'ap-flow__wires', 'aria-hidden': 'true' },
          h('span'),
          h('span'),
        ),
        h(
          'div',
          { class: 'ap-flow__result' },
          h('span', { class: 'ap-kicker' }, step.id === 'capture' ? 'INBOX' : step.id === 'connect' ? 'GRAPH' : 'ARGUMENT'),
          h('strong', null, step.title),
          h('p', null, step.body),
          h('span', { class: 'ap-mono' }, step.metric),
        ),
      );
    }

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-flow' },
        head({
          kicker: '04 / THE LOOP',
          title: '捕捉、连接、组成',
          lede: '每一步都只做一个动作，但每一步都留下可回溯的结构。',
          index: '04',
          meta: 'INTERACTION LOOP / 3 STEPS',
          tagText: 'CLICK A STEP',
          tagTone: 'gold',
        }),
        h(
          'div',
          { class: 'ap-flow__body' },
          h(
            'section',
            { class: 'ap-flow__list' },
            ...STEPS.map((step) => {
              const button = h(
                'button',
                {
                  class: `ap-step ${step.id === 'capture' ? 'is-active' : ''}`,
                  type: 'button',
                  'aria-pressed': String(step.id === 'capture'),
                  onclick: () => render(step.id),
                },
                h('span', { class: 'ap-step__no' }, step.no),
                h(
                  'span',
                  { class: 'ap-step__main' },
                  h('strong', null, step.name),
                  h('span', null, step.title),
                ),
                h('span', { class: 'ap-step__metric' }, step.metric),
              );
              buttons.set(step.id, button);
              return button;
            }),
            h(
              'div',
              { class: 'ap-flow__metricrow' },
              h('span', { class: 'ap-kicker' }, 'CURRENT / 当前步骤'),
              metric,
            ),
            caption,
            h(
              'div',
              { class: 'ap-flow__commit' },
              h('span', { class: 'ap-kicker' }, 'THREE SMALL COMMITMENTS'),
              h('p', null, h('strong', null, '不改工作流'), '：材料还在原来的位置，只是多了一条关系。'),
              h('p', null, h('strong', null, '不改写作习惯'), '：引用自动跟随，不需要手工整理。'),
              h('p', null, h('strong', null, '不隐藏反例'), '：冲突关系与支持关系同等可见。'),
            ),
            h('div', { class: 'ap-flow__tags' }, tag('1 次拖入', 'sage'), tag('3 类关系', 'gold'), tag('100% 可回溯', 'red')),
          ),
          h(
            'figure',
            { class: 'ap-flow__figure' },
            h(
              'div',
              { class: 'ap-flow__figure-head' },
              h('span', { class: 'ap-kicker' }, 'OBJECT STATE / 对象变化'),
              h('span', { class: 'ap-mono' }, 'SYNTHETIC DEMO'),
            ),
            stage,
            h('figcaption', { class: 'ap-flow__figcaption' }, '右侧对象为交互示意；无真实文献内容。'),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, 'CAPTURE → CONNECT → COMPOSE'),
          note('三步中的对象与数量为演示数据，用于说明交互结构。'),
          h('span', { class: 'ap-mono' }, '05 / 11'),
        ),
      ),
    );
    render('capture');
  },
};
