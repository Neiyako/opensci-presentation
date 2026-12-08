import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawFrequencyResponse, makeCanvas } from '../figures';
import { ENGRAVING } from '../palette';
import { pageFoot, pageHead, note } from '../ui';

export const zeros: SlideMeta = {
  id: 'zeros',
  chapter: '复平面',
  title: '零点塑形，极点定性',
  kind: '图版',
  transition: 'push-left',
  notes:
    '约 80 秒。这页没有交互，是一张对照图版：左边极点靠近虚轴，幅频响应出现谐振峰；右边零点落在虚轴上，形成陷波。\n\n让学生建立设计直觉：滤波器的形状不是调出来的，是在复平面上摆出来的。极点决定哪里有能量，零点决定哪里被抹掉。\n\n两图都是示意性的二阶/陷波模型，坐标已归一化，不要读具体工程数值。',
  factory: ({ root }) => {
    root.dataset.style = 'scientific-engraving';
    const res = makeCanvas(540, 300);
    const notch = makeCanvas(540, 300);
    drawFrequencyResponse(res, 'resonance', ENGRAVING);
    drawFrequencyResponse(notch, 'notch', ENGRAVING);

    root.append(
      h(
        'div',
        { class: 'sg-page sg-zeros' },
        pageHead('07', 'POLES & ZEROS / 零极点'),
        h(
          'div',
          { class: 'sg-zeros__head' },
          h('h2', { class: 'sg-title' }, '零点', h('em', null, '塑形'), '，极点', h('em', null, '定性')),
          mathBlock('H(j\\omega)=H(s)\\big|_{s=j\\omega}', false),
        ),
        h(
          'div',
          { class: 'sg-zeros__grid' },
          h(
            'section',
            { class: 'sg-zero-card', 'data-reveal': 'up' },
            h('span', { class: 'sg-zero-card__tag' }, '极点靠近虚轴'),
            res,
            h('h3', null, '谐振峰'),
            h('p', null, '极点越靠近虚轴，对应频率附近的增益越高，峰越尖。'),
          ),
          h(
            'section',
            { class: 'sg-zero-card', 'data-reveal': 'up', 'data-delay': '120' },
            h('span', { class: 'sg-zero-card__tag' }, '零点落在虚轴'),
            notch,
            h('h3', null, '陷波'),
            h('p', null, '零点正对某个频率时，该频率被完全抹掉，形成一条深谷。'),
          ),
        ),
        note('设计滤波器，本质上是在复平面上摆放极点与零点：极点给能量，零点做减法。'),
        pageFoot('同一个世界，六种写法 / 信号与系统', '07 — POLES & ZEROS'),
      ),
    );
  },
};
