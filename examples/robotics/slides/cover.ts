import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createStage, webglAvailable } from '../../../engine/src';
import type { Stage } from '../../../engine/src';
import { addEnvironment, buildRover } from '../rover';
import { note, stat } from '../ui';

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: 'ORCA-1 自主巡检机器人',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 50 秒。先给出系统的一句话定位：不是一台会走的机器，而是一条能持续复位的巡检链路。\n\n本页分 4 步：标题与定位句 → 三个设计目标数字 → 模型与视角标注 → 收束句、脚注与法务声明。\n\n三个数字都是设计目标或仿真结果，不是现场实测：6.5 h 续航、38 kg 整机、200 ms 感知—控制闭环。\n\n右侧是可旋转的 ORCA-1 程序化模型，用来建立空间感；不要在封面解释传感器细节，下一页从任务约束切入。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    let stage: Stage | null = null;
    const canvas = h('canvas', {
      class: 'rb-cover__canvas',
      'aria-label': 'ORCA-1 巡检机器人三维模型，可拖动旋转',
    }) as HTMLCanvasElement;
    const fallback = h(
      'div',
      { class: 'rb-fallback' },
      h('span', { class: 'rb-kicker' }, 'WEBGL UNAVAILABLE'),
      h('p', null, '当前浏览器未启用 WebGL，三维模型不可用；其余页面与交互仍然可用。'),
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

    const legal = note('本页模型与指标用于展示系统设计，不代表真实部署或第三方认证。');
    legal.dataset.step = '4';
    legal.dataset.stepAnim = 'fade';
    legal.dataset.stepDelay = '220';

    root.append(
      h(
        'div',
        { class: 'rb-cover' },
        h(
          'div',
          { class: 'rb-cover__meta' },
          h('span', { class: 'rb-kicker' }, 'OPENSCI / ENGINEERING DEFENSE'),
          h('span', { class: 'rb-mono' }, 'ORCA-1 · REV 3.2 · 2026'),
        ),
        h(
          'div',
          { class: 'rb-cover__main' },
          h(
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
            h(
              'div',
              {
                class: 'rb-cover__cn',
                'data-step': '1',
                'data-step-anim': 'up',
                'data-step-delay': '140',
              },
              '自主巡检机器人系统',
            ),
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
          ),
          stageView,
        ),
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
          h('span', { class: 'rb-mono' }, '11 SLIDES / 18 MIN'),
        ),
        h('div', { class: 'rb-cover__vertical' }, 'SYSTEMS / 01'),
        legal,
      ),
    );

    const mount = (): void => {
      if (!webglAvailable()) {
        stageView.classList.add('is-fallback');
        return;
      }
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
      const rover = buildRover();
      stage.scene.add(rover.group);
      addEnvironment(stage.scene);
      stage.setOnFrame((_dt, elapsed) => {
        rover.update(reducedMotion ? 0.6 : elapsed);
      });
      stage.start();
    };

    return {
      enter: mount,
      leave: () => stage?.stop(),
    };
  },
};
