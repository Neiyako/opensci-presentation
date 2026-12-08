import { qsa } from './dom';

export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
export const EASE_SPRING = 'cubic-bezier(0.16, 1.3, 0.3, 1)';

type Variant =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'fade'
  | 'scale'
  | 'blur'
  | 'clip'
  | 'line';

const VARIANTS: Record<Variant, Keyframe[]> = {
  up: [
    { opacity: 0, transform: 'translateY(26px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ],
  down: [
    { opacity: 0, transform: 'translateY(-22px)' },
    { opacity: 1, transform: 'translateY(0)' },
  ],
  left: [
    { opacity: 0, transform: 'translateX(30px)' },
    { opacity: 1, transform: 'translateX(0)' },
  ],
  right: [
    { opacity: 0, transform: 'translateX(-30px)' },
    { opacity: 1, transform: 'translateX(0)' },
  ],
  fade: [{ opacity: 0 }, { opacity: 1 }],
  scale: [
    { opacity: 0, transform: 'scale(0.94)' },
    { opacity: 1, transform: 'scale(1)' },
  ],
  blur: [
    { opacity: 0, transform: 'translateY(10px)', filter: 'blur(14px)' },
    { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
  ],
  clip: [
    { opacity: 1, clipPath: 'inset(0 0 100% 0)' },
    { opacity: 1, clipPath: 'inset(0 0 0 0)' },
  ],
  line: [
    { transform: 'scaleX(0)' },
    { transform: 'scaleX(1)' },
  ],
};

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function prepareReveal(root: HTMLElement): HTMLElement[] {
  // Step-driven elements are hidden and revealed by steps.ts; revealing them
  // here would play the whole slide before the speaker asks for it.
  const els = qsa<HTMLElement>(root, '[data-reveal]:not([data-step])');
  for (const el of els) {
    el.style.opacity = '0';
    el.style.willChange = 'opacity, transform, clip-path, filter';
  }
  return els;
}

export async function runReveal(
  root: HTMLElement,
  options: { reduced?: boolean; baseDelay?: number; stagger?: number } = {},
): Promise<void> {
  const els = qsa<HTMLElement>(root, '[data-reveal]:not([data-step])');
  if (!els.length) return;

  const reduced = options.reduced ?? prefersReducedMotion();
  if (reduced) {
    for (const el of els) {
      el.style.opacity = '1';
      el.style.willChange = '';
    }
    return;
  }

  const baseDelay = options.baseDelay ?? 40;
  const stagger = options.stagger ?? 44;
  const jobs: Promise<void>[] = [];
  let order = 0;

  for (const el of els) {
    const variant = (el.dataset.reveal || 'up') as Variant;
    const frames = VARIANTS[variant] ?? VARIANTS.up;
    const customDelay = Number(el.dataset.delay ?? Number.NaN);
    const delay = Number.isFinite(customDelay)
      ? customDelay
      : Math.min(baseDelay + order * stagger, 420);
    const duration = Number(el.dataset.dur ?? 620);
    el.style.opacity = '';
    el.style.transformOrigin = variant === 'line' ? 'left center' : 'center';

    const anim = el.animate(frames, {
      duration,
      delay,
      easing: EASE_OUT,
      fill: 'both',
    });
    jobs.push(
      anim.finished
        .then(() => {
          el.style.willChange = '';
          el.style.opacity = '';
          el.style.transform = '';
          el.style.clipPath = '';
          el.style.filter = '';
        })
        .catch(() => undefined),
    );
    order += 1;
  }

  await Promise.all(jobs);
}

export function countUp(
  el: HTMLElement,
  to: number,
  options: {
    duration?: number;
    decimals?: number;
    prefix?: string;
    suffix?: string;
    reduced?: boolean;
    locale?: string;
    start?: number;
  } = {},
): Promise<void> {
  const {
    duration = 1200,
    decimals = 0,
    prefix = '',
    suffix = '',
    reduced = prefersReducedMotion(),
    locale = 'en-US',
    start = 0,
  } = options;

  const format = (value: number) =>
    `${prefix}${value.toLocaleString(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}${suffix}`;

  if (reduced) {
    el.textContent = format(to);
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format(start + (to - start) * eased);
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = format(to);
        resolve();
      }
    };
    requestAnimationFrame(tick);
  });
}

export async function animate(
  el: Element,
  frames: Keyframe[],
  options: KeyframeAnimationOptions = {},
): Promise<void> {
  const anim = el.animate(frames, {
    duration: 520,
    easing: EASE_OUT,
    fill: 'both',
    ...options,
  });
  await anim.finished.catch(() => undefined);
}

export function drawSVGLine(path: SVGPathElement, duration = 900): Promise<void> {
  const length = path.getTotalLength();
  path.style.strokeDasharray = String(length);
  path.style.strokeDashoffset = String(length);
  const anim = path.animate(
    [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
    { duration, easing: EASE_IN_OUT, fill: 'both' },
  );
  return anim.finished.then(() => undefined).catch(() => undefined);
}
