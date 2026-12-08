import { h, mathBlock, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';

const flow = (left: string, box: string, right: string) =>
  svg(
    'svg',
    { class: 'sx-sys__diagram', viewBox: '0 0 260 72', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.4' },
    svg('text', { x: 0, y: 41, 'font-size': '11', stroke: 'none', fill: 'currentColor' }, left),
    svg('path', { d: 'M34 36 H74' }),
    svg('path', { d: 'M68 32 L74 36 L68 40', fill: 'currentColor', stroke: 'none' }),
    svg('rect', { x: 74, y: 16, width: 96, height: 40, rx: 4 }),
    svg('text', { x: 122, y: 41, 'font-size': '13', 'text-anchor': 'middle', stroke: 'none', fill: 'currentColor' }, box),
    svg('path', { d: 'M170 36 H214' }),
    svg('path', { d: 'M208 32 L214 36 L208 40', fill: 'currentColor', stroke: 'none' }),
    svg('text', { x: 218, y: 41, 'font-size': '11', stroke: 'none', fill: 'currentColor' }, right),
  );

export const sxSystems: SlideMeta = {
  id: 'systems',
  chapter: '系统',
  title: '系统 · 四条性质',
  kind: '总结',
  transition: 'fade',
  notes:
    '约 90 秒。四个色块对应四条性质：线性、时不变、因果、稳定。不要逐条念定义，指着一句话和一个公式即可。\n\n线性 = 叠加；时不变 = 晚到多久就晚出多久；因果 = 不看未来；稳定 = 有界进、有界出。这四条合起来，才让一个系统可以被「卷积」描述。\n\n版面故意不对称：黄色块最大、拱形顶；红色与蓝色块各自切角；纸色块横跨两列。四块不是四张一样的卡。',
  factory: ({ root }) => {
    root.dataset.style = 'sx';
    root.append(
      h(
        'div',
        { class: 'sx-page sx-sys' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / 06'),
          h('span', null, 'SYSTEMS · 性质'),
        ),
        h('h2', { class: 'sx-sys__title' }, '系统'),
        h('p', { class: 'sx-sys__meta' }, 'FOUR PROPERTIES · 线性 / 时不变 / 因果 / 稳定'),
        h(
          'div',
          { class: 'sx-sys__grid' },
          h(
            'div',
            { class: 'sx-sys__block' },
            h('span', { class: 'sx-card__label' }, '01 / LINEAR'),
            h('h3', null, '线性'),
            h('p', null, '两个输入一起进来，等于分别进来、再把输出相加。'),
            h('div', { class: 'sx-sys__math' }, mathBlock('T\\{ax_1+bx_2\\}=aT\\{x_1\\}+bT\\{x_2\\}', false)),
            h('p', { class: 'sx-sys__aside' }, '没有这一条，卷积和傅里叶都无从谈起。'),
          ),
          h(
            'div',
            { class: 'sx-sys__block' },
            h('span', { class: 'sx-card__label' }, '02 / TIME-INVARIANT'),
            h('h3', null, '时不变'),
            h('p', null, '输入晚到多久，输出就晚到多久；系统的性格不随时间改变。'),
            flow('x(t−τ)', 'H', 'y(t−τ)'),
            h('div', { class: 'sx-sys__plate mat--wpa', 'aria-hidden': 'true' }),
          ),
          h(
            'div',
            { class: 'sx-sys__block' },
            h('span', { class: 'sx-card__label' }, '03 / CAUSAL'),
            h('h3', null, '因果'),
            h('p', null, 't 时刻的输出只依赖 t 及更早的输入，不偷看未来。'),
            h('div', { class: 'sx-sys__math' }, mathBlock('y(t)\\ \\perp\\ x(t^{\\prime}),\\ t^{\\prime}>t', false)),
          ),
          h(
            'div',
            { class: 'sx-sys__block' },
            h('span', { class: 'sx-card__label' }, '04 / STABLE'),
            h('h3', null, '稳定'),
            h('p', null, '有界输入必有有界输出：BIBO。'),
            h('div', { class: 'sx-sys__math' }, mathBlock('|x|\\le M\\ \\Rightarrow\\ |y|\\le N', false)),
          ),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--constructivist',
            style: { left: '420px', top: '0px', width: '230px', height: '135px', transform: 'rotate(-1.4deg)' },
          },
          h('span', { class: 'sx-plate__no' }, 'PLATE 07'),
          h('span', { class: 'sx-plate__caption' }, 'CONSTRUCTIVIST AGITPROP', h('br'), 'PUBLIC DOMAIN · 装饰'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--bauhaus',
            style: {
              left: '668px',
              top: '6px',
              width: '118px',
              height: '128px',
              transform: 'rotate(4deg)',
              backgroundPosition: '60% 40%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '07b'),
        ),
      ),
    );
  },
};
