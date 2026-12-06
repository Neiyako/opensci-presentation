/**
 * Synthetic demonstration dataset for the scientific deck.
 * It is generated deterministically and MUST NOT be presented as real measurements.
 * Every slide that shows these values labels them as 合成演示数据.
 */

export const DEMO_LABEL = 'DEMO DATA / 合成演示数据';

export interface Site {
  id: string;
  name: string;
  english: string;
  km: number;
  abundance: number;
  sd: number;
  polymer: number[];
  size: [number, number, number, number, number];
  color: string;
  x: number;
  y: number;
  note: string;
}

export const POLYMERS = ['PE', 'PP', 'PET', 'PS', 'PA', '其他'];
export const POLYMER_COLORS = ['#0d5c50', '#a8641f', '#4f6b8a', '#8b2f2b', '#7a6a45', '#7d8a82'];

export const SITES: Site[] = [
  {
    id: 'S1',
    name: '上游河段',
    english: 'Upper channel',
    km: 0,
    abundance: 408,
    sd: 46,
    polymer: [30, 25, 18, 10, 9, 8],
    size: [42, 88, 152, 238, 470],
    color: '#4f6b8a',
    x: 18,
    y: 58,
    note: '以河流输入为主，粒径偏粗，PET 占比相对较高。',
  },
  {
    id: 'S2',
    name: '最大浑浊带',
    english: 'Turbidity maximum',
    km: 12,
    abundance: 636,
    sd: 78,
    polymer: [36, 22, 16, 12, 8, 6],
    size: [38, 102, 186, 318, 604],
    color: '#2f7d74',
    x: 38,
    y: 47,
    note: '絮凝与滞留最强，细颗粒比例升高，是垂向通量的关键节点。',
  },
  {
    id: 'S3',
    name: '潮滩前缘',
    english: 'Tidal flat edge',
    km: 21,
    abundance: 982,
    sd: 121,
    polymer: [40, 20, 15, 11, 8, 6],
    size: [30, 74, 138, 236, 542],
    color: '#a8641f',
    x: 62,
    y: 62,
    note: '退潮后表层富集最明显，细颗粒与低密度聚合物占主导。',
  },
  {
    id: 'S4',
    name: '口门浅滩',
    english: 'Mouth shoal',
    km: 33,
    abundance: 544,
    sd: 69,
    polymer: [28, 26, 21, 9, 9, 7],
    size: [45, 110, 205, 348, 676],
    color: '#8b2f2b',
    x: 82,
    y: 38,
    note: '受海水稀释与波浪筛选影响，粒径分布更宽。',
  },
];

export const DEPTHS = [0, 5, 10, 15, 20, 25, 30, 35, 40];

export interface Phase {
  id: 'slack' | 'flood' | 'ebb';
  label: string;
  english: string;
  color: string;
  note: string;
}

export const PHASES: Phase[] = [
  {
    id: 'slack',
    label: '憩流',
    english: 'Slack water',
    color: '#4f6b8a',
    note: '流速接近零，细颗粒缓慢沉降，剖面相对平滑。',
  },
  {
    id: 'flood',
    label: '涨潮',
    english: 'Flood tide',
    color: '#0d5c50',
    note: '向陆输运增强，峰值下移至 10 cm 附近。',
  },
  {
    id: 'ebb',
    label: '退潮',
    english: 'Ebb tide',
    color: '#a8641f',
    note: '表层再悬浮最强，0–5 cm 出现明显富集。',
  },
];

export const PROFILES: Record<Phase['id'], number[]> = {
  slack: [702, 618, 512, 438, 386, 352, 330, 318, 310],
  flood: [548, 604, 688, 742, 636, 486, 396, 344, 318],
  ebb: [1084, 946, 702, 528, 430, 368, 334, 316, 306],
};

export function profilePeak(phase: Phase['id']): { depth: number; value: number } {
  const values = PROFILES[phase];
  let index = 0;
  values.forEach((value, i) => {
    if (value > values[index]) index = i;
  });
  return { depth: DEPTHS[index], value: values[index] };
}

export function surfaceEnrichment(phase: Phase['id']): number {
  const values = PROFILES[phase];
  return values[0] / values[values.length - 1];
}

export interface ModelPoint {
  site: string;
  predicted: number;
  observed: number;
}

function makeModelPoints(): ModelPoint[] {
  return SITES.flatMap((site, si) =>
    Array.from({ length: 9 }, (_, i) => {
      const predicted = 150 + si * 150 + i * 52 + Math.sin(i * 1.7 + si) * 46;
      const observed =
        predicted * (0.9 + 0.18 * Math.abs(Math.sin(i * 2.3 + si * 0.9))) +
        (i % 3 - 1) * 34;
      return {
        site: site.id,
        predicted: Math.round(predicted),
        observed: Math.round(Math.max(90, observed)),
      };
    }),
  );
}

export const MODEL_POINTS = makeModelPoints();

export interface FitStats {
  slope: number;
  intercept: number;
  r2: number;
  rmse: number;
  bias: number;
  n: number;
}

export function fitStats(points: ModelPoint[]): FitStats {
  const n = points.length;
  const meanX = points.reduce((sum, p) => sum + p.predicted, 0) / n;
  const meanY = points.reduce((sum, p) => sum + p.observed, 0) / n;
  let cov = 0;
  let varX = 0;
  for (const p of points) {
    cov += (p.predicted - meanX) * (p.observed - meanY);
    varX += (p.predicted - meanX) ** 2;
  }
  const slope = cov / varX;
  const intercept = meanY - slope * meanX;
  let ssRes = 0;
  let ssTot = 0;
  let sqErr = 0;
  let bias = 0;
  for (const p of points) {
    const residual = p.observed - (intercept + slope * p.predicted);
    ssRes += residual ** 2;
    ssTot += (p.observed - meanY) ** 2;
    sqErr += residual ** 2;
    bias += residual;
  }
  return {
    slope,
    intercept,
    r2: 1 - ssRes / ssTot,
    rmse: Math.sqrt(sqErr / n),
    bias: bias / n,
    n,
  };
}

/** Settling velocity (m/s) under the Stokes approximation. */
export function settlingVelocity(
  diameterMicron: number,
  density: number,
  flocculation: boolean,
): { ws: number; diameter: number; reynolds: number } {
  const waterDensity = 1025;
  const viscosity = 1.08e-3;
  const baseDiameter = diameterMicron * 1e-6;
  const diameter = flocculation ? baseDiameter * 2.5 : baseDiameter;
  const ws = ((density - waterDensity) * 9.81 * diameter * diameter) / (18 * viscosity);
  const reynolds = (waterDensity * ws * diameter) / viscosity;
  return { ws, diameter, reynolds };
}
