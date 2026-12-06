import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { note, tag } from '../ui';

const W = 760;
const H = 480;

const PIPELINE = [
  {
    label: '原始点云',
    latin: 'RAW POINTS',
    ms: 12,
    body: '去畸变与时间同步；保留强度、距离与环号。',
  },
  {
    label: '地面分割',
    latin: 'GROUND SEGMENTATION',
    ms: 18,
    body: 'RANSAC 拟合地面，剥离可通行区域，保留障碍候选。',
  },
  {
    label: '欧式聚类',
    latin: 'EUCLIDEAN CLUSTER',
    ms: 25,
    body: '按空间距离聚类，滤除小于 8 个点的噪声簇。',
  },
  {
    label: '检测与跟踪',
    latin: 'DETECT & TRACK',
    ms: 30,
    body: '结合相机语义与点云几何，输出带置信度的目标框。',
  },
];

interface Pt {
  x: number;
  y: number;
  c: number;
  ground: boolean;
}

function rng(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export const perception: SlideMeta = {
  id: 'perception',
  chapter: '感知',
  title: '一帧点云如何变成事件',
  kind: '感知流水线',
  transition: 'fade',
  notes:
    '本页约 130 秒。点击“下一阶段”，让观众看到同一帧点云如何被逐步处理：原始点云、地面剥离、聚类、检测与跟踪。\n\n不要把它讲成“AI 魔法”。强调每一步都有明确的输入、输出与失败方式；85 ms 是预算值，不是实测。\n\n最后指出：检测框不是结论，事件还需要规则与人工复核。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    let stage = 0;

    const canvas = h('canvas', {
      class: 'rb-perception__canvas',
      'aria-label': '点云感知流水线示意：原始点云、地面分割、聚类与目标检测',
    }) as HTMLCanvasElement;

    const pointsOut = h('strong', null, '—');
    const clustersOut = h('strong', null, '—');
    const latencyOut = h('strong', null, '—');
    const stepHost = h('div', { class: 'rb-pipe__steps' });
    const detailHost = h('div', { class: 'rb-pipe__detail', 'aria-live': 'polite' });
    const nextButton = h(
      'button',
      { class: 'rb-btn rb-btn--amber', type: 'button' },
      '下一阶段',
    );
    const resetButton = h(
      'button',
      { class: 'rb-btn', type: 'button', onclick: () => setStage(0) },
      '重置',
    );

    const steps = PIPELINE.map((step, index) =>
      h(
        'button',
        {
          class: 'rb-pipe__step',
          type: 'button',
          onclick: () => setStage(index),
        },
        h('span', { class: 'rb-pipe__no' }, `0${index + 1}`),
        h(
          'span',
          { class: 'rb-pipe__main' },
          h('strong', null, step.label),
          h('span', { class: 'rb-mono' }, step.latin),
        ),
        h('span', { class: 'rb-pipe__ms' }, `${step.ms} ms`),
      ),
    );
    stepHost.append(...steps);

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-perception-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '05 / PERCEPTION PIPELINE'),
            h('h1', { class: 'rb-title' }, '一帧点云，如何变成一条事件'),
            h(
              'p',
              { class: 'rb-lede' },
              '每一步都保留可检查的中间结果；检测框不是结论，只是下一步判断的输入。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '05'),
            h('span', { class: 'rb-mono' }, '85 ms BUDGET / FRAME'),
            tag('INTERACTIVE', 'green'),
          ),
        ),
        h(
          'div',
          { class: 'rb-perception' },
          h(
            'section',
            { class: 'rb-perception__view' },
            canvas,
            h(
              'div',
              { class: 'rb-perception__hud' },
              h('span', null, h('em', null, 'POINTS'), pointsOut),
              h('span', null, h('em', null, 'CLUSTERS'), clustersOut),
              h('span', null, h('em', null, 'LATENCY'), latencyOut),
            ),
            h('span', { class: 'rb-stage-label' }, 'PERCEPTION / 1 FRAME'),
          ),
          h(
            'aside',
            { class: 'rb-pipe' },
            h(
              'div',
              { class: 'rb-pipe__head' },
              h('span', { class: 'rb-kicker' }, 'PIPELINE / 4 STAGES'),
              h('span', { class: 'rb-mono' }, 'SIMULATED'),
            ),
            stepHost,
            detailHost,
            h(
              'div',
              { class: 'rb-pipe__rules' },
              ...[
                '置信度 < 0.75 不进跟踪队列。',
                '连续 3 帧关联不上，才丢弃目标。',
                '被遮挡目标保留 1.2 s，不立即删除。',
              ].map((rule) => h('p', null, rule)),
            ),
            h('div', { class: 'rb-pipe__controls' }, nextButton, resetButton),
            note('点云、目标框与置信度为程序化演示数据，不代表真实感知性能。'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, 'PERCEPTION / 85 MS'),
          h('span', null, '点云 → 地面 → 聚类 → 检测 → 跟踪'),
          h('span', { class: 'rb-mono' }, '06 / 11'),
        ),
      ),
    );

    const paint = canvas.getContext('2d');
    let width = W;
    let height = H;
    let dpr = 1;

    const rand = rng(20261206);
    const points: Pt[] = [];
    const clusters = [
      { cx: 218, cy: 168, color: '#5fd4e8', label: '仪表', conf: 0.96 },
      { cx: 512, cy: 142, color: '#ffb454', label: '人员', conf: 0.91 },
      { cx: 552, cy: 316, color: '#7ee0b8', label: '异物', conf: 0.84 },
    ];

    for (let i = 0; i < 64; i += 1) {
      const c = i % 3;
      const cluster = clusters[c];
      points.push({
        x: cluster.cx + (rand() - 0.5) * 74,
        y: cluster.cy + (rand() - 0.5) * 56,
        c,
        ground: false,
      });
    }
    for (let i = 0; i < 170; i += 1) {
      points.push({
        x: 90 + rand() * 600,
        y: 300 + rand() * 136,
        c: -1,
        ground: true,
      });
    }
    for (let i = 0; i < 90; i += 1) {
      points.push({
        x: 90 + rand() * 600,
        y: 76 + rand() * 220,
        c: -1,
        ground: false,
      });
    }

    function resize(): void {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, ctx.quality === 'low' ? 1 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      paint?.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function drawBackground(): void {
      if (!paint) return;
      const gradient = paint.createLinearGradient(0, 0, W, H);
      gradient.addColorStop(0, '#081720');
      gradient.addColorStop(0.55, '#07131a');
      gradient.addColorStop(1, '#0a1b22');
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, W, H);

      paint.strokeStyle = 'rgba(95,212,232,.07)';
      paint.lineWidth = 1;
      for (let x = 40; x < W; x += 40) {
        paint.beginPath();
        paint.moveTo(x, 0);
        paint.lineTo(x, H);
        paint.stroke();
      }
      for (let y = 40; y < H; y += 40) {
        paint.beginPath();
        paint.moveTo(0, y);
        paint.lineTo(W, y);
        paint.stroke();
      }

      // Sensor fan
      paint.fillStyle = 'rgba(95,212,232,.045)';
      paint.beginPath();
      paint.moveTo(380, 450);
      paint.lineTo(150, 60);
      paint.lineTo(610, 60);
      paint.closePath();
      paint.fill();
      paint.strokeStyle = 'rgba(95,212,232,.2)';
      paint.setLineDash([4, 7]);
      paint.beginPath();
      paint.moveTo(380, 450);
      paint.lineTo(150, 60);
      paint.moveTo(380, 450);
      paint.lineTo(610, 60);
      paint.stroke();
      paint.setLineDash([]);
    }

    function drawRover(): void {
      if (!paint) return;
      paint.save();
      paint.translate(380, 444);
      paint.fillStyle = '#0a222b';
      paint.strokeStyle = '#ffb454';
      paint.lineWidth = 1.4;
      paint.beginPath();
      paint.moveTo(0, -22);
      paint.lineTo(18, 12);
      paint.lineTo(0, 5);
      paint.lineTo(-18, 12);
      paint.closePath();
      paint.fill();
      paint.stroke();
      paint.fillStyle = '#ffb454';
      paint.beginPath();
      paint.arc(0, -4, 3, 0, Math.PI * 2);
      paint.fill();
      paint.restore();
      paint.fillStyle = 'rgba(220,233,237,.42)';
      paint.font = '9px "IBM Plex Mono", monospace';
      paint.textAlign = 'center';
      paint.fillText('SENSOR ORIGIN', 380, 472);
    }

    function drawPoints(): void {
      if (!paint) return;
      const showGround = stage === 0;
      const colored = stage >= 1;
      for (const point of points) {
        if (point.ground && !showGround) continue;
        if (point.ground) {
          paint.fillStyle = 'rgba(120,150,160,.28)';
          paint.beginPath();
          paint.arc(point.x, point.y, 1.3, 0, Math.PI * 2);
          paint.fill();
          continue;
        }
        const cluster = point.c >= 0 ? clusters[point.c] : null;
        paint.fillStyle =
          colored && cluster ? cluster.color : 'rgba(170,196,204,.42)';
        paint.globalAlpha = colored && cluster ? 0.9 : 0.55;
        paint.beginPath();
        paint.arc(point.x, point.y, cluster ? 1.9 : 1.4, 0, Math.PI * 2);
        paint.fill();
      }
      paint.globalAlpha = 1;
    }

    function drawBoxes(): void {
      if (!paint || stage < 2) return;
      clusters.forEach((cluster, index) => {
        const pad = 20;
        const x = cluster.cx - 45 - pad;
        const y = cluster.cy - 34 - pad;
        const w = 90 + pad * 2;
        const h = 68 + pad * 2;
        paint.strokeStyle = cluster.color;
        paint.lineWidth = stage === 3 ? 1.6 : 1;
        paint.setLineDash(stage === 3 ? [] : [5, 5]);
        paint.globalAlpha = stage === 3 ? 0.95 : 0.55;
        paint.strokeRect(x, y, w, h);
        paint.setLineDash([]);
        if (stage === 3) {
          paint.fillStyle = cluster.color;
          paint.fillRect(x, y - 18, w, 18);
          paint.fillStyle = '#061118';
          paint.font = '10px "IBM Plex Mono", monospace';
          paint.textAlign = 'left';
          paint.fillText(
            `${cluster.label}  ${cluster.conf.toFixed(2)}`,
            x + 6,
            y - 5,
          );
          paint.fillStyle = cluster.color;
          paint.font = '9px "IBM Plex Mono", monospace';
          paint.fillText(`ID ${String(index + 1).padStart(2, '0')}`, x + 2, y + h + 13);
        }
        paint.globalAlpha = 1;
      });
    }

    function draw(): void {
      if (!paint) return;
      paint.clearRect(0, 0, W, H);
      drawBackground();
      drawPoints();
      drawBoxes();
      drawRover();

      paint.fillStyle = 'rgba(220,233,237,.5)';
      paint.font = '9px "IBM Plex Mono", monospace';
      paint.textAlign = 'left';
      paint.fillText(`STAGE 0${stage + 1} / 04`, 24, 30);
      paint.fillStyle = 'rgba(95,212,232,.55)';
      paint.fillText(PIPELINE[stage].latin, 24, 44);
    }

    function renderStage(): void {
      steps.forEach((step, index) => {
        step.classList.toggle('is-active', index === stage);
        step.classList.toggle('is-done', index < stage);
        step.setAttribute('aria-pressed', String(index === stage));
      });
      const step = PIPELINE[stage];
      detailHost.replaceChildren(
        h('span', { class: 'rb-kicker' }, `STAGE 0${stage + 1} / ${step.latin}`),
        h('h2', { class: 'rb-pipe__title' }, step.label),
        h('p', { class: 'rb-pipe__body' }, step.body),
        h(
          'div',
          { class: 'rb-pipe__metric' },
          h('span', null, 'LATENCY'),
          h('strong', null, `${step.ms} ms`),
        ),
      );
      const visible = stage === 0 ? points.length : points.filter((p) => !p.ground).length;
      pointsOut.textContent = String(visible);
      clustersOut.textContent = stage >= 2 ? String(clusters.length).padStart(2, '0') : '—';
      latencyOut.textContent = stage === 0 ? '12 ms' : stage === 1 ? '30 ms' : stage === 2 ? '55 ms' : '85 ms';
      nextButton.textContent = stage === 3 ? '重新运行' : '下一阶段';
      draw();
    }

    function setStage(next: number): void {
      stage = ((next % 4) + 4) % 4;
      renderStage();
    }

    nextButton.addEventListener('click', () => setStage(stage + 1));

    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);
    ctx.signal.addEventListener('abort', () => observer.disconnect(), { once: true });

    setStage(reducedMotion ? 3 : 0);
    requestAnimationFrame(resize);

    return {
      enter: () => {
        if (reducedMotion) setStage(3);
      },
    };
  },
};
