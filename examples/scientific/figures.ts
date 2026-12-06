import { svg } from '../../engine/src';

export function waterColumnFigure(
  options: { width?: number; height?: number; label?: string } = {},
): SVGElement {
  const { width = 340, height = 470, label = '水体垂向剖面示意图' } = options;
  const el = svg('svg', {
    viewBox: '0 0 340 470',
    width,
    height,
    class: 'sci-water-figure',
    role: 'img',
    'aria-label': label,
  });

  const defs = svg(
    'defs',
    null,
    svg(
      'linearGradient',
      { id: 'water-grad', x1: '0', y1: '0', x2: '0', y2: '1' },
      svg('stop', { offset: '0%', 'stop-color': '#e8eee9' }),
      svg('stop', { offset: '55%', 'stop-color': '#dfe9e3' }),
      svg('stop', { offset: '100%', 'stop-color': '#cfded7' }),
    ),
    svg(
      'marker',
      {
        id: 'arrow-water',
        viewBox: '0 0 10 10',
        refX: '8',
        refY: '5',
        markerWidth: '5',
        markerHeight: '5',
        orient: 'auto-start-reverse',
      },
      svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#0d5c50' }),
    ),
  );

  const particles: Array<[number, number, number, number]> = [
    [78, 46, 2.2, 0.7],
    [132, 70, 3.1, 0.55],
    [196, 52, 1.8, 0.7],
    [244, 96, 2.6, 0.6],
    [96, 126, 2, 0.55],
    [170, 140, 3.4, 0.5],
    [222, 158, 2.2, 0.65],
    [62, 186, 2.8, 0.55],
    [142, 204, 1.8, 0.6],
    [204, 222, 3.2, 0.55],
    [262, 190, 2, 0.5],
    [88, 262, 3.6, 0.6],
    [158, 286, 2.2, 0.55],
    [226, 274, 2.8, 0.5],
    [282, 312, 2, 0.55],
    [120, 334, 3.2, 0.5],
    [192, 352, 2.4, 0.6],
    [70, 372, 2, 0.5],
    [248, 380, 3.4, 0.55],
  ];

  el.append(
    defs,
    svg('rect', { x: 0, y: 0, width: 340, height: 408, fill: 'url(#water-grad)' }),
    svg('rect', {
      x: 0,
      y: 408,
      width: 340,
      height: 62,
      fill: '#c9bda4',
    }),
    svg('path', {
      d: 'M 0 408 C 60 400 120 416 180 408 S 300 402 340 410 L 340 470 L 0 470 Z',
      fill: '#b7a88a',
    }),
    svg('path', {
      d: 'M 0 432 C 80 424 150 438 220 430 S 320 426 340 432',
      fill: 'none',
      stroke: '#8c7b5a',
      'stroke-width': 1,
      opacity: 0.6,
    }),
    svg('path', {
      d: 'M 34 34 C 96 78 128 128 158 176 C 190 226 238 244 306 252',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.6,
      opacity: 0.55,
    }),
    svg('line', {
      x1: 20,
      y1: 212,
      x2: 320,
      y2: 212,
      stroke: '#a8641f',
      'stroke-width': 1,
      'stroke-dasharray': '5 5',
      opacity: 0.8,
    }),
    ...particles.map(([x, y, r, opacity]) =>
      svg('circle', {
        cx: x,
        cy: y,
        r,
        class: 'sci-water-figure__particle',
        opacity,
      }),
    ),
    svg('line', {
      x1: 292,
      y1: 96,
      x2: 292,
      y2: 168,
      stroke: '#0d5c50',
      'stroke-width': 1.2,
      'marker-end': 'url(#arrow-water)',
      opacity: 0.7,
    }),
    svg('text', { x: 24, y: 26, class: 'sci-svg-label' }, '淡水 · 低盐'),
    svg('text', { x: 232, y: 400, class: 'sci-svg-label' }, '盐水 · 高密度'),
    svg('text', { x: 28, y: 204, class: 'sci-svg-label sci-svg-label--accent' }, '盐跃层 ~12 cm'),
    svg('text', { x: 24, y: 452, class: 'sci-svg-label' }, '底床 / sediment bed'),
    svg('text', { x: 306, y: 116, class: 'sci-svg-label', transform: 'rotate(90 306 116)' }, '沉降'),
  );
  return el;
}

export function estuaryFigure(): SVGElement {
  const el = svg('svg', {
    viewBox: '0 0 1000 500',
    class: 'sci-estuary',
    role: 'img',
    'aria-label': '河口—潮滩—陆架系统示意图，非地理精确',
  });

  const defs = svg(
    'defs',
    null,
    svg(
      'linearGradient',
      { id: 'estuary-water', x1: '0', y1: '0', x2: '1', y2: '0' },
      svg('stop', { offset: '0%', 'stop-color': '#e7ede7' }),
      svg('stop', { offset: '55%', 'stop-color': '#dbe7e2' }),
      svg('stop', { offset: '100%', 'stop-color': '#b9d3d2' }),
    ),
    svg(
      'marker',
      {
        id: 'estuary-arrow',
        viewBox: '0 0 10 10',
        refX: '8',
        refY: '5',
        markerWidth: '5',
        markerHeight: '5',
        orient: 'auto-start-reverse',
      },
      svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#0d5c50' }),
    ),
    svg(
      'pattern',
      { id: 'estuary-hatch', width: 8, height: 8, patternUnits: 'userSpaceOnUse' },
      svg('path', {
        d: 'M 0 8 L 8 0',
        stroke: '#8c7b5a',
        'stroke-width': 1,
        opacity: 0.25,
      }),
    ),
  );

  el.append(
    defs,
    svg('rect', { x: 0, y: 0, width: 1000, height: 500, fill: 'url(#estuary-water)' }),
    // Land masses
    svg('path', {
      d: 'M 0 0 L 310 0 C 300 38 268 64 232 84 C 200 102 176 126 158 156 C 138 190 102 206 56 212 L 0 216 Z',
      fill: '#e4ddcc',
    }),
    svg('path', {
      d: 'M 1000 0 L 742 0 C 760 54 812 84 858 112 C 902 138 930 172 946 212 L 1000 222 Z',
      fill: '#e4ddcc',
    }),
    svg('path', {
      d: 'M 0 500 L 0 430 C 90 420 160 438 248 452 C 344 468 438 456 520 438 C 640 412 760 430 860 448 C 916 458 966 458 1000 450 L 1000 500 Z',
      fill: '#cabfa8',
    }),
    // Channel and tidal flat
    svg('path', {
      d: 'M 0 300 C 120 286 210 300 310 332 C 400 360 470 372 560 356 C 650 340 716 300 800 292 C 876 286 940 300 1000 322 L 1000 420 C 930 400 866 392 800 400 C 712 410 640 442 548 448 C 456 454 386 440 306 416 C 212 388 120 380 0 396 Z',
      fill: '#cfe0da',
      opacity: 0.55,
    }),
    // Sediment layers
    svg('path', {
      d: 'M 0 430 C 120 416 230 444 340 456 C 460 470 548 456 640 436 C 742 414 860 424 1000 448 L 1000 500 L 0 500 Z',
      fill: '#c4b79e',
    }),
    svg('path', {
      d: 'M 0 456 C 130 444 240 466 356 474 C 480 482 572 466 676 450 C 790 432 892 444 1000 462 L 1000 500 L 0 500 Z',
      fill: '#b2a183',
      opacity: 0.72,
    }),
    // Salinity front
    svg('path', {
      d: 'M 548 194 C 566 234 560 274 574 312 C 586 346 610 372 624 398',
      fill: 'none',
      stroke: '#a8641f',
      'stroke-width': 1.4,
      'stroke-dasharray': '6 6',
      opacity: 0.85,
    }),
    svg('text', { x: 522, y: 180, class: 'sci-svg-label sci-svg-label--accent' }, '盐度锋'),
    // Base arrows
    svg('path', {
      d: 'M 70 268 C 160 258 236 276 318 306',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.5,
      'marker-end': 'url(#estuary-arrow)',
      opacity: 0.7,
    }),
    svg('path', {
      d: 'M 798 298 C 872 306 930 320 978 340',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.5,
      'marker-end': 'url(#estuary-arrow)',
      opacity: 0.7,
    }),
    // Process groups
    svg(
      'g',
      { class: 'sci-process', 'data-process': 'floc' },
      svg('ellipse', {
        cx: 566,
        cy: 262,
        rx: 54,
        ry: 30,
        fill: 'none',
        stroke: '#0d5c50',
        'stroke-width': 1,
        'stroke-dasharray': '3 4',
        opacity: 0.8,
      }),
      ...[
        [542, 252],
        [556, 262],
        [574, 250],
        [588, 266],
        [560, 276],
        [580, 278],
      ].map(([cx, cy]) =>
        svg('circle', { cx, cy, r: 5, fill: '#0d5c50', opacity: 0.55 }),
      ),
      svg('text', { x: 500, y: 224, class: 'sci-svg-label' }, '絮凝'),
    ),
    svg(
      'g',
      { class: 'sci-process', 'data-process': 'settle' },
      ...[
        [660, 300],
        [708, 286],
        [760, 302],
      ].map(([x, y]) =>
        svg('path', {
          d: `M ${x} ${y} L ${x} ${y + 74}`,
          stroke: '#0d5c50',
          'stroke-width': 1.3,
          'marker-end': 'url(#estuary-arrow)',
          opacity: 0.75,
        }),
      ),
      svg('rect', {
        x: 632,
        y: 386,
        width: 158,
        height: 16,
        fill: '#0d5c50',
        opacity: 0.12,
      }),
      svg('text', { x: 648, y: 282, class: 'sci-svg-label' }, '沉降 / 埋藏'),
    ),
    svg(
      'g',
      { class: 'sci-process', 'data-process': 'resuspend' },
      ...[
        [856, 366],
        [900, 352],
        [944, 368],
      ].map(([x, y]) =>
        svg('path', {
          d: `M ${x} ${y} L ${x} ${y - 62}`,
          stroke: '#a8641f',
          'stroke-width': 1.3,
          'marker-end': 'url(#estuary-arrow)',
          opacity: 0.8,
        }),
      ),
      svg('text', { x: 842, y: 286, class: 'sci-svg-label sci-svg-label--warm' }, '再悬浮'),
    ),
    // Labels
    svg('text', { x: 214, y: 352, class: 'sci-svg-label' }, '最大浑浊带'),
    svg('text', { x: 690, y: 446, class: 'sci-svg-label' }, '潮滩沉积'),
    svg('text', { x: 900, y: 236, class: 'sci-svg-label' }, '陆架'),
    svg('text', { x: 24, y: 486, class: 'sci-svg-label' }, '示意图 · 非地理精确 · 比例任意'),
  );
  return el;
}

export function samplingMapFigure(): SVGElement {
  const el = svg('svg', {
    viewBox: '0 0 900 430',
    class: 'sci-sampling-map',
    role: 'img',
    'aria-label': '四个采样站点示意图',
  });
  el.append(
    svg(
      'defs',
      null,
      svg(
        'marker',
        {
          id: 'sampling-arrow',
          viewBox: '0 0 10 10',
          refX: '8',
          refY: '5',
          markerWidth: '5',
          markerHeight: '5',
          orient: 'auto-start-reverse',
        },
        svg('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#0d5c50' }),
      ),
    ),
    svg('rect', { x: 0, y: 0, width: 900, height: 430, fill: 'transparent' }),
    svg('path', {
      d: 'M 0 120 C 130 110 220 138 320 172 C 420 206 500 236 610 234 C 700 232 790 212 900 190 L 900 300 C 790 320 700 338 606 338 C 500 338 416 312 318 280 C 220 248 128 222 0 236 Z',
      fill: '#d9e6e0',
    }),
    svg('path', {
      d: 'M 0 120 C 130 110 220 138 320 172 C 420 206 500 236 610 234 C 700 232 790 212 900 190',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.4,
      opacity: 0.55,
    }),
    svg('path', {
      d: 'M 0 236 C 128 222 220 248 318 280 C 416 312 500 338 606 338 C 700 338 790 320 900 300',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.4,
      opacity: 0.55,
    }),
    svg('path', {
      d: 'M 0 352 C 140 340 250 362 360 382 C 470 402 570 392 680 374 C 770 360 840 368 900 380 L 900 430 L 0 430 Z',
      fill: '#cbbfa7',
      opacity: 0.72,
    }),
    svg('path', {
      d: 'M 0 384 C 150 374 260 394 372 410 C 486 426 588 414 696 398 C 786 386 850 392 900 402 L 900 430 L 0 430 Z',
      fill: '#b7a88a',
      opacity: 0.45,
    }),
    svg('path', {
      d: 'M 120 182 C 220 198 292 222 382 244',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.3,
      'marker-end': 'url(#sampling-arrow)',
      opacity: 0.55,
    }),
    svg('path', {
      d: 'M 700 250 C 782 252 842 238 882 222',
      fill: 'none',
      stroke: '#0d5c50',
      'stroke-width': 1.3,
      'marker-end': 'url(#sampling-arrow)',
      opacity: 0.55,
    }),
    svg('text', { x: 118, y: 172, class: 'sci-svg-label' }, '流向'),
    svg('line', {
      x1: 60,
      y1: 394,
      x2: 260,
      y2: 394,
      stroke: '#6f7b73',
      'stroke-width': 1,
    }),
    svg('line', {
      x1: 60,
      y1: 388,
      x2: 60,
      y2: 400,
      stroke: '#6f7b73',
      'stroke-width': 1,
    }),
    svg('line', {
      x1: 260,
      y1: 388,
      x2: 260,
      y2: 400,
      stroke: '#6f7b73',
      'stroke-width': 1,
    }),
    svg('text', { x: 60, y: 416, class: 'sci-svg-label' }, '0'),
    svg('text', { x: 246, y: 416, class: 'sci-svg-label' }, '10 km'),
    svg('text', { x: 320, y: 92, class: 'sci-svg-label' }, '上游'),
    svg('text', { x: 780, y: 160, class: 'sci-svg-label' }, '口门 / 陆架'),
  );
  return el;
}

export function coreFigure(): SVGElement {
  const el = svg('svg', {
    viewBox: '0 0 140 452',
    class: 'sci-core-figure',
    role: 'img',
    'aria-label': '沉积柱示意，深度 0–40 厘米',
  });
  const bands = [
    ['#d7c9ab', 0, 58],
    ['#c9b894', 58, 128],
    ['#b9a67f', 128, 206],
    ['#a8926b', 206, 292],
    ['#94805c', 292, 370],
    ['#82704f', 370, 408],
  ] as const;
  const content: SVGElement[] = [
    svg('rect', { x: 28, y: 0, width: 58, height: 408, fill: '#d7c9ab' }),
    ...bands.map(([fill, y, next]) =>
      svg('rect', { x: 28, y, width: 58, height: next - y, fill }),
    ),
    ...[0, 5, 10, 15, 20, 25, 30, 35, 40].map((depth) => {
      const y = (depth / 40) * 408;
      return svg(
        'g',
        null,
        svg('line', {
          x1: 86,
          y1: y,
          x2: 96,
          y2: y,
          stroke: '#6f7b73',
          'stroke-width': 1,
        }),
        svg('text', { x: 100, y: y + 3, class: 'sci-svg-label' }, `${depth} cm`),
      );
    }),
    svg('line', {
      x1: 28,
      y1: 122,
      x2: 86,
      y2: 122,
      stroke: '#a8641f',
      'stroke-width': 1,
      'stroke-dasharray': '4 4',
    }),
  ];
  el.append(svg('g', { transform: 'translate(0, 14)' }, ...content));
  return el;
}
