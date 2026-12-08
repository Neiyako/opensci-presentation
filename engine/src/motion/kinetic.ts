import { easeInOut } from './noise';
import { TIER_LIMITS } from './quality';
import type { MotionComponent, MotionRuntime, MotionState, MotionTicker } from './types';

export type KineticSplit = 'auto' | 'word' | 'char' | 'line';
export type KineticVariant = 'rise' | 'blur' | 'wave' | 'mask';

export interface KineticOptions {
  split?: KineticSplit;
  stagger?: number;
  duration?: number;
  variant?: KineticVariant;
  delay?: number;
  playOn?: 'immediate' | 'intersect';
  once?: boolean;
}

export interface KineticHandle extends MotionComponent {
  replay(): void;
  setText(value: string): void;
}

interface Token {
  value: string;
  unit: boolean;
}

interface WordSegments {
  segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
}

type SegmenterCtor = new (
  locales?: string,
  options?: { granularity?: 'word' },
) => WordSegments;

const MAX_TOTAL = 2500;
const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]/;
const WORD_RUN = /[\p{L}\p{M}\p{N}_]+(?:['’-][\p{L}\p{M}\p{N}_]+)*/gu;
const NON_UNIT = /[\s\p{P}\p{S}]/u;
const COMBINING = /\p{M}/u;

let sequence = 0;

function clampNumber(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

function containsCjk(text: string): boolean {
  return CJK.test(text);
}

function regexTokens(text: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of text.matchAll(WORD_RUN)) {
    const index = match.index ?? last;
    if (index > last) tokens.push({ value: text.slice(last, index), unit: false });
    tokens.push({ value: match[0], unit: true });
    last = index + match[0].length;
  }
  if (last < text.length) tokens.push({ value: text.slice(last), unit: false });
  return tokens;
}

function segmentTokens(text: string): Token[] {
  const Segmenter = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
  if (!Segmenter) return regexTokens(text);
  const segmenter = new Segmenter('zh', { granularity: 'word' });
  const tokens: Token[] = [];
  for (const part of segmenter.segment(text)) {
    tokens.push({ value: part.segment, unit: Boolean(part.isWordLike) });
  }
  return tokens;
}

function wordTokens(text: string): Token[] {
  return containsCjk(text) ? segmentTokens(text) : regexTokens(text);
}

function charTokens(text: string): Token[] {
  const tokens: Token[] = [];
  for (const char of Array.from(text)) {
    if (COMBINING.test(char) && tokens.length) {
      tokens[tokens.length - 1].value += char;
      continue;
    }
    tokens.push({ value: char, unit: !NON_UNIT.test(char) });
  }
  return tokens;
}

function tokenize(text: string, split: KineticSplit): Token[] {
  if (!text) return [];
  if (split === 'line') return [{ value: text, unit: true }];
  if (split === 'char') return charTokens(text);
  return wordTokens(text);
}

export function kineticText(
  el: HTMLElement,
  motion: MotionRuntime,
  options: KineticOptions = {},
): KineticHandle {
  const split = options.split ?? 'auto';
  const variant = options.variant ?? 'rise';
  const playOn = options.playOn ?? 'immediate';
  const once = options.once ?? true;
  const spanClass = split === 'char' ? 'kinetic-char' : 'kinetic-word';
  const id = `kinetic:${++sequence}`;

  const hadAria = el.hasAttribute('aria-label');
  const previousAria = el.getAttribute('aria-label');
  const originalHTML = el.innerHTML;
  const originalText = el.textContent ?? '';

  let units: HTMLSpanElement[] = [];
  let delay = 0;
  let duration = 620;
  let stagger = 42;
  let total = 620;
  let elapsed = 0;
  let started = false;
  let paused = false;
  let finished = false;
  let disposed = false;
  let ticker: MotionTicker | null = null;
  let observer: IntersectionObserver | null = null;

  function measure(count: number): void {
    delay = clampNumber(options.delay ?? 0, 0, MAX_TOTAL - 1);
    duration = clampNumber(options.duration ?? 620, 1, Math.max(1, MAX_TOTAL - delay));
    const requestedStagger = options.stagger ?? 42;
    let step = Number.isFinite(requestedStagger) ? Math.max(0, requestedStagger) : 42;
    const gaps = Math.max(0, count - 1);
    if (gaps > 0 && delay + gaps * step + duration > MAX_TOTAL) {
      step = Math.max(0, (MAX_TOTAL - delay - duration) / gaps);
    }
    stagger = step;
    total = delay + gaps * step + duration;
  }

  function build(text: string): void {
    const fragment = document.createDocumentFragment();
    const next: HTMLSpanElement[] = [];
    let textRun = '';
    const flush = (): void => {
      if (textRun) {
        fragment.append(document.createTextNode(textRun));
        textRun = '';
      }
    };
    for (const token of tokenize(text, split)) {
      if (!token.value) continue;
      if (!token.unit) {
        textRun += token.value;
        continue;
      }
      flush();
      const span = document.createElement('span');
      span.className = spanClass;
      span.setAttribute('aria-hidden', 'true');
      span.textContent = token.value;
      next.push(span);
      fragment.append(span);
    }
    flush();
    el.textContent = '';
    el.append(fragment);
    el.setAttribute('aria-label', text);
    units = next;
    measure(next.length);
  }

  function resetUnit(span: HTMLSpanElement): void {
    span.style.opacity = '';
    span.style.transform = '';
    span.style.filter = '';
    span.style.clipPath = '';
  }

  function applyUnit(span: HTMLSpanElement, index: number, time: number): void {
    const start = delay + index * stagger;
    const raw = (time - start) / duration;
    const local = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
    if (local >= 1) {
      resetUnit(span);
      return;
    }
    const eased = easeInOut(local);
    switch (variant) {
      case 'blur': {
        // glow is the tier switch for heavy filters; keep a light blur otherwise.
        const blurMax = TIER_LIMITS[motion.tier].glow ? 14 : 6;
        span.style.opacity = String(eased);
        span.style.filter = `blur(${((1 - eased) * blurMax).toFixed(2)}px)`;
        break;
      }
      case 'wave': {
        const offset = Math.sin(eased * Math.PI * 2 + index * 0.55) * (1 - eased) * 0.5;
        span.style.opacity = String(eased);
        span.style.transform = `translateY(${offset.toFixed(3)}em)`;
        break;
      }
      case 'mask': {
        span.style.clipPath = `inset(${((1 - eased) * 100).toFixed(2)}% 0 0 0)`;
        break;
      }
      default: {
        span.style.opacity = String(eased);
        span.style.transform = `translateY(${((1 - eased) * 0.45).toFixed(3)}em)`;
        break;
      }
    }
  }

  function applyFrame(time: number): void {
    for (let i = 0; i < units.length; i += 1) applyUnit(units[i], i, time);
  }

  function applyFinal(): void {
    for (const span of units) resetUnit(span);
  }

  function stopTicker(): void {
    if (ticker) {
      ticker.dispose();
      ticker = null;
    }
  }

  function startTicker(): void {
    if (disposed || finished || paused || motion.reduced) return;
    if (ticker) {
      ticker.play();
      return;
    }
    ticker = motion.add(id, update, { layer: 'secondary' });
  }

  function update(state: MotionState): void {
    if (disposed || paused || finished) return;
    elapsed += state.dt * 1000;
    if (elapsed >= total) {
      elapsed = total;
      finished = true;
      applyFinal();
      stopTicker();
      return;
    }
    applyFrame(elapsed);
  }

  function disconnectObserver(): void {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function playFromZero(): void {
    elapsed = 0;
    finished = false;
    paused = false;
    started = true;
    if (!units.length || motion.reduced) {
      elapsed = total;
      finished = true;
      applyFinal();
      return;
    }
    applyFrame(0);
    startTicker();
  }

  function begin(): void {
    if (disposed || started) return;
    started = true;
    if (!units.length) {
      finished = true;
      return;
    }
    if (motion.reduced) {
      elapsed = total;
      finished = true;
      applyFinal();
      return;
    }
    if (paused) {
      applyFrame(elapsed);
      return;
    }
    startTicker();
  }

  function observe(): void {
    if (typeof IntersectionObserver === 'undefined') {
      begin();
      return;
    }
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry || disposed) return;
        if (entry.isIntersecting) {
          if (once) disconnectObserver();
          if (!started) begin();
          else if (!once) playFromZero();
        } else if (!once && started) {
          stopTicker();
          elapsed = 0;
          finished = false;
          paused = false;
          applyFrame(0);
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
  }

  function play(): void {
    if (disposed) return;
    if (motion.reduced) {
      elapsed = total;
      finished = true;
      paused = false;
      applyFinal();
      return;
    }
    if (!started || finished) {
      if (once) disconnectObserver();
      playFromZero();
      return;
    }
    paused = false;
    startTicker();
  }

  function pause(): void {
    if (disposed) return;
    paused = true;
    ticker?.pause();
  }

  function reset(): void {
    if (disposed) return;
    stopTicker();
    elapsed = 0;
    finished = false;
    if (motion.reduced) {
      elapsed = total;
      finished = true;
      paused = false;
      applyFinal();
      return;
    }
    paused = true;
    applyFrame(0);
  }

  function replay(): void {
    if (disposed) return;
    if (once) disconnectObserver();
    playFromZero();
  }

  function setText(value: string): void {
    if (disposed) return;
    build(value);
    if (once) disconnectObserver();
    playFromZero();
  }

  function handleMotionChange(): void {
    if (disposed) return;
    if (motion.reduced) {
      disconnectObserver();
      stopTicker();
      elapsed = total;
      finished = true;
      paused = false;
      applyFinal();
      return;
    }
    applyFrame(elapsed);
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    disconnectObserver();
    stopTicker();
    if (typeof window !== 'undefined') {
      window.removeEventListener('opensci:motionchange', handleMotionChange);
    }
    units = [];
    el.innerHTML = originalHTML;
    if (hadAria) el.setAttribute('aria-label', previousAria ?? '');
    else el.removeAttribute('aria-label');
  }

  build(originalText);
  if (typeof window !== 'undefined') {
    window.addEventListener('opensci:motionchange', handleMotionChange);
  }
  if (motion.reduced) {
    started = true;
    elapsed = total;
    finished = true;
    applyFinal();
  } else {
    applyFrame(0);
    if (playOn === 'intersect' && units.length) observe();
    else begin();
  }

  return {
    replay,
    setText,
    play,
    pause,
    reset,
    dispose,
    get playing(): boolean {
      return !disposed && started && !paused && !finished;
    },
  };
}
