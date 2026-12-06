import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { GRAPH_EDGES, GRAPH_NODES } from '../data';
import type { GraphNode } from '../data';
import { head, note, tag } from '../ui';

const TYPE_TONE: Record<GraphNode['type'], string> = {
  theory: 'red',
  method: 'sage',
  data: 'gold',
  claim: 'dark',
};

const TYPE_LABEL: Record<GraphNode['type'], string> = {
  theory: '理论',
  method: '方法',
  data: '数据',
  claim: '论点',
};

export const insight: SlideMeta = {
  id: 'insight',
  chapter: '洞察',
  title: '知识的基本单位不是文档，是关系',
  kind: '交互图谱',
  transition: 'spatial',
  notes:
    '本页约 100 秒。先给判断：知识的基本单位不是文档，是关系。\n\n点击任意节点：它会把相关的边点亮，并在下方给出这条关系的含义。先点「核心论点」，再点「反例：熟悉度」，说明我们不是只展示支持关系。\n\n图谱中的文献、样本与批注均为演示数据；不要把它当成真实研究结果。',
  factory: ({ root }) => {
    const W = 640;
    const H = 540;
    const pos = (node: GraphNode) => ({ x: (node.x / 100) * W, y: (node.y / 100) * H });

    const edgeLayer = svg('svg', {
      class: 'ap-graph__edges',
      viewBox: `0 0 ${W} ${H}`,
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    });
    const edgeEls: Array<{ el: SVGElement; from: string; to: string }> = [];

    for (const edge of GRAPH_EDGES) {
      const from = GRAPH_NODES.find((n) => n.id === edge.from);
      const to = GRAPH_NODES.find((n) => n.id === edge.to);
      if (!from || !to) continue;
      const a = pos(from);
      const b = pos(to);
      const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.12;
      const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.12;
      const path = svg('path', {
        d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
        class: `ap-edge ap-edge--${edge.kind}`,
        'data-from': edge.from,
        'data-to': edge.to,
      });
      edgeLayer.append(path);
      edgeEls.push({ el: path, from: edge.from, to: edge.to });
    }

    const nodeHost = h('div', { class: 'ap-graph__nodes' });
    const nodeEls = new Map<string, HTMLButtonElement>();
    for (const node of GRAPH_NODES) {
      const button = h(
        'button',
        {
          class: `ap-node ap-node--${node.type}`,
          type: 'button',
          'data-id': node.id,
          style: { left: `${node.x}%`, top: `${node.y}%` },
          onclick: () => select(node.id),
        },
        h('span', { class: 'ap-node__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'ap-node__label' }, node.label),
      );
      nodeEls.set(node.id, button);
      nodeHost.append(button);
    }

    const detail = h('div', { class: 'ap-graph__detail', 'aria-live': 'polite' });

    function select(id: string): void {
      const node = GRAPH_NODES.find((n) => n.id === id);
      if (!node) return;
      nodeEls.forEach((el, key) => {
        el.classList.toggle('is-active', key === id);
        el.classList.toggle('is-linked', GRAPH_EDGES.some(
          (e) => (e.from === id && e.to === key) || (e.to === id && e.from === key),
        ));
        el.setAttribute('aria-pressed', String(key === id));
      });
      edgeEls.forEach(({ el, from, to }) => {
        const connected = from === id || to === id;
        el.classList.toggle('is-active', connected);
        el.classList.toggle('is-dim', !connected);
      });
      const neighbors = GRAPH_EDGES
        .filter((e) => e.from === id || e.to === id)
        .sort((a, b) => Number(b.kind === 'contradicts') - Number(a.kind === 'contradicts'));
      const conflicts = neighbors.filter((e) => e.kind === 'contradicts').length;
      detail.replaceChildren(
        h(
          'div',
          { class: 'ap-graph__detail-head' },
          h('span', { class: `ap-tag ap-tag--${TYPE_TONE[node.type]}` }, `${TYPE_LABEL[node.type]} / ${node.source}`),
          h('span', { class: 'ap-mono' }, `${neighbors.length} LINKS / ${conflicts} CONFLICT`),
        ),
        h('h2', { class: 'ap-graph__detail-title' }, node.label),
        h('p', { class: 'ap-graph__detail-body' }, node.detail),
        h(
          'div',
          { class: 'ap-graph__detail-links' },
          ...neighbors.slice(0, 4).map((edge) => {
            const other = edge.from === id ? edge.to : edge.from;
            const target = GRAPH_NODES.find((n) => n.id === other);
            return h(
              'span',
              { class: `ap-link ap-link--${edge.kind}` },
              h('i', { 'aria-hidden': 'true' }),
              `${edge.kind === 'supports' ? '支持' : edge.kind === 'contradicts' ? '反驳' : '延伸'} · ${target?.label ?? other}`,
            );
          }),
        ),
        h('span', { class: 'ap-graph__detail-foot' }, `SOURCE / ${node.source} · 可回到原句`),
      );
    }

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-insight' },
        head({
          kicker: '02 / THE INSIGHT',
          title: '知识的基本单位不是文档，是关系',
          lede: '当关系可见，复习不再是重读，而是沿着一张图走回去。',
          index: '02',
          meta: 'INTERACTIVE GRAPH / DEMO SET',
          tagText: 'CLICK A NODE',
          tagTone: 'gold',
        }),
        h(
          'div',
          { class: 'ap-insight__body' },
          h(
            'section',
            { class: 'ap-insight__left' },
            h(
              'p',
              { class: 'ap-insight__statement' },
              '同一篇论文，',
              h('br'),
              '在文件夹里是',
              h('em', null, '一条记录'),
              '；',
              h('br'),
              '在关系图里是',
              h('em', null, '一个论据'),
              '。',
            ),
            h(
              'p',
              { class: 'ap-insight__bodytext' },
              'Aperture 不要求你先建一套完美的分类法。你只需要在读到关键处时确认：它在支持谁、反驳谁、延续谁。',
            ),
            h(
              'div',
              { class: 'ap-insight__legend' },
              tag('理论', 'red'),
              tag('方法', 'sage'),
              tag('数据', 'gold'),
              tag('论点', 'dark'),
            ),
            h(
              'div',
              { class: 'ap-insight__keys' },
              h('div', null, h('i', { class: 'is-supports' }), h('span', null, '支持'), h('em', null, '把证据接到论点上')),
              h('div', null, h('i', { class: 'is-contradicts' }), h('span', null, '反驳'), h('em', null, '保留竞争解释')),
              h('div', null, h('i', { class: 'is-extends' }), h('span', null, '延伸'), h('em', null, '指向下一层问题')),
            ),
            h('div', { class: 'ap-insight__hand' }, '不是知识库，是论证的地形。'),
          ),
          h(
            'section',
            { class: 'ap-graph' },
            h(
              'div',
              { class: 'ap-graph__canvas' },
              h('div', { class: 'ap-graph__grid', 'aria-hidden': 'true' }),
              edgeLayer,
              nodeHost,
              h('span', { class: 'ap-graph__label ap-graph__label--tl' }, 'CLUSTER A / THEORY'),
              h('span', { class: 'ap-graph__label ap-graph__label--br' }, 'CLUSTER B / EVIDENCE'),
            ),
            detail,
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, '10 NODES / 10 EDGES'),
          note('图谱内容为演示数据；关系类型用于说明产品交互，不代表真实文献结论。'),
          h('span', { class: 'ap-mono' }, '03 / 11'),
        ),
      ),
    );

    select('claim');
  },
};
