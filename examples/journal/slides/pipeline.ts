import { h, stepper, svg } from '../../../engine/src';
import type { SlideMeta, StepperApi } from '../../../engine/src';
import { foot, note, page, pageHead } from '../ui';

function flowPath(): SVGElement {
  return svg(
    'svg',
    {
      class: 'pf-flow__path',
      viewBox: '0 0 1400 420',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    },
    svg(
      'defs',
      null,
      svg(
        'linearGradient',
        { id: 'pf-flow-grad', x1: '0', y1: '0', x2: '1', y2: '0' },
        svg('stop', { offset: '0', 'stop-color': '#e64b35', 'stop-opacity': '0.55' }),
        svg('stop', { offset: '0.5', 'stop-color': '#7facd6', 'stop-opacity': '0.6' }),
        svg('stop', { offset: '1', 'stop-color': '#332288', 'stop-opacity': '0.45' }),
      ),
    ),
    svg('path', {
      d: 'M 28 250 C 120 90 230 80 330 190 C 410 278 520 330 640 210 C 730 120 820 90 930 190 C 1030 280 1130 320 1230 200 C 1300 118 1350 108 1372 150',
      fill: 'none',
      stroke: 'url(#pf-flow-grad)',
      'stroke-width': '1.4',
      'stroke-dasharray': '5 7',
    }),
  );
}

const stages: Array<[string, string, string, string]> = [
  ['01', 'FRAME', '定论点', 'claim chain / evidence ledger'],
  ['02', 'STRUCTURE', '排叙事', 'arc / beat / density'],
  ['03', 'DIRECT', '定方向', 'words / references / rejection'],
  ['04', 'COMPOSE', '搭页面', 'grid / type / color / focal point'],
  ['05', 'ANIMATE', '做交互', 'motion / state / fallback'],
  ['06', 'ENGINEER', '写运行时', 'lifecycle / offline / navigation'],
  ['07', 'VERIFY', '验证据', 'screenshots / rubric / verdict'],
];

const probes: Array<{ question: string; detail: string }> = [
  {
    question: '观众要相信什么？',
    detail: '先写 claim chain：一句主张、对应的证据、可检验的判据；没有 claim 的页面不进入下一步。',
  },
  {
    question: '先看什么，后看什么？',
    detail: '叙事弧、beat 与密度：每页只承担一个转折，删掉不改变结论的页面。',
  },
  {
    question: '这个内容应该长什么样？',
    detail: '从内容世界提取视觉方向；先写下 rejected directions，再选一个能解释内容的。',
  },
  {
    question: '一页能站住吗？',
    detail: '网格、字号、颜色与焦点先在一张代表页上成立，再铺到整套。',
  },
  {
    question: '变化在表达什么？',
    detail: '动效只在状态改变时出现；每个交互都有键盘路径与 reduced-motion 回退。',
  },
  {
    question: '离开页面时释放什么？',
    detail: 'enter / step / leave / dispose 共用一套生命周期；资源、监听与 WebGL 上下文都要归还。',
  },
  {
    question: '凭什么说完成？',
    detail: '截图、溢出、控制台、交互矩阵；没有浏览器证据，不签字。',
  },
];

export const pipeline: SlideMeta = {
  id: 'pipeline',
  chapter: '系统',
  title: '一条七段流水线',
  kind: '流程图',
  transition: 'push-up',
  notes:
    '本页约 90 秒。按顺序讲七段，但不要逐个念说明。第一段在进入页面时已经展开；之后每按一次前进，展开下一段，下方探针同步显示这一段的唯一问题。\n\n第一，FRAME 在 DIRECT 之前。方向不能先于论点存在，否则就是先挑模板再塞内容。\n\n第二，VERIFY 不是可选的收尾。没有浏览器证据，这套系统不允许把 deck 称为完成。底部那句话是整条流水线的约束：所有阶段共享同一份 claim 和 evidence。\n\n探针也可点击或用方向键切换阶段，页面会同步展开或收起对应卡片；它不是装饰，而是把“每段只回答一个问题”变成可操作检查。',
  factory: (ctx) => {
    const stageEls: HTMLElement[] = [];
    let syncing = true;

    const probe: StepperApi = stepper({
      label: '七段流水线阶段',
      steps: stages.map(([, , cn], index) => ({
        title: cn,
        body: h(
          'p',
          { class: 'pf-probe__body' },
          h('strong', null, probes[index].question),
          h('span', null, probes[index].detail),
        ),
      })),
      initial: 0,
      onChange: (index) => {
        if (syncing) return;
        void ctx.deck.jumpStep(index);
      },
    });
    syncing = false;

    probe.el.addEventListener('keydown', (event) => {
      const key = (event as KeyboardEvent).key;
      if (event.repeat) return;

      const moveTo = (index: number): void => {
        probe.go(index);
        const tabs = probe.el.querySelectorAll<HTMLButtonElement>('.ix-stepper__tab');
        tabs[probe.current()]?.focus({ preventScroll: true });
      };

      if (key === 'Home' || key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        moveTo(key === 'Home' ? 0 : stages.length - 1);
        return;
      }
      if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'ArrowDown' && key !== 'ArrowUp') {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const back = key === 'ArrowLeft' || key === 'ArrowUp';
      moveTo(probe.current() + (back ? -1 : 1));
    });

    const markStage = (index: number): void => {
      stageEls.forEach((el, i) => {
        el.classList.toggle('is-active', i === index);
        if (i === index) el.setAttribute('aria-current', 'step');
        else el.removeAttribute('aria-current');
      });
    };

    const flow = h(
      'div',
      { class: 'pf-flow', 'data-reveal': 'clip' },
      flowPath(),
      ...stages.map(([no, en, cn, out], index) => {
        const card = h(
          'div',
          {
            class: 'pf-step',
            ...(index > 0
              ? {
                  'data-step': String(index),
                  'data-step-anim': 'fade',
                }
              : {}),
          },
          h('span', { class: 'pf-step__no' }, no),
          h('span', { class: 'pf-step__en' }, en),
          h('strong', { class: 'pf-step__cn' }, cn),
          h('span', { class: 'pf-step__out' }, out),
        );
        stageEls.push(card);
        return card;
      }),
    );

    markStage(0);

    ctx.root.append(
      page(
        pageHead('04', 'PIPELINE / 七段流水线'),
        h(
          'div',
          { class: 'pf-pipe' },
          h(
            'div',
            { class: 'pf-pipe__lead' },
            h(
              'p',
              { class: 'pf-lede', 'data-reveal': 'up' },
              '每一段只回答一个问题；上一段的答案，是下一段的输入。',
            ),
          ),
          flow,
          h('div', { class: 'pf-pipe__probe' }, probe.el),
          h(
            'div',
            { class: 'pf-pipe__rule' },
            h('span', null, '同一份 claim chain'),
            h('span', null, '同一份 evidence ledger'),
            h('span', null, '同一个 release gate'),
          ),
          note('流水线来自 SKILL.md 与 presentation-director 的阶段定义；本页没有新增流水线阶段。'),
        ),
        foot('演示不是模板 / OPENSCI PRESENTATION', '04 — PIPELINE'),
      ),
    );

    return {
      step: (count) => {
        const index = Math.max(0, Math.min(stages.length - 1, count));
        syncing = true;
        probe.go(index);
        syncing = false;
        markStage(index);
      },
    };
  },
};
