import * as THREE from 'three';
import { clamp, h } from '../dom';
import { createStage, webglAvailable } from '../three';
import type { Stage } from '../three';
import type { SceneHandle } from '../scenes';
import type { DeckSlideContext } from '../types';
import { TIER_LIMITS, dprCap, scaleCount } from './quality';
import { createRandom } from './noise';
import { cssColor } from './surface';
import type { QualityTier } from './types';

const DEFAULT_PALETTE = ['#0d5c50', '#c98a2e', '#e8dfc9', '#8fb9c9', '#b06c24'];
const STATIC_TIME = 1.6;

const FLOW_VERTEX = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FLOW_FRAGMENT = `
precision highp float;
uniform float uTime;
uniform float uRepeat;
uniform float uProgress;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
varying vec2 vUv;

void main() {
  float flow = fract(vUv.x * uRepeat - uTime);
  float band = smoothstep(0.0, 0.12, flow) * (1.0 - smoothstep(0.18, 0.36, flow));
  vec3 col = mix(uColorA, uColorB, smoothstep(0.0, 0.75, vUv.x));
  col = mix(col, uColorC, 0.22 + 0.22 * sin(vUv.x * 12.566 + uTime * 0.8));
  float alpha = 0.05 + band * (0.45 + uProgress * 0.35);
  float gain = 0.75 + uProgress * 0.9;
  gl_FragColor = vec4(col * gain, alpha);
}
`;

type BuiltHost =
  | { el: HTMLElement; canvas: HTMLCanvasElement; stage: Stage; fallback: null }
  | { el: HTMLElement; canvas: null; stage: null; fallback: HTMLElement };

interface HostOptions {
  className?: string;
  ariaLabel?: string;
  fallbackStyle: string;
  position: [number, number, number];
  controls?: boolean;
}

function paletteFor(host: HTMLElement, palette?: string[]): string[] {
  if (palette && palette.length) return palette;
  return [
    cssColor(host, '--accent', DEFAULT_PALETTE[0]),
    cssColor(host, '--accent-2', DEFAULT_PALETTE[1]),
    cssColor(host, '--fg', DEFAULT_PALETTE[2]),
    DEFAULT_PALETTE[3],
    DEFAULT_PALETTE[4],
  ];
}

function buildHost(ctx: DeckSlideContext, host: HTMLElement, options: HostOptions): BuiltHost {
  // Keep sizing self-contained when the page CSS omits the .scene rules.
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const canvas = h('canvas', {
    class: 'scene__canvas',
    'aria-hidden': 'true',
    style: { display: 'block', width: '100%', height: '100%' },
  });
  const fallback = h('div', {
    class: 'scene__fallback',
    'aria-hidden': 'true',
    style: {
      position: 'absolute',
      top: '0',
      right: '0',
      bottom: '0',
      left: '0',
      background: options.fallbackStyle,
    },
  });
  const el = h(
    'div',
    {
      class: `scene motion-three${options.className ? ` ${options.className}` : ''}`,
      role: 'img',
      'aria-label': options.ariaLabel ?? '动态三维场景',
      style: {
        position: 'absolute',
        top: '0',
        right: '0',
        bottom: '0',
        left: '0',
        overflow: 'hidden',
      },
    },
    canvas,
    fallback,
  );
  host.append(el);

  const tier = ctx.motion.tier;
  if (!TIER_LIMITS[tier].webgl || ctx.quality === 'lite' || !webglAvailable()) {
    canvas.remove();
    el.dataset.mode = 'fallback';
    return { el, canvas: null, stage: null, fallback };
  }

  try {
    const stage = createStage(ctx, canvas, {
      controls: options.controls ?? false,
      position: options.position,
      target: [0, 0, 0],
      background: null,
    });
    fallback.remove();
    el.dataset.mode = 'webgl';
    return { el, canvas, stage, fallback: null };
  } catch {
    canvas.remove();
    el.dataset.mode = 'fallback';
    el.append(fallback);
    return { el, canvas: null, stage: null, fallback };
  }
}

function fallbackHandle(ctx: DeckSlideContext, el: HTMLElement, fallback: HTMLElement): SceneHandle {
  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    ctx.signal.removeEventListener('abort', dispose);
    el.remove();
  };
  ctx.signal.addEventListener('abort', dispose, { once: true });
  return {
    el,
    canvas: null,
    stage: null,
    fallback,
    setProgress: (value) => {
      if (disposed) return;
      fallback.style.opacity = String(0.72 + clamp(value, 0, 1) * 0.28);
    },
    setActive: (active) => {
      if (disposed) return;
      el.dataset.active = active ? 'true' : 'false';
    },
    dispose,
  };
}

interface MotionChangeDetail {
  tier?: QualityTier;
  reduced?: boolean;
}

/* -------------------------------------------------------------- flow curves */

export interface FlowCurvesOptions {
  curves?: number;
  points?: number;
  radius?: number;
  palette?: string[];
  speed?: number;
  className?: string;
  controls?: boolean;
  ariaLabel?: string;
}

export function flowCurves(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: FlowCurvesOptions = {},
): SceneHandle {
  const palette = paletteFor(host, options.palette);
  let tier = ctx.motion.tier;
  const built = buildHost(ctx, host, {
    className: options.className,
    ariaLabel: options.ariaLabel ?? '流动曲线三维场景',
    fallbackStyle: `radial-gradient(ellipse at 50% 42%, ${palette[0]} 0%, ${
      palette[2] ?? palette[0]
    } 58%, ${palette[1]} 100%)`,
    position: [0, 0.35, 6.8],
    controls: options.controls,
  });
  if (!built.stage) return fallbackHandle(ctx, built.el, built.fallback);
  const stage = built.stage;

  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const uTime = { value: 0 };
  const uProgress = { value: 0 };

  const curveCount = Math.round(clamp(options.curves ?? scaleCount(8, tier, 3, 6), 3, 6));
  const pointCount = Math.round(clamp(options.points ?? 9, 4, 16));
  const radial = Math.round(clamp(TIER_LIMITS[tier].links * 10, 6, 10));
  const tubular = Math.round(clamp(TIER_LIMITS[tier].particles * 260, 160, 260));
  const tubeRadius = clamp(options.radius ?? 0.055, 0.015, 0.2);
  const speed = clamp(options.speed ?? 1, 0, 4);
  const rand = createRandom(20261208);

  for (let index = 0; index < curveCount; index += 1) {
    const ring = 1.35 + rand() * 1.05;
    const wobble = 0.16 + rand() * 0.32;
    const lift = 0.35 + rand() * 1.0;
    const twist = rand() * Math.PI * 2;
    const flatten = 0.62 + rand() * 0.3;
    const controls: THREE.Vector3[] = [];
    for (let p = 0; p < pointCount; p += 1) {
      const t = (p / pointCount) * Math.PI * 2;
      const r = ring + Math.sin(t * 2 + twist) * wobble;
      controls.push(
        new THREE.Vector3(
          Math.cos(t + twist * 0.6) * r,
          Math.sin(t * 3 + twist) * lift,
          Math.sin(t + twist * 0.6) * r * flatten,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(controls, true, 'catmullrom', 0.5);
    const geometry = new THREE.TubeGeometry(
      curve,
      tubular,
      tubeRadius * (0.75 + rand() * 0.5),
      radial,
      true,
    );
    const material = new THREE.ShaderMaterial({
      vertexShader: FLOW_VERTEX,
      fragmentShader: FLOW_FRAGMENT,
      uniforms: {
        uTime,
        uProgress,
        uRepeat: { value: 2.2 + index * 0.55 },
        uColorA: { value: new THREE.Color(palette[index % palette.length]) },
        uColorB: { value: new THREE.Color(palette[(index + 1) % palette.length]) },
        uColorC: { value: new THREE.Color(palette[(index + 2) % palette.length]) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.set((rand() - 0.5) * 0.5, (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.5);
    mesh.frustumCulled = false;
    group.add(mesh);
    geometries.push(geometry);
    materials.push(material);
  }
  stage.scene.add(group);

  const camera = stage.camera;
  const pointer = ctx.motion.pointer;
  const baseZ = 6.8;
  const orbit = Boolean(options.controls) && !ctx.motion.reduced;
  let disposed = false;
  let active = true;
  let reduced = ctx.motion.reduced || ctx.reducedMotion;
  let progress = reduced ? 0.4 : 0;
  let target = progress;

  const frame = (dt: number, elapsed: number, settled = false): void => {
    progress = settled ? target : progress + (target - progress) * Math.min(1, dt * 4.5);
    const t = elapsed * speed;
    uTime.value = t % 512;
    uProgress.value = progress;
    group.rotation.y = t * 0.12 + progress * 0.55;
    group.rotation.x = Math.sin(t * 0.17) * 0.1;
    group.rotation.z = Math.sin(t * 0.11) * 0.06;
    if (orbit) return; // OrbitControls owns the camera when enabled.
    const k = Math.min(1, dt * 2.4);
    const px = reduced ? 0 : pointer.x;
    const py = reduced ? 0 : pointer.y;
    camera.position.x += (px * 0.75 - camera.position.x) * k;
    camera.position.y += (0.32 - py * 0.52 - camera.position.y) * k;
    camera.position.z = baseZ - progress * 1.8;
    camera.lookAt(0, 0, 0);
  };
  stage.setOnFrame((dt, elapsed) => frame(dt, elapsed));

  const onMotionChange = (event: Event): void => {
    if (disposed) return;
    const detail = (event as CustomEvent<MotionChangeDetail | undefined>).detail;
    if (!detail) return;
    if (detail.tier && detail.tier !== tier) {
      tier = detail.tier;
      stage.renderer.setPixelRatio(dprCap(tier));
      stage.resize();
      if (reduced) {
        frame(0, STATIC_TIME, true);
        stage.render();
      }
    }
    if (typeof detail.reduced === 'boolean' && detail.reduced !== reduced) {
      reduced = detail.reduced;
      if (reduced) {
        stage.stop();
        frame(0, STATIC_TIME, true);
        stage.render();
      } else if (active) {
        stage.start();
      }
    }
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('opensci:motionchange', onMotionChange);
    ctx.signal.removeEventListener('abort', dispose);
    stage.stop();
    stage.dispose();
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
    built.el.remove();
  };

  window.addEventListener('opensci:motionchange', onMotionChange);
  ctx.signal.addEventListener('abort', dispose, { once: true });

  if (reduced) {
    frame(0, STATIC_TIME, true);
    stage.start();
    stage.stop();
    stage.render();
  } else {
    stage.start();
  }

  return {
    el: built.el,
    canvas: built.canvas,
    stage,
    fallback: null,
    setProgress: (value) => {
      if (disposed) return;
      target = clamp(value, 0, 1);
      if (reduced) {
        frame(0, STATIC_TIME, true);
        stage.render();
      }
    },
    setActive: (value) => {
      if (disposed) return;
      active = value;
      if (reduced) return;
      if (value) stage.start();
      else stage.stop();
    },
    dispose,
  };
}

/* -------------------------------------------------------- connection network */

export interface ThreeNetworkOptions {
  nodes: Array<{ id: string; x: number; y: number; z: number; weight?: number }>;
  edges: Array<{ from: string; to: string }>;
  palette?: string[];
  speed?: number;
  className?: string;
  ariaLabel?: string;
  signals?: boolean;
}

export function connectionNetwork3D(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: ThreeNetworkOptions,
): SceneHandle {
  const palette = paletteFor(host, options.palette);
  let tier = ctx.motion.tier;
  const built = buildHost(ctx, host, {
    className: options.className,
    ariaLabel: options.ariaLabel ?? '三维连接网络场景',
    fallbackStyle: `radial-gradient(circle at 42% 32%, ${palette[0]} 0%, ${palette[1]} 55%, ${
      palette[2] ?? palette[0]
    } 100%)`,
    position: [0, 0.4, 7.2],
  });
  if (!built.stage) return fallbackHandle(ctx, built.el, built.fallback);
  const stage = built.stage;

  const nodes = options.nodes ?? [];
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const series = palette.map((color) => new THREE.Color(color));
  const byId = new Map<string, THREE.Vector3>();
  const nodePositions = new Float32Array(nodes.length * 3);
  const nodeColors = new Float32Array(nodes.length * 3);
  let span = 0.5;

  nodes.forEach((node, index) => {
    const position = new THREE.Vector3(node.x, node.y, node.z);
    byId.set(node.id, position);
    nodePositions[index * 3] = node.x;
    nodePositions[index * 3 + 1] = node.y;
    nodePositions[index * 3 + 2] = node.z;
    span = Math.max(span, position.length());
    const weight = clamp(node.weight ?? 0.5, 0, 1);
    const color =
      series[Math.min(series.length - 1, Math.round(weight * (series.length - 1)))] ?? series[0];
    nodeColors[index * 3] = color.r;
    nodeColors[index * 3 + 1] = color.g;
    nodeColors[index * 3 + 2] = color.b;
  });

  const nodeGeometry = new THREE.BufferGeometry();
  nodeGeometry.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
  nodeGeometry.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));
  const nodeBase = 0.06 * span + 0.05;
  const nodeMaterial = new THREE.PointsMaterial({
    size: nodeBase,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  group.add(new THREE.Points(nodeGeometry, nodeMaterial));
  geometries.push(nodeGeometry);
  materials.push(nodeMaterial);

  const pairs: Array<{ a: THREE.Vector3; b: THREE.Vector3 }> = [];
  for (const edge of options.edges ?? []) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b || a === b) continue;
    pairs.push({ a, b });
  }

  let edgeMaterial: THREE.LineBasicMaterial | null = null;
  let signalMaterial: THREE.PointsMaterial | null = null;
  let signalGeometry: THREE.BufferGeometry | null = null;
  let signalPositions: Float32Array | null = null;
  const signals: Array<{ a: THREE.Vector3; b: THREE.Vector3; phase: number; rate: number }> = [];

  if (pairs.length) {
    const edgePositions = new Float32Array(pairs.length * 6);
    const edgeColors = new Float32Array(pairs.length * 6);
    pairs.forEach((pair, index) => {
      const base = index * 6;
      edgePositions[base] = pair.a.x;
      edgePositions[base + 1] = pair.a.y;
      edgePositions[base + 2] = pair.a.z;
      edgePositions[base + 3] = pair.b.x;
      edgePositions[base + 4] = pair.b.y;
      edgePositions[base + 5] = pair.b.z;
      const colorA = series[index % series.length] ?? series[0];
      const colorB = series[(index + 1) % series.length] ?? series[0];
      edgeColors[base] = colorA.r;
      edgeColors[base + 1] = colorA.g;
      edgeColors[base + 2] = colorA.b;
      edgeColors[base + 3] = colorB.r;
      edgeColors[base + 4] = colorB.g;
      edgeColors[base + 5] = colorB.b;
    });
    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
    edgeGeometry.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));
    edgeMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));
    geometries.push(edgeGeometry);
    materials.push(edgeMaterial);

    if (options.signals !== false) {
      const rand = createRandom(5150);
      const signalCount = Math.min(scaleCount(28, tier, 4, 80), pairs.length * 2);
      const positions = new Float32Array(signalCount * 3);
      const colors = new Float32Array(signalCount * 3);
      for (let i = 0; i < signalCount; i += 1) {
        const pair = pairs[Math.floor(rand() * pairs.length)];
        const phase = rand();
        signals.push({ a: pair.a, b: pair.b, phase, rate: 0.1 + rand() * 0.22 });
        positions[i * 3] = pair.a.x + (pair.b.x - pair.a.x) * phase;
        positions[i * 3 + 1] = pair.a.y + (pair.b.y - pair.a.y) * phase;
        positions[i * 3 + 2] = pair.a.z + (pair.b.z - pair.a.z) * phase;
        const color = series[(i + 2) % series.length] ?? series[0];
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }
      signalPositions = positions;
      signalGeometry = new THREE.BufferGeometry();
      const positionAttr = new THREE.BufferAttribute(positions, 3);
      positionAttr.setUsage(THREE.DynamicDrawUsage);
      signalGeometry.setAttribute('position', positionAttr);
      signalGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      signalMaterial = new THREE.PointsMaterial({
        size: 0.022 * span + 0.025,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      group.add(new THREE.Points(signalGeometry, signalMaterial));
      geometries.push(signalGeometry);
      materials.push(signalMaterial);
    }
  }
  stage.scene.add(group);

  const camera = stage.camera;
  const fit = (span / Math.sin((camera.fov * Math.PI) / 360)) * 1.08;
  camera.position.set(0, span * 0.22, fit);
  camera.lookAt(0, 0, 0);

  const speed = clamp(options.speed ?? 1, 0, 4);
  let disposed = false;
  let active = true;
  let reduced = ctx.motion.reduced || ctx.reducedMotion;
  let progress = reduced ? 0.55 : 0;
  let target = progress;

  const updateSignals = (dt: number): void => {
    if (!signalGeometry || !signalPositions || !signals.length) return;
    const positions = signalPositions;
    for (let i = 0; i < signals.length; i += 1) {
      const signal = signals[i];
      signal.phase = (signal.phase + dt * signal.rate * speed) % 1;
      const base = i * 3;
      positions[base] = signal.a.x + (signal.b.x - signal.a.x) * signal.phase;
      positions[base + 1] = signal.a.y + (signal.b.y - signal.a.y) * signal.phase;
      positions[base + 2] = signal.a.z + (signal.b.z - signal.a.z) * signal.phase;
    }
    (signalGeometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  };

  const frame = (dt: number, elapsed: number, settled = false): void => {
    progress = settled ? target : progress + (target - progress) * Math.min(1, dt * 4);
    const t = elapsed * speed;
    group.rotation.y = t * 0.1;
    group.rotation.x = Math.sin(t * 0.08) * 0.06;
    nodeMaterial.size = nodeBase * (0.8 + progress * 0.5);
    nodeMaterial.opacity = 0.7 + progress * 0.28;
    if (edgeMaterial) edgeMaterial.opacity = 0.13 + progress * 0.22;
    if (signalMaterial) signalMaterial.opacity = 0.4 + progress * 0.5;
    updateSignals(dt);
  };
  stage.setOnFrame((dt, elapsed) => frame(dt, elapsed));

  const onMotionChange = (event: Event): void => {
    if (disposed) return;
    const detail = (event as CustomEvent<MotionChangeDetail | undefined>).detail;
    if (!detail) return;
    if (detail.tier && detail.tier !== tier) {
      tier = detail.tier;
      stage.renderer.setPixelRatio(dprCap(tier));
      stage.resize();
      if (reduced) {
        frame(0, STATIC_TIME, true);
        stage.render();
      }
    }
    if (typeof detail.reduced === 'boolean' && detail.reduced !== reduced) {
      reduced = detail.reduced;
      if (reduced) {
        stage.stop();
        frame(0, STATIC_TIME, true);
        stage.render();
      } else if (active) {
        stage.start();
      }
    }
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('opensci:motionchange', onMotionChange);
    ctx.signal.removeEventListener('abort', dispose);
    stage.stop();
    stage.dispose();
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
    built.el.remove();
  };

  window.addEventListener('opensci:motionchange', onMotionChange);
  ctx.signal.addEventListener('abort', dispose, { once: true });

  if (reduced) {
    frame(0, STATIC_TIME, true);
    stage.start();
    stage.stop();
    stage.render();
  } else {
    stage.start();
  }

  return {
    el: built.el,
    canvas: built.canvas,
    stage,
    fallback: null,
    setProgress: (value) => {
      if (disposed) return;
      target = clamp(value, 0, 1);
      if (reduced) {
        frame(0, STATIC_TIME, true);
        stage.render();
      }
    },
    setActive: (value) => {
      if (disposed) return;
      active = value;
      if (reduced) return;
      if (value) stage.start();
      else stage.stop();
    },
    dispose,
  };
}
