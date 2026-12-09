import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import {
  axisStyle,
  chartTokens,
  createChart,
  tooltipStyle,
} from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { LOCALIZATION_ERROR, RECALL_BY_RANGE, TESTS } from '../data';
import { note, tag } from '../ui';

const LIMITS = [
  ['未做真实部署', '全部结果来自实验室与仿真；没有真实变电站的长时运行数据。'],
  ['天气覆盖不足', '暴雨、浓雾与强反光只做了有限场景，不能外推为全气候能力。'],
  ['热管理未闭环', '48 h 连续运行在第 39 h 触发降频；散热结构仍需迭代。'],
];

export const validation: SlideMeta = {
  id: 'validation',
  chapter: '验证',
  title: '先说明边界，再展示结果',
  kind: '验证矩阵',
  transition: 'dissolve',
  notes:
    '本页约 130 秒，是可信度的核心。先读顶部的仿真声明，再读结果；不要把仿真说成现场验证。\n\n测试矩阵里有两项“有条件通过”和一项“未通过”，这是故意的：真实工程答辩必须留下失败项。\n\n最后讲三条限制，尤其是热管理未闭环；它决定了系统还不能宣称可连续运行。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);

    const recallEl = h('div', { class: 'rb-val__chart' });
    const locEl = h('div', { class: 'rb-val__chart' });

    const recallChart = createChart(ctx, recallEl, {}, {
      label: '检测召回率随距离变化，仿真数据',
    });
    const locChart = createChart(ctx, locEl, {}, {
      label: '不同环境的定位 RMSE，仿真数据',
    });

    recallChart.setOption(
      {
        grid: { left: 48, right: 18, top: 30, bottom: 38 },
        xAxis: {
          type: 'value',
          min: 0,
          max: 32,
          name: '距离 / m',
          nameGap: 20,
          ...axisStyle(tokens),
        },
        yAxis: {
          type: 'value',
          min: 0.6,
          max: 1,
          name: 'recall',
          nameGap: 18,
          ...axisStyle(tokens, { grid: true }),
        },
        tooltip: { trigger: 'axis', ...tooltipStyle(tokens) },
        series: [
          {
            type: 'line',
            data: RECALL_BY_RANGE.map((point) => [point.range, point.recall]),
            smooth: 0.18,
            symbol: 'circle',
            symbolSize: 6,
            lineStyle: { color: tokens.accent, width: 2.2 },
            itemStyle: { color: tokens.accent },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(255,180,84,.22)' },
                  { offset: 1, color: 'rgba(255,180,84,.01)' },
                ],
              },
            },
            markLine: {
              silent: true,
              symbol: 'none',
              lineStyle: { color: tokens.accent3, type: 'dashed', width: 1 },
              label: {
                formatter: '0.85 门槛',
                color: tokens.muted,
                fontFamily: tokens.mono,
                fontSize: 9,
              },
              data: [{ yAxis: 0.85 }],
            },
          },
        ],
      } as unknown as EChartsCoreOption,
      { notMerge: true },
    );

    locChart.setOption(
      {
        grid: { left: 58, right: 30, top: 24, bottom: 34 },
        xAxis: {
          type: 'value',
          min: 0,
          max: 0.4,
          name: 'RMSE / m',
          nameGap: 20,
          ...axisStyle(tokens, { grid: true }),
        },
        yAxis: {
          type: 'category',
          data: LOCALIZATION_ERROR.map((item) => item.env),
          ...axisStyle(tokens),
        },
        tooltip: { trigger: 'axis', ...tooltipStyle(tokens) },
        series: [
          {
            type: 'bar',
            data: LOCALIZATION_ERROR.map((item) => ({
              value: item.rmse,
              itemStyle: {
                color: item.rmse > 0.3 ? tokens.accent3 : tokens.accent2,
              },
            })),
            barWidth: 16,
            label: {
              show: true,
              position: 'right',
              formatter: '{c} m',
              color: tokens.fg2,
              fontFamily: tokens.mono,
              fontSize: 10,
            },
            markLine: {
              silent: true,
              symbol: 'none',
              lineStyle: { color: tokens.accent3, type: 'dashed', width: 1 },
              label: {
                formatter: '0.30 m',
                color: tokens.muted,
                fontFamily: tokens.mono,
                fontSize: 9,
              },
              data: [{ xAxis: 0.3 }],
            },
          },
        ],
      } as unknown as EChartsCoreOption,
      { notMerge: true },
    );

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-val-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '11 / VALIDATION'),
            h('h1', { class: 'rb-title' }, '先说明边界，再展示结果'),
            h(
              'p',
              { class: 'rb-lede' },
              '未进行真实变电站部署。以下为实验室与仿真结果，包含两项有条件通过和一项未通过。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '11'),
            h('span', { class: 'rb-mono' }, 'SIMULATED / LAB'),
            tag('NOT FIELD-TESTED', 'red'),
          ),
        ),
        h(
          'div',
          { class: 'rb-val__banner' },
          h('span', { class: 'rb-val__banner-mark', 'aria-hidden': 'true' }, '!'),
          h(
            'div',
            null,
            h('strong', null, 'SIMULATED / 设计目标与仿真'),
            h(
              'span',
              null,
              '没有真实变电站部署数据；不得把本页结果用于安全认证、招标承诺或对外宣传。',
            ),
          ),
        ),
        h(
          'div',
          { class: 'rb-val__body' },
          h(
            'section',
            { class: 'rb-val__charts' },
            h(
              'figure',
              { class: 'rb-val__panel' },
              h(
                'div',
                { class: 'rb-val__panel-head' },
                h('span', { class: 'rb-kicker' }, 'DETECTION RECALL / BY RANGE'),
                h('span', { class: 'rb-mono' }, 'SIMULATED'),
              ),
              recallEl,
            ),
            h(
              'figure',
              { class: 'rb-val__panel' },
              h(
                'div',
                { class: 'rb-val__panel-head' },
                h('span', { class: 'rb-kicker' }, 'LOCALIZATION RMSE / BY ENVIRONMENT'),
                h('span', { class: 'rb-mono' }, 'SIMULATED'),
              ),
              locEl,
            ),
          ),
          h(
            'section',
            { class: 'rb-val__side' },
            h(
              'div',
              { class: 'rb-val__table-head' },
              h('span', { class: 'rb-kicker' }, 'TEST MATRIX / 6 CASES'),
              h('span', { class: 'rb-mono' }, 'LAB + SIM'),
            ),
            h(
              'table',
              { class: 'rb-table rb-table--matrix' },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', null, 'ID'),
                  h('th', null, '场景'),
                  h('th', null, '目标'),
                  h('th', null, '结果'),
                  h('th', null, '状态'),
                ),
              ),
              h(
                'tbody',
                null,
                ...TESTS.map((test) =>
                  h(
                    'tr',
                    null,
                    h('td', { class: 'rb-mono' }, test.id),
                    h('td', null, test.scenario),
                    h('td', null, test.target),
                    h('td', null, test.result),
                    h(
                      'td',
                      null,
                      h(
                        'span',
                        {
                          class: `rb-status rb-status--${
                            test.status === '通过'
                              ? 'pass'
                              : test.status === '未通过'
                                ? 'fail'
                                : 'warn'
                          }`,
                        },
                        test.status,
                      ),
                    ),
                  ),
                ),
              ),
            ),
            h(
              'div',
              { class: 'rb-val__evidence' },
              h('span', { class: 'rb-kicker' }, 'EVIDENCE LEVEL / 证据等级'),
              h(
                'div',
                { class: 'rb-val__levels' },
                h(
                  'div',
                  { class: 'rb-val__level rb-val__level--done' },
                  h('strong', null, 'SIM'),
                  h('span', null, '场景与回归已跑'),
                ),
                h(
                  'div',
                  { class: 'rb-val__level rb-val__level--done' },
                  h('strong', null, 'LAB'),
                  h('span', null, '6 项实验室测试'),
                ),
                h(
                  'div',
                  { class: 'rb-val__level rb-val__level--missing' },
                  h('strong', null, 'FIELD'),
                  h('span', null, '真实变电站未部署'),
                ),
              ),
            ),
            h(
              'div',
              { class: 'rb-val__limits' },
              h('span', { class: 'rb-kicker' }, 'LIMITATIONS / 未完成'),
              ...LIMITS.map(([title, body]) =>
                h(
                  'div',
                  { class: 'rb-val__limit' },
                  h('strong', null, title),
                  h('span', null, body),
                ),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, '6 CASES / 3 PASS / 2 CONDITIONAL / 1 FAIL'),
          note('结果来自实验室与仿真；真实部署前需补充天气、电磁兼容与长时运行验证。'),
          h('span', { class: 'rb-mono' }, '11 / 12'),
        ),
      ),
    );
  },
};
