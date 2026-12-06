import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import {
  axisStyle,
  chartTokens,
  createChart,
  tooltipStyle,
} from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { DEMO_LABEL, DEPTHS, PHASES, PROFILES, profilePeak, surfaceEnrichment } from '../data';
import type { Phase } from '../data';
import { caption, dataNote } from '../ui';

const CORE_TOP = 48;
const CORE_HEIGHT = 520;
const CORE_X = 30;
const CORE_WIDTH = 128;

function coreSvg(phase: Phase): SVGElement {
  const el = svg('svg', {
    viewBox: '0 0 200 620',
    class: 'sci-core-svg',
    role: 'img',
    'aria-label': `${phase.label}相位下的沉积柱微塑料分布`,
  });

  const bands = PROFILES[phase.id];
  const bandHeight = CORE_HEIGHT / (DEPTHS.length - 1);
  const peak = profilePeak(phase.id);
  const children: SVGElement[] = [
    svg('rect', {
      x: CORE_X,
      y: CORE_TOP,
      width: CORE_WIDTH,
      height: CORE_HEIGHT,
      fill: '#d7c9ab',
    }),
  ];

  for (let i = 0; i < bands.length - 1; i += 1) {
    const value = bands[i];
    const opacity = 0.05 + (value / 1200) * 0.62;
    children.push(
      svg('rect', {
        x: CORE_X,
        y: CORE_TOP + i * bandHeight,
        width: CORE_WIDTH,
        height: bandHeight,
        fill: phase.color,
        opacity,
      }),
    );

    const count = Math.max(3, Math.min(16, Math.round(value / 74)));
    for (let j = 0; j < count; j += 1) {
      const seed = Math.sin((i + 1) * 12.9898 + (j + 1) * 78.233) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const seed2 = Math.cos((i + 1) * 4.1414 + (j + 1) * 2.718) * 24634.6345;
      const frac2 = seed2 - Math.floor(seed2);
      children.push(
        svg('circle', {
          cx: CORE_X + 8 + frac * (CORE_WIDTH - 16),
          cy: CORE_TOP + i * bandHeight + 8 + frac2 * (bandHeight - 16),
          r: 1.3 + frac2 * 1.9,
          fill: phase.color,
          opacity: 0.62,
        }),
      );
    }
  }

  const pycnoclineY = CORE_TOP + (12 / 40) * CORE_HEIGHT;
  const peakY = CORE_TOP + (peak.depth / 40) * CORE_HEIGHT;

  el.append(
    ...children,
    svg('rect', {
      x: CORE_X,
      y: CORE_TOP,
      width: CORE_WIDTH,
      height: CORE_HEIGHT,
      fill: 'none',
      stroke: '#6f7b73',
      'stroke-width': 1,
    }),
    svg('line', {
      x1: CORE_X - 8,
      y1: pycnoclineY,
      x2: CORE_X + CORE_WIDTH + 10,
      y2: pycnoclineY,
      stroke: '#a8641f',
      'stroke-width': 1,
      'stroke-dasharray': '4 4',
    }),
    svg('text', {
      x: CORE_X + CORE_WIDTH + 14,
      y: pycnoclineY - 4,
      class: 'sci-svg-label sci-svg-label--warm',
    }, '12 cm'),
    svg('path', {
      d: `M ${CORE_X + CORE_WIDTH + 8} ${peakY} l 8 0 l -4 -6 z`,
      fill: phase.color,
    }),
    svg('text', {
      x: CORE_X + CORE_WIDTH + 18,
      y: peakY + 3,
      class: 'sci-svg-label',
    }, `${peak.depth} cm`),
    ...[0, 10, 20, 30, 40].map((depth) => {
      const y = CORE_TOP + (depth / 40) * CORE_HEIGHT;
      return svg(
        'g',
        null,
        svg('line', {
          x1: CORE_X + CORE_WIDTH,
          y1: y,
          x2: CORE_X + CORE_WIDTH + 5,
          y2: y,
          stroke: '#6f7b73',
          'stroke-width': 1,
        }),
        svg('text', { x: 10, y: y + 3, class: 'sci-svg-label' }, `${depth}`),
      );
    }),
    svg('text', { x: CORE_X, y: 606, class: 'sci-svg-label' }, '0–40 cm · 5 层'),
  );
  return el;
}

export const profile: SlideMeta = {
  id: 'profile',
  chapter: '证据',
  title: '垂向剖面：峰值随潮汐相位移动',
  kind: '交互剖面',
  transition: 'push-up',
  notes:
    '本页约 120 秒。先让观众看三条剖面的形状差异，再点“退潮”：表层富集明显增强。\n\n强调这不是三条独立的观测，而是三个相位下的模型剖面；右侧沉积柱把同一组数字变成可看的颗粒密度。\n\n盐跃层在 12 cm 处，是峰值停留的“减速带”。注意：0–5 cm 的退潮峰值与 10–15 cm 的涨潮峰值不是矛盾，而是时间相位不同。所有数值为合成演示数据。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);
    let active: Phase = PHASES[1];

    const chartEl = h('div', { class: 'chart' });
    const coreHost = h('div', { class: 'sci-profile__core-host' });
    const statHost = h('div', { class: 'sci-profile__stats' });
    const chips = PHASES.map((phase) =>
      h(
        'button',
        {
          class: 'chip',
          type: 'button',
          'aria-pressed': String(phase.id === active.id),
          onclick: () => selectPhase(phase),
        },
        h('span', {
          class: 'sci-phase-dot',
          style: { background: phase.color },
          'aria-hidden': 'true',
        }),
        phase.label,
      ),
    );

    const chart = createChart(ctx, chartEl, {}, {
      label: '微塑料丰度随深度的三条剖面线',
    });

    function option(): Record<string, unknown> {
      return {
        grid: { left: 62, right: 26, top: 28, bottom: 52 },
        xAxis: {
          type: 'value',
          min: 0,
          max: 1200,
          name: '丰度 / particles kg⁻¹',
          nameLocation: 'middle',
          nameGap: 34,
          ...axisStyle(tokens, { grid: true }),
        },
        yAxis: {
          type: 'value',
          inverse: true,
          min: 0,
          max: 40,
          name: '深度 / cm',
          nameLocation: 'middle',
          nameRotate: -90,
          nameGap: 44,
          ...axisStyle(tokens),
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(tokens),
          axisPointer: { type: 'line', lineStyle: { color: tokens.rule } },
        },
        series: PHASES.map((phase) => ({
          name: phase.label,
          type: 'line',
          smooth: 0.18,
          symbol: 'circle',
          symbolSize: phase.id === active.id ? 6 : 4,
          data: DEPTHS.map((depth, index) => [PROFILES[phase.id][index], depth]),
          lineStyle: {
            width: phase.id === active.id ? 2.4 : 1.1,
            color: phase.color,
            opacity: phase.id === active.id ? 1 : 0.52,
          },
          itemStyle: {
            color: phase.color,
            opacity: phase.id === active.id ? 1 : 0.35,
          },
          emphasis: { focus: 'series' },
          markLine:
            phase.id === active.id
              ? {
                  silent: true,
                  symbol: 'none',
                  lineStyle: { color: '#a8641f', type: 'dashed', width: 1 },
                  label: {
                    formatter: '盐跃层 12 cm',
                    color: tokens.muted,
                    fontFamily: tokens.mono,
                    fontSize: 9,
                    position: 'insideEndTop',
                  },
                  data: [{ yAxis: 12 }],
                }
              : undefined,
        })),
      };
    }

    function selectPhase(phase: Phase): void {
      active = phase;
      chips.forEach((chip, index) => {
        const isActive = PHASES[index].id === phase.id;
        chip.classList.toggle('is-active', isActive);
        chip.setAttribute('aria-pressed', String(isActive));
      });
      chart.setOption(option() as unknown as EChartsCoreOption, { notMerge: true });
      renderCore();
      renderStats();
    }

    function renderCore(): void {
      coreHost.replaceChildren(coreSvg(active));
    }

    function renderStats(): void {
      const peak = profilePeak(active.id);
      const enrichment = surfaceEnrichment(active.id);
      statHost.replaceChildren(
        h(
          'div',
          { class: 'sci-profile__stat' },
          h('span', { class: 'technical-label' }, 'PEAK DEPTH'),
          h('strong', null, `${peak.depth} cm`),
        ),
        h(
          'div',
          { class: 'sci-profile__stat' },
          h('span', { class: 'technical-label' }, 'PEAK VALUE'),
          h('strong', null, `${peak.value}`),
          h('span', { class: 'mono' }, 'particles kg⁻¹'),
        ),
        h(
          'div',
          { class: 'sci-profile__stat' },
          h('span', { class: 'technical-label' }, 'SURFACE / BOTTOM'),
          h('strong', null, `${enrichment.toFixed(2)}×`),
        ),
        h('p', { class: 'small sci-profile__phase-note' }, active.note),
      );
    }

    root.append(
      h(
        'div',
        { class: 'sci-profile' },
        h(
          'section',
          { class: 'sci-profile__figure' },
          h(
            'header',
            { class: 'sci-profile__head' },
            h(
              'div',
              null,
              h('div', { class: 'kicker' }, '06 / VERTICAL PROFILE'),
              h('h2', { class: 'h2' }, '峰值随潮汐相位移动'),
            ),
            h('div', { class: 'cluster cluster-2' }, ...chips),
          ),
          chartEl,
          caption(
            'FIG. 5',
            '三个潮汐相位下的垂向剖面；切换相位会同步更新右侧沉积柱与读数。',
          ),
        ),
        h(
          'aside',
          { class: 'sci-profile__side' },
          h(
            'div',
            { class: 'sci-profile__core-head' },
            h('span', { class: 'technical-label' }, 'CORE / 0–40 CM'),
            h('span', { class: 'tag tag--accent' }, DEMO_LABEL),
          ),
          coreHost,
          statHost,
          dataNote('剖面为合成演示数据，用于展示相位差异，不代表现场观测。'),
        ),
      ),
    );

    selectPhase(active);
  },
};
