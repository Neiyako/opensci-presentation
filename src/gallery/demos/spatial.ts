import {
  clamp,
  connectionNetwork3D,
  createScrollMotion,
  flowCurves,
  kineticText,
  playCinematicTransition,
} from '../../../engine/src/index';
import type {
  CinematicPlayback,
  DeckSlideContext,
  KineticHandle,
  KineticVariant,
  SceneHandle,
} from '../../../engine/src/index';
import type { DemoContext, DemoDefinition, DemoInstance } from '../types';

/* ---------------------------------------------------------------- helpers */

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  style: Record<string, string> = {},
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  if (text !== undefined) node.textContent = text;
  return node;
}

/** The card host has no size of its own; fill the fixed-ratio stage. */
function fillHost(host: HTMLElement): () => void {
  const previous = host.getAttribute('style');
  Object.assign(host.style, { position: 'absolute', inset: '0' });
  return () => {
    if (previous === null) {
      // Some Chromium builds re-serialize a dirty declaration as style=""; removing the node avoids that.
      const attribute = host.getAttributeNode('style');
      if (attribute) host.removeAttributeNode(attribute);
    } else {
      host.setAttribute('style', previous);
    }
  };
}

/** Minimal DeckSlideContext for the three.js modules, which only touch these fields. */
function slideContext(ctx: DemoContext, controller: AbortController): DeckSlideContext {
  return {
    root: ctx.host,
    motion: ctx.motion,
    quality: ctx.motion.tier,
    reducedMotion: ctx.reduced,
    signal: controller.signal,
    slide: { id: 'demo', title: 'demo' },
    deck: {} as never,
  } as unknown as DeckSlideContext;
}

/* ---------------------------------------------------------- 3D network */

interface NetworkNode {
  id: string;
  x: number;
  y: number;
  z: number;
  weight: number;
}

function buildNetworkGraph(): {
  nodes: NetworkNode[];
  edges: Array<{ from: string; to: string }>;
} {
  const count = 16;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const nodes: NetworkNode[] = [];
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const distance = 2.25 + ((i * 7) % 5) * 0.09;
    const hub = i === 0 || i === 5 || i === 10;
    nodes.push({
      id: `n${i}`,
      x: Math.cos(theta) * ring * distance,
      y: y * 1.55,
      z: Math.sin(theta) * ring * distance,
      weight: hub ? 1 : 0.26 + ((i * 13) % 7) * 0.06,
    });
  }
  // A 16-edge ring plus ten chords through three hubs: connected, cyclic, not a star.
  const edges: Array<{ from: string; to: string }> = [];
  for (let i = 0; i < count; i += 1) edges.push({ from: `n${i}`, to: `n${(i + 1) % count}` });
  const chords: Array<[number, number]> = [
    [0, 4],
    [0, 8],
    [0, 12],
    [5, 9],
    [5, 14],
    [10, 2],
    [10, 6],
    [1, 7],
    [3, 13],
    [8, 15],
  ];
  for (const [from, to] of chords) edges.push({ from: `n${from}`, to: `n${to}` });
  return { nodes, edges };
}

const NETWORK_GRAPH = buildNetworkGraph();

function mountNetwork(ctx: DemoContext): DemoInstance {
  const restoreHost = fillHost(ctx.host);
  let speed = 1;
  let signals = true;
  let active = true;
  let disposed = false;
  let handle: SceneHandle | null = null;
  let controller: AbortController | null = null;

  const build = (): void => {
    if (disposed) return;
    controller = new AbortController();
    handle = connectionNetwork3D(slideContext(ctx, controller), ctx.host, {
      nodes: NETWORK_GRAPH.nodes,
      edges: NETWORK_GRAPH.edges,
      speed,
      signals,
      ariaLabel: '三维连接网络：16 个节点、26 条边，信号沿边流动',
    });
    handle.setProgress(1);
    handle.setActive(active);
  };

  const teardown = (): void => {
    handle?.dispose();
    controller?.abort();
    handle = null;
    controller = null;
  };

  build();

  return {
    play(): void {
      active = true;
      handle?.setActive(true);
    },
    pause(): void {
      active = false;
      handle?.setActive(false);
    },
    reset(): void {
      teardown();
      active = true;
      build();
    },
    setParam(key: string, value: string | number): void {
      if (key === 'speed') {
        const next = clamp(Number(value), 0.2, 2.4);
        if (Math.abs(next - speed) < 0.001) return;
        speed = next;
        // The module captures speed at build time; a rebuild is the only live path.
        teardown();
        build();
      } else if (key === 'signals') {
        const next = value === 'on';
        if (next === signals) return;
        signals = next;
        teardown();
        build();
      }
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      teardown();
      restoreHost();
    },
  };
}

/* --------------------------------------------------------- kinetic type */

const KINETIC_ZH = '让机器先看见，再行动。';
const KINETIC_EN = 'A machine must see before it can act.';
const KINETIC_VARIANTS: readonly KineticVariant[] = ['rise', 'blur', 'wave', 'mask'];

function isKineticVariant(value: string | number): value is KineticVariant {
  return typeof value === 'string' && (KINETIC_VARIANTS as readonly string[]).includes(value);
}

function mountKinetic(ctx: DemoContext): DemoInstance {
  const restoreHost = fillHost(ctx.host);
  const root = el('div', {
    position: 'absolute',
    inset: '0',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: '16px',
    padding: '36px 30px 24px',
    fontFamily: 'var(--font-display, "Noto Serif SC", "Songti SC", Georgia, serif)',
    color: 'var(--mg-ink, #e8f2f5)',
  });
  const heading = el(
    'h3',
    {
      margin: '0',
      fontSize: 'clamp(20px, 3.4vw, 38px)',
      fontWeight: '600',
      lineHeight: '1.45',
      letterSpacing: '0.02em',
    },
    KINETIC_ZH,
  );
  const sub = el(
    'p',
    {
      margin: '0',
      fontFamily: 'var(--mg-mono, "IBM Plex Mono", monospace)',
      fontSize: 'clamp(11px, 1.2vw, 14px)',
      letterSpacing: '0.06em',
      lineHeight: '1.7',
      color: 'var(--mg-ink-2, #a8bcc5)',
    },
    KINETIC_EN,
  );
  const note = el(
    'div',
    {
      marginTop: '4px',
      fontFamily: 'var(--mg-mono, monospace)',
      fontSize: '9px',
      letterSpacing: '0.14em',
      color: 'var(--mg-muted, #66808c)',
    },
    'LAYOUT STAYS IN FLOW · TOKENS NEVER JUMP',
  );
  root.append(heading, sub, note);
  ctx.host.append(root);

  let variant: KineticVariant = 'rise';
  let handles: KineticHandle[] = [];

  const rebuild = (replay: boolean): void => {
    for (const item of handles) item.dispose();
    handles = [
      kineticText(heading, ctx.motion, { split: 'word', variant, stagger: 48, duration: 640 }),
      kineticText(sub, ctx.motion, { split: 'word', variant, stagger: 34, duration: 640 }),
    ];
    if (replay) for (const item of handles) item.replay();
  };

  rebuild(false);

  return {
    play(): void {
      for (const item of handles) item.play();
    },
    pause(): void {
      for (const item of handles) item.pause();
    },
    reset(): void {
      rebuild(false);
    },
    setParam(key: string, value: string | number): void {
      if (key !== 'variant' || !isKineticVariant(value) || value === variant) return;
      variant = value;
      rebuild(true);
    },
    dispose(): void {
      for (const item of handles) item.dispose();
      handles = [];
      root.remove();
      restoreHost();
    },
  };
}

/* ------------------------------------------------------ scroll timeline */

const SCROLL_STAGES = [
  { no: '01', name: 'ORIENT', zh: '定场' },
  { no: '02', name: 'PARALLAX', zh: '视差' },
  { no: '03', name: 'REVEAL', zh: '显影' },
  { no: '04', name: 'SETTLE', zh: '落定' },
] as const;

function mountScrollTimeline(ctx: DemoContext): DemoInstance {
  const restoreHost = fillHost(ctx.host);
  const scroll = createScrollMotion(ctx.motion);

  const root = el('div', {
    position: 'absolute',
    inset: '0',
    overflow: 'hidden',
    fontFamily: 'var(--mg-mono, "IBM Plex Mono", monospace)',
  });
  // The ruler carries no visuals; its viewport crossing supplies the scroll range.
  const ruler = el('div', {
    position: 'absolute',
    top: '0',
    left: '0',
    width: '1px',
    height: '260%',
    opacity: '0',
    pointerEvents: 'none',
  });
  const rail = el('div', {
    position: 'absolute',
    left: '22px',
    top: '40px',
    bottom: '22px',
    width: '2px',
    background: 'rgba(95, 212, 232, 0.16)',
  });
  const fill = el('div', {
    position: 'absolute',
    inset: '0',
    background: 'var(--mg-accent, #5fd4e8)',
    transformOrigin: 'top',
    transform: 'scaleY(0)',
  });
  rail.append(fill);
  const panel = el('div', {
    position: 'absolute',
    inset: '0',
    display: 'grid',
    gridTemplateRows: 'repeat(4, 1fr)',
    padding: '40px 96px 22px 46px',
    boxSizing: 'border-box',
  });
  const rows: HTMLElement[] = SCROLL_STAGES.map((stage) => {
    const row = el('div', {
      display: 'flex',
      alignItems: 'baseline',
      gap: '10px',
      padding: '0 0 4px',
      borderBottom: '1px solid rgba(95, 212, 232, 0.12)',
      opacity: '0.35',
      color: 'var(--mg-muted, #66808c)',
    });
    row.dataset.reveal = '';
    row.append(
      el('span', { fontSize: '9px', letterSpacing: '0.14em' }, stage.no),
      el(
        'span',
        { fontSize: 'clamp(13px, 1.6vw, 19px)', letterSpacing: '0.06em', fontWeight: '600' },
        stage.name,
      ),
      el('span', { fontSize: '10px', letterSpacing: '0.1em', marginLeft: 'auto' }, stage.zh),
    );
    return row;
  });
  panel.append(...rows);
  const readout = el('div', {
    position: 'absolute',
    right: '16px',
    top: '14px',
    zIndex: '4',
    textAlign: 'right',
    color: 'var(--mg-ink, #e8f2f5)',
  });
  const readoutValue = el('b', { display: 'block', fontSize: '22px', letterSpacing: '0.04em' }, '0%');
  readout.append(
    el(
      'span',
      {
        display: 'block',
        fontSize: '8px',
        letterSpacing: '0.12em',
        color: 'var(--mg-muted, #66808c)',
      },
      'SCROLL PROGRESS',
    ),
    readoutValue,
  );
  const orb = el('div', {
    position: 'absolute',
    right: '30px',
    bottom: '-28px',
    width: '150px',
    height: '150px',
    borderRadius: '50%',
    border: '1px solid rgba(255, 180, 84, 0.35)',
    background: 'radial-gradient(circle at 35% 32%, rgba(255, 180, 84, 0.16), transparent 62%)',
    pointerEvents: 'none',
  });
  root.append(ruler, rail, panel, readout, orb);
  ctx.host.append(root);

  let disposed = false;
  let bound = false;
  let strength = 18;
  let bindings: Array<{ dispose(): void }> = [];
  let parallaxBinding: { dispose(): void } | null = null;

  const setStage = (index: number): void => {
    rows.forEach((row, rowIndex) => {
      const on = rowIndex === index;
      row.style.opacity = on ? '1' : '0.35';
      row.style.color = on ? 'var(--mg-ink, #e8f2f5)' : 'var(--mg-muted, #66808c)';
      row.style.borderBottomColor = on ? 'rgba(95, 212, 232, 0.45)' : 'rgba(95, 212, 232, 0.12)';
    });
  };

  const setProgress = (value: number): void => {
    const p = clamp(value, 0, 1);
    fill.style.transform = `scaleY(${p.toFixed(4)})`;
    readoutValue.textContent = `${Math.round(p * 100)}%`;
  };

  const viewportProgress = (): number => {
    const rect = ruler.getBoundingClientRect();
    const viewport = Math.max(1, window.innerHeight || 1);
    return clamp(
      (viewport - rect.top) / Math.max(1, viewport + (ruler.offsetHeight || rect.height)),
      0,
      1,
    );
  };

  const keyframes = SCROLL_STAGES.map((_, index) => ({
    at: index / SCROLL_STAGES.length,
    apply: (): void => setStage(index),
  }));

  const bind = (): void => {
    if (bound || disposed) return;
    bound = true;
    bindings = [
      scroll.timeline(ruler, keyframes),
      scroll.add(ruler, { onProgress: setProgress }),
      scroll.reveal('[data-reveal]', { root, y: 16, stagger: 55 }),
    ];
    parallaxBinding = scroll.add(orb, { parallax: strength });
    scroll.refresh();
  };

  const unbind = (): void => {
    if (!bound) return;
    bound = false;
    parallaxBinding?.dispose();
    parallaxBinding = null;
    for (const binding of bindings) binding.dispose();
    bindings = [];
  };

  bind();
  setProgress(viewportProgress());

  return {
    play(): void {
      bind();
      scroll.refresh();
    },
    pause(): void {
      unbind();
    },
    reset(): void {
      ctx.stage.scrollIntoView({ block: 'center' });
      bind();
      scroll.refresh();
      setProgress(viewportProgress());
    },
    setParam(key: string, value: string | number): void {
      if (key !== 'parallax') return;
      const next = clamp(Number(value), 0, 60);
      if (Math.abs(next - strength) < 0.001) return;
      strength = next;
      if (!bound) return;
      parallaxBinding?.dispose();
      parallaxBinding = scroll.add(orb, { parallax: strength });
      scroll.refresh();
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      unbind();
      scroll.dispose();
      root.remove();
      restoreHost();
    },
  };
}

/* ----------------------------------------------------- particle dissolve */

function mountDissolve(ctx: DemoContext): DemoInstance {
  const restoreHost = fillHost(ctx.host);
  const root = el('div', {
    position: 'absolute',
    inset: '0',
    overflow: 'hidden',
    fontFamily: 'var(--mg-mono, "IBM Plex Mono", monospace)',
  });

  const panelBase: Record<string, string> = {
    position: 'absolute',
    inset: '0',
    display: 'grid',
    placeItems: 'center',
    textAlign: 'center',
    color: 'var(--mg-ink, #e8f2f5)',
  };

  const panelA = el('div', {
    ...panelBase,
    background: 'radial-gradient(circle at 32% 28%, rgba(95, 212, 232, 0.28), #061019 68%)',
  });
  const panelB = el('div', {
    ...panelBase,
    background: 'radial-gradient(circle at 68% 34%, rgba(255, 180, 84, 0.3), #16110a 70%)',
    visibility: 'hidden',
  });

  const face = (letter: string, caption: string): HTMLElement => {
    const wrap = el('div', { display: 'grid', gap: '6px', justifyItems: 'center' });
    wrap.append(
      el(
        'div',
        { fontSize: 'clamp(54px, 9vw, 96px)', fontWeight: '700', lineHeight: '1', letterSpacing: '0.02em' },
        letter,
      ),
      el('div', { fontSize: '9px', letterSpacing: '0.2em', color: 'var(--mg-ink-2, #a8bcc5)' }, caption),
    );
    return wrap;
  };
  panelA.append(face('A', 'SOURCE FRAME · TEAL'));
  panelB.append(face('B', 'TARGET FRAME · AMBER'));

  const status = el('div', {
    position: 'absolute',
    left: '14px',
    bottom: '14px',
    zIndex: '6',
    display: 'flex',
    gap: '12px',
    alignItems: 'baseline',
    fontSize: '9px',
    letterSpacing: '0.14em',
    color: 'var(--mg-ink-2, #a8bcc5)',
    pointerEvents: 'none',
  });
  const stageLabel = el('span', { color: 'var(--mg-ink, #e8f2f5)' }, 'ON STAGE · A');
  const nameLabel = el('span', { color: 'var(--mg-muted, #66808c)' }, 'TRANSITION · DISSOLVE');
  status.append(stageLabel, nameLabel);

  const triggerButton = el(
    'button',
    {
      position: 'absolute',
      right: '14px',
      bottom: '12px',
      zIndex: '6',
      padding: '7px 12px',
      border: '1px solid rgba(95, 212, 232, 0.45)',
      borderRadius: '2px',
      background: 'rgba(5, 11, 18, 0.72)',
      color: 'var(--mg-ink, #e8f2f5)',
      fontFamily: 'inherit',
      fontSize: '9px',
      letterSpacing: '0.14em',
      cursor: 'pointer',
    },
    'PLAY TRANSITION',
  );
  triggerButton.type = 'button';

  root.append(panelA, panelB, status, triggerButton);
  ctx.host.append(root);

  let playback: CinematicPlayback | null = null;
  let showingB = false;
  let run = 0;
  let duration = 900;
  let disposed = false;

  const applyPanels = (): void => {
    panelA.style.visibility = showingB ? 'hidden' : 'visible';
    panelB.style.visibility = showingB ? 'visible' : 'hidden';
    stageLabel.textContent = `ON STAGE · ${showingB ? 'B' : 'A'}`;
  };

  const trigger = (): void => {
    if (disposed) return;
    run += 1;
    const current = run;
    playback?.dispose();
    playback = playCinematicTransition({
      host: ctx.host,
      name: 'dissolve',
      motion: ctx.motion,
      reduced: ctx.reduced,
      duration,
      palette: ['#5fd4e8', '#ffb454', '#e8f2f5'],
    });
    playback.done.then(() => {
      // A newer run (or reset) invalidates this completion.
      if (disposed || current !== run) return;
      playback = null;
      showingB = !showingB;
      applyPanels();
    });
  };

  triggerButton.addEventListener('click', trigger);
  applyPanels();

  return {
    play(): void {
      trigger();
    },
    pause(): void {
      playback?.skip();
    },
    reset(): void {
      run += 1;
      playback?.dispose();
      playback = null;
      showingB = false;
      applyPanels();
    },
    setParam(key: string, value: string | number): void {
      if (key !== 'duration') return;
      const next = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(next)) return;
      duration = Math.min(1200, Math.max(400, next));
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      run += 1;
      playback?.dispose();
      playback = null;
      triggerButton.removeEventListener('click', trigger);
      root.remove();
      restoreHost();
    },
  };
}

/* ------------------------------------------------------ camera transition */

function mountCameraTransition(ctx: DemoContext): DemoInstance {
  const restoreHost = fillHost(ctx.host);
  const controller = new AbortController();
  let disposed = false;
  let target = 0;

  const handle = flowCurves(slideContext(ctx, controller), ctx.host, {
    curves: 4,
    speed: 0.7,
    ariaLabel: '四条流动曲线的三维相机过渡',
  });

  const label = el('div', {
    position: 'absolute',
    left: '14px',
    bottom: '12px',
    zIndex: '5',
    display: 'flex',
    alignItems: 'baseline',
    gap: '10px',
    fontFamily: 'var(--mg-mono, "IBM Plex Mono", monospace)',
    color: 'var(--mg-ink, #e8f2f5)',
    pointerEvents: 'none',
  });
  const modeLabel = el('b', { fontSize: '11px', letterSpacing: '0.12em' }, 'FAR');
  const progressLabel = el(
    'span',
    { fontSize: '9px', letterSpacing: '0.14em', color: 'var(--mg-muted, #66808c)' },
    'PROGRESS 0 / 100',
  );
  label.append(modeLabel, progressLabel);
  ctx.host.append(label);

  const render = (): void => {
    modeLabel.textContent = target >= 0.5 ? 'NEAR' : 'FAR';
    progressLabel.textContent = `PROGRESS ${Math.round(target * 100)} / 100`;
  };

  handle.setProgress(0);
  handle.setActive(true);
  render();

  return {
    play(): void {
      handle.setActive(true);
    },
    pause(): void {
      handle.setActive(false);
    },
    reset(): void {
      target = 0;
      handle.setProgress(0);
      handle.setActive(true);
      render();
    },
    setParam(key: string, value: string | number): void {
      if (key !== 'camera') return;
      target = value === 'near' ? 1 : 0;
      handle.setProgress(target);
      render();
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      handle.dispose();
      controller.abort();
      label.remove();
      restoreHost();
    },
  };
}

/* ------------------------------------------------------------- registry */

export const demosSpatial: DemoDefinition[] = [
  {
    id: 'network-3d',
    title: '3D Connection Network',
    latin: 'THREE / NETWORK',
    tag: 'WEBGL',
    description:
      '16 个节点、26 条边的确定性图网络：环形骨架加三处枢纽的弦边，信号粒子沿边流动。',
    technique:
      'connectionNetwork3D() 以固定种子构建 Points 与 LineSegments，信号由动态 BufferAttribute 推进；speed 与 signals 改动会 dispose 后重建 SceneHandle。lite 档与无 WebGL 环境退化为渐变静态面。',
    source: 'connectionNetwork3D() · engine/src/motion/three-lines.ts',
    simulated: true,
    params: [
      {
        kind: 'range',
        key: 'speed',
        label: 'Speed',
        min: 0.2,
        max: 2.4,
        step: 0.1,
        value: 1,
        format: (value) => `${value.toFixed(1)}x`,
      },
      {
        kind: 'buttons',
        key: 'signals',
        label: 'Signals',
        value: 'on',
        options: [
          { value: 'on', label: 'On' },
          { value: 'off', label: 'Off' },
        ],
      },
    ],
    mount: mountNetwork,
  },
  {
    id: 'kinetic-type',
    title: 'Kinetic Typography',
    latin: 'DOM / SEGMENTED TYPE',
    tag: 'DOM',
    description:
      '中文标题与英文复句分两行逐词入场；CJK 词级切分由 Intl.Segmenter 自动完成。',
    technique:
      'kineticText({split:"word"}) 把词切成行内 span，原位入场，版式不跳动；rise / blur / wave / mask 变体切换时 dispose 并以新变体重建，随后 replay。',
    source: 'kineticText() · engine/src/motion/kinetic.ts',
    params: [
      {
        kind: 'buttons',
        key: 'variant',
        label: 'Variant',
        value: 'rise',
        options: [
          { value: 'rise', label: 'Rise' },
          { value: 'blur', label: 'Blur' },
          { value: 'wave', label: 'Wave' },
          { value: 'mask', label: 'Mask' },
        ],
      },
    ],
    mount: mountKinetic,
  },
  {
    id: 'scroll-timeline',
    title: 'Scroll-driven Timeline',
    latin: 'SCROLL / TIMELINE',
    tag: 'DOM',
    description:
      '页面滚动进度映射到四个阶段：ORIENT / PARALLAX / REVEAL / SETTLE，配进度线与数字读数。',
    technique:
      'createScrollMotion() 在卡片内 260% 高度的隐形标尺上注册 timeline 与 onProgress 记录；视差球 18px，阶段行由 reveal() 入场；pause() 解绑全部滚动记录，play() 重新绑定。',
    source: 'createScrollMotion() · engine/src/motion/scroll.ts',
    params: [
      {
        kind: 'range',
        key: 'parallax',
        label: 'Parallax',
        min: 0,
        max: 60,
        step: 2,
        value: 18,
        format: (value) => `${value}px`,
      },
    ],
    mount: mountScrollTimeline,
  },
  {
    id: 'particle-dissolve',
    title: 'Particle Dissolve Transition',
    latin: 'CINEMATIC / DISSOLVE',
    tag: 'CANVAS 2D',
    description: 'A/B 两个画面之间的粒子溶解转场，时长可调，结束后自动换幕。',
    technique:
      'playCinematicTransition({name:"dissolve", palette, duration}) 在引擎时钟上以 Canvas 绘制聚散粒子；DURATION 参数实时生效，pause() 走 playback.skip() 直接落幕，reset() 恢复 A 面板。',
    source: 'playCinematicTransition() · engine/src/motion/cinematic.ts',
    params: [
      {
        kind: 'range',
        key: 'duration',
        label: 'DURATION',
        min: 400,
        max: 1200,
        step: 50,
        value: 900,
        format: (value) => `${value} ms`,
      },
    ],
    mount: mountDissolve,
  },
  {
    id: 'camera-transition',
    title: '3D Camera Transition',
    latin: 'THREE / CAMERA',
    tag: 'WEBGL',
    description: '四条流动曲线的三维场景，相机在 FAR 与 NEAR 之间缓动推进。',
    technique:
      'flowCurves({curves:4}) 在引擎帧内对 camera.position.z 做缓动；near/far 按钮设置目标进度 1/0，play/pause 用 setActive() 启停 stage ticker。',
    source: 'flowCurves() · engine/src/motion/three-lines.ts',
    params: [
      {
        kind: 'buttons',
        key: 'camera',
        label: 'Camera',
        value: 'far',
        options: [
          { value: 'near', label: 'Near' },
          { value: 'far', label: 'Far' },
        ],
      },
    ],
    mount: mountCameraTransition,
  },
];
