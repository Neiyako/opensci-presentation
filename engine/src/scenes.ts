import * as THREE from 'three';
import { h } from './dom';
import { createStage, webglAvailable } from './three';
import type { Stage } from './three';
import type { DeckSlideContext } from './types';
import { TIER_LIMITS, scaleCount } from './motion/quality';

export interface SceneOptions {
  /** Dominant colors; the first is used by the CSS fallback. */
  palette?: string[];
  /** Density multiplier; defaults adapt to ctx.quality. */
  count?: number;
  speed?: number;
  /** Pointer parallax on the camera (desktop only). */
  parallax?: boolean;
  /** Enable OrbitControls so the viewer can drag the scene. */
  draggable?: boolean;
  className?: string;
  ariaLabel?: string;
}

export interface SceneHandle {
  el: HTMLElement;
  canvas: HTMLCanvasElement | null;
  stage: Stage | null;
  fallback: HTMLElement | null;
  /** 0..1 — drives camera, reveal or data state. */
  setProgress(progress: number): void;
  setActive(active: boolean): void;
  dispose(): void;
}

const DEFAULT_PALETTE = ['#0d5c50', '#c98a2e', '#e8dfc9', '#8fb9c9', '#b06c24'];

function sceneHost(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: SceneOptions,
  fallbackStyle: string,
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const canvas = h('canvas', {
    class: 'scene__canvas',
    'aria-hidden': 'true',
  }) as HTMLCanvasElement;
  const fallback = h('div', {
    class: 'scene__fallback',
    'aria-hidden': 'true',
    style: { background: fallbackStyle },
  });
  const el = h(
    'div',
    {
      class: `scene${options.className ? ` ${options.className}` : ''}`,
      'data-interactive': '',
      role: 'img',
      'aria-label': options.ariaLabel ?? '动态三维场景',
    },
    canvas,
    fallback,
  );
  host.append(el);

  const usable = webglAvailable() && TIER_LIMITS[ctx.quality].webgl;
  if (!usable) {
    canvas.remove();
    el.dataset.mode = 'fallback';
    return {
      el,
      canvas: null,
      stage: null,
      fallback,
      setProgress: () => undefined,
      setActive: () => undefined,
      dispose: () => el.remove(),
    };
  }
  fallback.remove();
  el.dataset.mode = 'webgl';

  let stage: Stage;
  try {
    stage = createStage(ctx, canvas, {
      controls: options.draggable === true,
      position: [0, 0.8, 6.4],
      target: [0, 0, 0],
      background: null,
    });
  } catch {
    canvas.remove();
    el.dataset.mode = 'fallback';
    el.append(fallback);
    return {
      el,
      canvas: null,
      stage: null,
      fallback,
      setProgress: () => undefined,
      setActive: () => undefined,
      dispose: () => el.remove(),
    };
  }

  const clock = { elapsed: 0, active: true };
  const onVisibility = (): void => {
    if (document.hidden) stage.stop();
    else if (clock.active) stage.start();
  };
  document.addEventListener('visibilitychange', onVisibility);
  ctx.signal.addEventListener('abort', () =>
    document.removeEventListener('visibilitychange', onVisibility),
  );

  return {
    el,
    canvas,
    stage,
    fallback: null,
    setProgress: () => undefined,
    setActive: (active) => {
      clock.active = active;
      if (active) stage.start();
      else stage.stop();
    },
    dispose: () => {
      stage.stop();
      stage.dispose();
      el.remove();
    },
  };
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    const candidate = object as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    candidate.geometry?.dispose();
    const materials = Array.isArray(candidate.material)
      ? candidate.material
      : candidate.material
        ? [candidate.material]
        : [];
    for (const material of materials) {
      for (const value of Object.values(material as unknown as Record<string, unknown>)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

function colorSeries(palette: string[], count: number): THREE.Color[] {
  return Array.from({ length: count }, (_, i) => {
    const color = new THREE.Color(palette[i % palette.length]);
    return color;
  });
}

/* ---------------------------------------------------------- particle field */

export interface ParticleFieldOptions extends SceneOptions {
  shape?: 'helix' | 'sphere' | 'torus';
}

export function particleField(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: ParticleFieldOptions = {},
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const handle = sceneHost(
    ctx,
    host,
    options,
    `radial-gradient(ellipse at 50% 40%, ${palette[0]} 0%, #0b100f 70%)`,
  );
  if (!handle.stage) return handle;

  const base = options.count ?? 2200;
  const count = Math.max(120, Math.round(ctx.reducedMotion ? base * 0.4 : scaleCount(base, ctx.quality)));
  const shape = options.shape ?? 'helix';
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const series = colorSeries(palette, 7);
  let state = 20261207;
  const rand = (): number => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };

  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    let x = 0;
    let y = 0;
    let z = 0;
    if (shape === 'sphere') {
      const phi = Math.acos(1 - 2 * t);
      const theta = Math.PI * 2 * 2.399963 * i;
      const r = 2.2 + (rand() - 0.5) * 0.12;
      x = Math.sin(phi) * Math.cos(theta) * r;
      y = Math.cos(phi) * r;
      z = Math.sin(phi) * Math.sin(theta) * r;
    } else if (shape === 'torus') {
      const angle = t * Math.PI * 2;
      const tube = rand() * Math.PI * 2;
      const R = 2.1;
      const r = 0.55 + rand() * 0.16;
      x = (R + r * Math.cos(tube)) * Math.cos(angle);
      y = r * Math.sin(tube);
      z = (R + r * Math.cos(tube)) * Math.sin(angle);
    } else {
      const angle = t * Math.PI * 10;
      const radius = 0.7 + t * 2.6 + (rand() - 0.5) * 0.16;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius * 0.55;
      y = (t - 0.5) * 4.2 + Math.sin(angle * 2) * 0.16;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    const color = series[Math.min(series.length - 1, Math.floor(t * series.length + rand() * 0.4))];
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: ctx.quality === 'high' ? 0.05 : 0.065,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  handle.stage.scene.add(points);

  const speed = options.speed ?? 1;
  let progress = 0;
  let targetProgress = 0;
  const mouse = { x: 0, y: 0 };
  if (options.parallax !== false && !ctx.reducedMotion) {
    const onMove = (event: PointerEvent): void => {
      mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true, signal: ctx.signal });
  }

  const camera = handle.stage.camera;
  handle.stage.setOnFrame((dt, elapsed) => {
    progress += (targetProgress - progress) * Math.min(1, dt * 5);
    points.rotation.y = elapsed * 0.12 * speed + progress * 0.8;
    points.rotation.x = Math.sin(elapsed * 0.18) * 0.1;
    camera.position.x += (mouse.x * 0.9 - camera.position.x) * Math.min(1, dt * 1.5);
    camera.position.y += (0.8 - mouse.y * 0.55 - camera.position.y) * Math.min(1, dt * 1.5);
    camera.lookAt(0, 0, 0);
    if (!ctx.reducedMotion) {
      const positionsAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
      if (shape === 'helix' && elapsed % 0.08 < dt) {
        const arr = positionsAttr.array as Float32Array;
        for (let i = 0; i < count; i += 1) {
          arr[i * 3 + 1] = positions[i * 3 + 1] + Math.sin(elapsed * 0.6 + i * 0.05) * 0.03;
        }
        positionsAttr.needsUpdate = true;
      }
    }
  });

  handle.setProgress = (value) => {
    targetProgress = Math.max(0, Math.min(1, value));
  };
  handle.setActive = (active) => {
    if (active) handle.stage?.start();
    else handle.stage?.stop();
  };

  if (ctx.reducedMotion) {
    handle.stage.start();
    handle.stage.stop();
    handle.stage.render();
  } else {
    handle.stage.start();
  }

  const baseDispose = handle.dispose;
  handle.dispose = () => {
    disposeObject(points);
    baseDispose();
  };
  return handle;
}

/* -------------------------------------------------------- shader background */

const SHADER_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SHADER_FRAG = `
precision highp float;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uProgress;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float t = uTime * 0.045;
  vec2 p = uv * 3.2 + vec2(t, -t * 0.7);
  p += (uMouse - 0.5) * 0.25;
  float n = fbm(p + fbm(p * 1.7 + t));
  float n2 = fbm(uv * 6.0 - vec2(t * 0.8, t * 0.5) + n * 1.4);
  float curtain = smoothstep(0.2, 0.9, n + n2 * 0.35 + uProgress * 0.18);
  vec3 col = mix(uColorA, uColorB, curtain);
  col = mix(col, uColorC, smoothstep(0.62, 0.98, n2 + uProgress * 0.22));
  float edge = smoothstep(0.28, 0.92, length(uv - 0.5));
  col *= 1.0 - edge * 0.42;
  float grain = fract(sin(dot(uv * 1400.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += (grain - 0.5) * 0.028;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function shaderBackground(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: SceneOptions = {},
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const handle = sceneHost(
    ctx,
    host,
    options,
    `radial-gradient(ellipse at 30% 20%, ${palette[0]} 0%, ${palette[1]} 45%, #0a0f0e 100%)`,
  );
  if (!handle.stage) return handle;

  const scene = handle.stage.scene;
  const camera = handle.stage.camera;
  const geometry = new THREE.PlaneGeometry(2, 2, 1, 1);
  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uColorA: { value: new THREE.Color(palette[0]) },
    uColorB: { value: new THREE.Color(palette[1] ?? palette[0]) },
    uColorC: { value: new THREE.Color(palette[2] ?? palette[1] ?? palette[0]) },
    uProgress: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: SHADER_VERT,
    fragmentShader: SHADER_FRAG,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(geometry, material);
  plane.frustumCulled = false;
  scene.add(plane);

  const fit = (): void => {
    const distance = 2;
    const height = 2 * Math.tan((camera.fov * Math.PI) / 360) * distance;
    const width = height * camera.aspect;
    plane.scale.set(width / 2, height / 2, 1);
    plane.position.set(0, 0, 0);
  };
  fit();
  camera.position.set(0, 0, 2);
  camera.lookAt(0, 0, 0);

  const resize = (): void => fit();
  window.addEventListener('resize', resize, { passive: true, signal: ctx.signal });
  const resizeObserver = new ResizeObserver(() => fit());
  resizeObserver.observe(handle.el);
  ctx.signal.addEventListener('abort', () => resizeObserver.disconnect());

  const mouse = { x: 0.5, y: 0.5 };
  if (options.parallax !== false && !ctx.reducedMotion) {
    const onMove = (event: PointerEvent): void => {
      mouse.x = event.clientX / window.innerWidth;
      mouse.y = 1 - event.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', onMove, { passive: true, signal: ctx.signal });
  }

  handle.stage.setOnFrame((_dt, elapsed) => {
    uniforms.uTime.value = elapsed * (options.speed ?? 1);
    uniforms.uMouse.value.x += (mouse.x - uniforms.uMouse.value.x) * 0.04;
    uniforms.uMouse.value.y += (mouse.y - uniforms.uMouse.value.y) * 0.04;
  });

  handle.setProgress = (value) => {
    uniforms.uProgress.value = Math.max(0, Math.min(1, value));
  };
  handle.setActive = (active) => {
    if (active) handle.stage?.start();
    else handle.stage?.stop();
  };

  if (ctx.reducedMotion) {
    handle.stage.render();
  } else {
    handle.stage.start();
  }

  const baseDispose = handle.dispose;
  handle.dispose = () => {
    resizeObserver.disconnect();
    disposeObject(plane);
    baseDispose();
  };
  return handle;
}

/* ------------------------------------------------------------- wire object */

export interface WireOptions extends SceneOptions {
  geometry?: 'knot' | 'icosa' | 'torus';
}

export function wireObject(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: WireOptions = {},
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const handle = sceneHost(
    ctx,
    host,
    options,
    `radial-gradient(circle at 50% 50%, ${palette[1]} 0%, #0b100f 68%)`,
  );
  if (!handle.stage) return handle;

  const geometry =
    options.geometry === 'icosa'
      ? new THREE.IcosahedronGeometry(1.75, 2)
      : options.geometry === 'torus'
        ? new THREE.TorusGeometry(1.7, 0.42, 24, 64)
        : new THREE.TorusKnotGeometry(1.45, 0.34, 160, 24, 2, 3);
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(palette[0]),
    wireframe: true,
    transparent: true,
    opacity: 0.58,
  });
  const mesh = new THREE.Mesh(geometry, material);
  handle.stage.scene.add(mesh);

  const inner = new THREE.Mesh(
    geometry.clone(),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(palette[1] ?? palette[0]),
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    }),
  );
  inner.scale.setScalar(0.72);
  mesh.add(inner);

  let progress = 0;
  let target = 0;
  const speed = options.speed ?? 1;
  handle.stage.setOnFrame((dt, elapsed) => {
    progress += (target - progress) * Math.min(1, dt * 4);
    mesh.rotation.y = elapsed * 0.22 * speed;
    mesh.rotation.x = 0.36 + Math.sin(elapsed * 0.2) * 0.08;
    inner.rotation.y = -elapsed * 0.35;
    const scale = 1 + progress * 0.16;
    mesh.scale.setScalar(scale);
    handle.stage!.camera.position.z = 5.6 - progress * 1.1;
  });

  handle.setProgress = (value) => {
    target = Math.max(0, Math.min(1, value));
  };
  handle.setActive = (active) => {
    if (active) handle.stage?.start();
    else handle.stage?.stop();
  };

  if (ctx.reducedMotion) handle.stage.render();
  else handle.stage.start();

  const baseDispose = handle.dispose;
  handle.dispose = () => {
    disposeObject(mesh);
    baseDispose();
  };
  return handle;
}

/* ----------------------------------------------------------- data sculpture */

export interface DataSculptureOptions extends SceneOptions {
  values: number[];
  labels?: string[];
}

export function dataSculpture(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: DataSculptureOptions,
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const handle = sceneHost(
    ctx,
    host,
    options,
    `linear-gradient(180deg, #0b100f 0%, ${palette[0]} 100%)`,
  );
  if (!handle.stage) return handle;

  const values = options.values.length ? options.values : [1];
  const max = Math.max(...values.map((v) => Math.abs(v)), 1e-6);
  const count = values.length;
  const geometry = new THREE.BoxGeometry(0.16, 1, 0.16);
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.42,
    metalness: 0.18,
    vertexColors: false,
  });
  const bars = new THREE.InstancedMesh(geometry, material, count);
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colors = colorSeries(palette, count);
  bars.setColorAt(0, colors[0]);
  const dummy = new THREE.Object3D();
  const radius = 1.8;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    dummy.scale.set(1, 0.001, 1);
    dummy.rotation.y = -angle;
    dummy.updateMatrix();
    bars.setMatrixAt(i, dummy.matrix);
    bars.setColorAt(i, colors[i % colors.length]);
  }
  bars.instanceMatrix.needsUpdate = true;
  if (bars.instanceColor) bars.instanceColor.needsUpdate = true;

  const group = new THREE.Group();
  group.add(bars);
  handle.stage.scene.add(group);
  handle.stage.scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const light = new THREE.DirectionalLight(0xffffff, 2.1);
  light.position.set(3, 6, 4);
  handle.stage.scene.add(light);
  const rim = new THREE.PointLight(new THREE.Color(palette[1] ?? palette[0]), 18, 18);
  rim.position.set(-4, 2, -4);
  handle.stage.scene.add(rim);

  let progress = 0;
  let target = 0;
  const speed = options.speed ?? 1;
  handle.stage.setOnFrame((dt, elapsed) => {
    progress += (target - progress) * Math.min(1, dt * 4.5);
    group.rotation.y = elapsed * 0.16 * speed;
    for (let i = 0; i < count; i += 1) {
      const value = Math.abs(values[i]) / max;
      const height = 0.08 + value * 2.6 * progress;
      const angle = (i / count) * Math.PI * 2;
      dummy.position.set(Math.cos(angle) * radius, height / 2 - 1.2, Math.sin(angle) * radius);
      dummy.scale.set(1, height, 1);
      dummy.rotation.y = -angle;
      dummy.updateMatrix();
      bars.setMatrixAt(i, dummy.matrix);
    }
    bars.instanceMatrix.needsUpdate = true;
  });

  handle.setProgress = (value) => {
    target = Math.max(0, Math.min(1, value));
  };
  handle.setActive = (active) => {
    if (active) handle.stage?.start();
    else handle.stage?.stop();
  };

  if (ctx.reducedMotion) {
    target = 1;
    handle.stage.start();
    handle.stage.stop();
    handle.stage.render();
  } else {
    handle.stage.start();
  }

  const baseDispose = handle.dispose;
  handle.dispose = () => {
    disposeObject(group);
    baseDispose();
  };
  return handle;
}

/* -------------------------------------------------------------- dot sphere */

export interface DotSphereOptions extends SceneOptions {
  /** Latitude/longitude highlights, degrees. */
  highlights?: Array<{ lat: number; lon: number }>;
}

export function dotSphere(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: DotSphereOptions = {},
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const handle = sceneHost(
    ctx,
    host,
    options,
    `radial-gradient(circle at 50% 40%, ${palette[0]} 0%, #07100e 70%)`,
  );
  if (!handle.stage) return handle;

  const count = options.count ?? scaleCount(3200, ctx.quality, 400);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const series = colorSeries(palette, 5);
  const radius = 2.1;
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = Math.PI * (3 - Math.sqrt(5)) * i;
    positions[i * 3] = Math.cos(theta) * r * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = Math.sin(theta) * r * radius;
    const color = series[Math.min(series.length - 1, Math.floor(((y + 1) / 2) * series.length))];
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: ctx.quality === 'high' ? 0.028 : 0.034,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const sphere = new THREE.Points(geometry, material);
  sphere.rotation.z = 0.18;
  handle.stage.scene.add(sphere);

  const highlightGroup = new THREE.Group();
  for (const point of options.highlights ?? []) {
    const lat = (point.lat * Math.PI) / 180;
    const lon = (point.lon * Math.PI) / 180;
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(palette[3] ?? palette[1]) }),
    );
    marker.position.set(
      Math.cos(lat) * Math.cos(lon) * radius * 1.01,
      Math.sin(lat) * radius * 1.01,
      Math.cos(lat) * Math.sin(lon) * radius * 1.01,
    );
    highlightGroup.add(marker);
  }
  sphere.add(highlightGroup);

  let progress = 0;
  let target = 0;
  const speed = options.speed ?? 1;
  handle.stage.setOnFrame((dt, elapsed) => {
    progress += (target - progress) * Math.min(1, dt * 3.5);
    sphere.rotation.y = elapsed * 0.1 * speed;
    handle.stage!.camera.position.z = 6.1 - progress * 1.4;
    handle.stage!.camera.position.x = progress * 0.9;
    handle.stage!.camera.lookAt(0, 0, 0);
  });

  handle.setProgress = (value) => {
    target = Math.max(0, Math.min(1, value));
  };
  handle.setActive = (active) => {
    if (active) handle.stage?.start();
    else handle.stage?.stop();
  };
  if (ctx.reducedMotion) handle.stage.render();
  else handle.stage.start();

  const baseDispose = handle.dispose;
  handle.dispose = () => {
    disposeObject(sphere);
    baseDispose();
  };
  return handle;
}

/* -------------------------------------------------------------- network field */

export interface NetworkNode {
  id: string;
  x: number;
  y: number;
  z: number;
  weight?: number;
}

export interface NetworkEdge {
  from: string;
  to: string;
}

export function networkField(
  ctx: DeckSlideContext,
  host: HTMLElement,
  options: SceneOptions & {
    nodes: NetworkNode[];
    edges: NetworkEdge[];
  },
): SceneHandle {
  const palette = options.palette?.length ? options.palette : DEFAULT_PALETTE;
  const handle = sceneHost(
    ctx,
    host,
    options,
    `radial-gradient(circle at 40% 30%, ${palette[0]} 0%, #080d0c 72%)`,
  );
  if (!handle.stage) return handle;

  const group = new THREE.Group();
  const nodePositions = new Float32Array(options.nodes.length * 3);
  const nodeColors = new Float32Array(options.nodes.length * 3);
  const byId = new Map<string, THREE.Vector3>();
  const series = colorSeries(palette, options.nodes.length);
  options.nodes.forEach((node, index) => {
    nodePositions[index * 3] = node.x;
    nodePositions[index * 3 + 1] = node.y;
    nodePositions[index * 3 + 2] = node.z;
    byId.set(node.id, new THREE.Vector3(node.x, node.y, node.z));
    const color = series[index % series.length];
    nodeColors[index * 3] = color.r;
    nodeColors[index * 3 + 1] = color.g;
    nodeColors[index * 3 + 2] = color.b;
  });
  const nodeGeometry = new THREE.BufferGeometry();
  nodeGeometry.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
  nodeGeometry.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));
  const nodePoints = new THREE.Points(
    nodeGeometry,
    new THREE.PointsMaterial({
      size: 0.13,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  group.add(nodePoints);

  const edgePositions: number[] = [];
  for (const edge of options.edges) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) continue;
    edgePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const edgeGeometry = new THREE.BufferGeometry();
  edgeGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array(edgePositions), 3),
  );
  const edges = new THREE.LineSegments(
    edgeGeometry,
    new THREE.LineBasicMaterial({
      color: new THREE.Color(palette[2] ?? palette[0]),
      transparent: true,
      opacity: 0.22,
    }),
  );
  group.add(edges);
  handle.stage.scene.add(group);

  let progress = 0;
  let target = 0;
  const speed = options.speed ?? 1;
  handle.stage.setOnFrame((dt, elapsed) => {
    progress += (target - progress) * Math.min(1, dt * 4);
    group.rotation.y = elapsed * 0.14 * speed;
    group.rotation.x = Math.sin(elapsed * 0.12) * 0.08;
    const material = nodePoints.material as THREE.PointsMaterial;
    material.size = 0.11 + progress * 0.05;
    const lineMaterial = edges.material as THREE.LineBasicMaterial;
    lineMaterial.opacity = 0.16 + progress * 0.18;
  });
  handle.setProgress = (value) => {
    target = Math.max(0, Math.min(1, value));
  };
  handle.setActive = (active) => {
    if (active) handle.stage?.start();
    else handle.stage?.stop();
  };
  if (ctx.reducedMotion) handle.stage.render();
  else handle.stage.start();

  const baseDispose = handle.dispose;
  handle.dispose = () => {
    disposeObject(group);
    baseDispose();
  };
  return handle;
}
