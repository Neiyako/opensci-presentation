import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { waterColumnFigure } from '../figures';
import { caption, dataNote, stat } from '../ui';

export const problem: SlideMeta = {
  id: 'problem',
  chapter: '问题与系统',
  title: '真正的问题是：它停在哪里',
  kind: '问题',
  transition: 'fade',
  notes:
    '本页约 80 秒。先从“表层浓度不是污染量”这个判断切入，再解释垂向分布为什么决定停留时间与生态暴露。\n\n三个数字只作为量级提示：982 particles/kg 是演示数据中的潮滩表层值；10–15 cm 是模型的峰值深度；1.6–2.8× 是絮凝情景的有效粒径范围。不要把这三个数字连成因果结论。\n\n右侧剖面图只讲一件事：盐跃层是一道“减速带”。讲完这句，翻到系统页。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'sci-problem' },
        h(
          'div',
          { class: 'sci-problem__text' },
          h('div', { class: 'kicker' }, '02 / THE PROBLEM'),
          h(
            'h2',
            { class: 'h1 sci-problem__title' },
            '塑料进入水体之后，',
            h('br'),
            '真正的问题是：',
            h('br'),
            '它',
            h('em', null, '停在哪里'),
            '？',
          ),
          h(
            'div',
            { class: 'sci-problem__copy' },
            h(
              'p',
              { class: 'body' },
              '河口是陆源微塑料进入海洋的瓶颈。颗粒在淡水与海水的交界处经历絮凝、沉降和再悬浮，形成高度不均匀的垂向分布。',
            ),
            h(
              'p',
              { class: 'body' },
              '如果只报告表层浓度，就会把“停留”误读成“污染量”。本研究把问题改写为沉积动力学问题：颗粒在多长时间内、停留在哪一层？',
            ),
          ),
          h(
            'div',
            { class: 'stat-row sci-problem__stats' },
            stat('982', '潮滩表层丰度 / particles kg⁻¹', '合成演示值，误差 ±121'),
            stat('10–15', '垂向峰值深度 / cm', '随潮汐相位移动'),
            stat('1.6–2.8×', '絮凝有效粒径范围', '参数化区间，非实测'),
          ),
          dataNote('本页数值为合成演示数据；结论限定于本演示模型，不能外推为现场污染评估。'),
        ),
        h(
          'aside',
          { class: 'sci-problem__figure' },
          h('div', { class: 'tape', 'aria-hidden': 'true' }),
          h('div', { class: 'technical-label' }, 'FIG. 1 / 垂向输运概念模型'),
          h('div', { class: 'sci-problem__water' }, waterColumnFigure({ width: 320, height: 442 })),
          caption(
            'CONCEPT',
            '细颗粒在盐跃层附近停留时间增加；絮凝改变有效粒径，进而改变沉降通量。',
          ),
        ),
      ),
    );
  },
};
