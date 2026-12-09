import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { FAILURES, TIMING } from '../data';
import { note, tag } from '../ui';

function donut(): SVGElement {
  const radius = 142;
  const circumference = 2 * Math.PI * radius;
  const total = TIMING.reduce((sum, item) => sum + item.ms, 0);
  let offset = 0;

  const el = svg('svg', {
    class: 'rb-timing__svg',
    viewBox: '0 0 520 460',
    role: 'img',
    'aria-label': '200 毫秒感知—控制预算：传感器 20、感知 85、规划 30、控制 10、执行 25、余量 30',
  });

  const arcs = TIMING.map((item) => {
    const length = (item.ms / total) * circumference - 2;
    const arc = svg('circle', {
      cx: 260,
      cy: 220,
      r: radius,
      fill: 'none',
      stroke: item.color,
      'stroke-width': '28',
      'stroke-dasharray': `${length} ${circumference - length}`,
      'stroke-dashoffset': String(-offset),
      transform: 'rotate(-90 260 220)',
      'stroke-linecap': 'butt',
    });
    offset += (item.ms / total) * circumference;
    return arc;
  });

  el.append(
    svg('defs', null,
      svg('filter', { id: 'rb-donut-glow', x: '-30%', y: '-30%', width: '160%', height: '160%' },
        svg('feGaussianBlur', { stdDeviation: '4', result: 'blur' }),
        svg('feMerge', null,
          svg('feMergeNode', { in: 'blur' }),
          svg('feMergeNode', { in: 'SourceGraphic' }),
        ),
      ),
    ),
    svg('circle', {
      cx: 260,
      cy: 220,
      r: radius,
      fill: 'none',
      stroke: 'rgba(95,212,232,.1)',
      'stroke-width': '28',
    }),
    ...arcs,
    svg('circle', {
      cx: 260,
      cy: 220,
      r: radius + 30,
      fill: 'none',
      stroke: 'rgba(95,212,232,.2)',
      'stroke-width': '1',
      'stroke-dasharray': '3 8',
    }),
    svg('text', { x: 260, y: 206, 'text-anchor': 'middle', class: 'rb-timing__total' }, '200'),
    svg('text', { x: 260, y: 226, 'text-anchor': 'middle', class: 'rb-timing__unit' }, 'ms / LOOP'),
    svg('text', { x: 260, y: 252, 'text-anchor': 'middle', class: 'rb-timing__micro' }, 'PERCEPTION → ACTION'),
    svg('text', { x: 260, y: 330, 'text-anchor': 'middle', class: 'rb-timing__micro' }, '5 Hz · 安全链 < 50 ms'),
  );
  return el;
}

export const timing: SlideMeta = {
  id: 'timing',
  chapter: '控制',
  title: '200 毫秒的闭环',
  kind: '时延预算',
  transition: 'blur',
  notes:
    '本页约 100 秒。200 ms 不是单一模块的指标，而是一条预算链：传感器、感知、规划、控制、执行，最后还要留余量。\n\n强调“余量”是设计的一部分；没有余量的系统，一遇到抖动就会错过截止时间。\n\n右侧失效表说明：每个模块失败后，系统落到什么状态。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'rb-slide rb-timing-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '10 / SYSTEM CLOSED LOOP'),
            h('h1', { class: 'rb-title' }, '200 毫秒之内，完成一次看见与行动'),
            h(
              'p',
              { class: 'rb-lede' },
              '时延不是单点指标，而是一条预算链；余量不是浪费，是系统在抖动中活下来的空间。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '10'),
            h('span', { class: 'rb-mono' }, 'TIMING BUDGET / 5 Hz'),
            tag('BUDGET', 'amber'),
          ),
        ),
        h(
          'div',
          { class: 'rb-timing' },
          h(
            'section',
            { class: 'rb-timing__viz' },
            donut(),
            h(
              'div',
              { class: 'rb-timing__legend' },
              ...TIMING.map((item) =>
                h(
                  'div',
                  { class: 'rb-timing__legend-row' },
                  h('i', { style: { background: item.color }, 'aria-hidden': 'true' }),
                  h('span', null, item.label),
                  h('strong', null, `${item.ms} ms`),
                  h('em', null, `${Math.round((item.ms / 200) * 100)}%`),
                ),
              ),
            ),
          ),
          h(
            'section',
            { class: 'rb-timing__side' },
            h(
              'div',
              { class: 'rb-timing__stats' },
              h('div', null, h('span', { class: 'rb-kicker' }, 'LOOP RATE'), h('strong', null, '5 Hz')),
              h('div', null, h('span', { class: 'rb-kicker' }, 'SAFETY CHAIN'), h('strong', null, '< 50 ms')),
              h('div', null, h('span', { class: 'rb-kicker' }, 'MARGIN'), h('strong', null, '30 ms')),
            ),
            h(
              'div',
              { class: 'rb-timing__chain' },
              ...['感知', '定位', '规划', '控制', '执行'].flatMap((label, index) =>
                index === 0
                  ? [h('span', null, label)]
                  : [h('i', { 'aria-hidden': 'true' }, '→'), h('span', null, label)],
              ),
            ),
            h(
              'table',
              { class: 'rb-table' },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', null, '失效模式'),
                  h('th', null, '系统响应'),
                  h('th', null, '恢复'),
                ),
              ),
              h(
                'tbody',
                null,
                ...FAILURES.map((failure) =>
                  h(
                    'tr',
                    null,
                    h('td', null, failure.mode),
                    h('td', null, failure.response),
                    h('td', null, failure.recovery),
                  ),
                ),
              ),
            ),
            h(
              'div',
              { class: 'rb-timing__deadline' },
              h('span', { class: 'rb-kicker' }, 'DESIGN RULE / 预算不是目标'),
              h(
                'p',
                null,
                '把 200 ms 当上限，把 170 ms 当目标；剩下的',
                h('em', null, ' 30 ms '),
                '留给抖动、重试与调度。',
              ),
            ),
            note('时延与失效策略为预算/设计示例；安全链需独立硬件与认证验证。'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, 'SENSOR → PERCEPTION → PLAN → CONTROL → ACTUATION'),
          h('span', null, '每个模块都有失败方式，默认落到安全态'),
          h('span', { class: 'rb-mono' }, '10 / 12'),
        ),
      ),
    );
  },
};
