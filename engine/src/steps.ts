import { qsa } from './dom';
import { EASE_OUT, prefersReducedMotion } from './motion';

type StepVariant =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'fade'
  | 'scale'
  | 'blur'
  | 'clip'
  | 'line'
  | 'mask';

const VARIANTS: Record<StepVariant, Keyframe[]> = {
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
  mask: [
    { clipPath: 'inset(0 100% 0 0)', opacity: 1 },
    { clipPath: 'inset(0 0 0 0)', opacity: 1 },
  ],
};

export interface StepModel {
  count: number;
  elements: HTMLElement[];
}

function stepNumber(el: HTMLElement): number {
  const value = Number(el.dataset.step);
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

export function collectSteps(root: HTMLElement, declared = 0): StepModel {
  const elements = qsa<HTMLElement>(root, '[data-step]');
  let count = Math.max(0, Math.floor(declared));
  for (const el of elements) count = Math.max(count, stepNumber(el));
  return { elements, count };
}

/**
 * Hide every `[data-step]` element before the layer becomes visible.
 * `autoFirst` keeps step 1 visible so a slide never enters as an empty frame;
 * later fragments stay inert until the speaker advances.
 */
export function prepareSteps(
  root: HTMLElement,
  declared = 0,
  autoFirst = true,
): StepModel {
  const model = collectSteps(root, declared);
  for (const el of model.elements) {
    const step = stepNumber(el);
    if (step <= 0) continue;
    if (autoFirst && step === 1) continue;
    el.classList.add('is-step-pending');
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
  }
  return model;
}

function activate(el: HTMLElement): void {
  el.classList.remove('is-step-pending');
  el.removeAttribute('inert');
  el.removeAttribute('aria-hidden');
}

export interface RevealOptions {
  reduced?: boolean;
}

/** Reveal one step. Returns the number of elements that belonged to it. */
export async function revealStep(
  root: HTMLElement,
  step: number,
  options: RevealOptions = {},
): Promise<number> {
  const els = qsa<HTMLElement>(root, `[data-step="${step}"]`);
  if (!els.length) return 0;
  const reduced = options.reduced ?? prefersReducedMotion();

  const jobs: Promise<void>[] = [];
  for (const [index, el] of els.entries()) {
    const variant = (el.dataset.stepAnim || el.dataset.reveal || 'up') as StepVariant;
    const frames = VARIANTS[variant] ?? VARIANTS.up;
    activate(el);

    if (reduced) {
      el.style.opacity = '';
      jobs.push(Promise.resolve());
      continue;
    }

    const delay = Number(el.dataset.stepDelay ?? 0) + index * 70;
    const duration = Number(el.dataset.stepDur ?? 720);
    el.style.willChange = 'opacity, transform, clip-path, filter';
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
          el.style.transform = '';
          el.style.clipPath = '';
          el.style.filter = '';
          el.style.opacity = '';
        })
        .catch(() => undefined),
    );
  }

  await Promise.all(jobs);
  return els.length;
}

export function hideStep(root: HTMLElement, step: number): number {
  const els = qsa<HTMLElement>(root, `[data-step="${step}"]`);
  for (const el of els) {
    el.classList.add('is-step-pending');
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
    el.style.willChange = '';
  }
  return els.length;
}

/** Skip the rest of the animation: everything becomes visible immediately. */
export function revealAllSteps(root: HTMLElement): void {
  for (const el of qsa<HTMLElement>(root, '[data-step].is-step-pending')) {
    activate(el);
    el.style.opacity = '';
    el.style.willChange = '';
  }
}

export function currentStepState(root: HTMLElement): number {
  return qsa<HTMLElement>(root, '[data-step].is-step-pending').length;
}
