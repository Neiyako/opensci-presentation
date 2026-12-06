import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createStage, webglAvailable } from '../../../engine/src';
import type { Stage } from '../../../engine/src';
import { buildAperture } from '../aperture';
import { note } from '../ui';

export const cover: SlideMeta = {
  id: 'cover',
  chapter: '开场',
  title: 'Aperture 空间知识工作台',
  kind: '封面',
  transition: 'none',
  notes:
    '开场约 60 秒。Aperture 不是另一个笔记工具，而是一张能看见关系的阅读桌面。\n\n先说问题：研究者的瓶颈不是「读不到」，而是「连不起来」。\n\n右侧是可旋转的孔径模型：每张纸代表一条材料，环代表关系。所有市场与用户数字都是演示估算，不是真实数据。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    let stage: Stage | null = null;
    const canvas = h('canvas', {
      class: 'ap-cover__canvas',
      'aria-label': 'Aperture 孔径三维模型，可拖动旋转',
    }) as HTMLCanvasElement;
    const fallback = h(
      'div',
      { class: 'ap-fallback' },
      h('span', { class: 'ap-kicker' }, 'WEBGL UNAVAILABLE'),
      h('p', null, '当前浏览器未启用 WebGL，三维孔径不可用；其余页面与交互仍然可用。'),
    );

    const scene = h(
      'figure',
      { class: 'ap-cover__scene' },
      h('div', { class: 'ap-cover__scene-grid', 'aria-hidden': 'true' }),
      canvas,
      fallback,
      h('span', { class: 'ap-cover__scene-label' }, 'APERTURE / SPATIAL MODEL'),
      h('span', { class: 'ap-cover__scene-tag' }, 'V0.9'),
      h('span', { class: 'ap-cover__scene-hint' }, '拖动旋转 · 滚轮缩放'),
      h('figcaption', { class: 'ap-cover__scene-caption' }, '每一张纸是一条材料；环是关系。'),
    );

    root.append(
      h(
        'div',
        { class: 'ap-cover' },
        h(
          'div',
          { class: 'ap-cover__top' },
          h('span', { class: 'ap-kicker' }, 'OPENSCI / PRODUCT NARRATIVE'),
          h('span', { class: 'ap-mono' }, 'APERTURE · SEED 2026'),
        ),
        h(
          'div',
          { class: 'ap-cover__main' },
          h(
            'div',
            { class: 'ap-cover__left' },
            h('span', { class: 'ap-cover__eyebrow' }, 'SPATIAL READING ENVIRONMENT'),
            h(
              'h1',
              { class: 'ap-cover__title' },
              'APER',
              h('span', null, 'TURE'),
            ),
            h(
              'p',
              { class: 'ap-cover__line' },
              '阅读不是线性工程。',
              h('br'),
              '知识也不是一叠文件。',
            ),
            h(
              'p',
              { class: 'ap-cover__sub' },
              'Aperture 把文献、批注与论证放进同一张空间桌面，让研究者看见「谁在支持谁、谁在反驳谁」。',
            ),
            h(
              'div',
              { class: 'ap-cover__meta' },
              h('div', null, h('span', { class: 'ap-mono' }, 'FOR'), h('strong', null, '研究团队')),
              h('div', null, h('span', { class: 'ap-mono' }, 'STAGE'), h('strong', null, 'PRE-SEED')),
              h('div', null, h('span', { class: 'ap-mono' }, 'STATUS'), h('strong', null, 'WORKING DEMO')),
            ),
            h('div', { class: 'ap-cover__hand' }, '把「我记得在哪看过」变成「它就在这里」。'),
          ),
          scene,
        ),
        h(
          'div',
          { class: 'ap-cover__foot' },
          h('span', { class: 'ap-mono' }, 'APERTURE / SPATIAL KNOWLEDGE WORKBENCH'),
          h('span', null, '演示产品 · 所有数字为合成估算'),
          h('span', { class: 'ap-mono' }, '11 SLIDES / 16 MIN'),
        ),
        h('div', { class: 'ap-cover__vertical' }, 'READ / CONNECT / COMPOSE'),
        note('本页产品、市场与用户数据均为演示设定，不代表真实公司、融资或经营数据。'),
      ),
    );

    const mount = (): void => {
      if (!webglAvailable()) {
        scene.classList.add('is-fallback');
        return;
      }
      stage = createStage(ctx, canvas, {
        fov: 34,
        position: [4.6, 2.7, 6.3],
        target: [0, 0.1, 0],
        controls: true,
        autoRotate: false,
        minDistance: 4.2,
        maxDistance: 12,
      });
      const aperture = buildAperture();
      stage.scene.add(aperture.group);
      stage.setOnFrame((_dt, elapsed) => {
        aperture.update(reducedMotion ? 2.4 : elapsed);
      });
      stage.start();
    };

    return {
      enter: mount,
      leave: () => stage?.stop(),
    };
  },
};
