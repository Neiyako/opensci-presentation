import { createStage, h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { buildWaveField } from '../sx-scene';

export const sxClose: SlideMeta = {
  id: 'close',
  chapter: '收束',
  title: '换一个坐标，山还是那座山',
  kind: '结尾',
  transition: 'fade',
  notes:
    '约 40 秒。收束回同一句话：六种写法不是六个知识点，是同一个对象的六个坐标。\n\n右侧仍是三维波场，与封面同一套粒子系统——首尾呼应。变换不是把问题变复杂，而是把难解的问题搬到好解的坐标里。\n\n停在这里进入提问。',
  factory: (ctx) => {
    const { root, reducedMotion, deck } = ctx;
    root.dataset.style = 'sx';

    const canvas = h('canvas', { 'aria-hidden': 'true' }) as HTMLCanvasElement;
    let stage: ReturnType<typeof createStage> | null = null;
    try {
      stage = createStage(ctx, canvas, {
        fov: 42,
        position: [0, 2.4, 7],
        target: [0, 0.1, 0],
        controls: false,
        background: null,
      });
      const field = buildWaveField();
      field.group.rotation.z = 0.2;
      stage.scene.add(field.group);
      stage.setOnFrame((_dt, elapsed) => field.update(reducedMotion ? 1.2 : elapsed));
      stage.render();
      if (!reducedMotion) stage.start();
    } catch (error) {
      console.warn('[signals] closing stage unavailable', error);
    }

    const back = h('button', { class: 'sx-close__back', type: 'button' }, '← 回到封面');
    back.addEventListener('click', () => {
      void deck.goTo('cover');
    });

    root.append(
      h(
        'div',
        { class: 'sx-page sx-close' },
        h(
          'header',
          { class: 'sx-top' },
          h('span', null, 'SIGNALS & SYSTEMS / END'),
          h('span', null, 'THANK YOU · 提问'),
        ),
        h(
          'h2',
          { class: 'sx-close__title' },
          '山还是',
          h('br'),
          h('em', null, '那座山'),
        ),
        h(
          'p',
          { class: 'sx-close__sub' },
          '傅里叶把时间摊成频率，',
          h('br'),
          '拉普拉斯把频率摊成复平面。',
          h('br'),
          '工具在变，对象没变。',
        ),
        h('div', { class: 'sx-close__scene' }, canvas),
        h(
          'div',
          {
            class: 'sx-plate mat--byzantine',
            style: {
              left: '556px',
              top: '586px',
              width: '220px',
              height: '220px',
              borderRadius: '50%',
              transform: 'rotate(-2deg)',
              backgroundPosition: '50% 40%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '08'),
        ),
        h(
          'div',
          {
            class: 'sx-plate mat--deco',
            style: {
              right: '96px',
              top: '120px',
              width: '130px',
              height: '170px',
              transform: 'rotate(3deg)',
              backgroundPosition: '50% 40%',
            },
          },
          h('span', { class: 'sx-plate__no' }, '08b'),
        ),
        back,
      ),
    );

    return {
      dispose() {
        stage?.dispose();
      },
    };
  },
};
