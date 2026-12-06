import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { COMPETITORS } from '../data';
import { head, note, stamp } from '../ui';

export const competition: SlideMeta = {
  id: 'competition',
  chapter: '竞争',
  title: '不是更好的笔记，是另一种单位',
  kind: '定位矩阵',
  transition: 'mask',
  notes:
    '本页约 80 秒。矩阵不是「我们最强」的口号；它说明的是取舍。\n\n左下：文献管理强、综合弱；右上：协作强、关系弱；Aperture 选右上偏关系。\n\n点任意圆点看定位说明。竞品位置为主观示意，不是评测排名。',
  factory: ({ root }) => {
    const detail = h('p', { class: 'ap-matrix__detail' }, '关系优先的综合工作台：为「从多篇材料长出一页论证」设计。');
    const nameOut = h('strong', { class: 'ap-matrix__name' }, 'Aperture');
    const nodes = new Map<string, SVGElement>();

    function select(name: string, noteText: string): void {
      nameOut.textContent = name;
      detail.textContent = noteText;
      nodes.forEach((el, key) => {
        el.classList.toggle('is-active', key === name);
      });
    }

    const plot = svg('svg', {
      class: 'ap-matrix__svg',
      viewBox: '0 0 720 520',
      role: 'img',
      'aria-label': 'Aperture 与四类工具的定位矩阵：横轴为文献语义深度，纵轴为协作综合能力',
    });

    plot.append(
      svg('rect', { x: 375, y: 30, width: 305, height: 230, class: 'ap-matrix__zone ap-matrix__zone--focus' }),
      svg('rect', { x: 70, y: 30, width: 305, height: 230, class: 'ap-matrix__zone' }),
      svg('rect', { x: 375, y: 260, width: 305, height: 210, class: 'ap-matrix__zone' }),
      svg('rect', { x: 70, y: 260, width: 305, height: 210, class: 'ap-matrix__zone ap-matrix__zone--quiet' }),
      svg('line', { x1: 70, y1: 260, x2: 680, y2: 260, class: 'ap-matrix__axis' }),
      svg('line', { x1: 375, y1: 30, x2: 375, y2: 470, class: 'ap-matrix__axis' }),
      svg('text', { x: 68, y: 26, class: 'ap-matrix__axislabel' }, '协作综合 ↑'),
      svg('text', { x: 604, y: 496, class: 'ap-matrix__axislabel' }, '文献语义 →'),
      svg('text', { x: 78, y: 470, class: 'ap-matrix__quad' }, '白板 / 自由'),
      svg('text', { x: 470, y: 56, class: 'ap-matrix__quad' }, '关系 / 综合'),
      svg('text', { x: 78, y: 56, class: 'ap-matrix__quad' }, '文档 / 通用'),
      svg('text', { x: 470, y: 470, class: 'ap-matrix__quad' }, '引用 / 管理'),
    );

    for (const item of COMPETITORS) {
      const cx = 70 + (item.x / 100) * 600;
      const cy = 470 - (item.y / 100) * 430;
      const g = svg('g', {
        class: `ap-matrix__node ${item.us ? 'is-us' : ''} is-active`,
        'data-name': item.name,
        tabindex: '0',
        role: 'button',
        'aria-label': `${item.name}：${item.note}`,
      });
      g.append(
        item.us
          ? svg('circle', { cx, cy, r: 34, class: 'ap-matrix__ring' })
          : svg('circle', { cx, cy, r: 0, fill: 'none' }),
        svg('circle', { cx, cy, r: item.us ? 18 : 11, class: 'ap-matrix__dot' }),
        svg('text', { x: cx + (item.us ? 28 : 17), y: cy + 4, class: 'ap-matrix__name' }, item.name),
      );
      g.addEventListener('click', () => select(item.name, item.note));
      g.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select(item.name, item.note);
        }
      });
      nodes.set(item.name, g);
      plot.append(g);
    }

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-competition' },
        head({
          kicker: '09 / POSITIONING',
          title: '不是更好的笔记，是另一种单位',
          lede: '别人以页面为单位，我们以关系为单位；这决定了产品该做什么、不做什么。',
          index: '09',
          meta: 'COMPETITIVE MAP / QUALITATIVE',
          tagText: 'SUBJECTIVE MAP',
          tagTone: 'red',
        }),
        h(
          'div',
          { class: 'ap-competition__body' },
          h(
            'figure',
            { class: 'ap-matrix' },
            h(
              'div',
              { class: 'ap-matrix__head' },
              h('span', { class: 'ap-kicker' }, 'POSITIONING / 定位'),
              h('span', { class: 'ap-mono' }, 'CLICK A DOT'),
            ),
            plot,
            h('figcaption', { class: 'ap-matrix__caption' }, '竞品位置为主观示意，不是功能评测或排名。'),
          ),
          h(
            'section',
            { class: 'ap-competition__side' },
            h('span', { class: 'ap-kicker' }, 'OUR BET / 我们的取舍'),
            h(
              'p',
              { class: 'ap-competition__statement' },
              '不跟文档工具比',
              h('em', null, '编辑'),
              '，',
              h('br'),
              '不跟文献工具比',
              h('em', null, '收藏'),
              '。',
              h('br'),
              '只比一件事：',
              h('em', null, '从材料到论证'),
              '。',
            ),
            h(
              'div',
              { class: 'ap-matrix__readout' },
              h('span', { class: 'ap-kicker' }, 'SELECTED'),
              nameOut,
              detail,
            ),
            h(
              'div',
              { class: 'ap-competition__rows' },
              h('div', null, h('span', { class: 'ap-mono' }, 'NOT BUILDING'), h('p', null, '通用文档编辑器、白板、文献下载器。')),
              h('div', null, h('span', { class: 'ap-mono' }, 'DEFENSIBLE'), h('p', null, '关系模型 + 引用链 + 团队审计；越用越难搬走。')),
              h('div', null, h('span', { class: 'ap-mono' }, 'RISK'), h('p', null, '大模型把关系抽取商品化；壁垒必须落在工作流与治理。')),
            ),
            h('div', { class: 'ap-competition__stamprow' }, stamp('QUALITATIVE / NOT A RANKING', 'red')),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, 'PAGES → RELATIONSHIPS'),
          note('竞品定位与判断为主观产品分析；不构成对任何公司的评测或事实主张。'),
          h('span', { class: 'ap-mono' }, '10 / 11'),
        ),
      ),
    );

    select('Aperture', '关系优先的综合工作台：为「从多篇材料长出一页论证」设计。');
  },
};
