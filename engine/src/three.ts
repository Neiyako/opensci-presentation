import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { DeckSlideContext } from './types';
import { dprCap } from './motion/quality';
import type { MotionState, MotionTicker } from './motion/types';

export interface StageOptions {
  fov?: number;
  near?: number;
  far?: number;
  position?: [number, number, number];
  target?: [number, number, number];
  controls?: boolean;
  autoRotate?: boolean;
  autoRotateSpeed?: number;
  minDistance?: number;
  maxDistance?: number;
  background?: string | null;
  onFrame?: (dt: number, elapsed: number) => void;
}

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls | null;
  start(): void;
  stop(): void;
  render(): void;
  resize(): void;
  setOnFrame(callback: StageOptions['onFrame']): void;
  dispose(): void;
}

let stageSerial = 0;

export function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'),
    );
  } catch {
    return false;
  }
}

export function createStage(
  ctx: DeckSlideContext,
  canvas: HTMLCanvasElement,
  options: StageOptions = {},
): Stage {
  if (!webglAvailable()) throw new Error('WebGL is not available in this browser');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: ctx.quality === 'high',
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dprCap(ctx.quality));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  if (options.background) scene.background = new THREE.Color(options.background);

  const camera = new THREE.PerspectiveCamera(
    options.fov ?? 38,
    16 / 9,
    options.near ?? 0.1,
    options.far ?? 200,
  );
  const [px, py, pz] = options.position ?? [5.2, 3.1, 7.4];
  camera.position.set(px, py, pz);

  let controls: OrbitControls | null = null;
  if (options.controls !== false) {
    controls = new OrbitControls(camera, canvas);
    const [tx, ty, tz] = options.target ?? [0, 1, 0];
    controls.target.set(tx, ty, tz);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = options.minDistance ?? 3.2;
    controls.maxDistance = options.maxDistance ?? 18;
    controls.autoRotate = Boolean(options.autoRotate) && !ctx.reducedMotion;
    controls.autoRotateSpeed = options.autoRotateSpeed ?? 0.55;
    controls.update();
    if (ctx.reducedMotion || ctx.quality === 'lite') {
      // No ticker runs in static tiers; redraw when the user drags the camera.
      controls.addEventListener('change', () => renderer.render(scene, camera));
    }
  }

  let width = 1600;
  let height = 900;

  const resize = (): void => {
    const w = canvas.clientWidth || canvas.parentElement?.clientWidth || 1600;
    const h = canvas.clientHeight || canvas.parentElement?.clientHeight || 900;
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Static tiers do not run a ticker, so a resize would otherwise leave the
    // cleared canvas blank until the next enter.
    if (ctx.reducedMotion || ctx.quality === 'lite') renderer.render(scene, camera);
  };

  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(canvas);
  resize();

  let running = false;
  let elapsed = 0;
  let ticker: MotionTicker | null = null;
  let onFrame = options.onFrame;
  const stageId = `stage-${++stageSerial}`;

  const tick = (state: MotionState): void => {
    // The orchestrator already clamps dt and applies the global time scale.
    elapsed += state.dt;
    onFrame?.(state.dt, elapsed);
    controls?.update();
    renderer.render(scene, camera);
  };

  const start = (): void => {
    if (running) return;
    running = true;
    if (ctx.reducedMotion || ctx.quality === 'lite') {
      // Static tiers keep one representative frame instead of a live loop.
      onFrame?.(0, 0);
      controls?.update();
      renderer.render(scene, camera);
      return;
    }
    ticker = ctx.motion.add(stageId, tick, { layer: 'primary' });
  };

  const stop = (): void => {
    running = false;
    ticker?.dispose();
    ticker = null;
  };

  const dispose = (): void => {
    stop();
    resizeObserver.disconnect();
    controls?.dispose();
    scene.traverse((object) => {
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
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch {
      /* context may already be lost */
    }
  };

  ctx.signal.addEventListener('abort', dispose, { once: true });

  return {
    scene,
    camera,
    renderer,
    controls,
    start,
    stop,
    render: () => renderer.render(scene, camera),
    resize,
    setOnFrame: (callback) => {
      onFrame = callback;
    },
    dispose,
  };
}
