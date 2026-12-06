import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { GRAPH_EDGES, GRAPH_NODES } from '../data';
import type { GraphNode } from '../data';
import { head, note, tag } from '../ui';

const W = 900;
const H = 580;
const TYPES: Array<{ id: GraphNode['type']; label: string; tone: string }> = [
  { id: 'theory', label: '理论', tone: 'red' },
  { id: 'method', label: '方法', tone: 'sage' },
  { id: 'data', label: '数据', tone: 'gold' },
  { id: 'claim', label: '论点', tone: 'dark' },
];

export const map: SlideMeta = {
  id: 'map',
  chapter: '演示',
  title: '沿着一张图读四十篇文献',
  kind: '图谱探索',
  transition: 'blur',
  notes:
    '本页约 150 秒，是产品的核心演示。\n\n先取消「方法」筛选，让图变稀疏；再输入「记忆」，看节点如何收窄。最后点「核心论点」，展示支持与反驳同时存在。\n\n这是原型交互，不是录屏；图谱内容为演示数据。',
  factory: ({ root }) => {
    const state = { types: new Set<GraphNode['type']>(['theory', 'method', 'data', 'claim']), query: '', active: 'claim' };

    const edgeLayer = svg('svg', {
      class: 'ap-explorer__edges',
      viewBox: `0 0 ${W} ${H}`,
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    });
    const edgeEls: Array<{ el: SVGElement; from: string; to: string }> = [];
    for (const edge of GRAPH_EDGES) {
      const from = GRAPH_NODES.find((n) => n.id === edge.from);
      const to = GRAPH_NODES.find((n) => n.id === edge.to);
      if (!from || !to) continue;
      const a = { x: (from.x / 100) * W, y: (from.y / 100) * H };
      const b = { x: (to.x / 100) * W, y: (to.y / 100) * H };
      const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.14;
      const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.14;
      const el = svg('path', {
        d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
        class: `ap-edge ap-edge--${edge.kind}`,
        'data-from': edge.from,
        'data-to': edge.to,
      });
      edgeLayer.append(el);
      edgeEls.push({ el, from: edge.from, to: edge.to });
    }

    const nodeHost = h('div', { class: 'ap-explorer__nodes' });
    const nodeEls = new Map<string, HTMLButtonElement>();
    for (const node of GRAPH_NODES) {
      const button = h(
        'button',
        {
          class: `ap-xnode ap-xnode--${node.type}`,
          type: 'button',
          'data-id': node.id,
          style: { left: `${node.x}%`, top: `${node.y}%` },
          onclick: () => selectNode(node.id),
        },
        h('span', { class: 'ap-xnode__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'ap-xnode__label' }, node.label),
        h('span', { class: 'ap-xnode__source' }, node.source),
      );
      nodeEls.set(node.id, button);
      nodeHost.append(button);
    }

    const detail = h('div', { class: 'ap-explorer__detail', 'aria-live': 'polite' });
    const countOut = h('span', { class: 'ap-mono' }, '10 / 10 NODES');
    const filterRow = h('div', { class: 'ap-explorer__filters' });

    function visibleNodes(): GraphNode[] {
      return GRAPH_NODES.filter((node) => {
        const typeOk = state.types.has(node.type);
        const query = state.query.trim().toLowerCase();
        const queryOk = !query || `${node.label} ${node.detail} ${node.source}`.toLowerCase().includes(query);
        return typeOk && queryOk;
      });
    }

    function apply(): void {
      const visible = new Set(visibleNodes().map((n) => n.id));
      nodeEls.forEach((el, id) => {
        el.classList.toggle('is-hidden', !visible.has(id));
      });
      edgeEls.forEach(({ el, from, to }) => {
        el.classList.toggle('is-hidden', !(visible.has(from) && visible.has(to)));
      });
      countOut.textContent = `${String(visible.size).padStart(2, '0')} / ${GRAPH_NODES.length} NODES`;
      if (!visible.has(state.active)) {
        const next = visibleNodes()[0];
        if (next) selectNode(next.id);
        else detail.replaceChildren(h('span', { class: 'ap-kicker' }, 'NO MATCH'));
      } else {
        selectNode(state.active);
      }
      filterRow.querySelectorAll<HTMLButtonElement>('[data-type]').forEach((button) => {
        const type = button.dataset.type as GraphNode['type'];
        button.classList.toggle('is-off', !state.types.has(type));
        button.setAttribute('aria-pressed', String(state.types.has(type)));
      });
    }

    function selectNode(id: string): void {
      state.active = id;
      const node = GRAPH_NODES.find((n) => n.id === id);
      if (!node) return;
      nodeEls.forEach((el, key) => {
        el.classList.toggle('is-active', key === id);
      });
      edgeEls.forEach(({ el, from, to }) => {
        const connected = from === id || to === id;
        el.classList.toggle('is-active', connected);
        el.classList.toggle('is-dim', !connected);
      });
      const neighbors = GRAPH_EDGES.filter((e) => e.from === id || e.to === id);
      detail.replaceChildren(
        h(
          'div',
          { class: 'ap-explorer__detail-head' },
          h('span', { class: `ap-tag ap-tag--${node.type === 'theory' ? 'red' : node.type === 'method' ? 'sage' : node.type === 'data' ? 'gold' : 'dark'}` }, node.source),
          h('span', { class: 'ap-mono' }, `${neighbors.length} LINKS`),
        ),
        h('h2', { class: 'ap-explorer__detail-title' }, node.label),
        h('p', { class: 'ap-explorer__detail-body' }, node.detail),
        h(
          'div',
          { class: 'ap-explorer__meta' },
          h('div', null, h('span', { class: 'ap-kicker' }, 'TYPE'), h('strong', null, node.type.toUpperCase())),
          h('div', null, h('span', { class: 'ap-kicker' }, 'SOURCE'), h('strong', null, node.source)),
          h('div', null, h('span', { class: 'ap-kicker' }, 'LINKS'), h('strong', null, String(neighbors.length).padStart(2, '0'))),
        ),
        h(
          'blockquote',
          { class: 'ap-explorer__excerpt' },
          '“关系不是结论，是一条回到原句的路径。”',
          h('span', null, `${node.source} / 可回到原句`),
        ),
        h(
          'div',
          { class: 'ap-explorer__relations' },
          ...neighbors.map((edge) => {
            const otherId = edge.from === id ? edge.to : edge.from;
            const other = GRAPH_NODES.find((n) => n.id === otherId);
            return h(
              'button',
              {
                class: `ap-relation ap-relation--${edge.kind}`,
                type: 'button',
                onclick: () => {
                  const targetVisible = visibleNodes().some((n) => n.id === otherId);
                  if (!targetVisible) {
                    state.query = '';
                    state.types = new Set<GraphNode['type']>(['theory', 'method', 'data', 'claim']);
                    search.value = '';
                  }
                  apply();
                  selectNode(otherId);
                },
              },
              h('span', { class: 'ap-relation__kind' }, edge.kind === 'supports' ? '支持' : edge.kind === 'contradicts' ? '反驳' : '延伸'),
              h('span', null, other?.label ?? otherId),
              h('span', { class: 'ap-relation__arrow' }, '→'),
            );
          }),
        ),
      );
    }

    for (const type of TYPES) {
      const button = h(
        'button',
        {
          class: 'ap-filter',
          type: 'button',
          'data-type': type.id,
          'aria-pressed': 'true',
          onclick: () => {
            if (state.types.has(type.id)) state.types.delete(type.id);
            else state.types.add(type.id);
            apply();
          },
        },
        h('i', { class: `ap-filter__dot ap-filter__dot--${type.tone}`, 'aria-hidden': 'true' }),
        type.label,
      );
      filterRow.append(button);
    }

    const search = h('input', {
      class: 'ap-explorer__search',
      type: 'search',
      placeholder: '搜索节点 / 批注…',
      'aria-label': '搜索图谱节点',
      oninput: (event: Event) => {
        state.query = (event.target as HTMLInputElement).value;
        apply();
      },
    });

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-map' },
        head({
          kicker: '05 / THE MAP',
          title: '沿着一张图读四十篇文献',
          lede: '筛选不是缩小范围，而是改变你看到的论证结构。',
          index: '05',
          meta: 'GRAPH EXPLORER / 10 NODES',
          tagText: 'LIVE FILTER',
          tagTone: 'gold',
        }),
        h(
          'div',
          { class: 'ap-explorer__toolbar' },
          filterRow,
          h('div', { class: 'ap-explorer__searchwrap' }, search, h('span', { class: 'ap-explorer__searchkey' }, '/')),
          countOut,
        ),
        h(
          'div',
          { class: 'ap-explorer__body' },
          h(
            'div',
            { class: 'ap-explorer__canvas' },
            h('div', { class: 'ap-explorer__grid', 'aria-hidden': 'true' }),
            edgeLayer,
            nodeHost,
            h('span', { class: 'ap-explorer__hint' }, 'CLICK A NODE / 点击节点 · 拖拽背景无效（演示）'),
          ),
          detail,
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, '40 PAPERS / 126 EDGES / DEMO SUBSET'),
          note('图谱为演示子集；节点标签与关系为合成内容，不代表真实文献结论。'),
          h('span', { class: 'ap-mono' }, '06 / 11'),
        ),
      ),
    );

    apply();
  },
};
