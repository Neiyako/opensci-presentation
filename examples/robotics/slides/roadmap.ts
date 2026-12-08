import {
  createParticles,
  drawPaths,
  flowingPath,
  h,
  kineticText,
  readToken,
  svg,
} from '../../../engine/src';
import type {
  KineticHandle,
  MotionComponent,
  ParticleHandle,
  SlideMeta,
} from '../../../engine/src';
import { ROADMAP } from '../data';
import { note, tag } from '../ui';

interface Point {
  x: number;
  y: number;
}

/**
 * A closed loop that runs through every phase marker and returns up the left
 * gutter, so the draw reads as one closure of the argument instead of four
 * separate decorations.
 */
function loopPath(points: Point[]): string {
  if (points.length < 2) return '';
  const x = points[0].x;
  const bulge = 11;
  const ret = x - 22;
  const top = points[0].y - 16;
  const last = points[points.length - 1];
  const round = (value: number): number => Math.round(value * 10) / 10;
  const at = (px: number, py: number): string => `${round(px)} ${round(py)}`;
  const parts: string[] = [`M ${at(x, points[0].y)}`];
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const bend = (cur.y - prev.y) * 0.34;
    parts.push(
      `C ${at(x - bulge, prev.y + bend)} ${at(x - bulge, cur.y - bend)} ${at(x, cur.y)}`,
    );
  }
  parts.push(`C ${at(x - 6, last.y + 12)} ${at(ret + 6, last.y + 8)} ${at(ret, last.y + 2)}`);
  parts.push(`C ${at(ret - 8, last.y)} ${at(ret - 8, top)} ${at(ret, top)}`);
  parts.push(`C ${at(ret, top - 8)} ${at(x - 6, top)} ${at(x, points[0].y)}`);
  parts.push('Z');
  return parts.join(' ');
}

export const roadmap: SlideMeta = {
  id: 'roadmap',
  chapter: '结论',
  title: '先失效安全，再追求性能',
  kind: '路线与结论',
  transition: 'spatial',
  notes:
    '本页约 90 秒。先把结论说清楚：先让系统失效安全，再让它跑得更快。\n\n路线图四个阶段中，只有“实验室验证”是当前状态；现场中试与认证都还没有发生。不要把路线图说成已完成。\n\n最后一句留给观众：让机器先看见，再行动；让系统先失效安全，再追求性能。',
  factory: (ctx) => {
    const { root, motion } = ctx;
    const dotEls: HTMLElement[] = [];
    const rings = ROADMAP.map((phase) =>
      svg('circle', {
        class: `rb-road__loop-node rb-road__loop-node--${phase.state}${
          phase.state === 'current' ? ' is-current' : ''
        }`,
        r: phase.state === 'current' ? 6 : 5,
        cx: -9999,
        cy: -9999,
        'aria-hidden': 'true',
      }),
    );
    const loopLine = svg('path', { class: 'rb-road__loop-line', d: '' }) as SVGPathElement;
    const loopFlow = svg('path', { class: 'rb-road__loop-flow', d: '' }) as SVGPathElement;
    const loopSvg = svg(
      'svg',
      {
        class: 'rb-road__loop',
        'aria-hidden': 'true',
        focusable: 'false',
        preserveAspectRatio: 'none',
      },
      loopLine,
      loopFlow,
      svg('g', { class: 'rb-road__loop-nodes' }, ...rings),
    ) as SVGSVGElement;
    const field = h('div', { class: 'rb-road__field', 'aria-hidden': 'true' });
    const leadEl = h('span', { class: 'rb-road__line rb-road__line--lead' }, '把巡检变成一条');
    const emEl = h('em', null, '可复位的链路');
    const restEl = h(
      'span',
      { class: 'rb-road__line rb-road__line--rest' },
      '而不是一台需要被照顾的机器。',
    );
    const closeP = h('p', null, leadEl, emEl, '，', h('br'), restEl);

    const timeline = h(
      'ol',
      { class: 'rb-road__timeline' },
      ...ROADMAP.map((phase) => {
        const dot = h('span', { class: 'rb-phase__dot', 'aria-hidden': 'true' });
        dotEls.push(dot);
        return h(
          'li',
          { class: `rb-phase rb-phase--${phase.state}` },
          dot,
          h('span', { class: 'rb-phase__period' }, phase.period),
          h(
            'div',
            { class: 'rb-phase__main' },
            h('h3', null, phase.title),
            h('p', null, phase.body),
          ),
          h(
            'span',
            { class: 'rb-phase__state' },
            phase.state === 'done' ? 'DONE' : phase.state === 'current' ? 'NOW' : 'NEXT',
          ),
        );
      }),
    );

    const right = h(
      'section',
      { class: 'rb-road__right' },
      field,
      loopSvg,
      timeline,
      h(
        'div',
        { class: 'rb-road__log' },
        h('div', null, h('strong', null, '不承诺 L4'), h('span', null, '当前只做有监督的巡检闭环。')),
        h('div', null, h('strong', null, '不用仿真替代现场'), h('span', null, '仿真只用于回归，不用于对外承诺。')),
        h('div', null, h('strong', null, '认证前不谈量产'), h('span', null, '现场中试与认证仍是未完成项。')),
      ),
    );

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-road-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '10 / ROADMAP & CLOSE'),
            h('h1', { class: 'rb-title' }, '先失效安全，再追求性能'),
            h(
              'p',
              { class: 'rb-lede' },
              '系统的价值不在于跑得多快，而在于失效时仍然可预测、可恢复、可接管。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '10'),
            h('span', { class: 'rb-mono' }, 'ROADMAP / 2026–2027'),
            tag('CURRENT: LAB', 'amber'),
          ),
        ),
        h(
          'div',
          { class: 'rb-road__body' },
          h(
            'section',
            { class: 'rb-road__left' },
            h(
              'blockquote',
              { class: 'rb-road__quote' },
              '让机器先看见，再行动；',
              h('br'),
              '让系统先失效安全，再追求性能。',
            ),
            h(
              'div',
              { class: 'rb-road__takeaways' },
              h(
                'div',
                { class: 'rb-road__takeaway' },
                h('span', { class: 'rb-kicker' }, '01 / SAFETY'),
                h('strong', null, '默认安全态'),
                h('p', null, '任何一层失效，都落到制动或降级，而不是继续赌概率。'),
              ),
              h(
                'div',
                { class: 'rb-road__takeaway' },
                h('span', { class: 'rb-kicker' }, '02 / EVIDENCE'),
                h('strong', null, '先边界，后指标'),
                h('p', null, '仿真、实验室、现场是三种证据；不能混着说。'),
              ),
              h(
                'div',
                { class: 'rb-road__takeaway' },
                h('span', { class: 'rb-kicker' }, '03 / NEXT'),
                h('strong', null, '补热管理与天气'),
                h('p', null, '这两项决定系统能否从“可演示”走到“可连续运行”。'),
              ),
            ),
            h('div', { class: 'rb-road__stamp rb-stamp rb-stamp--amber' }, 'NOT FIELD DEPLOYED'),
          ),
          right,
        ),
        h(
          'footer',
          { class: 'rb-road__close' },
          h('span', { class: 'rb-kicker' }, 'CLOSING / 一句话'),
          closeP,
          note('ORCA-1 为演示系统；路线图中的现场中试与认证尚未发生。'),
        ),
        h('div', { class: 'rb-road__year', 'aria-hidden': 'true' }, '2026 → 2027'),
      ),
    );

    let particles: ParticleHandle | null = null;
    try {
      particles = createParticles(field, motion, {
        mode: 'ambient',
        count: 340,
        speed: 0.32,
        opacity: 0.55,
        size: 1.35,
        lifetime: [9, 18],
        seed: 4127,
        className: 'rb-road__particles',
        interaction: 'none',
      });
    } catch (error) {
      console.warn('[roadmap] particle field unavailable', error);
    }

    // kineticText flattens nested markup, so the accent phrase is animated as
    // its own segment and the three segments share one left-to-right delay.
    let kineticLead: KineticHandle | null = kineticText(leadEl, motion, {
      split: 'word',
      variant: 'blur',
      stagger: 46,
      duration: 640,
    });
    let kineticEm: KineticHandle | null = kineticText(emEl, motion, {
      split: 'word',
      variant: 'blur',
      stagger: 38,
      duration: 640,
      delay: 120,
    });
    let kineticRest: KineticHandle | null = kineticText(restEl, motion, {
      split: 'word',
      variant: 'blur',
      stagger: 34,
      duration: 700,
      delay: 300,
    });
    kineticLead.pause();
    kineticEm.pause();
    kineticRest.pause();

    let draw: (MotionComponent & { replay(): void }) | null = null;
    let flow: MotionComponent | null = null;
    let geometry = '';
    let settleTimer = 0;
    let disposed = false;

    function layoutLoop(): boolean {
      const hostRect = right.getBoundingClientRect();
      if (hostRect.width < 2 || hostRect.height < 2) return false;
      const points = dotEls.map((dot) => {
        const rect = dot.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2 - hostRect.left,
          y: rect.top + rect.height / 2 - hostRect.top,
        };
      });
      const d = loopPath(points);
      if (!d) return false;
      const changed = d !== geometry;
      geometry = d;
      loopSvg.setAttribute('viewBox', `0 0 ${hostRect.width} ${hostRect.height}`);
      loopLine.setAttribute('d', d);
      loopFlow.setAttribute('d', d);
      points.forEach((point, index) => {
        rings[index]?.setAttribute('cx', point.x.toFixed(1));
        rings[index]?.setAttribute('cy', point.y.toFixed(1));
      });
      return changed;
    }

    function startFlow(): void {
      if (disposed || flow || motion.reduced) return;
      flow = flowingPath(loopFlow, motion, {
        color: readToken(right, '--accent-2', '#ffb454'),
        speed: 0.7,
        dash: 4,
        pulse: true,
      });
    }

    function startLoop(): void {
      if (disposed) return;
      const changed = layoutLoop();
      if (!changed && draw) {
        draw.replay();
        return;
      }
      flow?.dispose();
      flow = null;
      draw?.dispose();
      draw = null;
      if (!geometry) return;
      draw = drawPaths([loopLine], motion, { duration: 1300, onDone: startFlow });
    }

    function triggerClosing(): void {
      if (disposed) return;
      startLoop();
      if (particles) {
        particles.reset();
        if (!motion.reduced) {
          particles.play();
          if (settleTimer) window.clearTimeout(settleTimer);
          settleTimer = window.setTimeout(() => {
            settleTimer = 0;
            particles?.pause();
          }, 6200);
        }
      }
      kineticLead?.replay();
      kineticEm?.replay();
      kineticRest?.replay();
    }

    function cleanup(): void {
      if (disposed) return;
      disposed = true;
      if (settleTimer) {
        window.clearTimeout(settleTimer);
        settleTimer = 0;
      }
      draw?.dispose();
      draw = null;
      flow?.dispose();
      flow = null;
      kineticLead?.dispose();
      kineticLead = null;
      kineticEm?.dispose();
      kineticEm = null;
      kineticRest?.dispose();
      kineticRest = null;
      particles?.dispose();
      particles = null;
    }

    ctx.signal.addEventListener('abort', cleanup, { once: true });

    return {
      enter: () => {
        const total = ctx.deck.steps;
        if (total === 0 || ctx.deck.step >= total) triggerClosing();
      },
      step: (step) => {
        const total = ctx.deck.steps;
        if (total > 0 && step >= total) triggerClosing();
      },
      dispose: cleanup,
    };
  },
};
