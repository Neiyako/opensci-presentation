import {
  clamp,
  h,
  kineticText,
  networkField,
  networkLines,
  svg,
} from '../../../engine/src';
import type {
  KineticHandle,
  MotionTicker,
  NetworkNode,
  SceneHandle,
  SlideMeta,
} from '../../../engine/src';
import { ARCH_EDGES, ARCH_LAYERS, ARCH_NODES } from '../data';
import type { ArchNode } from '../data';
import { note, tag } from '../ui';

const W = 1040;
const H = 560;

/** Seconds the overlay takes to draw itself in on enter. */
const ENTER_SECONDS = 1.2;
/** How long a node selection keeps the overlay at full strength. */
const SELECT_PULSE_SECONDS = 1.4;

/**
 * The same architecture graph, normalized into a 3D cloud: x/y keep the
 * diagram layout, z separates the five layers so depth reads as hierarchy.
 */
const NET_NODES: NetworkNode[] = ARCH_NODES.map((node) => ({
  id: node.id,
  x: ((node.x + node.w / 2) / W - 0.5) * 5.2,
  y: (0.5 - (node.y + node.h / 2) / H) * 3,
  z: (node.layer - 2) * 1.1,
}));

const NET_PALETTE = ['#5fd4e8', '#ffb454', '#5fd4e8', '#7ee0b8', '#6a9cff'];

/** Flat 0..1 graph for the signal overlay; indices match ARCH_NODES. */
const NODE_INDEX = new Map<string, number>(
  ARCH_NODES.map((node, index) => [node.id, index]),
);
const OVERLAY_NODES = ARCH_NODES.map((node) => ({
  x: (node.x + node.w / 2) / W,
  y: (node.y + node.h / 2) / H,
}));
const OVERLAY_EDGES: Array<[number, number]> = [];
for (const edge of ARCH_EDGES) {
  const from = NODE_INDEX.get(edge.from);
  const to = NODE_INDEX.get(edge.to);
  if (from !== undefined && to !== undefined) OVERLAY_EDGES.push([from, to]);
}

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
  transition: 'depth',
  notes:
    '本页约 120 秒，是唯一的“探索页”。先讲五层边界：感知、定位、决策、控制、执行；任何一层失效，都必须落到安全态。\n\n本页分 3 步：先出二维架构与可点击节点，再出五层带和右下角的三维拓扑（同一张图按层深展开），最后展开节点详情。\n\n点击任意节点查看输入、输出、时延与失效策略。重点讲 fusion 与 safety：fusion 负责连续性，safety 独立于主计算链。\n\n不要逐条念时延；让观众点两个节点，自己看到“每个模块都有失败方式”。',
  factory: (ctx) => {
    const { root } = ctx;
    let net: SceneHandle | null = null;
    let overlay: ReturnType<typeof networkLines> | null = null;
    let overlayTicker: MotionTicker | null = null;
    let kinetic: KineticHandle | null = null;
    let disposed = false;

    let stepTarget = 0;
    let overlayTarget = 0;
    let overlayProgress = 0;
    let enterLeft = ENTER_SECONDS;
    let boostLeft = 0;
    let selectedId: string | null = null;

    const staticState = (): boolean =>
      ctx.reducedMotion || ctx.motion.reduced || !ctx.motion.enabled;

    const detail = h('aside', {
      class: 'rb-detail',
      'data-step': '3',
      'data-step-anim': 'fade',
    });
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
    const bandsGroup = svg('g', {
      class: 'rb-arch__bands',
      'data-step': '2',
      'data-step-anim': 'fade',
    });
    bandsGroup.append(...bands);
    edgesLayer.append(bandsGroup);

    const edgeGroup = svg('g', {
      class: 'rb-arch__edge-group',
      'data-step': '1',
      'data-step-anim': 'fade',
    });
    edgesLayer.append(edgeGroup);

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
      edgeGroup.append(path);
      edgeEls.push({ el: path, from: edge.from, to: edge.to });
    }

    const nodesLayer = h('div', {
      class: 'rb-arch__nodes rb-arch__nodes--over',
      'data-step': '1',
      'data-step-anim': 'fade',
      'data-step-delay': '80',
    });
    ARCH_NODES.forEach((node, index) => {
      const button = h(
        'button',
        {
          class: 'rb-node rb-node--pulse',
          type: 'button',
          'data-id': node.id,
          'data-layer': String(node.layer + 1),
          style: {
            left: `${(node.x / W) * 100}%`,
            top: `${(node.y / H) * 100}%`,
            width: `${(node.w / W) * 100}%`,
            height: `${(node.h / H) * 100}%`,
          },
          onclick: () => select(node.id, true),
        },
        h('span', { class: 'rb-node__label' }, node.label),
        h('span', { class: 'rb-node__sub' }, node.sub),
      );
      // Negative offsets start every ring mid-cycle, so the pulse reads as ambient.
      button.style.setProperty('--node-pulse-delay', `${-(index * 0.23).toFixed(2)}s`);
      nodeEls.set(node.id, button);
      nodesLayer.append(button);
    });

    const insetScene = h('div', { class: 'rb-arch__inset-scene' });
    const inset = h(
      'figure',
      {
        class: 'rb-arch__inset',
        'data-step': '2',
        'data-step-anim': 'fade',
        'data-step-delay': '120',
      },
      h(
        'figcaption',
        null,
        h('span', null, '3D TOPOLOGY'),
        h('em', null, 'L1 → L5 / 层深'),
      ),
      insetScene,
    );

    const canvas = h(
      'div',
      { class: 'rb-arch__canvas' },
      edgesLayer,
      nodesLayer,
      inset,
    );

    const legend = h(
      'div',
      {
        class: 'rb-arch__legend',
        'data-step': '1',
        'data-step-anim': 'fade',
        'data-step-delay': '160',
      },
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

    function select(id: string, user = false): void {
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
      if (user) {
        // Briefly lift the whole overlay so the selected node's links read as live.
        selectedId = id;
        boostLeft = SELECT_PULSE_SECONDS;
        if (staticState() && overlay) {
          overlayProgress = 1;
          overlay.setProgress(1);
        }
      }
    }

    function teardown(): void {
      if (disposed) return;
      disposed = true;
      ctx.signal.removeEventListener('abort', teardown);
      overlayTicker?.dispose();
      overlayTicker = null;
      overlay?.dispose();
      overlay = null;
      kinetic?.dispose();
      kinetic = null;
      net?.dispose();
      net = null;
      nodeEls.clear();
      edgeEls.length = 0;
    }

    ctx.signal.addEventListener('abort', teardown, { once: true });

    const titleEl = h('h1', { class: 'rb-title' }, '五层解耦，任何一层都能落到安全态');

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
            h('div', { class: 'rb-kicker' }, '03 / SYSTEM ARCHITECTURE'),
            titleEl,
            h(
              'p',
              { class: 'rb-lede' },
              '感知、定位、决策、控制、执行各自有明确的输入、输出与失效策略。点击节点查看。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '03'),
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
          h('span', { class: 'rb-mono' }, '03 / 12'),
        ),
      ),
    );

    select('planner');

    return {
      enter: () => {
        if (disposed) return;
        const stepNow = clamp(ctx.deck.step / 3, 0, 1);
        stepTarget = stepNow;
        net = networkField(ctx, insetScene, {
          nodes: NET_NODES,
          edges: ARCH_EDGES,
          palette: NET_PALETTE,
          speed: 0.8,
          ariaLabel: '架构节点与连线的三维拓扑，按感知到执行的五层深度展开',
        });
        net.setProgress(stepNow);
        // Warm the renderer one step before the inset is visible at step 2.
        net.setActive(ctx.deck.step >= 1);

        // Faint signal network under the SVG edges and buttons.
        overlay = networkLines(canvas, ctx.motion, {
          nodes: OVERLAY_NODES,
          edges: OVERLAY_EDGES,
          palette: NET_PALETTE,
          signals: true,
          nodePulse: true,
          linkOpacity: 0.28,
          speed: 0.9,
          className: 'rb-arch__links',
          progress: 0,
        });

        overlayProgress = 0;
        enterLeft = ENTER_SECONDS;
        overlayTarget = 1;
        if (ctx.reducedMotion || ctx.motion.reduced) {
          overlayProgress = 1;
          overlay.setProgress(1);
        } else {
          if (!ctx.motion.enabled) {
            overlayProgress = 1;
            overlay.setProgress(1);
          }
          overlayTicker = ctx.motion.add(
            'architecture:signal',
            (state) => {
              if (state.reduced) {
                overlayProgress = 1;
                overlay?.setProgress(1);
                return;
              }
              if (state.dt > 0) {
                enterLeft = Math.max(0, enterLeft - state.dt);
                boostLeft = Math.max(0, boostLeft - state.dt);
              }
              // Entrance draws 0 -> 1; after that the step target (or a
              // temporary node-selection pulse) pulls the overlay.
              const target = enterLeft > 0 || boostLeft > 0 ? 1 : overlayTarget;
              overlayProgress +=
                (target - overlayProgress) * (1 - Math.exp(-3.8 * state.dt));
              overlay?.setProgress(overlayProgress);
            },
            { layer: 'secondary' },
          );
        }

        kinetic = kineticText(titleEl, ctx.motion, {
          split: 'word',
          variant: 'blur',
          stagger: 40,
          duration: 680,
        });
      },
      step: (step) => {
        stepTarget = clamp(step / 3, 0, 1);
        boostLeft = 0;
        // A selected node keeps the network at full strength for the next step.
        overlayTarget = selectedId ? 1 : stepTarget;
        if (net) {
          // The 3D inset follows the same step progress as the overlay.
          net.setProgress(stepTarget);
          net.setActive(step >= 1);
        }
        if (overlay && staticState()) {
          overlayProgress = 1;
          overlay.setProgress(1);
        }
      },
      leave: () => {
        net?.setActive(false);
        overlayTicker?.pause();
        overlay?.pause();
      },
      dispose: teardown,
    };
  },
};
