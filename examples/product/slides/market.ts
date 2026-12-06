import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { axisStyle, chartTokens, createChart, tooltipStyle } from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { MARKET } from '../data';
import type { MarketKey } from '../data';
import { head, note, tag } from '../ui';

const ORDER: MarketKey[] = ['research', 'strategy', 'legal'];

export const market: SlideMeta = {
  id: 'market',
  chapter: '市场',
  title: '先服务高密度阅读团队',
  kind: '市场规模',
  transition: 'fade',
  notes:
    '本页约 100 秒。不要从「万亿知识市场」讲起，那不可信。先从最窄的高密度阅读团队切入，再解释扩张路径。\n\n切换三个客群，数字会变；所有数字都是演示估算，不是第三方市场报告。TAM/SAM/SOM 的定义写在页脚。\n\n如果被问数据来源：明确说这是合成估算，用于展示假设，不是尽调数据。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);
    const chartEl = h('div', { class: 'ap-market__chart' });
    const chart = createChart(ctx, chartEl, {}, { label: '不同客群的 TAM、SAM、SOM 演示估算' });
    let current: MarketKey = 'research';

    const tabs = new Map<MarketKey, HTMLButtonElement>();
    const scopeBody = h('p', { class: 'ap-market__desc' });
    const scopeNote = h('span', { class: 'ap-mono' });
    const somOut = h('strong', { class: 'ap-market__focus-value' });
    const tamOut = h('strong', { class: 'ap-market__focus-value' });
    const ratioOut = h('strong', { class: 'ap-market__focus-value' });

    function render(key: MarketKey): void {
      current = key;
      const data = MARKET[key];
      tabs.forEach((tab, id) => {
        tab.classList.toggle('is-active', id === key);
        tab.setAttribute('aria-pressed', String(id === key));
      });
      scopeBody.textContent = data.note;
      scopeNote.textContent = `TAM $${data.tam}B / SAM $${data.sam}B / SOM $${data.som}B`;
      somOut.textContent = `$${data.som}B`;
      tamOut.textContent = `$${data.tam}B`;
      ratioOut.textContent = `${((data.som / data.tam) * 100).toFixed(1)}%`;
      chart.setOption(
        {
          grid: { left: 70, right: 96, top: 26, bottom: 34 },
          xAxis: {
            type: 'value',
            max: 15,
            interval: 3,
            name: '$B / 演示估算',
            nameGap: 24,
            ...axisStyle(tokens),
          },
          yAxis: {
            type: 'category',
            data: ['TAM', 'SAM', 'SOM'],
            inverse: true,
            ...axisStyle(tokens),
          },
          tooltip: {
            trigger: 'axis',
            ...tooltipStyle(tokens),
            valueFormatter: (value: number) => `$${Number(value).toFixed(2)}B`,
          },
          series: [
            {
              type: 'bar',
              data: [
                { value: data.tam, itemStyle: { color: tokens.accent2 } },
                { value: data.sam, itemStyle: { color: tokens.accent } },
                { value: data.som, itemStyle: { color: '#e8c96a' } },
              ],
              barWidth: 30,
              label: {
                show: true,
                position: 'right',
                formatter: (params: { value: number }) => `$${params.value.toFixed(2)}B`,
                color: tokens.fg,
                fontFamily: tokens.mono,
                fontSize: 13,
              },
            },
          ],
        } as unknown as EChartsCoreOption,
        { notMerge: true },
      );
    }

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-market' },
        head({
          kicker: '07 / MARKET',
          title: '先服务高密度阅读团队',
          lede: '不从「所有知识工作者」开始；先服务每天必须读 10 篇以上材料的人。',
          index: '07',
          meta: 'MARKET / DEMO ESTIMATE',
          tagText: 'SYNTHETIC ESTIMATE',
          tagTone: 'red',
        }),
        h(
          'div',
          { class: 'ap-market__body' },
          h(
            'section',
            { class: 'ap-market__left' },
            h(
              'div',
              { class: 'ap-market__tabs' },
              ...ORDER.map((key) => {
                const tab = h(
                  'button',
                  {
                    class: `ap-scope ${key === current ? 'is-active' : ''}`,
                    type: 'button',
                    'aria-pressed': String(key === current),
                    onclick: () => render(key),
                  },
                  h('span', { class: 'ap-scope__no' }, `0${ORDER.indexOf(key) + 1}`),
                  h('span', null, MARKET[key].label),
                );
                tabs.set(key, tab);
                return tab;
              }),
            ),
            h('p', { class: 'ap-market__desc' }, MARKET.research.note),
            h('span', { class: 'ap-mono ap-market__scopenote' }, `TAM $${MARKET.research.tam}B / SAM $${MARKET.research.sam}B / SOM $${MARKET.research.som}B`),
            h(
              'div',
              { class: 'ap-market__focus' },
              h('div', null, h('span', { class: 'ap-kicker' }, 'SOM / 首年可服务'), somOut),
              h('div', null, h('span', { class: 'ap-kicker' }, 'TAM / 总市场'), tamOut),
              h('div', null, h('span', { class: 'ap-kicker' }, 'SOM / TAM'), ratioOut),
            ),
            h(
              'div',
              { class: 'ap-market__why' },
              h('span', { class: 'ap-kicker' }, 'WHY NOW / 三个变化'),
              h('p', null, h('strong', null, '材料变多'), '：单个项目动辄 40–200 篇。'),
              h('p', null, h('strong', null, '模型变强'), '：关系抽取第一次达到可用精度。'),
              h('p', null, h('strong', null, '团队变散'), '：异步协作需要可读的结构，而不是聊天记录。'),
            ),
          ),
          h(
            'figure',
            { class: 'ap-market__figure' },
            h(
              'div',
              { class: 'ap-market__figure-head' },
              h('span', { class: 'ap-kicker' }, 'TAM / SAM / SOM'),
              h('span', { class: 'ap-mono' }, 'USD, SYNTHETIC'),
            ),
            chartEl,
            h('figcaption', { class: 'ap-market__caption' }, 'TAM = 全球目标客群年度软件支出；SAM = 可服务细分；SOM = 首年可获取。全部为演示估算。'),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, 'TAM / SAM / SOM = DEMO ASSUMPTIONS'),
          note('以上为合成市场估算，不来自第三方报告；不得用于投资或对外宣传。'),
          h('span', { class: 'ap-mono' }, '08 / 11'),
        ),
      ),
    );

    render('research');
  },
};
