import * as echarts from 'echarts/core';
import {
  BarChart,
  BoxplotChart,
  CustomChart,
  EffectScatterChart,
  GaugeChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  SunburstChart,
  TreeChart,
} from 'echarts/charts';
import {
  AriaComponent,
  AxisPointerComponent,
  DataZoomComponent,
  DatasetComponent,
  GraphicComponent,
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  PolarComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { LabelLayout, UniversalTransition } from 'echarts/features';
import { CanvasRenderer } from 'echarts/renderers';
import type { DeckSlideContext } from './types';

echarts.use([
  LineChart,
  BarChart,
  ScatterChart,
  EffectScatterChart,
  HeatmapChart,
  BoxplotChart,
  PieChart,
  RadarChart,
  SankeyChart,
  GraphChart,
  GaugeChart,
  CustomChart,
  TreeChart,
  SunburstChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DatasetComponent,
  VisualMapComponent,
  TitleComponent,
  GraphicComponent,
  MarkLineComponent,
  MarkPointComponent,
  DataZoomComponent,
  PolarComponent,
  AxisPointerComponent,
  AriaComponent,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer,
]);

export type ChartInstance = echarts.EChartsType;

export interface ChartTokens {
  bg: string;
  fg: string;
  fg2: string;
  muted: string;
  rule: string;
  grid: string;
  accent: string;
  accent2: string;
  accent3: string;
  font: string;
  mono: string;
  series: string[];
}

export function chartTokens(el: Element): ChartTokens {
  const cs = getComputedStyle(el);
  const read = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    bg: read('--bg', '#ffffff'),
    fg: read('--fg', '#111111'),
    fg2: read('--fg-2', '#444444'),
    muted: read('--fg-3', '#777777'),
    rule: read('--chart-rule', 'rgba(0,0,0,0.18)'),
    grid: read('--chart-grid', 'rgba(0,0,0,0.08)'),
    accent: read('--accent', '#0d5c50'),
    accent2: read('--accent-2', '#b06c24'),
    accent3: read('--accent-3', '#8d2f2f'),
    font: read('--font-sans', 'Inter, sans-serif'),
    mono: read('--font-mono', 'monospace'),
    series: [1, 2, 3, 4, 5, 6].map((n) => read(`--series-${n}`, '#555555')),
  };
}

export function axisStyle(
  tokens: ChartTokens,
  options: { grid?: boolean; labels?: boolean } = {},
): Record<string, unknown> {
  const { grid = false, labels = true } = options;
  return {
    axisLine: { lineStyle: { color: tokens.rule, width: 1 } },
    axisTick: { show: false },
    axisLabel: labels
      ? {
          color: tokens.muted,
          fontSize: 12,
          fontFamily: tokens.mono,
          margin: 10,
        }
      : { show: false },
    splitLine: grid
      ? { show: true, lineStyle: { color: tokens.grid, width: 1, type: [3, 4] } }
      : { show: false },
    nameTextStyle: { color: tokens.muted, fontSize: 12, fontFamily: tokens.mono },
  };
}

export function tooltipStyle(tokens: ChartTokens): Record<string, unknown> {
  return {
    backgroundColor: tokens.bg,
    borderColor: tokens.rule,
    borderWidth: 1,
    padding: [9, 12],
    textStyle: {
      color: tokens.fg,
      fontSize: 12,
      fontFamily: tokens.mono,
      lineHeight: 18,
    },
    extraCssText: 'box-shadow: 0 10px 32px rgba(0,0,0,.16); border-radius: 2px;',
  };
}

type ChartExportHost = HTMLElement & {
  __opensciChartOption?: echarts.EChartsCoreOption;
  __opensciChart?: ChartInstance;
};

export function createChart(
  ctx: DeckSlideContext,
  el: HTMLElement,
  option: echarts.EChartsCoreOption,
  options: { label?: string; aria?: boolean } = {},
): ChartInstance {
  // ?export=1 is used by scripts/export-pptx.mjs: keep the chart at 2x so the
  // rasterised figure fallback and native chart mapping both have full detail.
  const exportMode = new URLSearchParams(location.search).has('export');
  const chart = echarts.init(el, undefined, {
    renderer: 'canvas',
    devicePixelRatio: Math.min(
      window.devicePixelRatio || 1,
      exportMode ? 2 : ctx.quality === 'lite' ? 1 : 2,
    ),
    width: el.clientWidth || undefined,
    height: el.clientHeight || undefined,
  });

  if (options.label) {
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', options.label);
  }

  const resolvedOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
    animation: !ctx.reducedMotion,
    animationDuration: 900,
    animationEasing: 'cubicOut',
    aria: { enabled: options.aria ?? false },
    ...option,
  };
  chart.setOption(resolvedOption, { notMerge: true });
  (el as ChartExportHost).__opensciChartOption = resolvedOption;
  (el as ChartExportHost).__opensciChart = chart;

  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width > 0 && height > 0) chart.resize({ width, height });
    });
  });
  observer.observe(el);

  const onReady = () => {
    const width = el.clientWidth;
    const height = el.clientHeight;
    if (width > 0 && height > 0) chart.resize({ width, height });
  };
  void document.fonts.ready.then(onReady).catch(() => undefined);

  requestAnimationFrame(onReady);

  ctx.signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      chart.dispose();
    },
    { once: true },
  );

  return chart;
}

export { echarts };
