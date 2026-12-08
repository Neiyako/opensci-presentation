import { createParticles } from '../../../engine/src/index';
import type { MorphConfig, ParticleConfig, ParticleHandle } from '../../../engine/src/index';
import type { DemoContext, DemoDefinition, DemoInstance } from '../types';

const SOURCE = 'engine/src/motion/particles.ts';
const PALETTE = ['#5fd4e8', '#ffb454', '#7ee787'];

function toNumber(value: string | number): number | null {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : null;
}

interface ParticleMount {
  handle: ParticleHandle;
  dispose(): void;
  addHint(text: string): void;
}

/**
 * Fills the card host, creates the engine particle handle and makes sure the
 * inline styles and stage hint are removed again on dispose.
 */
function mountParticles(context: DemoContext, config: ParticleConfig): ParticleMount {
  const previousStyle = context.host.getAttribute('style');
  context.host.style.position = 'absolute';
  context.host.style.inset = '0';
  context.host.style.zIndex = '0';
  const handle = createParticles(context.host, context.motion, config);
  const hints: HTMLElement[] = [];
  return {
    handle,
    addHint(text) {
      const hint = document.createElement('div');
      hint.className = 'mg-stage__hint';
      hint.style.color = 'rgba(232, 242, 245, 0.78)';
      hint.textContent = text;
      context.stage.append(hint);
      hints.push(hint);
    },
    dispose() {
      handle.dispose();
      for (const hint of hints) hint.remove();
      if (previousStyle === null) context.host.removeAttribute('style');
      else context.host.setAttribute('style', previousStyle);
    },
  };
}

function particleInstance(
  handle: ParticleHandle,
  dispose: () => void,
  setParam: DemoInstance['setParam'],
): DemoInstance {
  return {
    play: () => handle.play(),
    pause: () => handle.pause(),
    reset: () => {
      handle.reset();
      handle.play();
    },
    setParam,
    dispose,
  };
}

const MORPH_SHAPES = ['sphere', 'ring', 'grid', 'wave', 'text'] as const;
const MORPH_TEXT = 'ORCA-1';
type MorphShape = (typeof MORPH_SHAPES)[number];

function morphConfig(shape: MorphShape, speed: number): MorphConfig {
  return {
    shape,
    hold: Math.round(1300 / speed),
    duration: Math.round(1900 / speed),
    text: shape === 'text' ? MORPH_TEXT : undefined,
  };
}

export const demosParticles: DemoDefinition[] = [
  {
    id: 'ambient-particles',
    title: 'Ambient Particle Field',
    latin: 'AMBIENT / DRIFT',
    tag: 'CANVAS 2D',
    description:
      'A breathing drift field tuned for slide backgrounds: depth-staggered dots wander a curl-noise path in cyan, amber and green.',
    technique:
      'Canvas 2D ambient mode of createParticles. Per-particle depth scales drift speed, radius, pulse and alpha; the ticker registers through motion.add so pause, quality tier and reduced motion share one clock. Count is rescaled per tier.',
    source: SOURCE,
    params: [
      { kind: 'range', key: 'count', label: 'COUNT', min: 200, max: 1600, step: 50, value: 800 },
      { kind: 'range', key: 'speed', label: 'SPEED', min: 0.1, max: 2, step: 0.05, value: 0.8 },
      { kind: 'range', key: 'size', label: 'SIZE', min: 1, max: 4, step: 0.25, value: 2 },
    ],
    mount(context) {
      const { handle, dispose } = mountParticles(context, {
        mode: 'ambient',
        count: 800,
        size: 2,
        opacity: 0.8,
        speed: 0.8,
        palette: PALETTE,
        seed: 20261208,
      });
      return particleInstance(handle, dispose, (key, value) => {
        const number = toNumber(value);
        if (number === null) return;
        if (key === 'count') handle.setConfig({ count: number });
        else if (key === 'speed') handle.setConfig({ speed: number });
        else if (key === 'size') handle.setConfig({ size: number });
      });
    },
  },
  {
    id: 'interactive-particles',
    title: 'Interactive Particle Field',
    latin: 'INTERACTIVE / POINTER',
    tag: 'CANVAS 2D',
    description:
      'A pointer-reactive cloud: moving the cursor repels, attracts or orbits particles; clicking fires a radial shockwave.',
    technique:
      'Canvas 2D interactive mode. The orchestrator\'s shared pointer state feeds a radial force field around the cursor (mode and strength stay live); pointerdown injects a burst with a CSS ripple. All force math runs inside the engine component.',
    source: SOURCE,
    params: [
      {
        kind: 'buttons',
        key: 'mode',
        label: 'MODE',
        value: 'repel',
        options: [
          { value: 'repel', label: 'REPEL' },
          { value: 'attract', label: 'ATTRACT' },
          { value: 'orbit', label: 'ORBIT' },
        ],
      },
      { kind: 'range', key: 'strength', label: 'STRENGTH', min: 0.2, max: 4, step: 0.1, value: 1.35 },
      { kind: 'range', key: 'count', label: 'COUNT', min: 150, max: 900, step: 50, value: 460 },
    ],
    mount(context) {
      const { handle, dispose, addHint } = mountParticles(context, {
        mode: 'interactive',
        count: 460,
        size: 1.8,
        opacity: 0.8,
        speed: 0.8,
        interaction: 'repel',
        interactionRadius: 200,
        mouseStrength: 1.35,
        palette: PALETTE,
        seed: 41872,
      });
      addHint('移动指针 / 点击');
      return particleInstance(handle, dispose, (key, value) => {
        if (key === 'mode') {
          if (value === 'repel' || value === 'attract' || value === 'orbit') {
            handle.setConfig({ interaction: value });
          }
          return;
        }
        const number = toNumber(value);
        if (number === null) return;
        if (key === 'strength') handle.setConfig({ mouseStrength: number });
        else if (key === 'count') handle.setConfig({ count: number });
      });
    },
  },
  {
    id: 'flow-field',
    title: 'Flow Field',
    latin: 'FLOW / NOISE',
    tag: 'CANVAS 2D',
    description: 'Particles streaming through a domain-warped noise field, leaving long persistence trails.',
    technique:
      'Canvas 2D flow mode. Each step samples flowAngle noise and advances along it; drawFrame fades the previous frame with destination-out for trails, and the trail multiplier is tier-capped. Particles wrap across the stage edges.',
    source: SOURCE,
    simulated: false,
    params: [
      { kind: 'range', key: 'speed', label: 'SPEED', min: 0.1, max: 2, step: 0.05, value: 1 },
      { kind: 'range', key: 'trails', label: 'TRAILS', min: 0, max: 1, step: 0.02, value: 0.86 },
      { kind: 'range', key: 'noise', label: 'NOISE', min: 0.3, max: 2.5, step: 0.1, value: 1 },
    ],
    mount(context) {
      const { handle, dispose } = mountParticles(context, {
        mode: 'flow',
        count: 1400,
        size: 1.35,
        opacity: 0.82,
        speed: 1,
        trails: 0.86,
        noise: 1,
        palette: PALETTE,
        seed: 90210,
      });
      return particleInstance(handle, dispose, (key, value) => {
        const number = toNumber(value);
        if (number === null) return;
        if (key === 'speed') handle.setConfig({ speed: number });
        else if (key === 'trails') handle.setConfig({ trails: number });
        else if (key === 'noise') handle.setConfig({ noise: number });
      });
    },
  },
  {
    id: 'network-particles',
    title: 'Network Particles',
    latin: 'NETWORK / SIGNALS',
    tag: 'CANVAS 2D',
    description: 'Drifting nodes form a proximity graph; bright packets travel along the links like network signals.',
    technique:
      'Canvas 2D network mode. A spatial hash finds neighbours under linkDistance, edges are degree- and density-capped, and animated signal dots traverse a random sample of links. Speed scales node velocity; count and linkDistance are live config.',
    source: SOURCE,
    simulated: true,
    params: [
      { kind: 'range', key: 'linkDistance', label: 'LINK DIST', min: 50, max: 180, step: 5, value: 110 },
      { kind: 'range', key: 'speed', label: 'SPEED', min: 0.1, max: 2, step: 0.05, value: 1 },
      { kind: 'range', key: 'count', label: 'COUNT', min: 80, max: 400, step: 20, value: 260 },
    ],
    mount(context) {
      const { handle, dispose } = mountParticles(context, {
        mode: 'network',
        count: 260,
        size: 1.7,
        opacity: 0.85,
        speed: 1,
        linkDistance: 110,
        linkOpacity: 0.4,
        palette: PALETTE,
        seed: 62031,
      });
      return particleInstance(handle, dispose, (key, value) => {
        const number = toNumber(value);
        if (number === null) return;
        if (key === 'linkDistance') handle.setConfig({ linkDistance: number });
        else if (key === 'speed') handle.setConfig({ speed: number });
        else if (key === 'count') handle.setConfig({ count: number });
      });
    },
  },
  {
    id: 'morphing-particles',
    title: 'Morphing Particles',
    latin: 'MORPH / TARGETS',
    tag: 'CANVAS 2D',
    description:
      'One cloud of particles rearranging between procedural shapes: sphere, ring, grid, wave and the ORCA-1 text mask.',
    technique:
      'Canvas 2D morph mode. Two Float32 target constellations are generated from the current selection (text is rasterized through an offscreen canvas), and particles ease between them on a hold/duration cycle. Changing shape rewrites the morph config and restarts the cycle from the new target.',
    source: SOURCE,
    params: [
      {
        kind: 'buttons',
        key: 'shape',
        label: 'SHAPE',
        value: 'sphere',
        options: [
          { value: 'sphere', label: 'SPHERE' },
          { value: 'ring', label: 'RING' },
          { value: 'grid', label: 'GRID' },
          { value: 'wave', label: 'WAVE' },
          { value: 'text', label: 'TEXT' },
        ],
      },
      { kind: 'range', key: 'speed', label: 'SPEED', min: 0.1, max: 2, step: 0.05, value: 1 },
    ],
    mount(context) {
      const { handle, dispose } = mountParticles(context, {
        mode: 'morph',
        // The engine maps particle i to text-mask sample i; the count must
        // exceed the mask point total (~2-3k at gallery sizes) to spell the
        // whole word instead of only its top scanline.
        count: 3000,
        size: 1.5,
        opacity: 0.9,
        speed: 1,
        palette: PALETTE,
        morph: morphConfig('sphere', 1),
        seed: 77441,
      });
      let shape: MorphShape = 'sphere';
      let speed = 1;
      return particleInstance(handle, dispose, (key, value) => {
        if (key === 'shape') {
          if (typeof value !== 'string') return;
          const next = MORPH_SHAPES.find((candidate) => candidate === value);
          if (!next || next === shape) return;
          shape = next;
          handle.setConfig({ morph: morphConfig(shape, speed) });
          // Restart the hold/duration cycle so the chosen target starts as shape A at t=0.
          handle.reset();
          return;
        }
        if (key === 'speed') {
          const number = toNumber(value);
          if (number === null || number <= 0) return;
          const next = Math.min(2, Math.max(0.1, number));
          if (next === speed) return;
          speed = next;
          handle.setConfig({ morph: morphConfig(shape, speed) });
        }
      });
    },
  },
];
