import { h } from '../../engine/src';

export interface Ink {
  ink: string;
  accent: string;
  accent2: string;
  muted: string;
  grid: string;
  paper: string;
}

const FONT_MONO = '"IBM Plex Mono", monospace';
const FONT_SANS = '"Inter Variable", "PingFang SC", sans-serif';

export function makeCanvas(w: number, hgt: number): HTMLCanvasElement {
  const c = h('canvas', { class: 'sg-canvas', 'aria-hidden': 'true' }) as HTMLCanvasElement;
  c.width = Math.round(w * 2);
  c.height = Math.round(hgt * 2);
  c.style.width = `${w}px`;
  c.style.height = `${hgt}px`;
  return c;
}

function g2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext('2d');
  if (!g) throw new Error('2D context unavailable');
  return g;
}

function begin(c: HTMLCanvasElement, ink: Ink, w: number, hgt: number): CanvasRenderingContext2D {
  const g = g2d(c);
  g.setTransform(2, 0, 0, 2, 0, 0);
  g.clearRect(0, 0, w, hgt);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = ink.ink;
  g.fillStyle = ink.ink;
  g.font = `11px ${FONT_MONO}`;
  return g;
}

function axis(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ink: Ink,
): void {
  g.save();
  g.strokeStyle = ink.muted;
  g.globalAlpha = 0.5;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y0);
  g.moveTo(x0, y0);
  g.lineTo(x0, y1);
  g.stroke();
  g.restore();
}

function text(
  g: CanvasRenderingContext2D,
  t: string,
  x: number,
  y: number,
  color: string,
  size = 11,
  font = FONT_MONO,
  align: CanvasTextAlign = 'left',
): void {
  g.save();
  g.fillStyle = color;
  g.font = `${size}px ${font}`;
  g.textAlign = align;
  g.fillText(t, x, y);
  g.restore();
}

/* ------------------------------------------------------------------ cover */

export function drawOscilloscope(c: HTMLCanvasElement, phase: number, ink: Ink): void {
  const w = 1480;
  const hgt = 560;
  const g = begin(c, ink, w, hgt);

  g.save();
  g.strokeStyle = ink.grid;
  g.lineWidth = 1;
  for (let x = 0; x <= w; x += 40) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, hgt);
    g.stroke();
  }
  for (let y = hgt % 40; y <= hgt; y += 40) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.restore();

  const wave = (t: number) =>
    Math.sin(t + phase) * 0.44 +
    Math.sin(3 * t + phase * 1.6) * 0.22 +
    Math.sin(7 * t + phase * 0.55) * 0.1;

  g.save();
  g.strokeStyle = ink.ink;
  g.globalAlpha = 0.16;
  g.lineWidth = 7;
  g.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const t = (x / w) * Math.PI * 9;
    const y = hgt * 0.52 - wave(t) * hgt * 0.34;
    x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
  g.restore();

  g.save();
  g.strokeStyle = ink.ink;
  g.lineWidth = 2.2;
  g.shadowColor = ink.ink;
  g.shadowBlur = 14;
  g.beginPath();
  for (let x = 0; x <= w; x += 1.5) {
    const t = (x / w) * Math.PI * 9;
    const y = hgt * 0.52 - wave(t) * hgt * 0.34;
    x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
  g.restore();

  const sx = ((phase * 130) % w + w) % w;
  const sy = hgt * 0.52 - wave((sx / w) * Math.PI * 9) * hgt * 0.34;
  g.save();
  g.strokeStyle = ink.accent;
  g.globalAlpha = 0.55;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(sx, 0);
  g.lineTo(sx, hgt);
  g.stroke();
  g.fillStyle = ink.accent;
  g.globalAlpha = 1;
  g.beginPath();
  g.arc(sx, sy, 4, 0, Math.PI * 2);
  g.fill();
  g.restore();

  text(g, 'CH1  500mV  5ms', 24, 30, ink.muted, 12);
  text(g, 'TRIG  RISING', w - 24, 30, ink.muted, 12, FONT_MONO, 'right');
  text(g, 't', w - 14, hgt * 0.52 + 18, ink.muted, 12, FONT_MONO, 'right');
}

/* --------------------------------------------------------------- signals */

export function drawDelta(c: HTMLCanvasElement, discrete: boolean, ink: Ink): void {
  const w = 300;
  const hgt = 190;
  const g = begin(c, ink, w, hgt);
  axis(g, 34, 132, w - 14, 24, ink);

  if (discrete) {
    const xs = [0, 1, 2, 3, 4, 5];
    for (const n of xs) {
      const x = 52 + n * 38;
      const y = 130;
      g.strokeStyle = n === 0 ? ink.accent : ink.muted;
      g.lineWidth = n === 0 ? 2 : 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, n === 0 ? 40 : 118);
      g.stroke();
      g.fillStyle = n === 0 ? ink.accent : ink.muted;
      g.beginPath();
      g.arc(x, n === 0 ? 40 : 118, 4, 0, Math.PI * 2);
      g.fill();
      text(g, String(n), x, 150, ink.muted, 10, FONT_MONO, 'center');
    }
    text(g, 'δ[n]', 40, 34, ink.ink, 13, FONT_MONO);
  } else {
    g.save();
    g.strokeStyle = ink.accent;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(52, 130);
    g.lineTo(52, 42);
    g.stroke();
    g.beginPath();
    g.moveTo(46, 52);
    g.lineTo(52, 40);
    g.lineTo(58, 52);
    g.stroke();
    g.restore();
    text(g, 'δ(t)', 40, 34, ink.ink, 13, FONT_MONO);
    text(g, '0', 52, 150, ink.muted, 10, FONT_MONO, 'center');
    text(g, 't', w - 16, 150, ink.muted, 10, FONT_MONO, 'right');
  }
}

export function drawStep(c: HTMLCanvasElement, discrete: boolean, ink: Ink): void {
  const w = 300;
  const hgt = 190;
  const g = begin(c, ink, w, hgt);
  axis(g, 34, 132, w - 14, 24, ink);

  if (discrete) {
    for (let n = 0; n <= 5; n += 1) {
      const x = 52 + n * 38;
      g.strokeStyle = ink.accent;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, 130);
      g.lineTo(x, 58);
      g.stroke();
      g.fillStyle = ink.accent;
      g.beginPath();
      g.arc(x, 58, 4, 0, Math.PI * 2);
      g.fill();
      text(g, String(n), x, 150, ink.muted, 10, FONT_MONO, 'center');
    }
    text(g, 'u[n]', 40, 34, ink.ink, 13, FONT_MONO);
  } else {
    g.strokeStyle = ink.accent;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(40, 130);
    g.lineTo(52, 130);
    g.lineTo(52, 58);
    g.lineTo(w - 18, 58);
    g.stroke();
    text(g, 'u(t)', 40, 34, ink.ink, 13, FONT_MONO);
    text(g, '0', 52, 150, ink.muted, 10, FONT_MONO, 'center');
  }
}

export function drawPhasor(c: HTMLCanvasElement, discrete: boolean, ink: Ink): void {
  const w = 300;
  const hgt = 190;
  const g = begin(c, ink, w, hgt);
  const cx = 118;
  const cy = 92;
  const r = 62;

  g.save();
  g.strokeStyle = ink.muted;
  g.globalAlpha = 0.55;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(cx - r - 18, cy);
  g.lineTo(cx + r + 18, cy);
  g.moveTo(cx, cy - r - 14);
  g.lineTo(cx, cy + r + 14);
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  if (discrete) {
    for (let k = 0; k < 12; k += 1) {
      const a = (k / 12) * Math.PI * 2;
      g.fillStyle = k === 0 ? ink.accent : ink.muted;
      g.beginPath();
      g.arc(cx + Math.cos(a) * r, cy - Math.sin(a) * r, k === 0 ? 4.5 : 2.6, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    g.strokeStyle = ink.accent;
    g.lineWidth = 2.2;
    const a = Math.PI * 0.32;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * r, cy - Math.sin(a) * r);
    g.stroke();
    g.fillStyle = ink.accent;
    g.beginPath();
    g.arc(cx + Math.cos(a) * r, cy - Math.sin(a) * r, 4.5, 0, Math.PI * 2);
    g.fill();
  }

  text(g, 'Re', w - 22, cy - 8, ink.muted, 10, FONT_MONO, 'right');
  text(g, 'Im', cx + 8, 22, ink.muted, 10, FONT_MONO);
  text(g, 'e^{jωt}', 214, 168, ink.ink, 13, FONT_MONO, 'right');
}

/* ------------------------------------------------------------ convolution */

export function drawConvolution(c: HTMLCanvasElement, t: number, ink: Ink): void {
  const w = 1200;
  const hgt = 430;
  const g = begin(c, ink, w, hgt);

  const x0 = 64;
  const x1 = w - 52;
  const tauMax = 2.2;
  const sx = (tau: number) => x0 + (tau / tauMax) * (x1 - x0);
  const base = 190;
  const amp = 128;

  axis(g, x0, base, x1, base - amp - 46, ink);
  axis(g, x0, base + 210, x1, base + 70, ink);

  const xOf = (tau: number) => (tau >= 0 && tau <= 1 ? 1 : 0);
  const hOf = (v: number) => (v >= 0 ? Math.exp(-2 * v) : 0);

  g.save();
  g.fillStyle = ink.accent;
  g.globalAlpha = 0.14;
  g.fillRect(sx(0), base - amp, sx(1) - sx(0), amp);
  g.restore();

  g.strokeStyle = ink.accent2;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(sx(0), base);
  g.lineTo(sx(0), base - amp);
  g.lineTo(sx(1), base - amp);
  g.lineTo(sx(1), base);
  g.stroke();

  g.strokeStyle = ink.ink;
  g.lineWidth = 2.2;
  g.beginPath();
  for (let tau = 0; tau <= tauMax; tau += 0.006) {
    const y = base - hOf(t - tau) * amp;
    tau === 0 ? g.moveTo(sx(tau), y) : g.lineTo(sx(tau), y);
  }
  g.stroke();

  g.save();
  const lo = Math.max(0, t - 1);
  const hi = Math.min(1, t);
  if (hi > lo) {
    g.beginPath();
    g.moveTo(sx(lo), base);
    for (let tau = lo; tau <= hi; tau += 0.004) {
      g.lineTo(sx(tau), base - xOf(tau) * hOf(t - tau) * amp);
    }
    g.lineTo(sx(hi), base);
    g.closePath();
    g.fillStyle = ink.accent;
    g.globalAlpha = 0.3;
    g.fill();
  }
  g.restore();

  const conv = (v: number) => {
    const a = Math.max(0, v - 1);
    const b = Math.max(0, v);
    return 0.5 * (Math.exp(-2 * a) - Math.exp(-2 * b));
  };

  const yb = 396;
  const ya = 120;
  g.strokeStyle = ink.ink;
  g.lineWidth = 2.4;
  g.beginPath();
  for (let v = 0; v <= 3; v += 0.004) {
    const x = sx(v * (tauMax / 3));
    const y = yb - conv(v) * (ya * 2.2);
    v === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();

  const cx = sx(t * (tauMax / 3));
  g.fillStyle = ink.accent;
  g.beginPath();
  g.arc(cx, yb - conv(t) * (ya * 2.2), 5, 0, Math.PI * 2);
  g.fill();

  text(g, 'x(τ)', sx(0.48), base - amp - 18, ink.accent2, 12);
  text(g, 'h(t−τ)', sx(t + 0.12), base - amp * 0.92, ink.ink, 12);
  text(g, 'τ', x1 - 6, base + 18, ink.muted, 11, FONT_MONO, 'right');
  text(g, '重叠面积 = y(t)', sx(0.06), yb - 128, ink.muted, 11, FONT_SANS);
  text(g, `t = ${t.toFixed(2)}`, x1 - 8, yb - 158, ink.accent, 13, FONT_MONO, 'right');
}

/* --------------------------------------------------------------- fourier */

export function drawHarmonics(c: HTMLCanvasElement, n: number, ink: Ink): void {
  const w = 720;
  const hgt = 430;
  const g = begin(c, ink, w, hgt);
  const padX = 40;
  const midY = hgt * 0.48;
  const amp = 118;

  g.save();
  g.strokeStyle = ink.grid;
  g.lineWidth = 1;
  for (const k of [-1, 0, 1]) {
    g.beginPath();
    g.moveTo(padX, midY + k * amp);
    g.lineTo(w - 16, midY + k * amp);
    g.stroke();
  }
  for (let k = 0; k <= 4; k += 1) {
    const x = padX + (k / 4) * (w - padX - 16);
    g.beginPath();
    g.moveTo(x, 20);
    g.lineTo(x, hgt - 26);
    g.stroke();
  }
  g.restore();

  const sum = (t: number) => {
    let s = 0;
    for (let k = 1; k <= n; k += 2) s += Math.sin(k * t) / k;
    return (4 / Math.PI) * s;
  };

  const t0 = -Math.PI;
  const t1 = 3 * Math.PI;
  const px = (t: number) => padX + ((t - t0) / (t1 - t0)) * (w - padX - 16);

  g.save();
  g.setLineDash([4, 5]);
  g.strokeStyle = ink.muted;
  g.lineWidth = 1.6;
  g.beginPath();
  for (let t = t0; t <= t1; t += 0.01) {
    const y = midY - Math.sign(Math.sin(t)) * amp * 0.82;
    t === t0 ? g.moveTo(px(t), y) : g.lineTo(px(t), y);
  }
  g.stroke();
  g.restore();

  g.strokeStyle = ink.accent;
  g.lineWidth = 2.6;
  g.beginPath();
  for (let t = t0; t <= t1; t += 0.006) {
    const y = midY - sum(t) * amp * 0.62;
    t === t0 ? g.moveTo(px(t), y) : g.lineTo(px(t), y);
  }
  g.stroke();

  g.save();
  g.setLineDash([3, 4]);
  g.strokeStyle = ink.accent2;
  g.globalAlpha = 0.8;
  const gx = px(Math.PI / 2);
  g.beginPath();
  g.moveTo(gx, midY - amp);
  g.lineTo(gx, midY + amp);
  g.stroke();
  g.restore();

  text(g, '−π', padX, hgt - 8, ink.muted, 10, FONT_MONO);
  text(g, '0', px(0), hgt - 8, ink.muted, 10, FONT_MONO, 'center');
  text(g, 'π', px(Math.PI), hgt - 8, ink.muted, 10, FONT_MONO, 'center');
  text(g, '2π', px(2 * Math.PI), hgt - 8, ink.muted, 10, FONT_MONO, 'center');
  text(g, '3π', px(3 * Math.PI), hgt - 8, ink.muted, 10, FONT_MONO, 'center');
  text(g, 'Gibbs ≈ 9%', px(Math.PI) + 10, midY - amp * 0.92, ink.accent2, 11, FONT_SANS);
  text(g, `S${'₍'}${n}${'₎'}(t)`, w - 20, 34, ink.ink, 13, FONT_MONO, 'right');
}

export function drawSpectrumBars(c: HTMLCanvasElement, n: number, ink: Ink): void {
  const w = 380;
  const hgt = 430;
  const g = begin(c, ink, w, hgt);
  const base = hgt - 54;
  const left = 38;
  const right = w - 18;
  const maxK = 15;
  const bw = (right - left) / maxK - 5;
  const scale = 230;

  axis(g, left, base, right, 34, ink);

  for (let k = 1; k <= maxK; k += 2) {
    const x = left + ((k - 1) / maxK) * (right - left) + 2;
    const barH = (1 / k) * scale;
    const on = k <= n;
    g.fillStyle = on ? ink.accent : ink.muted;
    g.globalAlpha = on ? 1 : 0.22;
    g.fillRect(x, base - barH, bw, barH);
    g.globalAlpha = 1;
    if (on) text(g, `${k}`, x + bw / 2, base + 16, ink.muted, 10, FONT_MONO, 'center');
  }

  text(g, '|Xₖ| ∝ 1/k', 40, 26, ink.muted, 11, FONT_SANS);
  text(g, '奇次谐波', right, base + 34, ink.muted, 10, FONT_SANS, 'right');
}

/* -------------------------------------------------------------- laplace */

export function drawPolePlane(c: HTMLCanvasElement, sigma: number, ink: Ink): void {
  const w = 500;
  const hgt = 440;
  const g = begin(c, ink, w, hgt);
  const cx = 250;
  const cy = 220;
  const sx = 96;
  const sy = 42;

  g.save();
  g.fillStyle = ink.grid;
  g.globalAlpha = 0.5;
  g.fillRect(cx - 2.1 * sx, 12, 2.1 * sx, hgt - 24);
  g.restore();

  g.save();
  g.strokeStyle = ink.grid;
  g.lineWidth = 1;
  for (let k = -2; k <= 2; k += 1) {
    g.beginPath();
    g.moveTo(cx + k * sx, 12);
    g.lineTo(cx + k * sx, hgt - 12);
    g.stroke();
  }
  for (let k = -3; k <= 3; k += 1) {
    g.beginPath();
    g.moveTo(18, cy + k * sy);
    g.lineTo(w - 18, cy + k * sy);
    g.stroke();
  }
  g.restore();

  g.strokeStyle = ink.muted;
  g.globalAlpha = 0.8;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(18, cy);
  g.lineTo(w - 18, cy);
  g.moveTo(cx, 12);
  g.lineTo(cx, hgt - 12);
  g.stroke();
  g.globalAlpha = 1;

  g.save();
  g.setLineDash([5, 6]);
  g.strokeStyle = ink.muted;
  g.beginPath();
  g.moveTo(cx, 12);
  g.lineTo(cx, hgt - 12);
  g.stroke();
  g.restore();

  const px = cx + sigma * sx;
  for (const imag of [2, -2]) {
    const py = cy - imag * sy;
    g.save();
    g.strokeStyle = sigma > 0 ? ink.accent : ink.ink;
    g.lineWidth = 2.4;
    const s = 8;
    g.beginPath();
    g.moveTo(px - s, py - s);
    g.lineTo(px + s, py + s);
    g.moveTo(px + s, py - s);
    g.lineTo(px - s, py + s);
    g.stroke();
    g.restore();
  }

  text(g, 'Re', w - 22, cy - 10, ink.muted, 10, FONT_MONO, 'right');
  text(g, 'Im', cx + 10, 24, ink.muted, 10, FONT_MONO);
  text(g, '稳定区  σ < 0', 24, hgt - 22, ink.muted, 11, FONT_SANS);
  text(g, `s = ${sigma.toFixed(1)} ± j2`, w - 24, hgt - 22, ink.ink, 12, FONT_MONO, 'right');
  text(g, '×2', cx + sigma * sx + 14, cy - 2 * sy + 4, ink.accent, 10, FONT_MONO);
}

export function drawImpulseResponse(c: HTMLCanvasElement, sigma: number, ink: Ink): void {
  const w = 620;
  const hgt = 420;
  const g = begin(c, ink, w, hgt);
  const left = 48;
  const right = w - 24;
  const mid = hgt * 0.52;
  const amp = 132;

  axis(g, left, mid, right, 24, ink);

  g.save();
  g.strokeStyle = ink.grid;
  g.setLineDash([3, 6]);
  g.beginPath();
  g.moveTo(left, mid);
  g.lineTo(right, mid);
  g.stroke();
  g.restore();

  const span = 3;
  g.strokeStyle = sigma > 0.01 ? ink.accent : ink.ink;
  g.lineWidth = 2.6;
  g.beginPath();
  let started = false;
  for (let t = 0; t <= span; t += 0.002) {
    const env = Math.exp(sigma * t);
    const yv = env * Math.cos(5.2 * t);
    const x = left + (t / span) * (right - left);
    const y = mid - yv * amp;
    if (y < 12 || y > hgt - 12) {
      started = false;
      continue;
    }
    if (!started) {
      g.moveTo(x, y);
      started = true;
    } else {
      g.lineTo(x, y);
    }
  }
  g.stroke();

  text(g, 't', right - 4, mid + 18, ink.muted, 11, FONT_MONO, 'right');
  text(g, sigma < -0.01 ? '衰减' : sigma > 0.01 ? '发散' : '等幅振荡', left + 8, 30,
    sigma > 0.01 ? ink.accent : ink.ink, 13, FONT_SANS);
  text(g, 'h(t) = e^{σt}·cos(ωt)', right - 8, 30, ink.muted, 11, FONT_MONO, 'right');
}

export function drawFrequencyResponse(
  c: HTMLCanvasElement,
  kind: 'resonance' | 'notch',
  ink: Ink,
): void {
  const w = 540;
  const hgt = 300;
  const g = begin(c, ink, w, hgt);
  const left = 42;
  const right = w - 18;
  const base = hgt - 36;
  const top = 26;
  const maxW = 3;

  axis(g, left, base, right, top, ink);

  const wn = 1;
  const zeta = kind === 'resonance' ? 0.12 : 0.18;
  const mag = (wv: number) => {
    const den = Math.hypot(wn * wn - wv * wv, 2 * zeta * wn * wv);
    if (den < 1e-6) return 10;
    const num = kind === 'notch' ? Math.abs(wv * wv - 1.44) : wn * wn;
    return num / den;
  };

  const peak = 3.2;
  const px = (wv: number) => left + (wv / maxW) * (right - left);
  const py = (m: number) => base - Math.min(1, m / peak) * (base - top);

  g.save();
  g.beginPath();
  g.moveTo(px(0), base);
  for (let wv = 0; wv <= maxW; wv += 0.004) g.lineTo(px(wv), py(mag(wv)));
  g.lineTo(px(maxW), base);
  g.closePath();
  g.fillStyle = ink.accent;
  g.globalAlpha = 0.14;
  g.fill();
  g.restore();

  g.strokeStyle = ink.accent;
  g.lineWidth = 2.4;
  g.beginPath();
  for (let wv = 0; wv <= maxW; wv += 0.004) {
    const y = py(mag(wv));
    wv === 0 ? g.moveTo(px(wv), y) : g.lineTo(px(wv), y);
  }
  g.stroke();

  if (kind === 'resonance') {
    const x = px(0.98);
    g.save();
    g.setLineDash([3, 4]);
    g.strokeStyle = ink.muted;
    g.beginPath();
    g.moveTo(x, base);
    g.lineTo(x, py(mag(1)));
    g.stroke();
    g.restore();
    text(g, '谐振峰', x + 8, py(mag(1)) + 4, ink.accent, 11, FONT_SANS);
  } else {
    const x = px(1.2);
    g.save();
    g.setLineDash([3, 4]);
    g.strokeStyle = ink.muted;
    g.beginPath();
    g.moveTo(x, base);
    g.lineTo(x, top);
    g.stroke();
    g.restore();
    text(g, '陷波', x + 8, base - 18, ink.accent, 11, FONT_SANS);
  }

  text(g, 'ω', right, base + 20, ink.muted, 11, FONT_MONO, 'right');
  text(g, '|H(jω)|', left + 4, 20, ink.muted, 11, FONT_SANS);
}

/* --------------------------------------------------------------- sampling */

export function drawSamplingTime(c: HTMLCanvasElement, fs: number, ink: Ink): void {
  const w = 700;
  const hgt = 380;
  const g = begin(c, ink, w, hgt);
  const left = 46;
  const right = w - 22;
  const mid = hgt * 0.5;
  const amp = 118;
  const span = 1.2;
  const f = 3;

  axis(g, left, mid, right, 22, ink);

  const px = (t: number) => left + (t / span) * (right - left);
  const py = (v: number) => mid - v * amp;

  g.strokeStyle = ink.ink;
  g.lineWidth = 2;
  g.beginPath();
  for (let t = 0; t <= span; t += 0.002) {
    const y = py(Math.sin(2 * Math.PI * f * t));
    t === 0 ? g.moveTo(px(t), y) : g.lineTo(px(t), y);
  }
  g.stroke();

  const nMax = Math.floor(span * fs);
  g.save();
  g.strokeStyle = ink.accent;
  g.fillStyle = ink.accent;
  g.lineWidth = 1.6;
  for (let n = 0; n <= nMax; n += 1) {
    const t = n / fs;
    const x = px(t);
    g.beginPath();
    g.moveTo(x, mid);
    g.lineTo(x, py(Math.sin(2 * Math.PI * f * t)));
    g.stroke();
    g.beginPath();
    g.arc(x, py(Math.sin(2 * Math.PI * f * t)), 3.6, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  if (fs >= 2 * f) {
    g.save();
    g.setLineDash([5, 5]);
    g.strokeStyle = ink.accent2;
    g.lineWidth = 2;
    g.beginPath();
    for (let t = 0; t <= span; t += 0.002) {
      const k = Math.round(t * fs);
      const ts = k / fs;
      const y = py(Math.sin(2 * Math.PI * f * ts));
      t === 0 ? g.moveTo(px(t), y) : g.lineTo(px(t), y);
    }
    g.stroke();
    g.restore();
  } else {
    g.save();
    g.setLineDash([5, 5]);
    g.strokeStyle = ink.accent2;
    g.lineWidth = 2;
    g.beginPath();
    for (let t = 0; t <= span; t += 0.002) {
      const k = Math.floor(t * fs);
      const ts = k / fs;
      const y = py(Math.sin(2 * Math.PI * f * ts));
      t === 0 ? g.moveTo(px(t), y) : g.lineTo(px(t), y);
    }
    g.stroke();
    g.restore();
  }

  text(g, '连续信号', left + 6, 24, ink.ink, 11, FONT_SANS);
  text(g, '采样点', right - 6, 24, ink.accent, 11, FONT_SANS, 'right');
  text(g, 't', right - 6, mid + 22, ink.muted, 11, FONT_MONO, 'right');
}

export function drawAliasing(c: HTMLCanvasElement, fs: number, ink: Ink): void {
  const w = 540;
  const hgt = 360;
  const g = begin(c, ink, w, hgt);
  const left = 26;
  const right = w - 22;
  const base = hgt - 46;
  const top = 34;
  const f = 3;
  const span = 15;

  axis(g, left + 12, base, right, top, ink);

  const px = (v: number) => left + 12 + (v / span) * (right - left - 12);
  const peakW = 26;

  const peak = (center: number, alpha: number, color: string) => {
    g.save();
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(px(center - peakW), base);
    g.quadraticCurveTo(px(center), top + 10, px(center + peakW), base);
    g.closePath();
    g.fill();
    g.restore();
  };

  for (let k = -4; k <= 4; k += 1) {
    if (k === 0) continue;
    peak(k * fs, 0.16, ink.accent2);
    peak(k * fs - f, 0.12, ink.accent2);
    peak(k * fs + f, 0.12, ink.accent2);
  }
  peak(-f, 0.85, ink.accent);
  peak(f, 0.85, ink.accent);

  g.save();
  g.strokeStyle = ink.muted;
  g.setLineDash([4, 5]);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(px(0), base);
  g.lineTo(px(0), top);
  g.stroke();
  g.restore();

  const alias = Math.abs(f - Math.round(f / fs) * fs);
  const aliased = alias < f - 0.001 && fs < 2 * f;
  if (aliased) {
    g.save();
    g.strokeStyle = ink.ink;
    g.lineWidth = 1.6;
    g.setLineDash([2, 4]);
    g.beginPath();
    g.moveTo(px(alias), base);
    g.lineTo(px(alias), top + 12);
    g.stroke();
    g.restore();
    text(g, `折叠到 ${alias.toFixed(1)} Hz`, px(alias) + 6, top + 20, ink.ink, 11, FONT_SANS);
  }

  text(g, '0', px(0), base + 18, ink.muted, 10, FONT_MONO, 'center');
  text(g, 'fs', px(fs), base + 18, ink.muted, 10, FONT_MONO, 'center');
  text(g, '2fs', px(2 * fs), base + 18, ink.muted, 10, FONT_MONO, 'center');
  text(g, '频谱复制', right, base + 34, ink.muted, 11, FONT_SANS, 'right');
}
