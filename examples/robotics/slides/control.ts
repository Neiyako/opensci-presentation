import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import {
  axisStyle,
  chartTokens,
  createChart,
  revealAnswer,
  tooltipStyle,
} from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { note, tag } from '../ui';

interface Response {
  data: Array<[number, number]>;
  overshoot: number;
  settling: number;
  rise: number;
  steady: number;
}

function simulate(kp: number, kd: number): Response {
  const dt = 0.02;
  let x = 0;
  let v = 0;
  let max = 0;
  let rise = 0;
  let settledAt = 0;
  const data: Array<[number, number]> = [];
  for (let i = 0; i <= 260; i += 1) {
    const t = i * dt;
    const a = kp * (1 - x) - kd * v;
    v += a * dt;
    x += v * dt;
    max = Math.max(max, x);
    if (rise === 0 && x >= 0.9) rise = t;
    if (Math.abs(1 - x) > 0.02) settledAt = t;
    if (i % 2 === 0) data.push([Number(t.toFixed(2)), Number(x.toFixed(4))]);
  }
  return {
    data,
    overshoot: Math.max(0, (max - 1) * 100),
    settling: settledAt,
    rise,
    steady: Math.abs(1 - x) * 100,
  };
}

function loopSvg(): SVGElement {
  const el = svg('svg', {
    class: 'rb-loop__svg',
    viewBox: '0 0 640 360',
    role: 'img',
    'aria-label': 'PID 控制闭环：目标速度、PID、电机与底盘、编码器反馈',
  });

  const boxes = [
    { x: 28, y: 46, w: 132, h: 58, label: '目标速度', sub: 'SETPOINT' },
    { x: 252, y: 46, w: 132, h: 58, label: 'PID', sub: 'Kp · Kd' },
    { x: 474, y: 46, w: 138, h: 58, label: '电机 / 底盘', sub: 'PLANT' },
    { x: 474, y: 246, w: 138, h: 58, label: '编码器', sub: 'ENCODER' },
    { x: 252, y: 246, w: 132, h: 58, label: '反馈', sub: '/wheel' },
  ];

  el.append(
    svg('defs', null,
      svg('marker', {
        id: 'rb-loop-arrow',
        viewBox: '0 0 10 10',
        refX: '8',
        refY: '5',
        markerWidth: '7',
        markerHeight: '7',
        orient: 'auto',
      },
        svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#ffb454' }),
      ),
    ),
    ...boxes.map((box) =>
      svg('g', null,
        svg('rect', {
          x: box.x,
          y: box.y,
          width: box.w,
          height: box.h,
          fill: 'rgba(10,26,36,.86)',
          stroke: 'rgba(95,212,232,.6)',
          'stroke-width': '1.2',
        }),
        svg('text', {
          x: box.x + 14,
          y: box.y + 24,
          class: 'rb-loop__label',
        }, box.label),
        svg('text', {
          x: box.x + 14,
          y: box.y + 41,
          class: 'rb-loop__sub',
        }, box.sub),
      ),
    ),
    svg('path', {
      d: 'M 160 75 L 244 75',
      class: 'rb-loop__arrow',
      'marker-end': 'url(#rb-loop-arrow)',
    }),
    svg('path', {
      d: 'M 384 75 L 466 75',
      class: 'rb-loop__arrow',
      'marker-end': 'url(#rb-loop-arrow)',
    }),
    svg('path', {
      d: 'M 543 104 L 543 238',
      class: 'rb-loop__arrow',
      'marker-end': 'url(#rb-loop-arrow)',
    }),
    svg('path', {
      d: 'M 466 275 L 392 275',
      class: 'rb-loop__arrow',
      'marker-end': 'url(#rb-loop-arrow)',
    }),
    svg('path', {
      d: 'M 252 275 L 200 275 L 200 112 L 244 112',
      class: 'rb-loop__arrow',
      'marker-end': 'url(#rb-loop-arrow)',
    }),
    svg('text', { x: 200, y: 70, class: 'rb-loop__signal' }, 'e'),
    svg('text', { x: 420, y: 64, class: 'rb-loop__signal' }, 'u'),
    svg('text', { x: 556, y: 180, class: 'rb-loop__signal' }, 'ω'),
    svg('text', { x: 24, y: 18, class: 'rb-loop__micro' }, 'CLOSED LOOP / 5 Hz'),
    svg('text', { x: 24, y: 330, class: 'rb-loop__micro' }, 'SAFETY CHAIN INDEPENDENT / < 50 MS'),
  );
  return el;
}

export const control: SlideMeta = {
  id: 'control',
  chapter: '控制',
  title: '把速度指令变成稳定运动',
  kind: 'PID 交互',
  transition: 'fade',
  notes:
    '本页约 120 秒。让观众调 Kp 与 Kd，观察超调、上升时间与稳定时间的变化。\n\n强调这是二阶近似模型，只用于展示参数趋势，不是实际底盘辨识结果。\n\n最后回到工程判断：不是追求最快，而是追求可预测、可恢复。用面板底部的“轮速反馈中断”问题收尾：控制环负责平稳，安全链负责兜底。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);
    let kp = 2.6;
    let kd = 1.4;

    const chartEl = h('div', { class: 'rb-control__chart' });
    const kpValue = h('span', { class: 'rb-range__value' }, kp.toFixed(1));
    const kdValue = h('span', { class: 'rb-range__value' }, kd.toFixed(1));
    const overshootOut = h('strong', null, '—');
    const riseOut = h('strong', null, '—');
    const settleOut = h('strong', null, '—');
    const steadyOut = h('strong', null, '—');

    const kpInput = h('input', {
      class: 'rb-range__input',
      type: 'range',
      min: '0.4',
      max: '6',
      step: '0.1',
      value: String(kp),
      'aria-label': '比例增益 Kp',
    }) as HTMLInputElement;
    const kdInput = h('input', {
      class: 'rb-range__input',
      type: 'range',
      min: '0.1',
      max: '4',
      step: '0.1',
      value: String(kd),
      'aria-label': '微分增益 Kd',
    }) as HTMLInputElement;

    const chart = createChart(ctx, chartEl, {}, {
      label: 'PID 阶跃响应曲线，可调 Kp 与 Kd',
    });

    function render(): void {
      const response = simulate(kp, kd);
      overshootOut.textContent = `${response.overshoot.toFixed(0)}%`;
      riseOut.textContent = `${response.rise.toFixed(2)} s`;
      settleOut.textContent = `${response.settling.toFixed(2)} s`;
      steadyOut.textContent = `${response.steady.toFixed(1)}%`;
      kpValue.textContent = kp.toFixed(1);
      kdValue.textContent = kd.toFixed(1);

      chart.setOption(
        {
          grid: { left: 52, right: 22, top: 28, bottom: 42 },
          xAxis: {
            type: 'value',
            min: 0,
            max: 6,
            interval: 1,
            name: 't / s',
            nameGap: 22,
            ...axisStyle(tokens),
          },
          yAxis: {
            type: 'value',
            min: 0,
            max: 1.5,
            name: 'v / v_target',
            nameGap: 18,
            ...axisStyle(tokens, { grid: true }),
          },
          tooltip: {
            trigger: 'axis',
            ...tooltipStyle(tokens),
            valueFormatter: (value: number) => Number(value).toFixed(3),
          },
          series: [
            {
              type: 'line',
              data: response.data,
              smooth: 0.12,
              symbol: 'none',
              lineStyle: { color: tokens.accent, width: 2 },
              areaStyle: { color: 'rgba(255,180,84,.09)' },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: tokens.muted, type: 'dashed', width: 1 },
                label: {
                  formatter: 'TARGET',
                  color: tokens.muted,
                  fontFamily: tokens.mono,
                  fontSize: 9,
                },
                data: [{ yAxis: 1 }],
              },
            },
          ],
        } as unknown as EChartsCoreOption,
        { notMerge: true },
      );
    }

    kpInput.addEventListener('input', () => {
      kp = Number(kpInput.value);
      render();
    });
    kdInput.addEventListener('input', () => {
      kd = Number(kdInput.value);
      render();
    });

    const failure = revealAnswer({
      prompt: '轮速反馈中断，PID 还能稳住吗？',
      hint: 'FAILURE QUESTION / 先想反馈从哪里来',
      answer: h(
        'div',
        { class: 'rb-control__answer' },
        h(
          'p',
          null,
          '不能。速度环依赖编码器轮速反馈；反馈断流时，PID 输出变成开环推测，数值上仍在计算，物理上已不可信。',
        ),
        h(
          'p',
          null,
          '系统先降速跛行，再由独立安全链接管停车：控制环负责平稳，安全链负责兜底。',
        ),
      ),
    });

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-control-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '09 / MOTION CONTROL'),
            h('h1', { class: 'rb-title' }, '把速度指令变成稳定运动'),
            h(
              'p',
              { class: 'rb-lede' },
              '调 Kp 与 Kd，看超调与稳定时间如何交换；控制不是越快越好，而是可预测。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '09'),
            h('span', { class: 'rb-mono' }, 'PID / 2ND-ORDER APPROX.'),
            tag('INTERACTIVE', 'green'),
          ),
        ),
        h(
          'div',
          { class: 'rb-control' },
          h(
            'section',
            { class: 'rb-control__loop' },
            h(
              'div',
              { class: 'rb-control__loop-head' },
              h('span', { class: 'rb-kicker' }, 'CONTROL LOOP'),
              h('span', { class: 'rb-mono' }, '5 Hz'),
            ),
            loopSvg(),
            h(
              'div',
              { class: 'rb-control__equation' },
              'u = K',
              h('sub', null, 'p'),
              ' · e + K',
              h('sub', null, 'd'),
              ' · de/dt',
            ),
            h(
              'p',
              { class: 'rb-control__hint' },
              '二阶近似：质量—阻尼系统；仅用于展示参数趋势，不是底盘辨识结果。',
            ),
          ),
          h(
            'section',
            { class: 'rb-control__panel' },
            h(
              'div',
              { class: 'rb-control__panel-head' },
              h('span', { class: 'rb-kicker' }, 'STEP RESPONSE'),
              h('span', { class: 'rb-mono' }, 'SIMULATED'),
            ),
            chartEl,
            h(
              'div',
              { class: 'rb-control__sliders' },
              h(
                'label',
                { class: 'rb-range' },
                h('span', { class: 'rb-range__label' }, 'Kp / 比例'),
                kpInput,
                kpValue,
              ),
              h(
                'label',
                { class: 'rb-range' },
                h('span', { class: 'rb-range__label' }, 'Kd / 微分'),
                kdInput,
                kdValue,
              ),
            ),
            h(
              'div',
              { class: 'rb-control__metrics' },
              h('div', { class: 'rb-control__metric' }, h('span', null, 'OVERSHOOT'), overshootOut),
              h('div', { class: 'rb-control__metric' }, h('span', null, 'RISE TIME'), riseOut),
              h('div', { class: 'rb-control__metric' }, h('span', null, 'SETTLING'), settleOut),
              h('div', { class: 'rb-control__metric' }, h('span', null, 'STEADY ERROR'), steadyOut),
            ),
            failure.el,
            note('响应由二阶模型实时计算；参数范围与指标仅用于演示控制直觉。'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, 'CONTROL / PID'),
          h('span', null, '目标 → PID → 底盘 → 编码器 → 反馈'),
          h('span', { class: 'rb-mono' }, '09 / 12'),
        ),
      ),
    );

    render();
  },
};
