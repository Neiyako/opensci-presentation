import { dataSculpture, h } from '../../../engine/src';
import type { SceneHandle, SlideMeta } from '../../../engine/src';
import { SITES } from '../data';
import { coreFigure, samplingMapFigure } from '../figures';
import { dataNote } from '../ui';

const STEPS = [
  {
    num: '01',
    title: '采样设计',
    body: '4 个站点 × 3 个潮次 × 5 个深度层；同步记录盐度、流速与浊度。',
  },
  {
    num: '02',
    title: '密度分离',
    body: 'ZnCl₂ 溶液浮选细颗粒，过 500 µm 与 20 µm 筛，保留中间粒径组分。',
  },
  {
    num: '03',
    title: '鉴定与计数',
    body: '显微计数结合 µ-FTIR 聚合物鉴定；按粒径分级，记录形状与颜色。',
  },
  {
    num: '04',
    title: '一维模型',
    body: '沉降—再悬浮—埋藏三项平衡；絮凝粒径与潮汐相位作为情景参数。',
  },
];

export const methods: SlideMeta = {
  id: 'methods',
  chapter: '问题与系统',
  title: '采样、分离与模型',
  kind: '方法',
  transition: 'push-left',
  notes:
    '本页约 90 秒。不要逐条念流程；先说设计逻辑：四个站点覆盖河流—浑浊带—潮滩—口门，三个潮次解决时间变化，五个深度层解决垂向结构。\n\n点击站点可以展示演示值；强调这些数值是合成数据，方法本身才是可复用的部分。\n\n停两秒在沉积柱上：0–40 cm、5 层，这是后面垂向剖面的采样基础。\n\n右下角的三维柱状雕塑并列四个站点的丰度（合成演示值），随流程步骤逐级长高；它只帮助比较量级，不替代左侧图表。',
  factory: (ctx) => {
    const { root } = ctx;
    let scene: SceneHandle | null = null;
    const sceneHost = h(
      'div',
      { class: 'sci-methods__scene' },
      h(
        'span',
        { class: 'sci-methods__scene-tag' },
        'SITE ABUNDANCE / 四站点丰度 · 合成演示值',
      ),
      h(
        'span',
        { class: 'sci-methods__scene-values' },
        SITES.map((site) => `${site.id} ${site.abundance}`).join(' · '),
      ),
    );
    const mapWrap = h('div', { class: 'sci-methods__map' });
    mapWrap.append(samplingMapFigure());

    const readout = h('div', { class: 'sci-site-readout', 'aria-live': 'polite' });
    const buttons = SITES.map((site) => {
      const button = h(
        'button',
        {
          class: 'sci-site',
          type: 'button',
          style: { left: `${site.x}%`, top: `${site.y}%` },
          'aria-label': `${site.id} ${site.name}`,
          title: `${site.id} · ${site.name}`,
          onclick: () => selectSite(site.id),
        },
        h('span', { class: 'sci-site__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'sci-site__id' }, site.id),
      );
      mapWrap.append(button);
      return button;
    });

    function selectSite(id: string): void {
      const site = SITES.find((item) => item.id === id) ?? SITES[0];
      buttons.forEach((button, index) => {
        const active = SITES[index].id === site.id;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      readout.replaceChildren(
        h('div', { class: 'kicker' }, `${site.id} / ${site.english.toUpperCase()}`),
        h('h3', { class: 'sci-site-readout__title' }, site.name),
        h(
          'div',
          { class: 'sci-site-readout__meta' },
          h('span', null, `${site.km} km`),
          h('span', null, `${site.abundance} ± ${site.sd} particles kg⁻¹`),
          h('span', null, `主导聚合物 ${site.polymer[0]}%`),
        ),
        h('p', { class: 'small' }, site.note),
      );
    }

    selectSite('S3');

    root.append(
      h(
        'div',
        { class: 'sci-methods' },
        h(
          'section',
          { class: 'sci-methods__left' },
          h(
            'div',
            { class: 'sci-methods__head' },
            h('div', { class: 'kicker' }, '04 / METHODS'),
            h('h2', { class: 'h2' }, '从一条河，到一根沉积柱'),
          ),
          mapWrap,
          readout,
          h(
            'p',
            { class: 'caption' },
            '图 3 · 采样站点示意图（非地理精确）。点击站点查看合成演示读值。',
          ),
          h(
            'div',
            { class: 'sci-methods__sample-note' },
            h('span', { class: 'sci-methods__sample-num' }, '60'),
            h(
              'div',
              null,
              h('span', { class: 'technical-label' }, 'SAMPLE UNITS / 样品单元'),
              h(
                'p',
                { class: 'small' },
                '4 站点 × 3 潮次 × 5 深度层 = 60 个样品单元（演示设计）。',
              ),
            ),
          ),
          dataNote(),
        ),
        h(
          'aside',
          { class: 'sci-methods__right' },
          h(
            'div',
            { class: 'sci-methods__core' },
            h('div', { class: 'technical-label' }, 'SEDIMENT CORE'),
            coreFigure(),
            h('div', { class: 'mono' }, '0–40 cm'),
          ),
          h(
            'div',
            { class: 'sci-methods__process' },
          h(
            'ol',
            { class: 'sci-steps' },
            ...STEPS.map((step, index) =>
              h(
                'li',
                {
                  class: 'sci-step',
                  'data-step': String(index + 1),
                  'data-step-anim': 'up',
                  'data-step-delay': String(index * 30),
                },
                h('span', { class: 'sci-step__num' }, step.num),
                h(
                  'div',
                  null,
                  h('h4', { class: 'sci-step__title' }, step.title),
                  h('p', { class: 'small' }, step.body),
                ),
              ),
            ),
          ),
          h(
            'div',
            { class: 'sci-qc' },
            h('span', { class: 'technical-label' }, 'QC / 质量控制（演示流程）'),
            h(
              'div',
              { class: 'sci-qc__grid' },
              ...[
                ['程序空白', '每 10 个样品插入 1 个'],
                ['平行样', '30% 样品双份计数'],
                ['回收率目标', '85–115%（流程设定）'],
              ].map(([title, body]) =>
                h(
                  'div',
                  { class: 'sci-qc__item' },
                  h('strong', null, title),
                  h('span', null, body),
                ),
              ),
            ),
          ),
          h(
            'div',
            { class: 'sci-methods__quote' },
            '空间换时间：',
            h('br'),
            '用四个站点替代一条长时间序列。',
          ),
          sceneHost,
          ),
        ),
      ),
    );

    scene = dataSculpture(ctx, sceneHost, {
      values: SITES.map((site) => site.abundance),
      palette: SITES.map((site) => site.color),
      draggable: true,
      ariaLabel: '四个站点微塑料丰度的三维柱状示意，可拖拽旋转，数值为合成演示数据',
    });
    scene.setProgress(0);

    return {
      enter: () => {
        if (!ctx.reducedMotion) scene?.setActive(true);
      },
      step: (step) => {
        scene?.setProgress(step / STEPS.length);
      },
      leave: () => {
        scene?.setActive(false);
      },
      dispose: () => {
        scene?.dispose();
        scene = null;
      },
    };
  },
};
