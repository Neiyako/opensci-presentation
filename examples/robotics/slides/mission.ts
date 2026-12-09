import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { note, tag } from '../ui';

const CONSTRAINTS = [
  {
    no: '01',
    value: '90 min',
    title: '单次巡检预算',
    body: '覆盖 42 个点位；超时自动返航，不把电池当成无限资源。',
  },
  {
    no: '02',
    value: '0.9 m',
    title: '最小通道',
    body: '四轮差速转向，原地回转半径 0.65 m；不改造既有通道。',
  },
  {
    no: '03',
    value: '−20…55 °C',
    title: '工作温度',
    body: '电池舱独立热管理；IP54 为设计目标，需现场认证。',
  },
  {
    no: '04',
    value: '200 ms',
    title: '感知—控制闭环',
    body: '5 Hz 闭环；独立安全链在 50 ms 内进入制动。',
  },
];

const RESPONSES = [
  ['90 min', '分段巡检 + 自动回充', '每 30 分钟回充；低于 25% 立即返航。'],
  ['0.9 m', '差速底盘 + 原地回转', '不改造通道；回转半径 0.65 m。'],
  ['−20…55 °C', '独立电池热管理', '加热膜与风道独立于主计算；温度越界降额。'],
  ['200 ms', '分层预算 + 安全链', '主链路 170 ms；30 ms 留给抖动与调度。'],
] as const;

function routeSvg(): SVGElement {
  const el = svg('svg', {
    class: 'rb-route__svg',
    viewBox: '0 0 720 540',
    role: 'img',
    'aria-label': '变电站巡检路径示意：42 个点位、一条闭环路线与充电坞',
  });

  const path =
    'M 96 432 L 150 374 L 150 170 L 292 170 L 292 306 L 430 306 L 430 120 L 566 120 L 566 402 L 630 402 L 630 462 L 96 462 Z';

  const route = svg('path', {
    d: path,
    class: 'rb-route__path',
    fill: 'none',
  });

  const waypoints: Array<[number, number, string]> = [
    [96, 432, '01'],
    [150, 300, '02'],
    [220, 170, '03'],
    [330, 230, '04'],
    [430, 210, '05'],
    [510, 120, '06'],
    [566, 330, '07'],
    [630, 462, '08'],
  ];

  const equipment = [
    { x: 175, y: 200, w: 86, h: 64, label: 'GIS' },
    { x: 318, y: 330, w: 92, h: 58, label: '主变' },
    { x: 455, y: 150, w: 88, h: 58, label: '开关柜' },
    { x: 330, y: 60, w: 84, h: 48, label: '控制楼' },
  ];

  el.append(
    svg('defs', null,
      svg('pattern', {
        id: 'rb-route-grid',
        width: '24',
        height: '24',
        patternUnits: 'userSpaceOnUse',
      },
        svg('path', {
          d: 'M 24 0 L 0 0 0 24',
          fill: 'none',
          stroke: 'rgba(95,212,232,.12)',
          'stroke-width': '1',
        }),
      ),
      svg('marker', {
        id: 'rb-route-arrow',
        viewBox: '0 0 10 10',
        refX: '8',
        refY: '5',
        markerWidth: '7',
        markerHeight: '7',
        orient: 'auto-start-reverse',
      },
        svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#ffb454' }),
      ),
    ),
    svg('rect', { width: '720', height: '540', fill: 'url(#rb-route-grid)' }),
    svg('polygon', {
      points: '60,60 660,60 660,490 60,490',
      fill: 'none',
      stroke: 'rgba(95,212,232,.38)',
      'stroke-width': '1.5',
      'stroke-dasharray': '8 8',
    }),
    ...equipment.map((item) =>
      svg('g', null,
        svg('rect', {
          x: item.x,
          y: item.y,
          width: item.w,
          height: item.h,
          fill: 'rgba(95,212,232,.08)',
          stroke: 'rgba(95,212,232,.38)',
          'stroke-width': '1',
        }),
        svg('text', {
          x: item.x + item.w / 2,
          y: item.y + item.h / 2 + 4,
          'text-anchor': 'middle',
          class: 'rb-route__eq',
        }, item.label),
      ),
    ),
    route,
    ...waypoints.map(([x, y, label]) =>
      svg('g', null,
        svg('circle', {
          cx: x,
          cy: y,
          r: '13',
          fill: '#050f18',
          stroke: '#5fd4e8',
          'stroke-width': '1.2',
        }),
        svg('text', {
          x,
          y: y + 3.5,
          'text-anchor': 'middle',
          class: 'rb-route__wp',
        }, label),
      ),
    ),
    svg('g', { class: 'rb-route__dock' },
      svg('rect', {
        x: 600,
        y: 430,
        width: 46,
        height: 46,
        fill: 'rgba(255,180,84,.12)',
        stroke: '#ffb454',
        'stroke-width': '1.4',
      }),
      svg('path', {
        d: 'M 610 462 L 610 446 L 636 446 L 636 462 M 616 446 L 616 438 L 630 438 L 630 446',
        fill: 'none',
        stroke: '#ffb454',
        'stroke-width': '1.4',
      }),
      svg('text', {
        x: 623,
        y: 422,
        'text-anchor': 'middle',
        class: 'rb-route__label',
      }, 'DOCK'),
    ),
    svg('text', { x: 78, y: 82, class: 'rb-route__label' }, 'SITE A / 220 kV'),
    svg('text', { x: 78, y: 96, class: 'rb-route__micro' }, 'SCHEMATIC · NOT TO SCALE'),
    svg('g', { class: 'rb-route__compass' },
      svg('circle', { cx: 660, cy: 92, r: 20, fill: 'none', stroke: 'rgba(95,212,232,.35)' }),
      svg('path', { d: 'M 660 78 L 665 98 L 660 94 L 655 98 Z', fill: '#ffb454' }),
      svg('text', { x: 660, y: 72, 'text-anchor': 'middle', class: 'rb-route__micro' }, 'N'),
    ),
    svg('g', { class: 'rb-route__scale' },
      svg('line', { x1: 78, y1: 510, x2: 198, y2: 510, stroke: 'rgba(220,233,237,.5)' }),
      svg('line', { x1: 78, y1: 505, x2: 78, y2: 515, stroke: 'rgba(220,233,237,.5)' }),
      svg('line', { x1: 198, y1: 505, x2: 198, y2: 515, stroke: 'rgba(220,233,237,.5)' }),
      svg('text', { x: 138, y: 502, 'text-anchor': 'middle', class: 'rb-route__micro' }, '20 m'),
    ),
  );

  return el;
}

export const mission: SlideMeta = {
  id: 'mission',
  chapter: '任务',
  title: '把巡检变成持续在场',
  kind: '任务与约束',
  transition: 'curtain',
  notes:
    '本页约 80 秒。先讲约束，不要先讲功能：时间预算、通道宽度、温度、闭环时延，这四件事决定了机器人能做成什么样。\n\n路线图是示意，不是地理精确图；42 个点位与 1.2 km 都是演示设定。强调“不改造既有通道”是设计前提。\n\n最后一句留给下一页：约束不是限制，而是系统架构的输入。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'rb-slide rb-mission' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '02 / MISSION & CONSTRAINTS'),
            h('h1', { class: 'rb-title' }, '把巡检变成持续在场'),
            h(
              'p',
              { class: 'rb-lede' },
              '变电站需要的不是一台会走的机器，而是一条能持续复位的巡检链路。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '02'),
            h('span', { class: 'rb-mono' }, 'MISSION / CONSTRAINTS'),
            tag('DESIGN TARGET', 'amber'),
          ),
        ),
        h(
          'div',
          { class: 'rb-mission__body' },
          h(
            'section',
            { class: 'rb-mission__left' },
            h(
              'p',
              { class: 'rb-mission__lead' },
              '先把“不能做什么”写清楚：',
              h('br'),
              '不改通道、不牺牲安全、不依赖云端。',
            ),
            h(
              'div',
              { class: 'rb-constraints' },
              ...CONSTRAINTS.map((item) =>
                h(
                  'article',
                  { class: 'rb-constraint' },
                  h('span', { class: 'rb-constraint__no' }, item.no),
                  h('strong', { class: 'rb-constraint__value' }, item.value),
                  h('h3', { class: 'rb-constraint__title' }, item.title),
                  h('p', { class: 'rb-constraint__body' }, item.body),
                ),
              ),
            ),
            h(
              'div',
              { class: 'rb-responses' },
              ...RESPONSES.map(([key, title, body]) =>
                h(
                  'div',
                  { class: 'rb-response' },
                  h('span', { class: 'rb-response__key' }, key),
                  h(
                    'div',
                    { class: 'rb-response__main' },
                    h('strong', null, title),
                    h('span', null, body),
                  ),
                ),
              ),
            ),
            h(
              'div',
              { class: 'rb-mission__callout' },
              h('span', { class: 'rb-hand' }, '约束不是限制，是架构的输入。'),
              note('巡检点位、路径长度与时间预算为演示设定，用于说明系统设计。'),
            ),
          ),
          h(
            'figure',
            { class: 'rb-route' },
            h(
              'div',
              { class: 'rb-route__head' },
              h('span', { class: 'rb-kicker' }, 'ROUTE / 42 WAYPOINTS'),
              h('span', { class: 'rb-mono' }, '1.2 km · 90 min'),
            ),
            routeSvg(),
            h(
              'figcaption',
              { class: 'rb-route__caption' },
              '闭环巡检路径与充电坞；橙色为返航段。示意图不按地理比例绘制。',
            ),
            h('span', { class: 'rb-route__stamp rb-stamp rb-stamp--amber' }, 'SCHEMATIC'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, 'MISSION / 04 CONSTRAINTS'),
          h('span', null, '不依赖云端 · 故障可降级 · 默认安全态'),
          h('span', { class: 'rb-mono' }, '02 / 12'),
        ),
      ),
    );
  },
};
