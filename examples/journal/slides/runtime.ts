import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createStage, webglAvailable } from '../../../engine/src';
import type { Stage } from '../../../engine/src';
import { buildOrbit } from '../scene';
import { note } from '../ui';

const keys: Array<[string[], string]> = [
  [['→', 'Space', 'N'], '下一页'],
  [['←', 'B'], '上一页'],
  [['G', 'O'], '页面总览'],
  [['S'], '演讲者备注'],
  [['P'], '演讲者窗口'],
  [['F'], '全屏'],
  [['?'], '快捷键'],
];

export const runtime: SlideMeta = {
  id: 'runtime',
  chapter: '运行时',
  title: '按一个键，整条论证向前走',
  kind: '运行时',
  transition: 'mask',
  notes:
    '本页约 60 秒。让观众亲自按键，不要只讲功能。\n\n背景是实时轨道粒子场，提示“状态在空间中持续存在”；它不是装饰视频。reduced motion 下会自动停在静止姿态。\n\n运行时不是装饰：固定画布缩放、hash 路由、备注、总览、演讲者窗口、计时器和打印模式都在同一套生命周期里。每页进入时挂载，离开时释放图表、3D 资源和监听器。离线和打印限制按 README 表述。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    let stage: Stage | null = null;

    const canvas = h('canvas', {
      class: 'pf-runtime__scene',
      'aria-hidden': 'true',
    }) as HTMLCanvasElement;

    root.append(
      h(
        'div',
        { class: 'pf-dark' },
        canvas,
        h(
          'div',
          { class: 'pf-runtime' },
          h(
            'div',
            { class: 'pf-runtime__top' },
            h('span', { class: 'pf-mono' }, '09 / RUNTIME'),
            h('span', { class: 'pf-mono' }, 'KEYBOARD · TOUCH · HASH · PRINT'),
          ),
          h(
            'div',
            { class: 'pf-runtime__main' },
            h(
              'div',
              { class: 'pf-runtime__copy' },
              h(
                'h2',
                { class: 'pf-runtime__title', 'data-reveal': 'up' },
                '按一个键，',
                h('br'),
                h('em', null, '整条论证'),
                '向前走。',
              ),
              h(
                'p',
                { class: 'pf-runtime__sub', 'data-reveal': 'up', 'data-delay': '120' },
                '导航、备注、总览、演讲者窗口、计时器与打印模式，共用一套页面生命周期。',
              ),
            ),
            h(
              'div',
              { class: 'pf-keys', 'data-reveal': 'left', 'data-delay': '180' },
              ...keys.map(([caps, label]) =>
                h(
                  'div',
                  { class: 'pf-key-row' },
                  h(
                    'span',
                    { class: 'pf-key-row__caps' },
                    ...caps.map((cap) => h('kbd', null, cap)),
                  ),
                  h('span', { class: 'pf-key-row__label' }, label),
                ),
              ),
            ),
          ),
          h(
            'div',
            { class: 'pf-runtime__foot' },
            h(
              'div',
              { class: 'pf-runtime__offline' },
              h('span', { class: 'pf-runtime__offline-label' }, 'OFFLINE'),
              h(
                'p',
                null,
                '相对路径 · 本地拉丁字体 · 无 CDN / API / 远程图片；CJK 回退到平台系统字体。',
              ),
            ),
            h('span', { class: 'pf-mono' }, '打印模式：URL 追加 ?print=1'),
            h(
              'span',
              { class: 'pf-mono' },
              'PDF = 浏览器打印输出',
            ),
            note('快捷键与离线行为来自 README 与 engine/src；打印限制已在 README 明示。'),
          ),
        ),
      ),
    );

    const mount = (): void => {
      if (!webglAvailable()) {
        root.classList.add('is-fallback');
        return;
      }
      stage = createStage(ctx, canvas, {
        fov: 40,
        position: [0, 0.6, 7.2],
        target: [0, 0, 0],
        controls: false,
        background: null,
      });
      const orbit = buildOrbit();
      stage.scene.add(orbit.group);
      stage.setOnFrame((_dt, elapsed) => {
        orbit.update(reducedMotion ? 2.4 : elapsed);
      });
      stage.start();
    };

    return {
      enter: mount,
      leave: () => stage?.stop(),
    };
  },
};
