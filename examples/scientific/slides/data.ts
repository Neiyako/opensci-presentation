import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import {
  axisStyle,
  chartTokens,
  createChart,
  rangeControl,
  tooltipStyle,
} from '../../../engine/src';
import type { ChartInstance } from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { errorBarSeries } from '../../../components/charts/error-bar';
import { POLYMER_COLORS, POLYMERS, SITES } from '../data';
import { caption, dataNote } from '../ui';

export const dataSlide: SlideMeta = {
  id: 'data',
  chapter: '证据',
  title: '粒径、聚合物与空间分布并不一致',
  kind: '多面板图',
  transition: 'fade',
  notes:
    '本页约 150 秒，是数据密度最高的一页。先读三个面板的“不一致”：丰度峰值在潮滩，粒径中位数在浑浊带，聚合物组成在口门最均衡。\n\n点击站点筛选，让三张图同步聚焦到同一个站点；这比逐图解释更有效。右下角的丰度阈值只作用于柱状图与读数：拖动它，把高于阈值的站点列出来。\n\n不要逐条念图例。挑一个反例：如果只看丰度，会以为潮滩是唯一热点；但粒径和聚合物说明来源与输运路径不同。所有数值为合成演示数据。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);
    let activeSite: string | null = null;
    let threshold = 600;

    const barEl = h('div', { class: 'chart' });
    const boxEl = h('div', { class: 'chart' });
    const polyEl = h('div', { class: 'chart' });

    const filter = h('div', {
      class: 'cluster cluster-2 sci-data__filter',
      'data-step': '4',
      'data-step-anim': 'up',
    });
    const chips = [
      h(
        'button',
        {
          class: 'chip is-active',
          type: 'button',
          'aria-pressed': 'true',
          'data-site': 'all',
          onclick: () => selectSite(null),
        },
        '全部站点',
      ),
      ...SITES.map((site) =>
        h(
          'button',
          {
            class: 'chip',
            type: 'button',
            'aria-pressed': 'false',
            'data-site': site.id,
            onclick: () => selectSite(site.id),
          },
          site.id,
        ),
      ),
    ];
    filter.append(...chips);

    const insight = h('div', {
      class: 'sci-insight',
      'data-step': '4',
      'data-step-anim': 'up',
    });
    const thresholdHost = h('div', { class: 'sci-insight__threshold' });
    const insightBody = h('div', { class: 'sci-insight__body' });
    insight.append(thresholdHost, insightBody);

    const thresholdControl = rangeControl({
      label: '丰度阈值 / particles kg⁻¹',
      min: 400,
      max: 1000,
      step: 20,
      value: threshold,
      format: (value) => String(value),
      onInput: (value) => {
        threshold = value;
        updateCharts();
        renderInsight();
      },
    });
    thresholdHost.append(thresholdControl.el);

    const grid = h(
      'div',
      { class: 'sci-data__grid' },
      h(
        'figure',
        { class: 'sci-panel sci-data__bar', 'data-step': '1', 'data-step-anim': 'up' },
        h(
          'div',
          { class: 'sci-panel__head' },
          h('span', { class: 'technical-label' }, 'A · ABUNDANCE'),
          h('span', { class: 'mono' }, 'particles kg⁻¹ dw'),
        ),
        barEl,
      ),
      h(
        'figure',
        { class: 'sci-panel sci-data__box', 'data-step': '2', 'data-step-anim': 'up' },
        h(
          'div',
          { class: 'sci-panel__head' },
          h('span', { class: 'technical-label' }, 'B · PARTICLE SIZE'),
          h('span', { class: 'mono' }, 'µm · 5-number summary'),
        ),
        boxEl,
      ),
      h(
        'figure',
        { class: 'sci-panel sci-data__poly', 'data-step': '3', 'data-step-anim': 'up' },
        h(
          'div',
          { class: 'sci-panel__head' },
          h('span', { class: 'technical-label' }, 'C · POLYMER COMPOSITION'),
          h('span', { class: 'mono' }, '% by count'),
        ),
        polyEl,
        insight,
      ),
    );

    root.append(
      h(
        'div',
        { class: 'sci-data' },
        h(
          'header',
          { class: 'sci-data__head' },
          h(
            'div',
            null,
            h('div', { class: 'kicker' }, '05 / EVIDENCE'),
            h('h2', { class: 'h2' }, '粒径、聚合物与空间分布并不一致'),
            h(
              'p',
              { class: 'small sci-data__lede' },
              '丰度峰值在潮滩，细颗粒峰值在浑浊带，聚合物组成在口门最均衡——三条证据指向不同的输运过程。',
            ),
          ),
          filter,
        ),
        grid,
        h(
          'footer',
          { class: 'sci-data__foot' },
          caption(
            'FIG. 4',
            'A：丰度与 95% 不确定区间；B：粒径五分位；C：聚合物组成。筛选站点后三图联动。',
          ),
          dataNote(),
        ),
      ),
    );

    renderInsight();

    const charts = {
      bar: createChart(ctx, barEl, {}, {
        label: '各站点微塑料丰度柱状图，含 95% 不确定区间',
      }),
      box: createChart(ctx, boxEl, {}, {
        label: '各站点微塑料粒径分布箱线图',
      }),
      poly: createChart(ctx, polyEl, {}, {
        label: '各站点聚合物组成百分比堆叠图',
      }),
    };

    updateCharts();

    function selectSite(id: string | null): void {
      activeSite = id;
      chips.forEach((chip) => {
        const isActive = chip.dataset.site === (id ?? 'all');
        chip.classList.toggle('is-active', isActive);
        chip.setAttribute('aria-pressed', String(isActive));
      });
      renderInsight();
      if (charts) updateCharts();
    }

    function renderInsight(): void {
      const site = activeSite ? SITES.find((item) => item.id === activeSite) : null;
      const above = SITES.filter((item) => item.abundance >= threshold);
      const bullets = site
        ? [
            `${site.id} ${site.name}：丰度 ${site.abundance} ± ${site.sd} particles kg⁻¹。`,
            `粒径中位数 ${site.size[2]} µm，主导聚合物 ${POLYMERS[0]} ${site.polymer[0]}%。`,
            site.note,
          ]
        : [
            '潮滩（S3）丰度最高，但细颗粒峰值出现在浑浊带（S2）。',
            'PE 与 PP 合计占比在浑浊带最高，PET 在口门相对稳定。',
            '粒径分布变宽与聚合物组成的均衡化同时发生，提示来源混合。',
          ];

      insightBody.replaceChildren(
        h('div', { class: 'kicker' }, site ? `READOUT / ${site.id}` : 'READOUT / 三条线索'),
        h(
          'div',
          { class: 'legend sci-insight__legend' },
          ...POLYMERS.map((polymer, index) =>
            h(
              'span',
              { class: 'legend__item' },
              h('span', {
                class: 'legend__swatch',
                style: { background: POLYMER_COLORS[index] },
                'aria-hidden': 'true',
              }),
              polymer,
            ),
          ),
        ),
        h(
          'p',
          { class: 'small sci-insight__threshold-readout' },
          above.length
            ? `阈值 ≥ ${threshold}：${above.map((item) => `${item.id} ${item.abundance}`).join(' · ')}`
            : `阈值 ≥ ${threshold}：没有站点高于该值`,
        ),
        ...bullets.map((text) => h('p', { class: 'small' }, text)),
        h('p', { class: 'mono' }, '合成演示数据 · 非真实观测'),
      );
    }

    function updateCharts(): void {
      const colors = SITES.map((site, index) => {
        if (!activeSite) return site.color;
        return site.id === activeSite ? tokens.accent : 'rgba(120, 116, 104, 0.28)';
      });

      const barOption = {
        grid: { left: 48, right: 18, top: 36, bottom: 34 },
        xAxis: {
          type: 'category',
          data: SITES.map((site) => site.id),
          ...axisStyle(tokens),
          axisLabel: {
            ...(axisStyle(tokens).axisLabel as Record<string, unknown>),
            fontSize: 13,
            color: tokens.fg2,
          },
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 1200,
          ...axisStyle(tokens, { grid: true }),
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(tokens),
        },
        series: [
          {
            type: 'bar',
            barWidth: 30,
            data: SITES.map((site, index) => ({
              value: site.abundance,
              itemStyle: { color: colors[index] },
            })),
            label: {
              show: true,
              position: 'insideTop',
              distance: 6,
              color: '#ffffff',
              fontFamily: tokens.mono,
              fontSize: 10,
              formatter: '{c}',
            },
            markLine: {
              silent: true,
              symbol: 'none',
              lineStyle: { color: tokens.accent2, width: 1, type: 'dashed' },
              label: {
                formatter: `≥ ${threshold}`,
                position: 'insideEndTop',
                color: tokens.accent2,
                fontFamily: tokens.mono,
                fontSize: 9,
              },
              data: [{ yAxis: threshold }],
            },
          },
          errorBarSeries(
            SITES.map((site, index) => [
              index,
              site.abundance,
              site.abundance - site.sd,
              site.abundance + site.sd,
            ]),
            tokens.fg2,
          ),
        ],
      };

      const boxColors = SITES.map((site) => {
        if (!activeSite) return { fill: `${site.color}22`, border: site.color };
        return site.id === activeSite
          ? { fill: 'rgba(13, 92, 80, 0.18)', border: tokens.accent }
          : { fill: 'rgba(120, 116, 104, 0.06)', border: 'rgba(120, 116, 104, 0.3)' };
      });

      const boxOption = {
        grid: { left: 48, right: 18, top: 26, bottom: 34 },
        xAxis: {
          type: 'category',
          data: SITES.map((site) => site.id),
          ...axisStyle(tokens),
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: 760,
          ...axisStyle(tokens, { grid: true }),
        },
        tooltip: {
          trigger: 'item',
          ...tooltipStyle(tokens),
          formatter: (params: { name: string; data: number[] | { value: number[] } }) => {
            const value = Array.isArray(params.data) ? params.data : params.data.value;
            return [
              `<b>${params.name}</b>`,
              `min ${value[0]} µm`,
              `Q1 ${value[1]} µm`,
              `median ${value[2]} µm`,
              `Q3 ${value[3]} µm`,
              `max ${value[4]} µm`,
            ].join('<br/>');
          },
        },
        series: [
          {
            type: 'boxplot',
            boxWidth: [20, 52],
            data: SITES.map((site, index) => ({
              value: site.size,
              itemStyle: {
                color: boxColors[index].fill,
                borderColor: boxColors[index].border,
                borderWidth: 1.2,
              },
            })),
          },
        ],
      };

      const visibleSites = activeSite ? SITES.filter((site) => site.id === activeSite) : SITES;
      const polymerOption = {
        grid: { left: 40, right: 18, top: 18, bottom: 18 },
        xAxis: {
          type: 'value',
          min: 0,
          max: 100,
          axisLabel: { formatter: '{value}%' },
          ...axisStyle(tokens),
        },
        yAxis: {
          type: 'category',
          data: visibleSites.map((site) => site.id),
          ...axisStyle(tokens),
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          ...tooltipStyle(tokens),
          valueFormatter: (value: number) => `${value}%`,
        },
        series: POLYMERS.map((polymer, polymerIndex) => ({
          name: polymer,
          type: 'bar',
          stack: 'total',
          barWidth: activeSite ? 42 : 22,
          itemStyle: { color: POLYMER_COLORS[polymerIndex] },
          emphasis: { focus: 'series' },
          label: {
            show: true,
            color: polymerIndex === 1 || polymerIndex === 3 ? '#ffffff' : tokens.bg,
            fontFamily: tokens.mono,
            fontSize: 9,
            formatter: (params: { value: number }) =>
              params.value >= 12 ? `${params.value}` : '',
          },
          data: visibleSites.map((site) => site.polymer[polymerIndex]),
        })),
      };

      charts.bar.setOption(barOption as unknown as EChartsCoreOption, { notMerge: true });
      charts.box.setOption(boxOption as unknown as EChartsCoreOption, { notMerge: true });
      charts.poly.setOption(polymerOption as unknown as EChartsCoreOption, { notMerge: true });
    }
  },
};
