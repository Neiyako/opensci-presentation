import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { dataNote } from '../ui';

const LIMITS = [
  {
    num: '01',
    title: '稳态假设',
    body: '忽略潮周期内的瞬变过程，用三个相位剖面近似连续变化。',
  },
  {
    num: '02',
    title: '絮凝参数',
    body: '未测原位絮体粒径，以 1.6–2.8× 的有效粒径区间参数化。',
  },
  {
    num: '03',
    title: '聚合物密度',
    body: '使用标称密度，未考虑老化、生物膜与添加剂导致的密度漂移。',
  },
  {
    num: '04',
    title: '采样尺度',
    body: '4 个站点、单季节采样，不能代表年际变化或其他河口。',
  },
];

const ASSUMPTIONS: Array<[string, string, string]> = [
  ['稳态输运', '三个相位剖面', '可能低估短时脉冲'],
  ['絮凝粒径', '固定 ×2.5（情景）', '沉降通量区间偏窄'],
  ['球形颗粒', 'Stokes 阻力', '高估不规则颗粒速度'],
  ['无生物膜', '密度 1180 kg m⁻³', '低估老化颗粒沉降'],
];

export const limits: SlideMeta = {
  id: 'limits',
  chapter: '机制与模型',
  title: '边界、假设与不确定性',
  kind: '局限',
  transition: 'blur',
  notes:
    '本页约 90 秒，是建立可信度的一页。不要用“局限”当免责声明，而要说明每条假设如何影响结论。\n\n先读左侧的“能/不能”：模型能比较过程量级、识别主控参数、提出可检验假设；不能预测具体站点风险，也不能替代季节采样。\n\n右侧四条局限对应后面的表格。如果评委追问，优先解释絮凝参数与采样尺度，这两条最容易改变结论。',
  factory: ({ root }) => {
    root.append(
      h(
        'div',
        { class: 'sci-limits' },
        h(
          'section',
          { class: 'sci-limits__quote' },
          h('div', { class: 'kicker' }, '09 / LIMITS'),
          h(
            'blockquote',
            { class: 'quote sci-limits__quote-text' },
            '模型能解释机制，',
            h('br'),
            '但',
            h('em', null, '不能'),
            '替代现场监测。',
          ),
          h(
            'div',
            { class: 'sci-limits__lists' },
            h(
              'div',
              { class: 'sci-can' },
              h('span', { class: 'technical-label' }, 'CAN / 能'),
              h(
                'ul',
                null,
                h('li', null, '比较过程量级，识别主控参数'),
                h('li', null, '提出可被下一次采样检验的假设'),
                h('li', null, '解释“为什么峰值会移动”'),
              ),
            ),
            h(
              'div',
              { class: 'sci-cannot' },
              h('span', { class: 'technical-label' }, 'CANNOT / 不能'),
              h(
                'ul',
                null,
                h('li', null, '预测具体站点的合规风险'),
                h('li', null, '替代季节或年际采样'),
                h('li', null, '外推到其他河口或海域'),
              ),
            ),
          ),
          dataNote('本演示不提供现场结论；所有数值为合成演示数据。'),
        ),
        h(
          'ol',
          { class: 'sci-limit-list' },
          ...LIMITS.map((limit) =>
            h(
              'li',
              { class: 'sci-limit' },
              h('span', { class: 'sci-limit__num' }, limit.num),
              h(
                'div',
                null,
                h('h3', { class: 'sci-limit__title' }, limit.title),
                h('p', { class: 'small' }, limit.body),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sci-next' },
          h('span', { class: 'technical-label' }, 'NEXT / 如何降低不确定性'),
          h(
            'div',
            { class: 'sci-next__grid' },
            ...[
              ['原位絮体观测', '用现场粒径仪替代固定放大系数。'],
              ['季节重复采样', '覆盖洪枯季与大小潮，检验相位结论。'],
              ['波浪—再悬浮耦合', '把床面剪切纳入瞬态模型。'],
            ].map(([title, body]) =>
              h(
                'div',
                { class: 'sci-next__item' },
                h('strong', null, title),
                h('p', { class: 'small' }, body),
              ),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sci-assumptions' },
          h('div', { class: 'technical-label' }, 'ASSUMPTION REGISTER / 假设登记'),
          h(
            'table',
            { class: 'table' },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                h('th', null, '假设'),
                h('th', null, '当前处理'),
                h('th', null, '可能影响'),
              ),
            ),
            h(
              'tbody',
              null,
              ...ASSUMPTIONS.map(([assumption, treatment, impact]) =>
                h(
                  'tr',
                  null,
                  h('td', null, assumption),
                  h('td', null, treatment),
                  h('td', null, impact),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  },
};
