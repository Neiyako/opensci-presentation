import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { MODES } from '../data';
import { head, note, tag } from '../ui';

function readPane(): HTMLElement {
  return h(
    'div',
    { class: 'ap-preview ap-preview--read' },
    h(
      'div',
      { class: 'ap-preview__rail' },
      ...['Attention…', 'Working memory…', 'Spatial memory…', 'Eye tracking…'].map((title, index) =>
        h(
          'span',
          { class: index === 0 ? 'is-active' : '' },
          h('i', null),
          title,
        ),
      ),
    ),
    h(
      'article',
      { class: 'ap-preview__doc' },
      h('span', { class: 'ap-preview__doc-meta' }, 'PAPER 12 / 18 PAGES'),
      h('h3', null, 'Spatial layout as a retrieval cue'),
      h('p', null, 'Readers reconstruct not only what they read, but where they read it.'),
      h(
        'p',
        null,
        'Across three experiments, spatial consistency improved delayed recall… ',
        h('mark', null, 'attention'),
        ' acted as a moderator.',
      ),
      h('div', { class: 'ap-preview__fake-line' }),
      h('div', { class: 'ap-preview__fake-line ap-preview__fake-line--short' }),
      h('div', { class: 'ap-preview__fake-line' }),
      h('div', { class: 'ap-preview__fake-line ap-preview__fake-line--mid' }),
      h('div', { class: 'ap-preview__fake-line ap-preview__fake-line--short' }),
      h(
        'div',
        { class: 'ap-preview__annotation' },
        h('span', { class: 'ap-mono' }, 'ANNOTATION / 07'),
        h('p', null, '“位置是检索线索，不是装饰。”'),
      ),
      h(
        'div',
        { class: 'ap-preview__figure' },
        h('span', { class: 'ap-mono' }, 'FIGURE 2 / DELAYED RECALL'),
        h(
          'div',
          { class: 'ap-preview__bars' },
          h('i', { style: { height: '38%' } }),
          h('i', { style: { height: '56%' } }),
          h('i', { style: { height: '74%' } }),
          h('i', { style: { height: '68%' } }),
          h('i', { style: { height: '86%' } }),
        ),
      ),
    ),
    h(
      'aside',
      { class: 'ap-preview__evidence' },
      h('span', { class: 'ap-kicker' }, 'LINKED / 3'),
      h('strong', null, '空间记忆'),
      h('p', null, '与「核心论点」支持关系；与「熟悉度」存在竞争解释。'),
      h('span', { class: 'ap-preview__quote' }, '“位置是检索线索，不是装饰。”'),
      h('div', { class: 'ap-preview__chiprow' }, tag('NOTE 07', 'sage'), tag('2 BACKLINKS', 'gold')),
    ),
  );
}

function mapPane(): HTMLElement {
  const lines: Array<[string, string, string, string, string?]> = [
    ['18', '26', '48', '42'],
    ['10', '50', '48', '42'],
    ['88', '28', '48', '42'],
    ['78', '60', '48', '42'],
    ['30', '72', '48', '42'],
    ['62', '18', '48', '42', 'is-conflict'],
    ['78', '60', '30', '72'],
    ['78', '60', '84', '80'],
  ];
  return h(
    'div',
    { class: 'ap-preview ap-preview--map' },
    h(
      'div',
      { class: 'ap-preview__mapcanvas' },
      svg(
        'svg',
        { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' },
        ...lines.map(([x1, y1, x2, y2, extra]) =>
          svg('line', { x1, y1, x2, y2, class: `ap-mini-edge ${extra ?? ''}` }),
        ),
      ),
      ...([
        ['18', '26', '理论', 'red'],
        ['48', '42', '论点', 'ink'],
        ['78', '60', '方法', 'sage'],
        ['30', '72', '数据', 'gold'],
        ['62', '18', '反例', 'red'],
        ['10', '50', '记忆', 'red'],
        ['88', '28', '空间', 'red'],
        ['84', '80', '样本', 'gold'],
      ] as const).map(([x, y, label, tone]) =>
        h(
          'span',
          { class: `ap-mini-node ap-mini-node--${tone}`, style: { left: `${x}%`, top: `${y}%` } },
          label,
        ),
      ),
    ),
    h(
      'aside',
      { class: 'ap-preview__mapdetail' },
      h('span', { class: 'ap-kicker' }, 'SELECTED / CLAIM'),
      h('strong', null, '核心论点'),
      h('p', null, '空间化关系视图降低跨文献综合的认知成本。'),
      h(
        'div',
        { class: 'ap-preview__maplinks' },
        h('span', { class: 'ap-mono' }, 'LINKS / 2'),
        h('p', null, '→ 支持 · 注意力机制'),
        h('p', null, '→ 反驳 · 反例：熟悉度'),
        h('p', null, '→ 延伸 · 空间记忆'),
      ),
      h('div', { class: 'ap-preview__barlist' },
        h('div', null, h('span', null, 'SUPPORT'), h('i', { style: { width: '82%' } })),
        h('div', null, h('span', null, 'CONFLICT'), h('i', { style: { width: '18%' } })),
      ),
    ),
  );
}

function composePane(): HTMLElement {
  return h(
    'div',
    { class: 'ap-preview ap-preview--compose' },
    h(
      'div',
      { class: 'ap-preview__outline' },
      h('span', { class: 'ap-kicker' }, 'OUTLINE / 1 OF 3'),
      ...['阅读不是线性工程', '空间布局作为线索', '竞争解释：熟悉度', '对产品的含义'].map((line, index) =>
        h(
          'div',
          { class: index === 1 ? 'is-active' : '' },
          h('span', { class: 'ap-mono' }, `0${index + 1}`),
          h('strong', null, line),
        ),
      ),
    ),
    h(
      'article',
      { class: 'ap-preview__draft' },
      h('span', { class: 'ap-preview__doc-meta' }, 'DRAFT / AUTO-CITED'),
      h('h3', null, '空间布局作为线索'),
      h(
        'p',
        null,
        '位置不只是排版，它是检索线索。三项实验显示，空间一致性提高了延迟回忆。',
        h('sup', null, '[12]'),
      ),
      h(
        'p',
        null,
        '但领域熟悉度可能解释部分收益，需要在分层样本中控制。',
        h('sup', { class: 'is-conflict' }, '[11]'),
      ),
      h(
        'p',
        null,
        '因此，产品不应该只展示「支持」，而要把反例放在同一视野里。',
      ),
      h(
        'div',
        { class: 'ap-preview__callout' },
        h('span', { class: 'ap-mono' }, 'NOTE 11 / COUNTER'),
        h('p', null, '把反例放在正文里，而不是藏在脚注。'),
      ),
      h(
        'div',
        { class: 'ap-preview__cites' },
        h('span', null, '[12] Spatial layout… / p.4'),
        h('span', { class: 'is-conflict' }, '[11] Familiarity confound… / note'),
      ),
    ),
  );
}

export const product: SlideMeta = {
  id: 'product',
  chapter: '产品',
  title: '一个会记住上下文的工作台',
  kind: '产品界面',
  transition: 'fade',
  notes:
    '本页约 110 秒。三种模式不是三个页面，而是同一个对象的三个视角：读、看关系、写成论证。\n\n点 READ / MAP / COMPOSE，让界面真的切换。重点讲：引用不是复制来的，是关系带过来的。\n\n界面为演示原型；不是实际产品截图。',
  factory: ({ root }) => {
    const panes = {
      read: readPane(),
      map: mapPane(),
      compose: composePane(),
    };
    const tabs = new Map<string, HTMLButtonElement>();
    const title = h('h2', { class: 'ap-product__title' }, MODES[0].title);
    const body = h('p', { class: 'ap-product__body' }, MODES[0].body);
    const meta = h('span', { class: 'ap-mono' }, MODES[0].meta);

    function select(id: string): void {
      const mode = MODES.find((m) => m.id === id);
      if (!mode) return;
      tabs.forEach((tab, key) => {
        tab.classList.toggle('is-active', key === id);
        tab.setAttribute('aria-pressed', String(key === id));
      });
      title.textContent = mode.title;
      body.textContent = mode.body;
      meta.textContent = mode.meta;
      Object.entries(panes).forEach(([key, pane]) => {
        pane.classList.toggle('is-visible', key === id);
      });
    }

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-product' },
        head({
          kicker: '03 / THE PRODUCT',
          title: '一个会记住上下文的工作台',
          lede: '读、看关系、写成论证——不是三个工具，是同一张桌子的三个视角。',
          index: '03',
          meta: 'PRODUCT TOUR / PROTOTYPE',
          tagText: 'PROTOTYPE',
          tagTone: 'sage',
        }),
        h(
          'div',
          { class: 'ap-product__body' },
          h(
            'section',
            { class: 'ap-product__copy' },
            h(
              'div',
              { class: 'ap-product__tabs', role: 'tablist' },
              ...MODES.map((mode) => {
                const tab = h(
                  'button',
                  {
                    class: `ap-mode ${mode.id === 'read' ? 'is-active' : ''}`,
                    type: 'button',
                    role: 'tab',
                    'aria-pressed': String(mode.id === 'read'),
                    onclick: () => select(mode.id),
                  },
                  h('span', { class: 'ap-mode__no' }, `0${MODES.indexOf(mode) + 1}`),
                  h('span', { class: 'ap-mode__name' }, mode.name),
                );
                tabs.set(mode.id, tab);
                return tab;
              }),
            ),
            title,
            body,
            h('div', { class: 'ap-product__metarow' }, meta, tag('LIVE TOGGLE', 'gold')),
            h(
              'div',
              { class: 'ap-product__shared' },
              h('span', { class: 'ap-kicker' }, 'SHARED / 三个视角共用'),
              h('div', null, h('strong', null, '来源'), h('span', null, '同一份材料与时间戳')),
              h('div', null, h('strong', null, '关系'), h('span', null, '同一组支持 / 反驳 / 延伸')),
              h('div', null, h('strong', null, '引用'), h('span', null, '同一套可回溯引用链')),
            ),
            h(
              'div',
              { class: 'ap-product__quote' },
              '“引用不是复制，是关系带过来的。”',
            ),
          ),
          h(
            'figure',
            { class: 'ap-product__frame' },
            h(
              'div',
              { class: 'ap-window__bar' },
              h('span', { class: 'ap-window__dot' }),
              h('span', { class: 'ap-mono' }, 'APERTURE / PROJECT: SPATIAL MEMORY'),
              h('span', { class: 'ap-window__status' }, 'SYNCED'),
            ),
            h('div', { class: 'ap-window__stage' }, panes.read, panes.map, panes.compose),
            h('figcaption', { class: 'ap-window__caption' }, '交互原型示意；不是实际产品截图。'),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, 'ONE OBJECT / THREE VIEWS'),
          note('界面、数据与项目名均为演示原型；点击标签可切换三种视图。'),
          h('span', { class: 'ap-mono' }, '04 / 11'),
        ),
      ),
    );
    panes.read.classList.add('is-visible');
  },
};
