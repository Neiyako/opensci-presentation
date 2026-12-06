import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { ARCH_EDGES, ARCH_LAYERS, ARCH_NODES } from '../data';
import type { ArchNode } from '../data';
import { note, tag } from '../ui';

const W = 1040;
const H = 560;

function nodeCenter(node: ArchNode): { x: number; y: number } {
  return { x: node.x + node.w / 2, y: node.y + node.h / 2 };
}

function edgePath(from: ArchNode, to: ArchNode): string {
  const a = { x: from.x + from.w / 2, y: from.y + from.h };
  const b = { x: to.x + to.w / 2, y: to.y };
  const mid = (a.y + b.y) / 2;
  return `M ${a.x} ${a.y} C ${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
}

export const architecture: SlideMeta = {
  id: 'architecture',
  chapter: '系统',
  title: '五层解耦的系统架构',
  kind: '交互架构图',
  transition: 'mask',
  notes:
    '本页约 120 秒，是唯一的“探索页”。先讲五层边界：感知、定位、决策、控制、执行；任何一层失效，都必须落到安全态。\n\n点击任意节点查看输入、输出、时延与失效策略。重点讲 fusion 与 safety：fusion 负责连续性，safety 独立于主计算链。\n\n不要逐条念时延；让观众点两个节点，自己看到“每个模块都有失败方式”。',
  factory: ({ root }) => {
    const detail = h('aside', { class: 'rb-detail' });
    const edgesLayer = svg('svg', {
      class: 'rb-arch__edges',
      viewBox: `0 0 ${W} ${H}`,
      preserveAspectRatio: 'none',
      'aria-hidden': 'true',
    });

    const defs = svg('defs', null,
      svg('marker', {
        id: 'rb-arch-arrow',
        viewBox: '0 0 10 10',
        refX: '8',
        refY: '5',
        markerWidth: '6',
        markerHeight: '6',
        orient: 'auto-start-reverse',
      },
        svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: 'currentColor' }),
      ),
    );
    edgesLayer.append(defs);

    const bands = ARCH_LAYERS.map((label, index) => {
      const top = 18 + index * 108;
      return svg('g', { class: 'rb-arch__band' },
        svg('rect', {
          x: 0,
          y: top,
          width: W,
          height: 96,
          fill: index % 2 === 0 ? 'rgba(95,212,232,.025)' : 'rgba(95,212,232,.012)',
        }),
        svg('line', {
          x1: 0,
          y1: top,
          x2: W,
          y2: top,
          stroke: 'rgba(125,180,199,.16)',
          'stroke-dasharray': '3 5',
        }),
        svg('text', { x: 14, y: top + 20, class: 'rb-arch__layer-no' }, `L${index + 1}`),
        svg('text', { x: 14, y: top + 36, class: 'rb-arch__layer-name' }, label),
      );
    });
    edgesLayer.append(...bands);

    const nodeEls = new Map<string, HTMLButtonElement>();
    const edgeEls: Array<{ el: SVGElement; from: string; to: string }> = [];

    for (const edge of ARCH_EDGES) {
      const from = ARCH_NODES.find((node) => node.id === edge.from);
      const to = ARCH_NODES.find((node) => node.id === edge.to);
      if (!from || !to) continue;
      const path = svg('path', {
        d: edgePath(from, to),
        class: `rb-arch__edge rb-arch__edge--${edge.kind}`,
        'data-from': edge.from,
        'data-to': edge.to,
        'marker-end': 'url(#rb-arch-arrow)',
      });
      edgesLayer.append(path);
      edgeEls.push({ el: path, from: edge.from, to: edge.to });
    }

    const nodesLayer = h('div', { class: 'rb-arch__nodes' });
    for (const node of ARCH_NODES) {
      const button = h(
        'button',
        {
          class: 'rb-node',
          type: 'button',
          'data-id': node.id,
          'data-layer': String(node.layer + 1),
          style: {
            left: `${(node.x / W) * 100}%`,
            top: `${(node.y / H) * 100}%`,
            width: `${(node.w / W) * 100}%`,
            height: `${(node.h / H) * 100}%`,
          },
          onclick: () => select(node.id),
        },
        h('span', { class: 'rb-node__label' }, node.label),
        h('span', { class: 'rb-node__sub' }, node.sub),
      );
      nodeEls.set(node.id, button);
      nodesLayer.append(button);
    }

    const canvas = h(
      'div',
      { class: 'rb-arch__canvas' },
      edgesLayer,
      nodesLayer,
    );

    const legend = h(
      'div',
      { class: 'rb-arch__legend' },
      h('span', null, h('i', { class: 'rb-legend-dot rb-legend-dot--data' }), 'DATA'),
      h('span', null, h('i', { class: 'rb-legend-dot rb-legend-dot--control' }), 'CONTROL'),
      h('span', { class: 'rb-mono' }, 'CLICK A NODE / 点击节点'),
    );

    function renderDetail(node: ArchNode): void {
      detail.replaceChildren(
        h(
          'div',
          { class: 'rb-detail__head' },
          h('span', { class: 'rb-kicker' }, node.id.toUpperCase()),
          tag(`L${node.layer + 1}`, node.layer === 3 ? 'red' : 'cyan'),
        ),
        h('h2', { class: 'rb-detail__title' }, node.label),
        h('p', { class: 'rb-detail__role' }, node.detail.role),
        h(
          'dl',
          { class: 'rb-detail__rows' },
          ...[
            ['INPUT', node.detail.inputs],
            ['OUTPUT', node.detail.outputs],
            ['LATENCY', node.detail.latency],
            ['FAILURE MODE', node.detail.failure],
          ].map(([key, value]) =>
            h(
              'div',
              { class: 'rb-detail__row' },
              h('dt', null, key),
              h('dd', null, value),
            ),
          ),
        ),
        h(
          'div',
          { class: 'rb-detail__contract' },
          h('span', { class: 'rb-kicker' }, 'CONTRACT / 接口约束'),
          ...[
            '输入必须带时间戳与坐标系，不允许隐式坐标。',
            '输出必须带置信度或健康位，下游不猜。',
            '失败必须显式上报；静默失败视为系统故障。',
          ].map((line) => h('p', null, line)),
        ),
        h(
          'div',
          { class: 'rb-detail__drill' },
          h('span', { class: 'rb-kicker' }, 'FAILURE DRILL / 断链测试'),
          ...[
            ['LiDAR 断流', '0.8 s 内降速至 0.5 m/s'],
            ['IMU 断流', '跛行模式，限速 0.2 m/s'],
            ['网关断链', '本地安全停，等待人工接管'],
          ].map(([name, action]) =>
            h(
              'p',
              null,
              h('strong', null, name),
              h('span', null, action),
            ),
          ),
        ),
        h(
          'div',
          { class: 'rb-detail__foot' },
          h('span', { class: 'rb-mono' }, 'SAFE STATE / 默认安全'),
          h('span', { class: 'rb-detail__pulse', 'aria-hidden': 'true' }),
        ),
      );
    }

    function select(id: string): void {
      const node = ARCH_NODES.find((item) => item.id === id);
      if (!node) return;
      nodeEls.forEach((el, key) => {
        el.classList.toggle('is-active', key === id);
        el.setAttribute('aria-pressed', String(key === id));
      });
      edgeEls.forEach(({ el, from, to }) => {
        const connected = from === id || to === id;
        el.classList.toggle('is-active', connected);
        el.classList.toggle('is-dim', !connected);
      });
      renderDetail(node);
    }

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-arch-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '02 / SYSTEM ARCHITECTURE'),
            h('h1', { class: 'rb-title' }, '五层解耦，任何一层都能落到安全态'),
            h(
              'p',
              { class: 'rb-lede' },
              '感知、定位、决策、控制、执行各自有明确的输入、输出与失效策略。点击节点查看。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '02'),
            h('span', { class: 'rb-mono' }, 'SYSTEM MAP / 13 NODES'),
            tag('INTERACTIVE', 'green'),
          ),
        ),
        h(
          'div',
          { class: 'rb-arch__body' },
          h('div', { class: 'rb-arch__main' }, canvas, legend),
          detail,
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, '13 NODES / 16 EDGES'),
          note('架构与失效策略为系统设计示例；时延为预算值，非实测。'),
          h('span', { class: 'rb-mono' }, '03 / 11'),
        ),
      ),
    );

    select('planner');
  },
};
