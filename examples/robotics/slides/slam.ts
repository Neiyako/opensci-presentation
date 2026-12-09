import { dprCap, h, kineticText, scaleCount } from '../../../engine/src';
import type { MotionState, MotionTicker, SlideMeta } from '../../../engine/src';
import { note, tag } from '../ui';

const W = 760;
const H = 460;
const CELL = 11;
const OX = 50;
const OY = 10;
const CX = 60;
const CY = 40;

const TAU = Math.PI * 2;
const RAYS = 72;
const RAY_STEP = 0.45;
const RAY_MAX = 19;
const BEAM_SPEED = 1.7;
const TRAVEL_SPEED = 7.5;
const PULSE_LIFE = 0.85;
const HIT_LIFE = 1.35;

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

interface HitPoint {
  x: number;
  y: number;
  life: number;
  max: number;
}

interface Pose {
  x: number;
  y: number;
  heading: number;
}

function index(x: number, y: number): number {
  return y * CX + x;
}

export const slam: SlideMeta = {
  id: 'slam',
  chapter: '感知',
  title: '先知道自己在哪，再决定往哪走',
  kind: 'SLAM 建图',
  transition: 'depth',
  notes:
    '本页约 130 秒。先让观众看地图如何从“未知”变成“已知”，再解释回环与漂移。\n\n播放/暂停不是装饰：它把 SLAM 的时间过程展开。强调这是二维占用栅格示意，不是实际建图精度。\n\n如果时间紧，只讲三件事：射线清空、障碍标记、回环把误差拉回来。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    const glow = ctx.quality === 'high';

    const canvas = h('canvas', {
      class: 'rb-slam__canvas',
      'aria-label': '二维占用栅格建图动画：机器人沿路径移动并扫描环境',
    }) as HTMLCanvasElement;

    const coverageOut = h('strong', null, '0%');
    const distanceOut = h('strong', null, '0.0 m');
    const cellsOut = h('strong', null, '0');
    const playButton = h(
      'button',
      { class: 'rb-btn rb-btn--amber', type: 'button', 'aria-pressed': 'false' },
      '播放',
    );
    const resetButton = h(
      'button',
      { class: 'rb-btn', type: 'button' },
      '重置',
    );
    const beamOut = h('span', { class: 'rb-slam__hud-mono' }, '052°');
    const scrubOut = h('em', { class: 'rb-slam__scrub-value' }, '0%');
    const scrub = h('input', {
      class: 'rb-slam__range',
      type: 'range',
      min: '0',
      max: '100',
      step: '1',
      value: '0',
      'aria-label': '扫描进度',
    }) as HTMLInputElement;

    const paint = canvas.getContext('2d');
    const map = new Int8Array(CX * CY).fill(-1);
    const particles: HitPoint[] = [];
    const pulses = new Map<number, number>();
    const particleLimit = scaleCount(260, ctx.quality, 60, 260);

    let dpr = 1;
    let distance = 0;
    let mapDistance = 0;
    let playing = false;
    let scanPhase = 0.9;
    let raysDrawn: Array<[number, number, number, number]> = [];
    let lastWallHits = new Set<number>();
    let statsClock = 0;
    let beamLabel = '';
    let scrubbing = false;
    let resumeAfterScrub = false;
    let disposed = false;
    let ticker: MotionTicker | null = null;
    let observer: ResizeObserver | null = null;
    let titleMotion: ReturnType<typeof kineticText> | null = null;

    const total = PATH.slice(1).reduce((sum, point, i) => {
      const prev = PATH[i];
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
      lastWallHits.clear();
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

    function poseAt(value: number): Pose {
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

    function pulse(cell: number): void {
      if (pulses.size > 520) {
        const oldest = pulses.keys().next().value;
        if (oldest !== undefined) pulses.delete(oldest);
      }
      pulses.set(cell, 1);
    }

    function spawnHit(x: number, y: number): void {
      particles.push({ x, y, life: HIT_LIFE, max: HIT_LIFE });
      if (particles.length > particleLimit) {
        particles.splice(0, particles.length - particleLimit);
      }
    }

    /** Cast the 72 occupancy rays; particles and pulses come from these real hits. */
    function castRays(spawn: boolean): void {
      const pose = poseAt(distance);
      const wallHits = new Set<number>();
      raysDrawn = [];
      for (let ray = 0; ray < RAYS; ray += 1) {
        const angle = (ray / RAYS) * TAU;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        let hitX = pose.x;
        let hitY = pose.y;
        let wall = false;
        for (let r = 0.4; r < RAY_MAX; r += RAY_STEP) {
          const x = pose.x + dx * r;
          const y = pose.y + dy * r;
          const cx = Math.floor(x);
          const cy = Math.floor(y);
          if (cx < 0 || cx >= CX || cy < 0 || cy >= CY) break;
          hitX = x;
          hitY = y;
          const cell = index(cx, cy);
          if (map[cell] === 1) {
            wall = true;
            wallHits.add(cell);
            if (!lastWallHits.has(cell)) pulse(cell);
            break;
          }
          if (map[cell] === -1) {
            map[cell] = 0;
            pulse(cell);
          }
        }
        if (ray % 3 === 0) raysDrawn.push([pose.x, pose.y, hitX, hitY]);
        if (spawn && wall && ray % 12 === 0) spawnHit(hitX, hitY);
      }
      lastWallHits = wallHits;
    }

    /** Walk the path from the current map state to an arbitrary distance. */
    function rebuildTo(target: number): void {
      if (target < mapDistance) {
        resetMap();
        pulses.clear();
        particles.length = 0;
        mapDistance = 0;
      }
      const stride = ctx.quality === 'lite' ? 1 : 0.5;
      while (mapDistance < target - 1e-6) {
        distance = Math.min(target, mapDistance + stride);
        castRays(false);
        mapDistance = distance;
      }
      distance = target;
      pulses.clear();
      castRays(true);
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
      dpr = dprCap(ctx.quality);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      paint?.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }

    function beamEnd(px: number, py: number, angle: number): { x: number; y: number; wall: boolean } {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let x = px;
      let y = py;
      for (let r = 0.3; r < RAY_MAX; r += 0.26) {
        x = px + dx * r;
        y = py + dy * r;
        const cx = Math.floor(x);
        const cy = Math.floor(y);
        if (cx < 0 || cx >= CX || cy < 0 || cy >= CY) return { x, y, wall: true };
        if (map[index(cx, cy)] === 1) return { x, y, wall: true };
      }
      return { x, y, wall: false };
    }

    function drawScanBeam(pose: Pose): void {
      if (!paint) return;
      const rx = OX + pose.x * CELL + CELL / 2;
      const ry = OY + pose.y * CELL + CELL / 2;

      for (let back = 4; back >= 1; back -= 1) {
        const angle = scanPhase - back * 0.085;
        const end = beamEnd(pose.x, pose.y, angle);
        paint.strokeStyle = `rgba(95, 212, 232, ${(0.16 / back).toFixed(3)})`;
        paint.lineWidth = 1;
        paint.beginPath();
        paint.moveTo(rx, ry);
        paint.lineTo(OX + end.x * CELL + CELL / 2, OY + end.y * CELL + CELL / 2);
        paint.stroke();
      }

      const end = beamEnd(pose.x, pose.y, scanPhase);
      const ex = OX + end.x * CELL + CELL / 2;
      const ey = OY + end.y * CELL + CELL / 2;
      const beam = paint.createLinearGradient(rx, ry, ex, ey);
      beam.addColorStop(0, 'rgba(206, 250, 255, 0.9)');
      beam.addColorStop(0.45, 'rgba(95, 212, 232, 0.42)');
      beam.addColorStop(1, 'rgba(95, 212, 232, 0)');
      paint.save();
      if (glow) {
        paint.shadowColor = 'rgba(95, 212, 232, 0.8)';
        paint.shadowBlur = 10;
      }
      paint.strokeStyle = beam;
      paint.lineWidth = 2.2;
      paint.beginPath();
      paint.moveTo(rx, ry);
      paint.lineTo(ex, ey);
      paint.stroke();
      paint.restore();

      for (let i = -2; i <= 2; i += 1) {
        const angle = scanPhase + i * 0.055;
        const hit = beamEnd(pose.x, pose.y, angle);
        if (!hit.wall) continue;
        const hx = OX + hit.x * CELL + CELL / 2;
        const hy = OY + hit.y * CELL + CELL / 2;
        const nx = Math.cos(angle + Math.PI / 2) * 3.4;
        const ny = Math.sin(angle + Math.PI / 2) * 3.4;
        paint.strokeStyle = `rgba(255, 210, 140, ${(0.8 - Math.abs(i) * 0.16).toFixed(3)})`;
        paint.lineWidth = 1.6;
        paint.beginPath();
        paint.moveTo(hx - nx, hy - ny);
        paint.lineTo(hx + nx, hy + ny);
        paint.stroke();
        paint.fillStyle = 'rgba(255, 226, 176, 0.9)';
        paint.beginPath();
        paint.arc(hx, hy, 1.5, 0, TAU);
        paint.fill();
      }
    }

    function drawComet(pose: Pose): void {
      if (!paint) return;
      for (let i = 7; i >= 1; i -= 1) {
        const at = distance - i * 1.1;
        if (at < 0) continue;
        const ghost = poseAt(at);
        const alpha = 0.26 * (1 - i / 9);
        paint.fillStyle = `rgba(255, 180, 84, ${alpha.toFixed(3)})`;
        paint.beginPath();
        paint.arc(
          OX + ghost.x * CELL + CELL / 2,
          OY + ghost.y * CELL + CELL / 2,
          Math.max(0.8, 2.6 - i * 0.22),
          0,
          TAU,
        );
        paint.fill();
      }
      const px = OX + pose.x * CELL + CELL / 2;
      const py = OY + pose.y * CELL + CELL / 2;
      paint.save();
      if (glow) {
        paint.shadowColor = '#ffb454';
        paint.shadowBlur = 16;
      }
      paint.fillStyle = 'rgba(255, 180, 84, 0.16)';
      paint.beginPath();
      paint.arc(px, py, 12, 0, TAU);
      paint.fill();
      paint.fillStyle = 'rgba(255, 226, 176, 0.95)';
      paint.beginPath();
      paint.arc(px, py, 3, 0, TAU);
      paint.fill();
      paint.restore();
    }

    function syncBeamHud(): void {
      const deg = ((Math.round((scanPhase * 180) / Math.PI) % 360) + 360) % 360;
      const label = `${String(deg).padStart(3, '0')}°`;
      if (label !== beamLabel) {
        beamLabel = label;
        beamOut.textContent = label;
      }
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

      for (const [cell, life] of pulses) {
        const x = cell % CX;
        const y = Math.floor(cell / CX);
        paint.fillStyle = `rgba(158, 244, 255, ${(life * 0.32).toFixed(3)})`;
        paint.fillRect(OX + x * CELL, OY + y * CELL, CELL - 1, CELL - 1);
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

      const pose = poseAt(distance);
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

      for (const point of particles) {
        const alpha = Math.max(0, point.life / point.max);
        if (alpha <= 0) continue;
        paint.fillStyle = `rgba(126, 224, 184, ${(alpha * 0.72).toFixed(3)})`;
        paint.beginPath();
        paint.arc(
          OX + point.x * CELL + CELL / 2,
          OY + point.y * CELL + CELL / 2,
          1.2 + alpha * 1.3,
          0,
          TAU,
        );
        paint.fill();
      }

      drawScanBeam(pose);
      drawComet(pose);

      const px = OX + pose.x * CELL + CELL / 2;
      const py = OY + pose.y * CELL + CELL / 2;
      paint.save();
      paint.translate(px, py);
      paint.rotate(pose.heading);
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

      syncBeamHud();
    }

    function updateStats(): void {
      coverageOut.textContent = `${Math.round(coverage() * 100)}%`;
      distanceOut.textContent = `${(distance * 0.5).toFixed(1)} m`;
      let known = 0;
      for (let i = 0; i < map.length; i += 1) if (map[i] !== -1) known += 1;
      cellsOut.textContent = String(known);
      const percent = total === 0 ? 0 : Math.round((distance / total) * 100);
      scrubOut.textContent = `${percent}%`;
      if (!scrubbing) {
        const next = String(percent);
        if (scrub.value !== next) scrub.value = next;
      }
    }

    function decay(dt: number): void {
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        particles[i].life -= dt;
        if (particles[i].life <= 0) particles.splice(i, 1);
      }
      for (const [cell, life] of pulses) {
        const next = life - dt / PULSE_LIFE;
        if (next <= 0) pulses.delete(cell);
        else pulses.set(cell, next);
      }
    }

    function finish(): void {
      playing = false;
      playButton.textContent = '重播';
      playButton.setAttribute('aria-pressed', 'false');
      ticker?.pause();
      updateStats();
      draw();
    }

    function update(state: MotionState): void {
      if (disposed || state.reduced || !playing) return;
      scanPhase = (scanPhase + state.dt * BEAM_SPEED) % TAU;
      decay(state.dt);
      if (distance < total) {
        distance = Math.min(total, distance + state.dt * TRAVEL_SPEED);
        castRays(true);
        mapDistance = distance;
        statsClock += state.dt;
        if (statsClock >= 0.12) {
          statsClock = 0;
          updateStats();
        }
      }
      draw();
      if (distance >= total) finish();
    }

    function start(): void {
      if (playing || disposed) return;
      if (distance >= total) reset();
      if (reducedMotion) {
        rebuildTo(total);
        updateStats();
        draw();
        playButton.textContent = '重播';
        return;
      }
      playing = true;
      statsClock = 0;
      playButton.textContent = '暂停';
      playButton.setAttribute('aria-pressed', 'true');
      ticker?.play();
    }

    function pause(): void {
      playing = false;
      ticker?.pause();
      playButton.textContent = '播放';
      playButton.setAttribute('aria-pressed', 'false');
    }

    function reset(): void {
      pause();
      resetMap();
      pulses.clear();
      particles.length = 0;
      distance = 0;
      mapDistance = 0;
      scanPhase = 0.9;
      scrubbing = false;
      resumeAfterScrub = false;
      castRays(true);
      updateStats();
      draw();
      playButton.textContent = '播放';
      playButton.setAttribute('aria-pressed', 'false');
    }

    playButton.addEventListener('click', () => {
      if (playing) pause();
      else start();
    });
    resetButton.addEventListener('click', reset);

    scrub.addEventListener('input', () => {
      if (!scrubbing) {
        scrubbing = true;
        resumeAfterScrub = playing;
        if (playing) pause();
      }
      distance = (Number(scrub.value) / 100) * total;
      rebuildTo(distance);
      updateStats();
      draw();
    });
    scrub.addEventListener('change', () => {
      if (!scrubbing) return;
      scrubbing = false;
      if (resumeAfterScrub && !reducedMotion && distance < total) {
        start();
      } else {
        playButton.textContent = distance >= total ? '重播' : '播放';
        playButton.setAttribute('aria-pressed', 'false');
      }
      resumeAfterScrub = false;
      updateStats();
    });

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
            h('div', { class: 'rb-kicker' }, '07 / SLAM & MAPPING'),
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
            h('span', { class: 'rb-index' }, '07'),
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
              { class: 'rb-slam__hud' },
              h('span', { class: 'rb-slam__hud-key' }, 'LIDAR SWEEP'),
              beamOut,
            ),
            h('span', { class: 'motion-badge rb-slam__sim' }, 'SIMULATED LIDAR'),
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
              'label',
              { class: 'rb-slam__scrub' },
              h(
                'span',
                { class: 'rb-slam__scrub-head' },
                h('span', null, '扫描进度'),
                scrubOut,
              ),
              scrub,
            ),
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
          h('span', { class: 'rb-mono' }, '07 / 12'),
        ),
      ),
    );

    const titleEl = root.querySelector<HTMLElement>('.rb-title');
    if (titleEl) {
      titleMotion = kineticText(titleEl, ctx.motion, { variant: 'rise' });
    }

    resize();
    castRays(true);
    mapDistance = distance;
    updateStats();
    draw();

    observer = new ResizeObserver(() => resize());
    observer.observe(canvas);

    if (!reducedMotion) {
      ticker = ctx.motion.add('slam:scan', update, { layer: 'primary', paused: true });
    }

    function cleanup(): void {
      if (disposed) return;
      disposed = true;
      ticker?.dispose();
      ticker = null;
      observer?.disconnect();
      observer = null;
      titleMotion?.dispose();
      titleMotion = null;
      canvas.width = 0;
      canvas.height = 0;
    }

    ctx.signal.addEventListener('abort', cleanup, { once: true });

    return {
      enter: () => {
        if (reducedMotion) {
          rebuildTo(total * 0.62);
          particles.length = 0;
          pulses.clear();
          updateStats();
          draw();
          playButton.textContent = '播放';
        } else {
          start();
        }
      },
      leave: () => pause(),
      dispose: cleanup,
    };
  },
};
