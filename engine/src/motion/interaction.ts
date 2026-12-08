import { clamp } from '../dom';
import { cssColor } from './surface';
import type { MotionComponent, MotionRuntime, MotionState, MotionTicker, PointerState } from './types';

let uid = 0;
const nextId = (kind: string): string => `interaction-${kind}-${(uid += 1)}`;

/** Frame-rate independent exponential ease factor. */
function easeFactor(ease: number, dt: number): number {
  return 1 - Math.pow(1 - clamp(ease, 0.01, 0.95), Math.max(0.001, Math.min(dt, 0.1)) * 60);
}

function transformOf(x: number, y: number, rotate: number, scale: number): string {
  let out = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
  if (rotate !== 0) out += ` rotate(${rotate.toFixed(2)}deg)`;
  if (scale !== 1) out += ` scale(${scale.toFixed(4)})`;
  return out;
}

function subscribeMotionChange(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('opensci:motionchange', handler);
  return () => window.removeEventListener('opensci:motionchange', handler);
}

/* ------------------------------------------------------------- parallax */

export interface ParallaxOptions {
  strength?: number;
  rotate?: number;
  scale?: number;
  ease?: number;
}

export function pointerParallax(
  el: HTMLElement,
  motion: MotionRuntime,
  options: ParallaxOptions = {},
): MotionComponent {
  const strength = options.strength ?? 16;
  const rotateMax = options.rotate ?? 2;
  const scaleDelta = options.scale ?? 0.015;
  const ease = clamp(options.ease ?? 0.1, 0.01, 0.95);

  let x = 0;
  let y = 0;
  let rotate = 0;
  let scale = 1;
  let ticker: MotionTicker | null = null;
  let paused = false;
  let disposed = false;

  const target = (pointer: PointerState): { x: number; y: number; rotate: number; scale: number } => {
    const px = clamp(pointer.x, -1, 1);
    const py = clamp(pointer.y, -1, 1);
    return {
      x: px * strength,
      y: py * strength,
      rotate: px * rotateMax,
      scale: 1 + clamp(Math.hypot(px, py), 0, 1) * scaleDelta,
    };
  };

  const apply = (): void => {
    el.style.transform = transformOf(x, y, rotate, scale);
  };

  const stopTicker = (): void => {
    ticker?.dispose();
    ticker = null;
  };

  const showStaticFrame = (): void => {
    const to = target(motion.pointer);
    x = to.x;
    y = to.y;
    rotate = to.rotate;
    scale = to.scale;
    apply();
  };

  const ensureTicker = (): void => {
    if (disposed || paused || motion.reduced) return;
    if (ticker) {
      ticker.play();
      return;
    }
    ticker = motion.add(
      nextId('parallax'),
      (state) => {
        if (!motion.enabled) {
          x = 0;
          y = 0;
          rotate = 0;
          scale = 1;
          apply();
          return;
        }
        const to = target(state.pointer);
        const k = easeFactor(ease, state.dt);
        x += (to.x - x) * k;
        y += (to.y - y) * k;
        rotate += (to.rotate - rotate) * k;
        scale += (to.scale - scale) * k;
        apply();
      },
      { layer: 'interaction' },
    );
  };

  const detachChange = subscribeMotionChange(() => {
    if (disposed) return;
    if (!motion.enabled) {
      x = 0;
      y = 0;
      rotate = 0;
      scale = 1;
      apply();
      stopTicker();
    } else if (motion.reduced) {
      stopTicker();
      showStaticFrame();
    } else {
      ensureTicker();
    }
  });

  if (!motion.enabled) {
    apply();
  } else if (motion.reduced) {
    showStaticFrame();
  } else {
    ensureTicker();
  }

  return {
    get playing() {
      return !paused && !disposed;
    },
    play() {
      if (disposed) return;
      paused = false;
      ensureTicker();
    },
    pause() {
      if (disposed) return;
      paused = true;
      ticker?.pause();
    },
    reset() {
      if (disposed) return;
      x = 0;
      y = 0;
      rotate = 0;
      scale = 1;
      apply();
      ensureTicker();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      detachChange();
      stopTicker();
      el.style.transform = '';
    },
  };
}

/* ---------------------------------------------------------------- ripple */

export function clickRipple(
  host: HTMLElement,
  motion: MotionRuntime,
  options: { color?: string; duration?: number; maxRadius?: number; className?: string } = {},
): MotionComponent {
  const duration = Math.max(80, options.duration ?? 650);
  const maxRadius = Math.max(8, options.maxRadius ?? 96);
  const classNames = options.className ? `motion-ripple ${options.className}` : 'motion-ripple';
  const color = options.color ?? cssColor(host, '--accent', '#5fd4e8');
  const live = new Map<HTMLSpanElement, Animation>();
  let paused = false;
  let disposed = false;

  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';

  const clear = (): void => {
    for (const [node, animation] of live) {
      animation.cancel();
      node.remove();
    }
    live.clear();
  };

  const spawn = (clientX: number, clientY: number): void => {
    const rect = host.getBoundingClientRect();
    const scaleX = host.clientWidth / Math.max(1, rect.width);
    const scaleY = host.clientHeight / Math.max(1, rect.height);
    const node = document.createElement('span');
    node.className = classNames;
    node.setAttribute('aria-hidden', 'true');
    node.style.left = `${(clientX - rect.left) * scaleX}px`;
    node.style.top = `${(clientY - rect.top) * scaleY}px`;
    node.style.borderColor = color;
    const animation = node.animate(
      [
        { transform: 'scale(0)', opacity: 0.7 },
        { transform: `scale(${(maxRadius / 6).toFixed(3)})`, opacity: 0 },
      ],
      { duration, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
    );
    animation.onfinish = () => {
      live.delete(node);
      node.remove();
    };
    live.set(node, animation);
    host.append(node);
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (disposed || paused || motion.reduced || !motion.enabled) return;
    spawn(event.clientX, event.clientY);
  };

  const detachChange = subscribeMotionChange(() => {
    if (disposed) return;
    if (!motion.enabled || motion.reduced) clear();
  });

  host.addEventListener('pointerdown', onPointerDown, { passive: true });

  return {
    get playing() {
      return !paused && !disposed;
    },
    play() {
      if (disposed) return;
      paused = false;
      for (const animation of live.values()) animation.play();
    },
    pause() {
      if (disposed) return;
      paused = true;
      for (const animation of live.values()) animation.pause();
    },
    reset() {
      if (disposed) return;
      clear();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      host.removeEventListener('pointerdown', onPointerDown);
      detachChange();
      clear();
    },
  };
}

/* ---------------------------------------------------------------- magnet */

export function hoverMagnet(
  el: HTMLElement,
  motion: MotionRuntime,
  options: { strength?: number; radius?: number; ease?: number } = {},
): MotionComponent {
  const strength = options.strength ?? 14;
  const radius = Math.max(1, options.radius ?? 120);
  const ease = clamp(options.ease ?? 0.16, 0.01, 0.95);

  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let hovering = false;
  let ticker: MotionTicker | null = null;
  let paused = false;
  let disposed = false;

  const apply = (): void => {
    el.style.transform = transformOf(x, y, 0, 1);
  };

  const stopTicker = (): void => {
    ticker?.dispose();
    ticker = null;
  };

  const ensureTicker = (): void => {
    if (disposed || paused || motion.reduced || !motion.enabled) return;
    if (ticker) ticker.play();
    else {
      ticker = motion.add(
        nextId('magnet'),
        (state) => {
          if (!motion.enabled) {
            x = 0;
            y = 0;
            tx = 0;
            ty = 0;
            hovering = false;
            apply();
            stopTicker();
            return;
          }
          const k = easeFactor(ease, state.dt);
          x += (tx - x) * k;
          y += (ty - y) * k;
          apply();
          if (!hovering && Math.abs(x) < 0.05 && Math.abs(y) < 0.05) {
            x = 0;
            y = 0;
            apply();
            ticker?.pause();
          }
        },
        { layer: 'interaction' },
      );
    }
  };

  const onMove = (event: PointerEvent): void => {
    if (disposed || paused || motion.reduced || !motion.enabled) return;
    hovering = true;
    // Subtract the live translation so the resting centre is measured, not the moved one.
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2 - x;
    const cy = rect.top + rect.height / 2 - y;
    tx = clamp((event.clientX - cx) / radius, -1, 1) * strength;
    ty = clamp((event.clientY - cy) / radius, -1, 1) * strength;
    ensureTicker();
  };

  const onLeave = (): void => {
    hovering = false;
    tx = 0;
    ty = 0;
  };

  const detachChange = subscribeMotionChange(() => {
    if (disposed) return;
    if (!motion.enabled || motion.reduced) {
      hovering = false;
      tx = 0;
      ty = 0;
      x = 0;
      y = 0;
      apply();
      stopTicker();
    }
  });

  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);

  return {
    get playing() {
      return !paused && !disposed;
    },
    play() {
      if (disposed) return;
      paused = false;
      if (hovering || Math.abs(x) + Math.abs(y) > 0.01) ensureTicker();
    },
    pause() {
      if (disposed) return;
      paused = true;
      ticker?.pause();
    },
    reset() {
      if (disposed) return;
      hovering = false;
      x = 0;
      y = 0;
      tx = 0;
      ty = 0;
      apply();
      ticker?.pause();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      detachChange();
      stopTicker();
      el.style.transform = '';
    },
  };
}

/* ------------------------------------------------------------------ drag */

export function dragFeedback(
  el: HTMLElement,
  motion: MotionRuntime,
  options: { strength?: number; rotate?: number; ease?: number } = {},
): MotionComponent {
  const strength = options.strength ?? 1;
  const rotateMax = options.rotate ?? 6;
  const ease = clamp(options.ease ?? 0.18, 0.01, 0.95);

  let x = 0;
  let y = 0;
  let rotate = 0;
  let tx = 0;
  let ty = 0;
  let tRotate = 0;
  let dragging = false;
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastTime = 0;
  let ticker: MotionTicker | null = null;
  let paused = false;
  let disposed = false;

  const apply = (): void => {
    el.style.transform = transformOf(x, y, rotate, 1);
  };

  const stopTicker = (): void => {
    ticker?.dispose();
    ticker = null;
  };

  const releaseCapture = (): void => {
    const id = pointerId;
    pointerId = null;
    if (id === null || typeof el.releasePointerCapture !== 'function') return;
    try {
      if (typeof el.hasPointerCapture === 'function' && !el.hasPointerCapture(id)) return;
      el.releasePointerCapture(id);
    } catch {
      /* pointer may already be gone */
    }
  };

  const cancelDrag = (): void => {
    dragging = false;
    releaseCapture();
    tx = 0;
    ty = 0;
    tRotate = 0;
  };

  const ensureTicker = (): void => {
    if (disposed || paused || motion.reduced || !motion.enabled) return;
    if (ticker) ticker.play();
    else {
      ticker = motion.add(
        nextId('drag'),
        (state) => {
          if (!motion.enabled) {
            cancelDrag();
            x = 0;
            y = 0;
            rotate = 0;
            apply();
            stopTicker();
            return;
          }
          if (dragging) tRotate *= Math.pow(0.86, Math.min(state.dt, 0.1) * 60);
          const k = easeFactor(ease, state.dt);
          x += (tx - x) * k;
          y += (ty - y) * k;
          rotate += (tRotate - rotate) * k;
          apply();
          if (!dragging && Math.abs(x) < 0.05 && Math.abs(y) < 0.05 && Math.abs(rotate) < 0.01) {
            x = 0;
            y = 0;
            rotate = 0;
            apply();
            stopTicker();
          }
        },
        { layer: 'interaction' },
      );
    }
  };

  const onDown = (event: PointerEvent): void => {
    if (disposed || paused || motion.reduced || !motion.enabled || event.button !== 0) return;
    dragging = true;
    pointerId = event.pointerId;
    startX = lastX = event.clientX;
    startY = event.clientY;
    lastTime = event.timeStamp || (typeof performance !== 'undefined' ? performance.now() : 0);
    tx = 0;
    ty = 0;
    tRotate = 0;
    if (typeof el.setPointerCapture === 'function') {
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        /* capture may be unavailable */
      }
    }
    ensureTicker();
  };

  const onMove = (event: PointerEvent): void => {
    if (!dragging || disposed || event.pointerId !== pointerId) return;
    if (motion.reduced || !motion.enabled) return;
    const time = event.timeStamp || (typeof performance !== 'undefined' ? performance.now() : 0);
    const dt = Math.max(8, time - lastTime) / 1000;
    const vx = (event.clientX - lastX) / dt;
    lastX = event.clientX;
    lastTime = time;
    tx = (event.clientX - startX) * strength;
    ty = (event.clientY - startY) * strength;
    tRotate = clamp(vx / 1600, -1, 1) * rotateMax;
    ensureTicker();
  };

  const finishDrag = (event: PointerEvent): void => {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    releaseCapture();
    tx = 0;
    ty = 0;
    tRotate = 0;
    ensureTicker();
  };

  const onLostCapture = (event: PointerEvent): void => {
    if (!dragging || event.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    tx = 0;
    ty = 0;
    tRotate = 0;
    ensureTicker();
  };

  const detachChange = subscribeMotionChange(() => {
    if (disposed) return;
    if (!motion.enabled || motion.reduced) {
      cancelDrag();
      x = 0;
      y = 0;
      rotate = 0;
      apply();
      stopTicker();
    }
  });

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerup', finishDrag);
  el.addEventListener('pointercancel', finishDrag);
  el.addEventListener('lostpointercapture', onLostCapture);

  return {
    get playing() {
      return !paused && !disposed;
    },
    play() {
      if (disposed) return;
      paused = false;
      if (dragging || Math.abs(x) + Math.abs(y) + Math.abs(rotate) > 0.01) ensureTicker();
    },
    pause() {
      if (disposed) return;
      paused = true;
      ticker?.pause();
    },
    reset() {
      if (disposed) return;
      cancelDrag();
      x = 0;
      y = 0;
      rotate = 0;
      apply();
      stopTicker();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelDrag();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', finishDrag);
      el.removeEventListener('pointercancel', finishDrag);
      el.removeEventListener('lostpointercapture', onLostCapture);
      detachChange();
      stopTicker();
      el.style.transform = '';
    },
  };
}
