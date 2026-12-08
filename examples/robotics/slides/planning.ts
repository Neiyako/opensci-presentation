import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createSurface } from '../../../engine/src/motion/surface';
import { note, tag } from '../ui';

const GW = 26;
const GH = 15;
const CELL_M = 0.5;

const START = { x: 2, y: 12 };
const GOAL = { x: 23, y: 2 };

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const OBSTACLES: Rect[] = [
  { x: 5, y: 0, w: 2, h: 5 },
  { x: 5, y: 8, w: 2, h: 4 },
  { x: 9, y: 3, w: 3, h: 2 },
  { x: 10, y: 7, w: 2, h: 5 },
  { x: 14, y: 0, w: 2, h: 4 },
  { x: 14, y: 6, w: 3, h: 2 },
  { x: 15, y: 10, w: 2, h: 2 },
  { x: 19, y: 1, w: 1, h: 4 },
  { x: 19, y: 7, w: 3, h: 3 },
  { x: 22, y: 5, w: 2, h: 1 },
  { x: 3, y: 4, w: 1, h: 3 },
  { x: 7, y: 12, w: 4, h: 1 },
  { x: 20, y: 12, w: 2, h: 2 },
  { x: 12, y: 12, w: 1, h: 2 },
];

interface Cell {
  x: number;
  y: number;
}

type RouteMode = 'shortest' | 'safe' | 'smooth';

interface RouteSpec {
  mode: RouteMode;
  label: string;
  latin: string;
  color: string;
  body: string;
}

const ROUTES: RouteSpec[] = [
  {
    mode: 'shortest',
    label: '最短路径',
    latin: 'SHORTEST / A*',
    color: '#5fd4e8',
    body: '8 邻域 A*，只优化距离；贴着障碍走，响应快但净距最小。',
  },
  {
    mode: 'safe',
    label: '安全走廊',
    latin: 'CLEARANCE-AWARE',
    color: '#7ee0b8',
    body: '把离障碍的距离计入代价，换一条更宽裕的走廊；多走几米换可恢复性。',
  },
  {
    mode: 'smooth',
    label: '运动平滑',
    latin: 'TURN-PENALTY',
    color: '#ffb454',
    body: '在安全代价上叠加转向惩罚并做视线平滑，减少差速底盘的停顿与打滑。',
  },
];

const IDX = (x: number, y: number): number => y * GW + x;

const blocked = new Uint8Array(GW * GH);
for (const rect of OBSTACLES) {
  for (let y = rect.y; y < rect.y + rect.h; y += 1) {
    for (let x = rect.x; x < rect.x + rect.w; x += 1) {
      if (x >= 0 && x < GW && y >= 0 && y < GH) blocked[IDX(x, y)] = 1;
    }
  }
}

/** Multi-source BFS: distance (in cells) from every free cell to the nearest obstacle. */
const clearance = new Int16Array(GW * GH).fill(99);
{
  const queue: number[] = [];
  for (let i = 0; i < blocked.length; i += 1) {
    if (blocked[i]) {
      clearance[i] = 0;
      queue.push(i);
    }
  }
  for (let head = 0; head < queue.length; head += 1) {
    const index = queue[head];
    const x = index % GW;
    const y = Math.floor(index / GW);
    const d = clearance[index];
    const next: Array<[number, number]> = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    for (const [nx, ny] of next) {
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const ni = IDX(nx, ny);
      if (blocked[ni] || clearance[ni] <= d + 1) continue;
      clearance[ni] = d + 1;
      queue.push(ni);
    }
  }
}

function riskPenalty(index: number, mode: RouteMode): number {
  if (mode === 'shortest') return 0;
  const d = clearance[index];
  if (mode === 'safe') return Math.max(0, 4 - d) * 0.9;
  return Math.max(0, 3 - d) * 0.35;
}

function neighbors(index: number, mode: RouteMode): Array<[number, number]> {
  const x = index % GW;
  const y = Math.floor(index / GW);
  const out: Array<[number, number]> = [];
  const push = (nx: number, ny: number, diagonal: boolean): void => {
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) return;
    const ni = IDX(nx, ny);
    if (blocked[ni]) return;
    if (diagonal) {
      if (blocked[IDX(x, ny)] || blocked[IDX(nx, y)]) return;
    }
    out.push([ni, diagonal ? Math.SQRT2 : 1]);
  };
  if (mode === 'shortest') {
    push(x + 1, y, false);
    push(x - 1, y, false);
    push(x, y + 1, false);
    push(x, y - 1, false);
    push(x + 1, y + 1, true);
    push(x - 1, y + 1, true);
    push(x + 1, y - 1, true);
    push(x - 1, y - 1, true);
  } else {
    push(x + 1, y, false);
    push(x - 1, y, false);
    push(x, y + 1, false);
    push(x, y - 1, false);
  }
  return out;
}

function heuristic(index: number, mode: RouteMode): number {
  const x = index % GW;
  const y = Math.floor(index / GW);
  const dx = Math.abs(x - GOAL.x);
  const dy = Math.abs(y - GOAL.y);
  if (mode === 'shortest') {
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  }
  return dx + dy;
}

function astar(mode: RouteMode): Cell[] {
  const size = GW * GH;
  const start = IDX(START.x, START.y);
  const goal = IDX(GOAL.x, GOAL.y);
  const g = new Float64Array(size).fill(Infinity);
  const f = new Float64Array(size).fill(Infinity);
  const came = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const open: number[] = [start];
  g[start] = 0;
  f[start] = heuristic(start, mode);

  while (open.length) {
    let bestAt = 0;
    for (let i = 1; i < open.length; i += 1) {
      if (f[open[i]] < f[open[bestAt]]) bestAt = i;
    }
    const current = open.splice(bestAt, 1)[0];
    if (current === goal) break;
    if (closed[current]) continue;
    closed[current] = 1;

    for (const [next, base] of neighbors(current, mode)) {
      if (closed[next]) continue;
      let step = base + riskPenalty(next, mode);
      if (mode === 'smooth' && came[current] >= 0) {
        const px = current % GW;
        const py = Math.floor(current / GW);
        const qx = Math.floor(came[current] % GW);
        const qy = Math.floor(came[current] / GW);
        const nx = next % GW;
        const ny = Math.floor(next / GW);
        if ((nx - px) * (ny - qy) !== (ny - py) * (nx - qx)) step += 0.45;
        else if (px - qx !== nx - px || py - qy !== ny - py) step += 0.2;
      }
      const tentative = g[current] + step;
      if (tentative >= g[next]) continue;
      came[next] = current;
      g[next] = tentative;
      f[next] = tentative + heuristic(next, mode);
      if (!open.includes(next)) open.push(next);
    }
  }

  if (came[goal] < 0) return [];
  const cells: Cell[] = [];
  let cursor = goal;
  while (cursor >= 0) {
    cells.push({ x: cursor % GW, y: Math.floor(cursor / GW) });
    if (cursor === start) break;
    cursor = came[cursor];
  }
  return cells.reverse();
}

function lineClear(a: Cell, b: Cell): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 4);
  for (let i = 0; i <= steps; i += 1) {
    const t = steps === 0 ? 0 : i / steps;
    const x = Math.round(a.x + (b.x - a.x) * t);
    const y = Math.round(a.y + (b.y - a.y) * t);
    if (blocked[IDX(x, y)]) return false;
  }
  return true;
}

function smoothCells(cells: Cell[]): Cell[] {
  if (cells.length <= 2) return cells;
  const out: Cell[] = [cells[0]];
  let anchor = 0;
  while (anchor < cells.length - 1) {
    let reach = anchor + 1;
    for (let probe = cells.length - 1; probe > anchor + 1; probe -= 1) {
      if (lineClear(cells[anchor], cells[probe])) {
        reach = probe;
        break;
      }
    }
    out.push(cells[reach]);
    anchor = reach;
  }
  return out;
}

interface Route {
  spec: RouteSpec;
  cells: Cell[];
  points: Array<{ x: number; y: number }>;
  meters: number;
  turns: number;
  minClearance: number;
}

function buildRoute(spec: RouteSpec): Route {
  const raw = astar(spec.mode);
  const cells = smoothCells(raw);
  const points = cells.map((cell) => ({ x: cell.x + 0.5, y: cell.y + 0.5 }));
  let meters = 0;
  for (let i = 1; i < points.length; i += 1) {
    meters += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y) * CELL_M;
  }
  let minClearance = 99;
  for (const cell of raw) minClearance = Math.min(minClearance, clearance[IDX(cell.x, cell.y)]);
  return {
    spec,
    cells,
    points,
    meters,
    turns: Math.max(0, points.length - 2),
    minClearance: minClearance === 99 ? 0 : minClearance,
  };
}

const ROUTE_DATA = new Map<RouteMode, Route>(ROUTES.map((spec) => [spec.mode, buildRoute(spec)]));

export const planning: SlideMeta = {
  id: 'planning',
  chapter: '决策',
  title: '把可通行变成可执行',
  kind: '路径规划',
  transition: 'lines',
  steps: 2,
  notes:
    '本页约 90 秒。三条路线不是装饰：它们分别优化距离、净距和转向，代价函数写在右侧。\n\n先让观众看路径如何生长，再指出最短路径贴着障碍、安全走廊更宽裕、平滑路线减少差速底盘的停顿。\n\n所有结果来自栅格仿真，不是实车运行数据。进度滑杆可以手动推进，用来解释 A* 的搜索与平滑。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    const routes = ROUTE_DATA;
    let selected: RouteMode = 'shortest';
    let progress = reducedMotion ? 1 : 0;
    let playing = !reducedMotion;
    let time = 0;
    let prevMode: RouteMode | null = null;
    let prevFade = 0;

    let ready = false;
    const host = h('div', { class: 'rb-plan__map' });
    const percentOut = h('span', { class: 'rb-plan__pct' }, '0%');
    const routeLabel = h('span', { class: 'rb-plan__map-label' }, 'A* / SHORTEST');
    const hud = h(
      'div',
      { class: 'rb-plan__hud' },
      routeLabel,
      h('span', { class: 'rb-plan__hud-mono' }, `GRID ${GW} × ${GH} / 1 CELL = ${CELL_M} m`),
    );
    const simBadge = h(
      'span',
      { class: 'motion-badge rb-plan__sim' },
      'SIMULATED PLANNER',
    );
    host.append(hud, simBadge);

    const COST: Record<RouteMode, [number, number, number]> = {
      shortest: [1, 0, 0],
      safe: [0.64, 1, 0.16],
      smooth: [0.7, 0.58, 0.92],
    };
    const costFills = [0, 1, 2].map(() => h('span', { class: 'rb-plan__cost-fill' }));
    const costPanel = h(
      'div',
      { class: 'rb-plan__cost' },
      h('div', { class: 'rb-plan__side-head' }, 'COST VECTOR / 代价权重'),
      ...['距离', '净距', '转向'].map((label, index) =>
        h(
          'div',
          { class: 'rb-plan__cost-row' },
          h('span', { class: 'rb-plan__cost-label' }, label),
          h('span', { class: 'rb-plan__cost-track' }, costFills[index]),
        ),
      ),
    );

    const readout = {
      length: h('strong', null, '—'),
      time: h('strong', null, '—'),
      clearance: h('strong', null, '—'),
      turns: h('strong', null, '—'),
    };
    const metrics = h(
      'div',
      { class: 'rb-plan__metrics' },
      h(
        'div',
        { class: 'rb-plan__metric' },
        h('span', null, '路径长度'),
        readout.length,
        h('em', null, 'm'),
      ),
      h(
        'div',
        { class: 'rb-plan__metric' },
        h('span', null, '预计耗时'),
        readout.time,
        h('em', null, 's'),
      ),
      h(
        'div',
        { class: 'rb-plan__metric' },
        h('span', null, '最小净距'),
        readout.clearance,
        h('em', null, 'm'),
      ),
      h(
        'div',
        { class: 'rb-plan__metric' },
        h('span', null, '转向次数'),
        readout.turns,
        h('em', null, '×'),
      ),
    );

    const routeButtons = ROUTES.map((route) => {
      const button = h(
        'button',
        {
          class: 'rb-plan__route',
          type: 'button',
          dataset: { mode: route.mode },
          'aria-pressed': String(route.mode === selected),
          style: { '--route': route.color },
          onclick: () => select(route.mode, true),
        },
        h('span', { class: 'rb-plan__route-dot', 'aria-hidden': 'true' }),
        h(
          'span',
          { class: 'rb-plan__route-copy' },
          h('span', { class: 'rb-plan__route-label' }, route.label),
          h('span', { class: 'rb-plan__route-latin' }, route.latin),
        ),
        h('span', { class: 'rb-plan__route-arrow', 'aria-hidden': 'true' }, '→'),
      );
      button.style.setProperty('--route', route.color);
      return button;
    });
    const routePanel = h(
      'div',
      { class: 'rb-plan__routes' },
      h('div', { class: 'rb-plan__side-head' }, '代价函数 / COST FUNCTION'),
      ...routeButtons,
      h('p', { class: 'rb-plan__route-body' }, ROUTES[0].body),
    );

    const playButton = h(
      'button',
      { class: 'rb-plan__btn', type: 'button', 'aria-pressed': 'true' },
      '暂停',
    );
    const resetButton = h(
      'button',
      { class: 'rb-plan__btn', type: 'button' },
      '重置',
    );
    const slider = h('input', {
      class: 'rb-plan__range',
      type: 'range',
      min: '0',
      max: '100',
      value: '0',
      'aria-label': '路径绘制进度',
    }) as HTMLInputElement;
    const controls = h(
      'div',
      { class: 'rb-plan__controls' },
      h('div', { class: 'rb-plan__control-row' }, playButton, resetButton, percentOut),
      h(
        'label',
        { class: 'rb-plan__scrub' },
        h('span', null, 'SCAN PROGRESS'),
        slider,
      ),
    );

    const side = h(
      'aside',
      { class: 'rb-plan__side' },
      routePanel,
      costPanel,
      metrics,
      h(
        'p',
        { class: 'rb-plan__verdict', 'data-step': '2', 'data-step-anim': 'up' },
        '建议：优先安全走廊。多走一点距离，换回可恢复的净距。',
      ),
      controls,
      note('拖动滑杆可手动推进路径；速度与净距为仿真值。'),
    );

    const slideEl = h(
      'div',
      { class: 'rb-slide rb-plan-slide' },
      h(
        'header',
        { class: 'rb-head' },
        h(
          'div',
          { class: 'rb-head__left' },
          h('div', { class: 'rb-kicker' }, '07 / PATH PLANNING'),
          h('h1', { class: 'rb-title' }, '把可通行变成可执行'),
          h(
            'p',
            { class: 'rb-lede' },
            '地图只回答哪里能走；规划要回答走哪条、为什么、代价是什么。',
          ),
        ),
        h(
          'div',
          { class: 'rb-head__meta' },
          h('span', { class: 'rb-index' }, '07'),
          h('span', { class: 'rb-mono' }, 'A* / 3 COST MODELS'),
          tag('SIMULATED', 'amber'),
        ),
      ),
      h(
        'div',
        { class: 'rb-plan__body' },
        h(
          'section',
          { class: 'rb-plan__panel' },
          host,
          h(
            'div',
            { class: 'rb-plan__legend' },
            h('span', null, h('i', { class: 'is-start' }), '起点'),
            h('span', null, h('i', { class: 'is-goal' }), '目标'),
            h('span', null, h('i', { class: 'is-obstacle' }), '障碍'),
            h('span', null, h('i', { class: 'is-route' }), '当前路线'),
          ),
        ),
        side,
      ),
      h(
        'div',
        { class: 'rb-slide__foot' },
        h('span', { class: 'rb-mono' }, 'GRID A* / CLEARANCE / TURN PENALTY'),
        note('路径为栅格仿真结果；未接入实车运动学约束与动态障碍。'),
        h('span', { class: 'rb-mono' }, '07 / 12'),
      ),
    );
    root.append(slideEl);

    const surface = createSurface(host, {
      tier: ctx.quality,
      className: 'motion-surface rb-plan__canvas',
      onResize: () => {
        if (ready) draw();
      },
    });
    const paint = surface.ctx;

    let layoutCache = { cell: 1, ox: 0, oy: 0 };

    function layout(): { cell: number; ox: number; oy: number } {
      const pad = 16;
      const cell = Math.max(
        2,
        Math.min((surface.width - pad * 2) / GW, (surface.height - pad * 2) / GH),
      );
      const ox = (surface.width - cell * GW) / 2;
      const oy = (surface.height - cell * GH) / 2;
      layoutCache = { cell, ox, oy };
      return layoutCache;
    }

    function cellCenter(x: number, y: number): { x: number; y: number } {
      const { cell, ox, oy } = layoutCache;
      return { x: ox + x * cell, y: oy + y * cell };
    }

    function pathPixels(route: Route): Array<{ x: number; y: number }> {
      return route.points.map((point) => cellCenter(point.x, point.y));
    }

    function cumulative(points: Array<{ x: number; y: number }>): number[] {
      const out = [0];
      for (let i = 1; i < points.length; i += 1) {
        out.push(out[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
      }
      return out;
    }

    function drawGrid(): void {
      const { cell, ox, oy } = layoutCache;
      paint.lineWidth = 1;
      for (let x = 0; x <= GW; x += 1) {
        paint.strokeStyle = x % 5 === 0 ? 'rgba(95,212,232,.16)' : 'rgba(95,212,232,.06)';
        paint.beginPath();
        paint.moveTo(ox + x * cell, oy);
        paint.lineTo(ox + x * cell, oy + GH * cell);
        paint.stroke();
      }
      for (let y = 0; y <= GH; y += 1) {
        paint.strokeStyle = y % 5 === 0 ? 'rgba(95,212,232,.16)' : 'rgba(95,212,232,.06)';
        paint.beginPath();
        paint.moveTo(ox, oy + y * cell);
        paint.lineTo(ox + GW * cell, oy + y * cell);
        paint.stroke();
      }
      for (const rect of OBSTACLES) {
        const x = ox + rect.x * cell;
        const y = oy + rect.y * cell;
        paint.fillStyle = 'rgba(255,100,89,.10)';
        paint.fillRect(x, y, rect.w * cell, rect.h * cell);
        paint.strokeStyle = 'rgba(255,100,89,.42)';
        paint.strokeRect(x + 0.5, y + 0.5, rect.w * cell - 1, rect.h * cell - 1);
        paint.save();
        paint.beginPath();
        paint.rect(x, y, rect.w * cell, rect.h * cell);
        paint.clip();
        paint.strokeStyle = 'rgba(255,100,89,.13)';
        paint.lineWidth = 1;
        for (let offset = -rect.h * cell; offset < rect.w * cell; offset += 7) {
          paint.beginPath();
          paint.moveTo(x + offset, y);
          paint.lineTo(x + offset + rect.h * cell, y + rect.h * cell);
          paint.stroke();
        }
        paint.restore();
      }
    }

    function drawMarker(point: { x: number; y: number }, color: string, label: string): void {
      paint.strokeStyle = color;
      paint.lineWidth = 1.2;
      paint.beginPath();
      paint.arc(point.x, point.y, 7, 0, Math.PI * 2);
      paint.stroke();
      paint.beginPath();
      paint.moveTo(point.x - 11, point.y);
      paint.lineTo(point.x + 11, point.y);
      paint.moveTo(point.x, point.y - 11);
      paint.lineTo(point.x, point.y + 11);
      paint.stroke();
      paint.fillStyle = color;
      paint.font = '9px "IBM Plex Mono", monospace';
      paint.textAlign = 'center';
      paint.fillText(label, point.x, point.y - 16);
    }

    function drawRoute(
      route: Route,
      color: string,
      reveal: number,
      alpha: number,
      ghost: boolean,
    ): void {
      const points = pathPixels(route);
      if (points.length < 2) return;
      const lengths = cumulative(points);
      const total = lengths[lengths.length - 1];
      const limit = total * Math.max(0, Math.min(1, reveal));

      paint.save();
      paint.globalAlpha = alpha;
      paint.lineCap = 'round';
      paint.lineJoin = 'round';

      const trace = (): void => {
        paint.beginPath();
        paint.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i += 1) {
          if (lengths[i] <= limit) {
            paint.lineTo(points[i].x, points[i].y);
          } else {
            const span = lengths[i] - lengths[i - 1];
            const t = span === 0 ? 0 : (limit - lengths[i - 1]) / span;
            paint.lineTo(
              points[i - 1].x + (points[i].x - points[i - 1].x) * t,
              points[i - 1].y + (points[i].y - points[i - 1].y) * t,
            );
            break;
          }
        }
      };

      if (!ghost) {
        paint.strokeStyle = color;
        paint.globalAlpha = alpha * 0.16;
        paint.lineWidth = 12;
        trace();
        paint.stroke();
        paint.globalAlpha = alpha * 0.3;
        paint.lineWidth = 5;
        trace();
        paint.stroke();
      }

      paint.globalAlpha = alpha;
      paint.strokeStyle = color;
      paint.lineWidth = ghost ? 1 : 1.8;
      paint.setLineDash(ghost ? [5, 6] : []);
      trace();
      paint.stroke();
      paint.setLineDash([]);

      if (!ghost) {
        const count = 3;
        for (let i = 0; i < count; i += 1) {
          const at = ((time * 0.22 + i / count) % 1) * limit;
          const point = pointAt(points, lengths, at);
          if (!point) continue;
          paint.fillStyle = color;
          paint.globalAlpha = alpha * 0.9;
          paint.beginPath();
          paint.arc(point.x, point.y, 2.1, 0, Math.PI * 2);
          paint.fill();
        }
      }

      for (const cell of route.cells.slice(1, -1)) {
        const point = cellCenter(cell.x + 0.5, cell.y + 0.5);
        paint.strokeStyle = color;
        paint.globalAlpha = alpha * 0.7;
        paint.lineWidth = 1;
        paint.beginPath();
        paint.moveTo(point.x - 3, point.y);
        paint.lineTo(point.x + 3, point.y);
        paint.moveTo(point.x, point.y - 3);
        paint.lineTo(point.x, point.y + 3);
        paint.stroke();
      }
      paint.restore();
    }

    function pointAt(
      points: Array<{ x: number; y: number }>,
      lengths: number[],
      distance: number,
    ): { x: number; y: number; angle: number } | null {
      const total = lengths[lengths.length - 1];
      if (distance < 0 || distance > total) return null;
      let i = 1;
      while (i < lengths.length && lengths[i] < distance) i += 1;
      const span = lengths[i] - lengths[i - 1] || 1;
      const t = (distance - lengths[i - 1]) / span;
      const a = points[i - 1];
      const b = points[i] ?? a;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }

    function drawRobot(route: Route, reveal: number): void {
      const points = pathPixels(route);
      if (points.length < 2) return;
      const lengths = cumulative(points);
      const total = lengths[lengths.length - 1];
      const at = reveal < 1 ? total * reveal : (time * 0.16 % 1) * total;
      const point = pointAt(points, lengths, at);
      if (!point) return;
      paint.save();
      paint.translate(point.x, point.y);
      paint.rotate(point.angle);
      paint.fillStyle = route.spec.color;
      paint.shadowColor = route.spec.color;
      paint.shadowBlur = 10;
      paint.beginPath();
      paint.moveTo(8, 0);
      paint.lineTo(-5, 5);
      paint.lineTo(-3, 0);
      paint.lineTo(-5, -5);
      paint.closePath();
      paint.fill();
      paint.restore();
      paint.fillStyle = 'rgba(232,242,245,.72)';
      paint.font = '8px "IBM Plex Mono", monospace';
      paint.textAlign = 'left';
      paint.fillText('ORCA-1', point.x + 10, point.y - 8);
    }

    function draw(): void {
      if (!surface.width) return;
      layout();
      paint.clearRect(0, 0, surface.width, surface.height);
      drawGrid();

      const current = routes.get(selected);
      if (!current) return;

      if (prevMode && prevFade > 0.01) {
        const previous = routes.get(prevMode);
        if (previous) drawRoute(previous, previous.spec.color, 1, prevFade * 0.5, true);
      }

      for (const route of routes.values()) {
        if (route.spec.mode === selected) continue;
        drawRoute(route, route.spec.color, 1, 0.14, true);
      }

      drawRoute(current, current.spec.color, progress, 1, false);
      drawMarker(cellCenter(START.x + 0.5, START.y + 0.5), '#7ee0b8', 'START');
      drawMarker(cellCenter(GOAL.x + 0.5, GOAL.y + 0.5), '#ffb454', 'GOAL');
      drawRobot(current, progress);

      paint.fillStyle = 'rgba(232,242,245,.5)';
      paint.font = '9px "IBM Plex Mono", monospace';
      paint.textAlign = 'right';
      paint.fillText(`${Math.round(progress * 100)}% DRAWN`, surface.width - 16, 20);
    }

    function updateMetrics(): void {
      const route = routes.get(selected);
      if (!route) return;
      readout.length.textContent = route.meters.toFixed(1);
      readout.time.textContent = (route.meters / 0.8).toFixed(0);
      readout.clearance.textContent = (route.minClearance * CELL_M).toFixed(1);
      readout.turns.textContent = String(route.turns);
    }

    function select(mode: RouteMode, user: boolean): void {
      if (!routes.has(mode)) return;
      if (mode === selected && user) {
        progress = 0;
        time = 0;
      }
      if (mode !== selected) {
        prevMode = selected;
        prevFade = 1;
      } else {
        prevFade = 0;
      }
      selected = mode;
      progress = reducedMotion ? 1 : 0;
      time = 0;
      const spec = routes.get(mode)?.spec;
      if (spec) {
        routeLabel.textContent = spec.latin;
        const body = routePanel.querySelector<HTMLElement>('.rb-plan__route-body');
        if (body) body.textContent = spec.body;
      }
      for (const button of routeButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
      }
      const cost = COST[mode];
      costFills.forEach((fill, index) => {
        fill.style.width = `${Math.round(cost[index] * 100)}%`;
      });
      updateMetrics();
      draw();
    }

    function updatePercent(): void {
      percentOut.textContent = `${Math.round(progress * 100)}%`;
      slider.value = String(Math.round(progress * 100));
    }

    playButton.addEventListener('click', () => {
      playing = !playing;
      playButton.textContent = playing ? '暂停' : '播放';
      playButton.setAttribute('aria-pressed', String(playing));
    });
    resetButton.addEventListener('click', () => {
      progress = 0;
      time = 0;
      prevFade = 0;
      playing = !reducedMotion;
      playButton.textContent = playing ? '暂停' : '播放';
      updatePercent();
      draw();
    });
    slider.addEventListener('input', () => {
      progress = Number(slider.value) / 100;
      playing = false;
      playButton.textContent = '播放';
      playButton.setAttribute('aria-pressed', 'false');
      updatePercent();
      draw();
    });

    ready = true;
    select('shortest', false);
    updatePercent();

    let ticker = null as null | { dispose(): void };
    if (!reducedMotion) {
      ticker = ctx.motion.add(
        'planning:path',
        (state) => {
          time = state.elapsed;
          if (playing && progress < 1) {
            progress = Math.min(1, progress + state.dt * 0.3);
            updatePercent();
          }
          if (prevFade > 0) prevFade = Math.max(0, prevFade - state.dt * 1.4);
          draw();
        },
        { layer: 'primary' },
      );
    } else {
      draw();
    }

    ctx.signal.addEventListener(
      'abort',
      () => {
        ticker?.dispose();
        ticker = null;
        surface.dispose();
      },
      { once: true },
    );

    return {
      step: (step) => {
        if (step >= 2) {
          playing = !reducedMotion;
          playButton.textContent = playing ? '暂停' : '播放';
        }
        if (step === 0) {
          progress = 0;
          updatePercent();
          draw();
        }
        draw();
      },
      resize: () => {
        surface.resize();
        draw();
      },
      dispose: () => {
        ticker?.dispose();
        ticker = null;
        surface.dispose();
      },
    };
  },
};
