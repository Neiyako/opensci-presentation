/** Deterministic value noise shared by flow fields and ambient backgrounds. */

export function hash2(x: number, y: number): number {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

export function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  const u = smooth(xf);
  const v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    value += amplitude * valueNoise(x * frequency, y * frequency);
    norm += amplitude;
    frequency *= 2.03;
    amplitude *= 0.5;
  }
  return value / norm;
}

/** Divergence-free-ish flow angle from a noise potential (curl). */
export function flowAngle(x: number, y: number, time: number, scale = 0.0045): number {
  const e = 0.5;
  const n1 = fbm((x + e) * scale + time * 0.08, y * scale, 3);
  const n2 = fbm((x - e) * scale + time * 0.08, y * scale, 3);
  const n3 = fbm(x * scale, (y + e) * scale + time * 0.08, 3);
  const n4 = fbm(x * scale, (y - e) * scale + time * 0.08, 3);
  return Math.atan2(n1 - n2, n4 - n3);
}

/** Small, fast LCG — deterministic per instance, seedable for reproducible resets. */
export function createRandom(seed = 20261208): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export function wrap(value: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 0) return min;
  return ((((value - min) % span) + span) % span) + min;
}
