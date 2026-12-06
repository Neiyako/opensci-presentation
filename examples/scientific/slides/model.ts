import { h, mathBlock, countUp } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import {
  axisStyle,
  chartTokens,
  createChart,
  tooltipStyle,
} from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { fitStats, MODEL_POINTS, SITES } from '../data';
import { caption, dataNote } from '../ui';

export const model: SlideMeta = {
  id: 'model',
  chapter: '机制与模型',
  title: '模型是否解释了观测？',
  kind: '模型拟合',
  transition: 'fade',
  notes:
    '本页约 100 秒。先说结论：模型解释了大部分方差，但没有解释所有站点。R² 与 RMSE 只描述这批合成数据的拟合，不是现场模型的验证。\n\n切换对数坐标，指出高值段被压缩后残差结构更清楚。1:1 线是参考，不是拟合线。\n\n两个离群点值得讲：它们都来自口门浅滩，提示波浪筛选或来源混合没有被模型捕捉。这也是下一页“局限”的伏笔。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);
    const fit = fitStats(MODEL_POINTS);
    const residuals = SITES.map((site) => {
      const points = MODEL_POINTS.filter((point) => point.site === site.id);
      const mean = points.reduce((sum, point) => sum + point.observed - point.predicted, 0) / points.length;
      return { site, mean };
    });
    const maxAbsResidual = Math.max(...residuals.map((item) => Math.abs(item.mean)), 1);
    const MIN = 80;
    const MAX = 1700;

    let logScale = false;
    let showReference = true;

    const chartEl = h('div', { class: 'chart' });
    const chart = createChart(ctx, chartEl, {}, {
      label: '模型预测与观测值的散点图，含 1:1 参考线',
    });

    const linearBtn = h(
      'button',
      {
        class: 'chip is-active',
        type: 'button',
        'aria-pressed': 'true',
        onclick: () => setScale(false),
      },
      '线性坐标',
    );
    const logBtn = h(
      'button',
      {
        class: 'chip',
        type: 'button',
        'aria-pressed': 'false',
        onclick: () => setScale(true),
      },
      '对数坐标',
    );
    const refBtn = h(
      'button',
      {
        class: 'chip is-active',
        type: 'button',
        'aria-pressed': 'true',
        onclick: () => toggleReference(),
      },
      '1:1 线',
    );

    const legend = h(
      'div',
      { class: 'legend sci-model__legend' },
      ...SITES.map((site) =>
        h(
          'span',
          { class: 'legend__item' },
          h('span', {
            class: 'legend__swatch',
            style: { background: site.color },
            'aria-hidden': 'true',
          }),
          `${site.id} ${site.name}`,
        ),
      ),
    );

    const r2El = h('div', { class: 'sci-model__r2' }, fit.r2.toFixed(2));

    const side = h(
      'aside',
      { class: 'sci-model__side' },
      h(
        'div',
        { class: 'sci-model__score' },
        h('span', { class: 'technical-label' }, 'COEFFICIENT OF DETERMINATION'),
        r2El,
        h(
          'div',
          { class: 'sci-model__score-note' },
          h('span', null, `n = ${fit.n}`),
          h('span', null, '合成演示数据'),
        ),
      ),
      h(
        'div',
        { class: 'sci-model__stats' },
        h(
          'div',
          { class: 'sci-model__stat' },
          h('span', { class: 'technical-label' }, 'RMSE'),
          h('strong', null, fit.rmse.toFixed(1)),
        ),
        h(
          'div',
          { class: 'sci-model__stat' },
          h('span', { class: 'technical-label' }, 'BIAS'),
          h('strong', null, `${fit.bias >= 0 ? '+' : ''}${fit.bias.toFixed(1)}`),
        ),
        h(
          'div',
          { class: 'sci-model__stat' },
          h('span', { class: 'technical-label' }, 'SLOPE'),
          h('strong', null, fit.slope.toFixed(2)),
        ),
      ),
      h(
        'div',
        { class: 'sci-model__equation' },
        h('span', { class: 'technical-label' }, 'FITTED RELATION'),
        mathBlock(
          `\\mathrm{obs} = ${fit.intercept.toFixed(1)} + ${fit.slope.toFixed(2)}\\,\\mathrm{pred}`,
        ),
      ),
      h(
        'p',
        { class: 'small sci-model__reading' },
        `斜率 ${fit.slope.toFixed(2)}、截距 ${fit.intercept.toFixed(1)}：低丰度段略有偏差，高丰度段接近 1:1。两个离群点都来自口门浅滩，提示波浪筛选或来源混合没有被模型捕捉。`,
      ),
      h(
        'div',
        { class: 'sci-model__residuals' },
        h('span', { class: 'technical-label' }, 'MEAN RESIDUAL BY SITE / 平均残差'),
        ...residuals.map(({ site, mean }) =>
          h(
            'div',
            { class: 'sci-residual' },
            h('span', { class: 'sci-residual__label' }, site.id),
            h(
              'span',
              { class: 'sci-residual__track', 'aria-hidden': 'true' },
              h('i', {
                class: mean >= 0 ? 'is-pos' : 'is-neg',
                style: { width: `${(Math.abs(mean) / maxAbsResidual) * 48}%` },
              }),
            ),
            h(
              'span',
              { class: 'sci-residual__value' },
              `${mean >= 0 ? '+' : ''}${mean.toFixed(1)}`,
            ),
          ),
        ),
        h('span', { class: 'mono' }, '负值 = 模型高估；正值 = 模型低估'),
      ),
      dataNote('拟合统计由合成演示数据计算；不能作为现场模型验证。'),
    );

    root.append(
      h(
        'div',
        { class: 'sci-model' },
        h(
          'section',
          { class: 'sci-model__figure' },
          h(
            'header',
            { class: 'sci-model__head' },
            h(
              'div',
              null,
              h('div', { class: 'kicker' }, '08 / MODEL–OBSERVATION'),
              h('h2', { class: 'h2' }, '模型解释了多数方差，但没有解释所有站点'),
            ),
            h('div', { class: 'cluster cluster-2' }, linearBtn, logBtn, refBtn),
          ),
          chartEl,
          legend,
          caption(
            'FIG. 6',
            '预测值 vs 观测值；虚线为 1:1 参考线。切换对数坐标查看高值段残差结构。',
          ),
          h(
            'div',
            { class: 'sci-model__hand' },
            '两个离群点',
            h('br'),
            '都来自口门浅滩',
          ),
        ),
        side,
      ),
    );

    function setScale(log: boolean): void {
      logScale = log;
      linearBtn.classList.toggle('is-active', !log);
      linearBtn.setAttribute('aria-pressed', String(!log));
      logBtn.classList.toggle('is-active', log);
      logBtn.setAttribute('aria-pressed', String(log));
      render();
    }

    function toggleReference(): void {
      showReference = !showReference;
      refBtn.classList.toggle('is-active', showReference);
      refBtn.setAttribute('aria-pressed', String(showReference));
      render();
    }

    function render(): void {
      const series = SITES.map((site) => ({
        name: site.id,
        type: 'scatter',
        data: MODEL_POINTS.filter((point) => point.site === site.id).map((point) => [
          point.predicted,
          point.observed,
        ]),
        symbolSize: 10,
        itemStyle: { color: site.color, opacity: 0.88 },
        emphasis: { scale: 1.5, itemStyle: { opacity: 1 } },
      }));

      if (showReference) {
        series.push({
          name: '1:1',
          type: 'line',
          data: [
            [MIN, MIN],
            [MAX, MAX],
          ],
          symbol: 'none',
          silent: true,
          lineStyle: { color: tokens.rule, width: 1, type: 'dashed' },
          z: 1,
        } as never);
      }

      chart.setOption(
        {
          grid: { left: 62, right: 26, top: 26, bottom: 52 },
          xAxis: {
            type: logScale ? 'log' : 'value',
            min: MIN,
            max: MAX,
            name: '模型预测 / particles kg⁻¹',
            nameLocation: 'middle',
            nameGap: 34,
            ...axisStyle(tokens, { grid: true }),
          },
          yAxis: {
            type: logScale ? 'log' : 'value',
            min: MIN,
            max: MAX,
            name: '观测 / particles kg⁻¹',
            nameLocation: 'middle',
            nameRotate: -90,
            nameGap: 48,
            ...axisStyle(tokens, { grid: true }),
          },
          tooltip: {
            trigger: 'item',
            ...tooltipStyle(tokens),
            formatter: (params: { seriesName: string; value: [number, number] }) => {
              if (params.seriesName === '1:1') return '1:1 参考线';
              const [predicted, observed] = params.value;
              return [
                `<b>${params.seriesName}</b>`,
                `预测 ${predicted}`,
                `观测 ${observed}`,
                `残差 ${(observed - predicted).toFixed(0)}`,
              ].join('<br/>');
            },
          },
          series,
        } as unknown as EChartsCoreOption,
        { notMerge: true },
      );
    }

    render();

    return {
      enter: () => {
        r2El.textContent = '0.00';
        void countUp(r2El, fit.r2, {
          decimals: 2,
          duration: 1000,
          reduced: ctx.reducedMotion,
        });
      },
    };
  },
};
