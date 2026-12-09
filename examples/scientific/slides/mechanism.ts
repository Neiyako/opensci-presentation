import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import {
  axisStyle,
  chartTokens,
  createChart,
  tooltipStyle,
} from '../../../engine/src';
import type { EChartsCoreOption } from 'echarts/core';
import { settlingVelocity } from '../data';
import { dataNote } from '../ui';

interface Particle {
  x: number;
  y: number;
  r: number;
  phase: number;
  vy: number;
}

export const mechanism: SlideMeta = {
  id: 'mechanism',
  chapter: '机制与模型',
  title: '粒径、密度与剪切如何改变沉降',
  kind: '参数实验',
  transition: 'zoom',
  notes:
    '本页约 140 秒，让观众动手。先调粒径：沉降速度按 d² 增长；再调密度：密度差决定方向；最后调剪切：剪切不改变 Stokes 沉降速度，但会触发再悬浮，让颗粒“回到水柱”。\n\n絮凝开关把有效粒径放大 2.5 倍，这是演示参数，不是实测值。注意左侧读数区下方的 Re 警告：当 Re ≥ 1 时 Stokes 近似失效，模型只用于量级示意。\n\n右侧动画不是预测，只是把参数变化可视化。讲完“d²”这一句就够。',
  factory: (ctx) => {
    const { root } = ctx;
    const tokens = chartTokens(root);
    let diameter = 60;
    let density = 1180;
    let shear = 0.12;
    let flocculation = true;

    const canvas = h('canvas', {
      class: 'sci-sim__canvas',
      'aria-label': '颗粒在盐跃层附近沉降与再悬浮的动画示意',
    }) as HTMLCanvasElement;
    const simPercent = h('span', { class: 'sci-sim__percent' }, '—');
    const chartEl = h('div', { class: 'chart' });
    const chart = createChart(ctx, chartEl, {}, {
      label: '沉降速度随粒径变化曲线',
    });

    const speedOut = h('strong', null, '—');
    const effectiveOut = h('strong', null, '—');
    const reynoldsOut = h('strong', null, '—');
    const regimeOut = h('span', { class: 'sci-readout__regime' }, 'Stokes 区');
    const warning = h(
      'div',
      { class: 'sci-warning', hidden: true, role: 'status' },
      h('strong', null, 'Re ≥ 1：Stokes 近似失效'),
      h('span', null, '当前参数下结果仅作量级示意，不能作为定量预测。'),
    );

    function slider(
      label: string,
      min: number,
      max: number,
      step: number,
      initial: number,
      unit: string,
      onInput: (value: number) => void,
    ): { row: HTMLElement; input: HTMLInputElement; output: HTMLElement } {
      const output = h('span', { class: 'sci-slider__value' }, `${initial} ${unit}`);
      const input = h('input', {
        type: 'range',
        min: String(min),
        max: String(max),
        step: String(step),
        value: String(initial),
        'aria-label': label,
        oninput: (event: Event) => {
          const value = Number((event.target as HTMLInputElement).value);
          output.textContent = `${value} ${unit}`;
          onInput(value);
        },
      }) as HTMLInputElement;
      const row = h(
        'label',
        { class: 'sci-slider' },
        h('span', { class: 'sci-slider__label' }, label),
        input,
        output,
      );
      return { row, input, output };
    }

    const diameterSlider = slider('粒径 d', 20, 500, 5, diameter, 'µm', (value) => {
      diameter = value;
      update();
    });
    const densitySlider = slider('颗粒密度 ρp', 1050, 1400, 5, density, 'kg m⁻³', (value) => {
      density = value;
      update();
    });
    const shearSlider = slider('床面剪切 τ', 0, 0.4, 0.01, shear, 'Pa', (value) => {
      shear = value;
      update();
    });

    const flocButton = h(
      'button',
      {
        class: 'chip is-active',
        type: 'button',
        'aria-pressed': 'true',
        onclick: () => {
          flocculation = !flocculation;
          flocButton.classList.toggle('is-active', flocculation);
          flocButton.setAttribute('aria-pressed', String(flocculation));
          update();
        },
      },
      '絮凝 d × 2.5',
    );

    root.append(
      h(
        'div',
        { class: 'sci-mech' },
        h(
          'section',
          { class: 'sci-mech__left' },
          h(
            'header',
            { class: 'sci-mech__head' },
            h('div', { class: 'kicker' }, '07 / MECHANISM'),
            h('h2', { class: 'h2' }, '粒径、密度与剪切如何改变沉降'),
          ),
          h(
            'div',
            { class: 'sci-formula', 'data-step': '1', 'data-step-anim': 'fade' },
            mathBlock('w_s = \\frac{(\\rho_p-\\rho_w)\\,g\\,d_{\\mathrm{eff}}^2}{18\\mu}'),
            h(
              'p',
              { class: 'small' },
              'Stokes 区假设：球形颗粒、低雷诺数、静水沉降。d_eff 为絮凝后的有效粒径。',
            ),
          ),
          h(
            'div',
            { class: 'sci-mech__controls' },
            diameterSlider.row,
            densitySlider.row,
            shearSlider.row,
            h(
              'div',
              { class: 'cluster cluster-4 sci-mech__toggles' },
              flocButton,
              h('span', { class: 'mono' }, 'τ 同时控制右侧再悬浮强度'),
            ),
          ),
          h(
            'div',
            { class: 'sci-readouts' },
            h(
              'div',
              { class: 'sci-readout', 'data-step': '2', 'data-step-anim': 'up' },
              h('span', { class: 'technical-label' }, 'd_eff'),
              effectiveOut,
              h('span', { class: 'mono' }, 'µm'),
            ),
            h(
              'div',
              { class: 'sci-readout', 'data-step': '3', 'data-step-anim': 'up' },
              h('span', { class: 'technical-label' }, 'w_s'),
              speedOut,
              h('span', { class: 'mono' }, 'mm s⁻¹'),
            ),
            h(
              'div',
              { class: 'sci-readout', 'data-step': '4', 'data-step-anim': 'up' },
              h('span', { class: 'technical-label' }, 'Re'),
              reynoldsOut,
              regimeOut,
            ),
          ),
          warning,
          h('div', { class: 'sci-mech__chart' }, chartEl),
        ),
        h(
          'aside',
          { class: 'sci-mech__right' },
          h(
            'div',
            { class: 'sci-sim' },
            canvas,
            h('div', { class: 'sci-sim__tag' }, 'SIMULATION / 垂向输运'),
            h('span', { class: 'sci-sim__zone sci-sim__zone--fresh' }, '淡水 / 低盐'),
            h('span', { class: 'sci-sim__zone sci-sim__zone--saline' }, '盐水 / 高密度'),
            h('span', { class: 'sci-sim__zone sci-sim__zone--bed' }, '床面 / 沉积'),
            h('div', { class: 'sci-sim__pyc' }, '盐跃层 12 cm'),
            h(
              'div',
              { class: 'sci-sim__legend' },
              h('span', { class: 'sci-sim__dot' }),
              h('span', null, '颗粒'),
              h('span', { class: 'sci-sim__dot sci-sim__dot--warm' }),
              h('span', null, '再悬浮'),
            ),
            h('div', { class: 'sci-sim__percent-wrap' }, '床面再悬浮强度 ', simPercent),
          ),
          h(
            'p',
            { class: 'small sci-mech__caption' },
            '动画只表达参数方向：粒径增大 → 沉降更快；剪切增大 → 更多颗粒返回水柱。',
          ),
          dataNote('参数范围与动画均为演示设定，不用于现场定量预测。'),
        ),
      ),
    );

    // ---------------------------------------------------------------------
    // Canvas simulation
    // ---------------------------------------------------------------------
    const paint = canvas.getContext('2d');
    const particles: Particle[] = [];
    let width = 1;
    let height = 1;
    let dpr = 1;
    let currentSpeed = 2;
    let running = false;
    let raf = 0;
    let last = 0;
    let flocFactor = 1;

    let seed = 20261206;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    function particle(): Particle {
      return {
        x: rand() * width,
        y: rand() * height,
        r: 0.8 + rand() * 1.9,
        phase: rand() * Math.PI * 2,
        vy: 0,
      };
    }

    function ensureParticles(): void {
      while (particles.length < 340) particles.push(particle());
      for (const p of particles) {
        if (p.x > width) p.x = rand() * width;
        if (p.y > height) p.y = rand() * height;
      }
    }

    function resize(): void {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, ctx.quality === 'lite' ? 1 : 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      paint?.setTransform(dpr, 0, 0, dpr, 0, 0);
      ensureParticles();
      if (ctx.reducedMotion) drawStatic();
    }

    function pycnocline(): number {
      return height * 0.44;
    }

    function drawBackground(): void {
      if (!paint) return;
      paint.clearRect(0, 0, width, height);
      const style = getComputedStyle(canvas);
      const accent = style.getPropertyValue('--sim-accent').trim() || '#79e3f2';
      const warm = style.getPropertyValue('--sim-warm').trim() || '#ffb454';

      const gradient = paint.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, 'rgba(121, 227, 242, 0.02)');
      gradient.addColorStop(0.55, 'rgba(121, 227, 242, 0.07)');
      gradient.addColorStop(1, 'rgba(121, 227, 242, 0.14)');
      paint.fillStyle = gradient;
      paint.fillRect(0, 0, width, height);

      paint.strokeStyle = 'rgba(242, 236, 221, 0.08)';
      paint.lineWidth = 1;
      for (let i = 1; i < 8; i += 1) {
        const y = (height / 8) * i;
        paint.beginPath();
        paint.moveTo(0, y);
        paint.lineTo(width, y);
        paint.stroke();
      }

      paint.setLineDash([5, 5]);
      paint.strokeStyle = warm;
      paint.globalAlpha = 0.78;
      paint.beginPath();
      paint.moveTo(0, pycnocline());
      paint.lineTo(width, pycnocline());
      paint.stroke();
      paint.globalAlpha = 1;
      paint.setLineDash([]);

      paint.fillStyle = 'rgba(242, 236, 221, 0.08)';
      paint.fillRect(0, height - 14, width, 14);
      paint.strokeStyle = accent;
      paint.globalAlpha = 0.32;
      paint.beginPath();
      paint.moveTo(0, height - 14);
      paint.lineTo(width, height - 14);
      paint.stroke();
      paint.globalAlpha = 1;
    }

    function drawParticles(target: Particle[], moving: boolean): void {
      if (!paint) return;
      const style = getComputedStyle(canvas);
      const accent = style.getPropertyValue('--sim-accent').trim() || '#79e3f2';
      const warm = style.getPropertyValue('--sim-warm').trim() || '#ffb454';
      for (const p of target) {
        const below = p.y > pycnocline();
        paint.fillStyle = moving && below && p.vy < -4 ? warm : accent;
        paint.globalAlpha = below ? 0.82 : 0.58;
        paint.beginPath();
        paint.arc(p.x, p.y, p.r * flocFactor * 1.05, 0, Math.PI * 2);
        paint.fill();
      }
      paint.globalAlpha = 1;
    }

    function drawStatic(): void {
      if (!paint) return;
      seed = 20261206;
      drawBackground();
      let sumX = 0;
      let sumPhase = 0;
      const staticParticles: Particle[] = [];
      for (let i = 0; i < 340; i += 1) {
        const x = rand() * width;
        const below = i % 4 !== 0;
        const y = below
          ? pycnocline() + rand() * (height - pycnocline() - 16)
          : rand() * (pycnocline() - 8);
        staticParticles.push({
          x,
          y,
          r: 0.8 + rand() * 1.9,
          phase: rand() * Math.PI * 2,
          vy: 0,
        });
        sumX += x;
        sumPhase += y;
      }
      void sumX;
      void sumPhase;
      drawParticles(staticParticles, false);
    }

    function loop(now: number): void {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const pyc = pycnocline();
      for (const p of particles) {
        let speed = currentSpeed;
        if (p.y > pyc) speed *= 0.26;
        p.vy *= Math.pow(0.16, dt);
        p.y += (speed + p.vy) * dt;
        p.x += Math.sin(now * 0.0004 + p.phase) * shear * 24 * dt;
        if (shear > 0.08 && p.y > pyc && Math.random() < shear * dt * 0.9) {
          p.vy = -18 - Math.random() * 34;
        }
        if (p.y > height - 6) {
          p.y = -4;
          p.x = Math.random() * width;
          p.vy = 0;
        }
        if (p.y < -12) p.y = height - 8;
        if (p.x < -4) p.x = width + 4;
        if (p.x > width + 4) p.x = -4;
      }
      drawBackground();
      drawParticles(particles, true);
      raf = requestAnimationFrame(loop);
    }

    function startSim(): void {
      resize();
      if (ctx.reducedMotion) {
        drawStatic();
        return;
      }
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }

    function stopSim(): void {
      running = false;
      cancelAnimationFrame(raf);
    }

    const observer = new ResizeObserver(() => {
      resize();
      if (ctx.reducedMotion) drawStatic();
    });
    observer.observe(canvas);
    ctx.signal.addEventListener('abort', () => observer.disconnect(), { once: true });

    function update(): void {
      const result = settlingVelocity(diameter, density, flocculation);
      const mmPerSecond = result.ws * 1000;
      currentSpeed = Math.min(70, Math.max(0.2, mmPerSecond * 2.1));
      flocFactor = flocculation ? 1.18 : 1;

      speedOut.textContent = mmPerSecond.toFixed(2);
      effectiveOut.textContent = `${Math.round(result.diameter * 1e6)}`;
      reynoldsOut.textContent = result.reynolds.toFixed(2);

      const outOfRange = result.reynolds >= 1;
      regimeOut.textContent = outOfRange
        ? '超出 Stokes 适用范围'
        : result.reynolds > 0.5
          ? '过渡区'
          : 'Stokes 区';
      regimeOut.classList.toggle('is-warn', outOfRange);
      warning.hidden = !outOfRange;
      simPercent.textContent = `${Math.round(Math.min(1, shear / 0.4) * 100)}%`;

      const maxDiameter = 500;
      const series: Array<[number, number]> = [];
      for (let d = 10; d <= maxDiameter; d += 10) {
        series.push([d, settlingVelocity(d, density, flocculation).ws * 1000]);
      }
      const seriesMax = series[series.length - 1]?.[1] ?? mmPerSecond;
      const maxY = Math.ceil(Math.max(4, seriesMax * 1.08, mmPerSecond * 1.25) / 30) * 30;

      chart.setOption(
        {
          grid: { left: 44, right: 16, top: 24, bottom: 36 },
          xAxis: {
            type: 'value',
            min: 0,
            max: maxDiameter,
            name: 'd / µm',
            nameGap: 16,
            ...axisStyle(tokens),
          },
          yAxis: {
            type: 'value',
            min: 0,
            max: maxY,
            name: 'w_s / mm s⁻¹',
            nameGap: 18,
            ...axisStyle(tokens, { grid: true }),
          },
          tooltip: {
            trigger: 'axis',
            ...tooltipStyle(tokens),
            valueFormatter: (value: number) => `${Number(value).toFixed(2)} mm s⁻¹`,
          },
          series: [
            {
              type: 'line',
              data: series,
              smooth: 0.15,
              symbol: 'none',
              lineStyle: { color: tokens.accent, width: 1.8 },
              areaStyle: { color: 'rgba(13, 92, 80, 0.06)' },
            },
            {
              type: 'scatter',
              data: [[diameter, mmPerSecond]],
              symbolSize: 9,
              itemStyle: { color: tokens.accent2, borderColor: tokens.bg, borderWidth: 2 },
              label: {
                show: true,
                position: 'top',
                formatter: '当前参数',
                color: tokens.accent2,
                fontFamily: tokens.mono,
                fontSize: 9,
              },
              z: 5,
            },
          ],
        } as unknown as EChartsCoreOption,
        { notMerge: true },
      );

      if (ctx.reducedMotion) drawStatic();
    }

    update();

    return {
      enter: () => {
        startSim();
      },
      leave: () => {
        stopSim();
      },
      dispose: () => {
        stopSim();
        observer.disconnect();
      },
    };
  },
};
