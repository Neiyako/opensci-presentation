import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { dataNote } from '../ui';

const FINDINGS = [
  {
    num: '01',
    metric: '10–15 cm',
    title: '盐跃层控制停留时间',
    body: '密度界面抑制垂向交换，峰值停留在盐跃层下方；三个潮汐相位都出现同一量级的深度区间。',
  },
  {
    num: '02',
    metric: '1.6–2.8×',
    title: '絮凝改变沉降通量',
    body: '有效粒径增大使沉降速度按 d² 非线性上升；相同的质量浓度，可能对应完全不同的通量。',
  },
  {
    num: '03',
    metric: '6–10 h',
    title: '退潮窗口决定表层富集',
    body: '退潮后数小时内，潮滩表层再悬浮最强；如果采样时刻不同，丰度比较可能失真。',
  },
];

export const conclusions: SlideMeta = {
  id: 'conclusions',
  chapter: '结论',
  title: '三条可检验的结论',
  kind: '结论',
  transition: 'spatial',
  notes:
    '本页约 80 秒。三条结论都必须是“可检验”的，不要说成已经证实的现场规律。\n\n第一条关于深度，第二条关于通量，第三条关于时间窗口。合起来是一句话：微塑料的分布是过程的结果，不是一张静态地图。\n\n最后一句留给观众：把微塑料当作沉积动力学问题，而不是一张分布图。停顿两秒再翻页。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'sci-findings' },
        h('div', { class: 'sci-findings__badge' }, '3 CLAIMS', h('br'), 'DEMO ONLY'),
        h(
          'header',
          { class: 'sci-findings__head' },
          h(
            'div',
            null,
            h('div', { class: 'kicker' }, '10 / CONCLUSIONS'),
            h('h2', { class: 'h1' }, '三条可检验的结论'),
          ),
          h(
            'p',
            { class: 'small sci-findings__note' },
            '限定于本演示模型与合成数据；正式研究需用真实观测替换。',
          ),
        ),
        h(
          'ol',
          { class: 'sci-findings__list' },
          ...FINDINGS.map((finding) =>
            h(
              'li',
              { class: 'sci-finding' },
              h('span', { class: 'sci-finding__num' }, finding.num),
              h(
                'div',
                { class: 'sci-finding__body' },
                h('h3', { class: 'sci-finding__title' }, finding.title),
                h('p', { class: 'small' }, finding.body),
              ),
              h('span', { class: 'sci-finding__metric' }, finding.metric),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'sci-findings__close' },
          h('div', { class: 'rule rule--accent' }),
          h(
            'p',
            { class: 'sci-findings__statement' },
            '把微塑料当作沉积动力学问题，',
            h('br'),
            '而不是一张分布图。',
          ),
          dataNote(),
        ),
      ),
    );
  },
};
