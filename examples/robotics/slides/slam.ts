import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { note, tag } from '../ui';

const W = 760;
const H = 460;
const CELL = 11;
const OX = 50;
const OY = 10;
const CX = 60;
const CY = 40;

const PATH: Array<[number, number]> = [
  [8, 32],
  [8, 8],
  [30, 8],
  [30, 20],
  [44, 20],
  [44, 7],
  [54, 7],
  [54, 32],
  [36, 32],
  [36, 25],
  [14, 25],
  [14, 34],
  [8, 32],
];

function index(x: number, y: number): number {
  return y * CX + x;
}

export const slam: SlideMeta = {
  id: 'slam',
  chapter: '感知',
  title: '先知道自己在哪，再决定往哪走',
  kind: 'SLAM 建图',
  transition: 'push-up',
  notes:
    '本页约 130 秒。先让观众看地图如何从“未知”变成“已知”，再解释回环与漂移。\n\n播放/暂停不是装饰：它把 SLAM 的时间过程展开。强调这是二维占用栅格示意，不是实际建图精度。\n\n如果时间紧，只讲三件事：射线清空、障碍标记、回环把误差拉回来。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;

    const canvas = h('canvas', {
      class: 'rb-slam__canvas',
      'aria-label': '二维占用栅格建图动画：机器人沿路径移动并扫描环境',
    }) as HTMLCanvasElement;

    const coverageOut = h('strong', null, '0%');
    const distanceOut = h('strong', null, '0.0 m');
    const cellsOut = h('strong', null, '0');
    const playButton = h(
      'button',
      { class: 'rb-btn rb-btn--amber', type: 'button' },
      '播放',
    );
    const resetButton = h(
      'button',
      { class: 'rb-btn', type: 'button' },
      '重置',
    );

    const paint = canvas.getContext('2d');
    const map = new Int8Array(CX * CY).fill(-1);
    let dpr = 1;
    let distance = 0;
    let playing = false;
    let raf = 0;
    let last = 0;
    let raysDrawn: Array<[number, number, number, number]> = [];

    const total = PATH.slice(1).reduce((sum, point, index) => {
      const prev = PATH[index];
      return sum + Math.hypot(point[0] - prev[0], point[1] - prev[1]);
    }, 0);

    function markRect(x: number, y: number, w: number, h: number): void {
      for (let yy = y; yy < y + h; yy += 1) {
        for (let xx = x; xx < x + w; xx += 1) {
          if (xx >= 0 && xx < CX && yy >= 0 && yy < CY) map[index(xx, yy)] = 1;
        }
      }
    }

    function resetMap(): void {
      map.fill(-1);
      for (let x = 4; x <= 55; x += 1) {
        map[index(x, 4)] = 1;
        map[index(x, 35)] = 1;
      }
      for (let y = 4; y <= 35; y += 1) {
        map[index(4, y)] = 1;
        map[index(55, y)] = 1;
      }
      markRect(20, 12, 4, 4);
      markRect(36, 12, 4, 4);
      markRect(18, 27, 5, 3);
      markRect(44, 26, 4, 5);
    }

    resetMap();

    function poseAt(value: number): { x: number; y: number; heading: number } {
      let travelled = 0;
      for (let i = 0; i < PATH.length - 1; i += 1) {
        const [x1, y1] = PATH[i];
        const [x2, y2] = PATH[i + 1];
        const segment = Math.hypot(x2 - x1, y2 - y1);
        if (travelled + segment >= value) {
          const t = segment === 0 ? 0 : (value - travelled) / segment;
          return {
            x: x1 + (x2 - x1) * t,
            y: y1 + (y2 - y1) * t,
            heading: Math.atan2(y2 - y1, x2 - x1),
          };
        }
        travelled += segment;
      }
      const [x, y] = PATH[PATH.length - 1];
      return { x, y, heading: 0 };
    }

    function castRays(): void {
      const pose = poseAt(distance);
      raysDrawn = [];
      for (let ray = 0; ray < 72; ray += 1) {
        const angle = (ray / 72) * Math.PI * 2;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        let hitX = pose.x;
        let hitY = pose.y;
        for (let r = 0.4; r < 19; r += 0.45) {
          const x = pose.x + dx * r;
          const y = pose.y + dy * r;
          const cx = Math.floor(x);
          const cy = Math.floor(y);
          if (cx < 0 || cx >= CX || cy < 0 || cy >= CY) break;
          hitX = x;
          hitY = y;
          const cell = index(cx, cy);
          if (map[cell] === 1) break;
          map[cell] = 0;
        }
        if (ray % 3 === 0) raysDrawn.push([pose.x, pose.y, hitX, hitY]);
      }
    }

    function coverage(): number {
      let known = 0;
      let totalFree = 0;
      for (let y = 4; y <= 35; y += 1) {
        for (let x = 4; x <= 55; x += 1) {
          totalFree += 1;
          if (map[index(x, y)] !== -1) known += 1;
        }
      }
      return totalFree === 0 ? 0 : known / totalFree;
    }

    function resize(): void {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, ctx.quality === 'low' ? 1 : 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      paint?.setTransform(dpr, 0, 0, dpr, 0, 0);
      void rect;
      draw();
    }

    function draw(): void {
      if (!paint) return;
      paint.clearRect(0, 0, W, H);
      const bg = paint.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#06131a');
      bg.addColorStop(1, '#081b21');
      paint.fillStyle = bg;
      paint.fillRect(0, 0, W, H);

      for (let y = 0; y < CY; y += 1) {
        for (let x = 0; x < CX; x += 1) {
          const cell = map[index(x, y)];
          if (cell === -1) continue;
          paint.fillStyle =
            cell === 1 ? 'rgba(255,180,84,.82)' : 'rgba(95,212,232,.16)';
          paint.fillRect(OX + x * CELL, OY + y * CELL, CELL - 1, CELL - 1);
        }
      }

      paint.strokeStyle = 'rgba(95,212,232,.07)';
      paint.lineWidth = 1;
      for (let x = 0; x <= CX; x += 5) {
        paint.beginPath();
        paint.moveTo(OX + x * CELL, OY);
        paint.lineTo(OX + x * CELL, OY + CY * CELL);
        paint.stroke();
      }
      for (let y = 0; y <= CY; y += 5) {
        paint.beginPath();
        paint.moveTo(OX, OY + y * CELL);
        paint.lineTo(OX + CX * CELL, OY + y * CELL);
        paint.stroke();
      }

      paint.strokeStyle = 'rgba(95,212,232,.16)';
      paint.lineWidth = 1;
      paint.beginPath();
      PATH.forEach(([x, y], i) => {
        const px = OX + x * CELL + CELL / 2;
        const py = OY + y * CELL + CELL / 2;
        if (i === 0) paint.moveTo(px, py);
        else paint.lineTo(px, py);
      });
      paint.stroke();

      const travelled = poseAt(distance);
      paint.strokeStyle = 'rgba(95,212,232,.9)';
      paint.lineWidth = 1.8;
      paint.beginPath();
      let acc = 0;
      paint.moveTo(OX + PATH[0][0] * CELL + CELL / 2, OY + PATH[0][1] * CELL + CELL / 2);
      for (let i = 0; i < PATH.length - 1; i += 1) {
        const [x1, y1] = PATH[i];
        const [x2, y2] = PATH[i + 1];
        const segment = Math.hypot(x2 - x1, y2 - y1);
        if (acc + segment > distance) {
          const t = (distance - acc) / segment;
          paint.lineTo(
            OX + (x1 + (x2 - x1) * t) * CELL + CELL / 2,
            OY + (y1 + (y2 - y1) * t) * CELL + CELL / 2,
          );
          break;
        }
        paint.lineTo(OX + x2 * CELL + CELL / 2, OY + y2 * CELL + CELL / 2);
        acc += segment;
      }
      paint.stroke();

      paint.strokeStyle = 'rgba(95,212,232,.18)';
      paint.lineWidth = 0.7;
      for (const [x1, y1, x2, y2] of raysDrawn) {
        paint.beginPath();
        paint.moveTo(OX + x1 * CELL + CELL / 2, OY + y1 * CELL + CELL / 2);
        paint.lineTo(OX + x2 * CELL + CELL / 2, OY + y2 * CELL + CELL / 2);
        paint.stroke();
      }

      const px = OX + travelled.x * CELL + CELL / 2;
      const py = OY + travelled.y * CELL + CELL / 2;
      paint.save();
      paint.translate(px, py);
      paint.rotate(travelled.heading);
      paint.fillStyle = '#ffb454';
      paint.beginPath();
      paint.moveTo(8, 0);
      paint.lineTo(-4, 5);
      paint.lineTo(-4, -5);
      paint.closePath();
      paint.fill();
      paint.restore();

      paint.fillStyle = 'rgba(220,233,237,.55)';
      paint.font = '9px "IBM Plex Mono", monospace';
      paint.textAlign = 'left';
      paint.fillText('2D OCCUPANCY / 1 CELL = 0.5 m', 24, 28);
      paint.textAlign = 'right';
      paint.fillText(`TRAVEL ${(distance * 0.5).toFixed(1)} m`, W - 24, 28);
    }

    function updateStats(): void {
      coverageOut.textContent = `${Math.round(coverage() * 100)}%`;
      distanceOut.textContent = `${(distance * 0.5).toFixed(1)} m`;
      let known = 0;
      for (let i = 0; i < map.length; i += 1) if (map[i] !== -1) known += 1;
      cellsOut.textContent = String(known);
    }

    function step(): void {
      if (distance >= total) {
        playing = false;
        playButton.textContent = '重播';
        updateStats();
        draw();
        return;
      }
      distance = Math.min(total, distance + 0.16);
      castRays();
      updateStats();
      draw();
      if (playing) raf = requestAnimationFrame(loop);
    }

    function loop(now: number): void {
      if (!playing) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      distance = Math.min(total, distance + dt * 7.5);
      castRays();
      if (Math.round(now / 120) % 2 === 0) updateStats();
      draw();
      if (distance >= total) {
        playing = false;
        playButton.textContent = '重播';
        updateStats();
        return;
      }
      raf = requestAnimationFrame(loop);
    }

    function start(): void {
      if (playing) return;
      if (distance >= total) reset();
      playing = true;
      playButton.textContent = '暂停';
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function pause(): void {
      playing = false;
      cancelAnimationFrame(raf);
      playButton.textContent = '播放';
    }

    function reset(): void {
      pause();
      resetMap();
      distance = 0;
      castRays();
      updateStats();
      draw();
      playButton.textContent = '播放';
    }

    playButton.addEventListener('click', () => {
      if (playing) pause();
      else start();
    });
    resetButton.addEventListener('click', reset);

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-slam-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '06 / SLAM & MAPPING'),
            h('h1', { class: 'rb-title' }, '先知道自己在哪，再决定往哪走'),
            h(
              'p',
              { class: 'rb-lede' },
              '射线清空未知、命中标记障碍、回环把漂移拉回来——地图是过程，不是一张静态图。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '06'),
            h('span', { class: 'rb-mono' }, '2D OCCUPANCY / SIMULATED'),
            tag('INTERACTIVE', 'green'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slam' },
          h(
            'section',
            { class: 'rb-slam__view' },
            canvas,
            h('span', { class: 'rb-stage-label' }, 'SLAM / LIVE MAP'),
            h(
              'div',
              { class: 'rb-slam__legend' },
              h('span', null, h('i', { class: 'rb-legend-swatch rb-legend-swatch--free' }), 'FREE'),
              h('span', null, h('i', { class: 'rb-legend-swatch rb-legend-swatch--wall' }), 'WALL'),
              h('span', null, h('i', { class: 'rb-legend-swatch rb-legend-swatch--unknown' }), 'UNKNOWN'),
            ),
          ),
          h(
            'aside',
            { class: 'rb-slam__side' },
            h(
              'div',
              { class: 'rb-slam__metrics' },
              h('div', { class: 'rb-slam__metric' }, h('span', { class: 'rb-kicker' }, 'COVERAGE'), coverageOut),
              h('div', { class: 'rb-slam__metric' }, h('span', { class: 'rb-kicker' }, 'TRAVEL'), distanceOut),
              h('div', { class: 'rb-slam__metric' }, h('span', { class: 'rb-kicker' }, 'KNOWN CELLS'), cellsOut),
            ),
            h('div', { class: 'rb-slam__controls' }, playButton, resetButton),
            h(
              'ol',
              { class: 'rb-slam__steps' },
              h('li', null, h('strong', null, '01 / 射线清空'), h('span', null, '把光束穿过的栅格标记为可通行。')),
              h('li', null, h('strong', null, '02 / 命中标记'), h('span', null, '回波命中处标记为障碍，形成边界。')),
              h('li', null, h('strong', null, '03 / 回环优化'), h('span', null, '重访旧区域时闭合位姿图，压低累计漂移。')),
            ),
            h(
              'div',
              { class: 'rb-slam__coverage' },
              h('span', null, 'KNOWN / 2,400 CELLS'),
              h('strong', null, '56%'),
              h('i', { 'aria-hidden': 'true' }),
            ),
            h(
              'div',
              { class: 'rb-slam__readout' },
              h('span', { class: 'rb-kicker' }, 'LOOP CLOSURE ERROR'),
              h('strong', null, '±0.11 m'),
              h('span', { class: 'rb-mono' }, '仿真值 · 非现场精度'),
            ),
            note('占用栅格、路径与误差为程序化仿真；真实建图精度需现场标定。'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, 'SLAM / 2D GRID'),
          h('span', null, '射线清空 · 障碍标记 · 回环优化'),
          h('span', { class: 'rb-mono' }, '07 / 11'),
        ),
      ),
    );

    resize();
    updateStats();
    castRays();
    draw();

    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);
    ctx.signal.addEventListener('abort', () => observer.disconnect(), { once: true });

    return {
      enter: () => {
        if (reducedMotion) {
          distance = total * 0.62;
          castRays();
          updateStats();
          draw();
          playButton.textContent = '播放';
        } else {
          start();
        }
      },
      leave: () => pause(),
      dispose: () => {
        pause();
        observer.disconnect();
      },
    };
  },
};
