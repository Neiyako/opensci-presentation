import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { createStage, webglAvailable } from '../../../engine/src';
import type { Stage } from '../../../engine/src';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { addEnvironment, buildRover } from '../rover';
import type { Rover, RoverPart } from '../rover';
import { note, tag } from '../ui';

const SPECS: Array<[string, string]> = [
  ['尺寸', '980 × 620 × 540 mm'],
  ['整机质量', '38 kg'],
  ['驱动', '4 × 250 W 轮毂电机'],
  ['电池', '48 V / 22 Ah'],
  ['防护', 'IP54（设计目标）'],
  ['爬坡', '15°'],
];

export const hardware: SlideMeta = {
  id: 'hardware',
  chapter: '系统',
  title: '硬件平台与可维护性',
  kind: '三维分解',
  transition: 'zoom',
  notes:
    '本页约 120 秒。先让观众拖动模型，再解释为什么这样分件：激光雷达、相机、电池、驱动模块都能独立更换。\n\n本页分 4 步：整机 → 自动分解（第 1 步会把模型展开）→ 设计规格 → 选中部件详情 → 开放分解滑块自己调。\n\n分解滑块不是装饰：它把“可维护性”变成可看的空间关系。强调尺寸与质量为设计目标，不是实测。\n\n如果时间紧，只讲三个部件：LiDAR、电池、驱动模块。',
  factory: (ctx) => {
    const { root, reducedMotion } = ctx;
    let stage: Stage | null = null;
    let rover: Rover | null = null;

    const canvas = h('canvas', {
      class: 'rb-hw__canvas',
      'aria-label': 'ORCA-1 硬件分解三维模型，可拖动旋转与分解',
    }) as HTMLCanvasElement;

    const view = h(
      'figure',
      { class: 'rb-hw__view' },
      canvas,
      h(
        'div',
        { class: 'rb-fallback' },
        h('strong', null, '3D 视图不可用'),
        h('p', null, '当前浏览器或动效档位不加载 WebGL；部件清单、规格与可维护性说明仍然可读。'),
      ),
      h(
        'div',
        {
          class: 'rb-hw__view-overlay',
          'data-step': '1',
          'data-step-anim': 'fade',
        },
        h('span', { class: 'rb-stage-label' }, 'EXPLODED VIEW / 3D'),
        h('span', { class: 'rb-stage-hint' }, '拖动旋转 · 点击标注'),
        h('span', { class: 'rb-stage-axis', 'aria-hidden': 'true' }, 'Y / 620 mm'),
        h('div', { class: 'rb-hw__dim rb-hw__dim--w' }, '980 mm'),
        h('div', { class: 'rb-hw__dim rb-hw__dim--h' }, '620 mm'),
      ),
    );

    const detail = h('div', {
      class: 'rb-hw__detail',
      'aria-live': 'polite',
      'data-step': '3',
      'data-step-anim': 'up',
    });
    const percent = h('span', { class: 'rb-range__value' }, '0%');
    const slider = h('input', {
      class: 'rb-range__input',
      type: 'range',
      min: '0',
      max: '1',
      step: '0.01',
      value: '0',
      'aria-label': '硬件分解程度',
    }) as HTMLInputElement;

    const assemble = h(
      'button',
      {
        class: 'rb-btn',
        type: 'button',
        onclick: () => setExplode(0),
      },
      '装配',
    );
    const explode = h(
      'button',
      {
        class: 'rb-btn rb-btn--amber',
        type: 'button',
        onclick: () => setExplode(0.92),
      },
      '全部分解',
    );

    function setExplode(value: number): void {
      slider.value = String(value);
      percent.textContent = `${Math.round(value * 100)}%`;
      rover?.setExplode(value);
    }

    function renderPart(key: string): void {
      if (!rover) return;
      const part = rover.parts.find((item) => item.key === key);
      const label = part?.label;
      detail.replaceChildren(
        h(
          'div',
          { class: 'rb-hw__detail-head' },
          h('span', { class: 'rb-kicker' }, 'SELECTED PART'),
          tag(key.toUpperCase(), 'amber'),
        ),
        h('h2', { class: 'rb-hw__detail-title' }, label?.title ?? key),
        h('p', { class: 'rb-hw__detail-body' }, label?.detail ?? '部件说明。'),
        h(
          'div',
          { class: 'rb-hw__maint' },
          h('div', null, h('strong', null, '< 12 kg'), h('span', null, '单件质量')),
          h('div', null, h('strong', null, '4×'), h('span', null, '快拆螺栓')),
          h('div', null, h('strong', null, '0'), h('span', null, '更换后免标定')),
        ),
        h(
          'div',
          { class: 'rb-hw__detail-foot' },
          h('span', { class: 'rb-mono' }, 'PART OF ORCA-1 / REV 3.2'),
          h('span', { class: 'rb-mono' }, '可独立更换'),
        ),
      );
    }

    function selectPart(part: RoverPart): void {
      renderPart(part.key);
      view.querySelectorAll('.rb-3d-label').forEach((el) => {
        const active = (el as HTMLElement).dataset.key === part.key;
        el.classList.toggle('is-active', active);
        el.setAttribute('aria-pressed', String(active));
      });
    }

    const legal = note('尺寸、质量与防护等级为设计目标；三维模型为程序化几何，不是 CAD 数据。');
    legal.dataset.step = '4';
    legal.dataset.stepAnim = 'fade';
    legal.dataset.stepDelay = '120';

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-hw-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '04 / HARDWARE PLATFORM'),
            h('h1', { class: 'rb-title' }, '把可维护性做进结构里'),
            h(
              'p',
              { class: 'rb-lede' },
              '关键部件独立成模块：现场更换不需要拆整机。拖动模型，或点击标注查看部件。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '04'),
            h('span', { class: 'rb-mono' }, 'EXPLODED VIEW / 3D'),
            tag('WEBGL', 'green'),
          ),
        ),
        h(
          'div',
          { class: 'rb-hw' },
          view,
          h(
            'aside',
            { class: 'rb-hw__side' },
            h(
              'div',
              {
                class: 'rb-hw__specs',
                'data-step': '2',
                'data-step-anim': 'up',
              },
              h('div', { class: 'rb-spec__head' }, h('span', { class: 'rb-kicker' }, 'SPEC / 设计目标'), h('span', { class: 'rb-mono' }, 'REV 3.2')),
              ...SPECS.map(([key, value]) =>
                h('div', { class: 'rb-spec__row' }, h('span', null, key), h('strong', null, value)),
              ),
            ),
            detail,
            h(
              'div',
              {
                class: 'rb-hw__controls',
                'data-step': '4',
                'data-step-anim': 'up',
              },
              h(
                'label',
                { class: 'rb-range' },
                h('span', { class: 'rb-range__label' }, '分解程度'),
                slider,
                percent,
              ),
              h('div', { class: 'rb-hw__buttons' }, assemble, explode),
            ),
            legal,
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, '6 MODULES / FIELD SERVICEABLE'),
          h('span', null, '关键部件可独立更换 · 单件质量 < 12 kg'),
          h('span', { class: 'rb-mono' }, '04 / 12'),
        ),
      ),
    );

    slider.addEventListener('input', () => setExplode(Number(slider.value)));

    const mount = (): void => {
      if (!webglAvailable()) {
        view.classList.add('is-fallback');
        return;
      }
      stage = createStage(ctx, canvas, {
        fov: 30,
        position: [6.2, 3.6, 8.2],
        target: [0, 0.75, 0],
        controls: true,
        autoRotate: !reducedMotion,
        autoRotateSpeed: 0.28,
        minDistance: 5,
        maxDistance: 14,
      });
      rover = buildRover();
      setExplode(ctx.deck.step >= 1 ? 0.92 : 0);
      rover.scanRing.visible = false;
      stage.scene.add(rover.group);
      addEnvironment(stage.scene);

      const css2d = new CSS2DRenderer();
      css2d.domElement.className = 'rb-css2d';
      css2d.setSize(view.clientWidth || 800, view.clientHeight || 600);
      view.append(css2d.domElement);

      for (const part of rover.parts) {
        if (!part.label) continue;
        const el = h(
          'button',
          {
            class: 'rb-3d-label',
            type: 'button',
            'data-key': part.key,
            'aria-pressed': 'false',
            onclick: () => {
              if (rover) selectPart(part);
            },
          },
          h('span', { class: 'rb-3d-label__dot', 'aria-hidden': 'true' }),
          h('span', null, part.label.title),
        );
        const setRotate = (on: boolean): void => {
          if (stage?.controls) stage.controls.autoRotate = on && !reducedMotion;
        };
        el.addEventListener('pointerenter', () => setRotate(false));
        el.addEventListener('pointerleave', () => setRotate(true));
        el.addEventListener('focus', () => setRotate(false));
        el.addEventListener('blur', () => setRotate(true));
        const object = new CSS2DObject(el);
        object.position.set(...part.label.offset);
        part.object.add(object);
      }

      stage.setOnFrame((_dt, elapsed) => {
        if (!rover) return;
        rover.update(reducedMotion ? 0.8 : elapsed);
        css2d.render(stage!.scene, stage!.camera);
      });

      const observer = new ResizeObserver(() => {
        if (!stage) return;
        css2d.setSize(view.clientWidth, view.clientHeight);
        stage.resize();
      });
      observer.observe(view);
      ctx.signal.addEventListener('abort', () => observer.disconnect(), { once: true });

      renderPart('lidar');
      stage.start();
    };

    return {
      enter: mount,
      step: (step) => {
        // Step 1 is “拆开看结构”: the same update function the slider uses.
        setExplode(step >= 1 ? 0.92 : 0);
      },
      leave: () => stage?.stop(),
    };
  },
};
