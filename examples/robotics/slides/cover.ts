import { h, svg } from '../../../engine/src';
import type {
  KineticHandle,
  MotionComponent,
  SlideMeta,
  Stage,
} from '../../../engine/src';
import {
  createStage,
  drawPaths,
  flowingPath,
  kineticText,
  pointerParallax,
  webglAvailable,
} from '../../../engine/src';
import { addEnvironment, buildRover } from '../rover';
import { note, stat } from '../ui';

interface MotionLineSpec {
  d: string;
  main?: boolean;
}

// 1600×900 cover space: lower-left copy block toward the left edge of the stage.
const MOTION_LINES: MotionLineSpec[] = [
  { d: 'M 104 688 C 330 684 546 580 764 448' },
  { d: 'M 148 796 C 372 780 566 690 770 552', main: true },
  { d: 'M 196 836 C 404 812 598 742 778 646' },
];

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: 'ORCA-1 自主巡检机器人',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 50 秒。先给出系统的一句话定位：不是一台会走的机器，而是一条能持续复位的巡检链路。\n\n本页分 4 步：标题与定位句 → 三个设计目标数字 → 模型与视角标注 → 收束句、脚注与法务声明。\n\n三个数字都是设计目标或仿真结果，不是现场实测：6.5 h 续航、38 kg 整机、200 ms 感知—控制闭环。\n\n右侧是可旋转的 ORCA-1 程序化模型，用来建立空间感；不要在封面解释传感器细节，下一页从任务约束切入。',
  factory: (ctx) => {
    const { root, reducedMotion, motion } = ctx;
    let stage: Stage | null = null;
    let disposed = false;
    let stepSeen = 0;
    let drawDone = false;
    let kinetic: KineticHandle | null = null;
    let draw: ReturnType<typeof drawPaths> | null = null;
    let flow: MotionComponent | null = null;
    let stageParallax: MotionComponent | null = null;
    let titleParallax: MotionComponent | null = null;

    const canvas = h('canvas', {
      class: 'rb-cover__canvas',
      'aria-label': 'ORCA-1 巡检机器人三维模型，可拖动旋转',
    }) as HTMLCanvasElement;
    const fallbackCopy = h(
      'p',
      null,
      '当前浏览器未启用 WebGL，三维模型不可用；其余页面与交互仍然可用。',
    );
    const fallback = h(
      'div',
      { class: 'rb-fallback' },
      h('span', { class: 'rb-kicker' }, 'WEBGL UNAVAILABLE'),
      fallbackCopy,
    );

    const stageView = h(
      'div',
      { class: 'rb-cover__stage' },
      h('div', { class: 'rb-stage-grid', 'aria-hidden': 'true' }),
      canvas,
      fallback,
      h(
        'div',
        {
          class: 'rb-cover__stage-labels',
          'data-step': '3',
          'data-step-anim': 'fade',
        },
        h('span', { class: 'rb-stage-label' }, 'LIVE MODEL / ORCA-1'),
        h('span', { class: 'rb-stage-tag' }, 'REV 3.2'),
        h('span', { class: 'rb-stage-hint' }, '拖动旋转 · 滚轮缩放'),
        h(
          'span',
          { class: 'rb-stage-axis', 'aria-hidden': 'true' },
          'X / Y / Z',
        ),
      ),
    );

    const cnLine = h(
      'div',
      {
        class: 'rb-cover__cn',
        'data-step': '1',
        'data-step-anim': 'up',
        'data-step-delay': '140',
      },
      '自主巡检机器人系统',
    );

    const titleBlock = h(
      'div',
      { class: 'rb-cover__left' },
      h(
        'div',
        {
          class: 'rb-kicker rb-kicker--amber',
          'data-step': '1',
          'data-step-anim': 'up',
        },
        'AUTONOMOUS INSPECTION PLATFORM',
      ),
      h(
        'h1',
        {
          class: 'rb-cover__title',
          'data-step': '1',
          'data-step-anim': 'clip',
          'data-step-delay': '60',
        },
        'ORCA',
        h('span', null, '–1'),
      ),
      cnLine,
      h(
        'p',
        {
          class: 'rb-cover__line',
          'data-step': '1',
          'data-step-anim': 'up',
          'data-step-delay': '200',
        },
        '把巡检从「人到现场」',
        h('br'),
        '变成「系统持续在场」。',
      ),
      h(
        'div',
        { class: 'rb-cover__stats', 'data-step': '2', 'data-step-anim': 'up' },
        stat('6.5 h', '续航 / 设计目标', '48V · 22Ah'),
        stat('38 kg', '整机质量', '980 × 620 × 540 mm'),
        stat('200 ms', '感知—控制闭环', '5 Hz · 安全链 < 50 ms'),
      ),
      h(
        'div',
        {
          class: 'rb-cover__hand',
          'data-step': '4',
          'data-step-anim': 'up',
          'data-step-delay': '60',
        },
        '现场不需要更快的机器，',
        h('br'),
        '只需要更少的盲区。',
      ),
      h(
        'div',
        {
          class: 'rb-cover__stamp rb-stamp rb-stamp--amber',
          'data-step': '4',
          'data-step-anim': 'fade',
          'data-step-delay': '140',
        },
        'LAB ONLY / NOT CERTIFIED',
      ),
    );

    const legal = note('本页模型与指标用于展示系统设计，不代表真实部署或第三方认证。');
    legal.dataset.step = '4';
    legal.dataset.stepAnim = 'fade';
    legal.dataset.stepDelay = '220';

    const pathEls = MOTION_LINES.map((line) =>
      svg('path', {
        class: line.main
          ? 'rb-cover__motion-line rb-cover__motion-line--main'
          : 'rb-cover__motion-line',
        d: line.d,
      }),
    ) as SVGPathElement[];
    const mainPath = pathEls[MOTION_LINES.findIndex((line) => line.main)] ?? pathEls[0];

    const motionLines = svg(
      'svg',
      {
        class: 'rb-cover__motion-lines',
        viewBox: '0 0 1600 900',
        preserveAspectRatio: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
      },
      ...pathEls,
    );

    root.append(
      h(
        'div',
        { class: 'rb-cover' },
        motionLines,
        h(
          'div',
          { class: 'rb-cover__meta' },
          h('span', { class: 'rb-kicker' }, 'OPENSCI / ENGINEERING DEFENSE'),
          h('span', { class: 'rb-mono' }, 'ORCA-1 · REV 3.2 · 2026'),
        ),
        h('div', { class: 'rb-cover__main' }, titleBlock, stageView),
        h(
          'div',
          {
            class: 'rb-cover__foot',
            'data-step': '4',
            'data-step-anim': 'fade',
            'data-step-delay': '180',
          },
          h('span', null, 'OPENSCI ENGINEERING · DEMO SYSTEM'),
          h('span', null, '所有指标为设计目标或仿真结果'),
          h('span', { class: 'rb-mono' }, '12 SLIDES / 18 MIN'),
        ),
        h('div', { class: 'rb-cover__vertical' }, 'SYSTEMS / 01'),
        legal,
      ),
    );

    kinetic = kineticText(cnLine, motion, {
      split: 'word',
      variant: 'rise',
      stagger: 45,
    });
    // Step 1 owns the replay; hold the split words at frame 0 until it fires.
    kinetic.pause();

    function maybeStartFlow(): void {
      // Reduced motion keeps drawPaths' final frame: three solid static lines.
      if (disposed || flow || !drawDone || motion.reduced || !mainPath.isConnected) return;
      flow = flowingPath(mainPath, motion, { speed: 0.6, dash: 5, pulse: true });
    }

    function finishDraw(): void {
      draw?.dispose();
      draw = null;
      drawDone = true;
      maybeStartFlow();
    }

    const onMotionChange = (): void => {
      if (!motion.reduced) maybeStartFlow();
    };
    window.addEventListener('opensci:motionchange', onMotionChange);

    function startAccents(): void {
      if (disposed) return;
      stageParallax ??= pointerParallax(stageView, motion, {
        strength: 7,
        rotate: 0.5,
        scale: 0.006,
      });
      titleParallax ??= pointerParallax(titleBlock, motion, {
        strength: 3,
        rotate: 0.4,
        scale: 0.003,
      });
      draw ??= drawPaths(pathEls, motion, {
        duration: 1200,
        stagger: 150,
        onDone: finishDraw,
      });
    }

    const mount = (): void => {
      startAccents();
      if (!webglAvailable()) {
        stageView.classList.add('is-fallback');
        return;
      }
      if (ctx.quality === 'lite' && !reducedMotion) {
        fallbackCopy.textContent = '当前动效档位不加载三维模型；其余页面与交互仍然可用。';
        stageView.classList.add('is-fallback');
        return;
      }
      try {
        stage = createStage(ctx, canvas, {
          fov: 32,
          position: [4.5, 2.7, 6.1],
          target: [0, 0.68, 0],
          controls: true,
          autoRotate: !reducedMotion,
          autoRotateSpeed: 0.42,
          minDistance: 3.8,
          maxDistance: 13,
        });
      } catch (error) {
        // GPU blocked or a tier that disables WebGL: keep the static fallback.
        console.warn('[cover] 3D stage unavailable, showing fallback', error);
        stageView.classList.add('is-fallback');
        return;
      }
      const rover = buildRover();
      stage.scene.add(rover.group);
      addEnvironment(stage.scene);
      stage.setOnFrame((_dt, elapsed) => {
        rover.update(reducedMotion ? 0.6 : elapsed);
      });
      stage.start();
    };

    const cleanup = (): void => {
      if (disposed) return;
      disposed = true;
      window.removeEventListener('opensci:motionchange', onMotionChange);
      kinetic?.dispose();
      kinetic = null;
      draw?.dispose();
      draw = null;
      flow?.dispose();
      flow = null;
      stageParallax?.dispose();
      stageParallax = null;
      titleParallax?.dispose();
      titleParallax = null;
      const current = stage;
      stage = null;
      current?.dispose();
    };

    ctx.signal.addEventListener('abort', cleanup, { once: true });

    return {
      enter: mount,
      leave: () => stage?.stop(),
      step: (step) => {
        if (disposed) return;
        const wasHidden = stepSeen === 0;
        stepSeen = step;
        if (step >= 1) {
          if (wasHidden) kinetic?.replay();
        } else {
          kinetic?.pause();
        }
      },
      dispose: cleanup,
    };
  },
};
