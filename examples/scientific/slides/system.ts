import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { estuaryFigure } from '../figures';
import { dataNote } from '../ui';

interface Detail {
  tag: string;
  title: string;
  body: string;
  metric: string;
  unit: string;
}

const SOURCES: Array<{ id: string; label: string; x: number; y: number; detail: Detail }> = [
  {
    id: 'river',
    label: '河流输入',
    x: 14,
    y: 46,
    detail: {
      tag: 'SOURCE 01 / 外部输入',
      title: '河流输入',
      body: '上游来水携带粗颗粒、纤维与薄膜碎片，是河口微塑料的主要外部通量。',
      metric: '46',
      unit: '% 通量构成（演示）',
    },
  },
  {
    id: 'overflow',
    label: '合流制溢流',
    x: 31,
    y: 72,
    detail: {
      tag: 'SOURCE 02 / 脉冲输入',
      title: '合流制溢流',
      body: '强降雨期间，雨污混合水绕过处理直接进入河道，形成短时高浓度脉冲。',
      metric: '21',
      unit: '% 通量构成（演示）',
    },
  },
  {
    id: 'atmosphere',
    label: '大气沉降',
    x: 49,
    y: 15,
    detail: {
      tag: 'SOURCE 03 / 面源输入',
      title: '大气沉降',
      body: '纤维类颗粒通过干沉降与湿沉降进入水面，粒径通常较细。',
      metric: '9',
      unit: '% 通量构成（演示）',
    },
  },
  {
    id: 'resuspension',
    label: '潮滩再悬浮',
    x: 84,
    y: 57,
    detail: {
      tag: 'SOURCE 04 / 内部循环',
      title: '潮滩再悬浮',
      body: '退潮窗口将已经埋藏或沉降的颗粒重新带回水柱，形成表层富集。',
      metric: '24',
      unit: '% 通量构成（演示）',
    },
  },
];

const PROCESSES: Array<{ id: string; label: string; detail: Detail }> = [
  {
    id: 'floc',
    label: '絮凝',
    detail: {
      tag: 'PROCESS 01 / 粒径改变',
      title: '絮凝',
      body: '盐度升高压缩颗粒双电层，细颗粒与有机质形成絮体，有效粒径增大。',
      metric: '1.6–2.8×',
      unit: '有效粒径放大区间（模型设定）',
    },
  },
  {
    id: 'settle',
    label: '沉降',
    detail: {
      tag: 'PROCESS 02 / 垂向通量',
      title: '沉降与埋藏',
      body: '絮体密度与粒径共同决定沉降速度；到达床面后，一部分颗粒被新沉积物埋藏。',
      metric: '0.1–2.0',
      unit: 'mm s⁻¹ 沉降速度量级',
    },
  },
  {
    id: 'resuspend',
    label: '再悬浮',
    detail: {
      tag: 'PROCESS 03 / 返回水柱',
      title: '再悬浮',
      body: '潮滩表层在退潮后经历再悬浮，已沉降颗粒重新进入水柱，形成短时高丰度。',
      metric: '0–5',
      unit: 'cm 最活跃深度区间',
    },
  },
];

export const system: SlideMeta = {
  id: 'system',
  chapter: '问题与系统',
  title: '河口—潮滩—陆架系统',
  kind: '系统图',
  transition: 'mask',
  notes:
    '本页约 100 秒，是全场唯一需要“探索”的页面。先讲系统边界：上游河流输入、河口最大浑浊带、潮滩沉积区、口门与陆架。\n\n点击四个输入源，说明通量构成；再点击三个过程，强调絮凝、沉降、再悬浮不是三个孤立步骤，而是一个循环。\n\n如果时间紧，只讲“絮凝改变粒径 → 沉降改变位置 → 再悬浮改变时间”这条链。示意图不按地理比例绘制，讲的时候明确说这是概念图。',
  factory: ({ root }) => {
    const map = h('div', { class: 'sci-map' });
    map.append(estuaryFigure());

    const detail = h('div', { class: 'sci-detail', 'aria-live': 'polite' });

    const sourceButtons = SOURCES.map((source) => {
      const button = h(
        'button',
        {
          class: 'sci-source',
          type: 'button',
          style: { left: `${source.x}%`, top: `${source.y}%` },
          'aria-pressed': 'false',
          onclick: () => selectSource(source),
        },
        h('span', { class: 'sci-source__dot', 'aria-hidden': 'true' }),
        h('span', null, source.label),
      );
      map.append(button);
      return button;
    });

    const processButtons = PROCESSES.map((process) =>
      h(
        'button',
        {
          class: 'chip',
          type: 'button',
          'aria-pressed': 'false',
          onclick: () => selectProcess(process),
        },
        process.label,
      ),
    );

    function renderDetail(entry: Detail): void {
      detail.replaceChildren(
        h('div', { class: 'kicker' }, entry.tag),
        h('h3', { class: 'sci-detail__title' }, entry.title),
        h('p', { class: 'small' }, entry.body),
        h(
          'div',
          { class: 'sci-detail__cycle' },
          h('span', null, '絮凝'),
          h('i', { 'aria-hidden': 'true' }, '→'),
          h('span', null, '沉降'),
          h('i', { 'aria-hidden': 'true' }, '→'),
          h('span', null, '再悬浮'),
        ),
        h(
          'div',
          { class: 'sci-detail__flux' },
          h('span', { class: 'technical-label' }, 'INPUT FLUX / 通量构成'),
          ...SOURCES.map((source) =>
            h(
              'div',
              { class: 'sci-flux' },
              h('span', { class: 'sci-flux__label' }, source.label),
              h(
                'span',
                { class: 'sci-flux__track', 'aria-hidden': 'true' },
                h('i', { style: { width: `${source.detail.metric}%` } }),
              ),
              h('span', { class: 'sci-flux__value' }, `${source.detail.metric}%`),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sci-detail__loop' },
          h('span', { class: 'sci-detail__loop-mark', 'aria-hidden': 'true' }, '↻'),
          h(
            'span',
            null,
            '闭环：每一个过程都会改变下一个过程的初始条件。',
          ),
        ),
        h(
          'div',
          { class: 'sci-detail__metric' },
          h('span', { class: 'sci-detail__value' }, entry.metric),
          h('span', { class: 'sci-detail__unit' }, entry.unit),
        ),
      );
    }

    function clearActive(): void {
      delete map.dataset.focus;
      sourceButtons.forEach((button) => {
        button.classList.remove('is-active');
        button.setAttribute('aria-pressed', 'false');
      });
      processButtons.forEach((button) => {
        button.classList.remove('is-active');
        button.setAttribute('aria-pressed', 'false');
      });
    }

    function selectSource(source: (typeof SOURCES)[number]): void {
      const wasActive = sourceButtons[SOURCES.indexOf(source)]?.classList.contains('is-active');
      clearActive();
      if (!wasActive) {
        const button = sourceButtons[SOURCES.indexOf(source)];
        button?.classList.add('is-active');
        button?.setAttribute('aria-pressed', 'true');
      }
      renderDetail(source.detail);
    }

    function selectProcess(process: (typeof PROCESSES)[number]): void {
      const wasActive = processButtons[PROCESSES.indexOf(process)]?.classList.contains('is-active');
      clearActive();
      if (!wasActive) {
        map.dataset.focus = process.id;
        const button = processButtons[PROCESSES.indexOf(process)];
        button?.classList.add('is-active');
        button?.setAttribute('aria-pressed', 'true');
      }
      renderDetail(process.detail);
    }

    renderDetail({
      tag: 'SYSTEM / 系统概览',
      title: '一个循环，而不是一条直线',
      body: '颗粒从河流进入，在最大浑浊带絮凝，在潮滩沉降，又被潮汐重新带回水柱。',
      metric: '4 → 3',
      unit: '四类输入 · 三个关键过程',
    });

    root.append(
      h(
        'div',
        { class: 'sci-system' },
        h(
          'header',
          { class: 'sci-system__head' },
          h(
            'div',
            null,
            h('div', { class: 'kicker' }, '03 / THE SYSTEM'),
            h('h2', { class: 'h2' }, '把河口看作一台颗粒分选机'),
          ),
          h(
            'p',
            { class: 'small sci-system__lede' },
            '点击图中的输入源或底部过程，查看它在系统中的角色。示意图不按地理比例绘制。',
          ),
        ),
        h(
          'div',
          { class: 'sci-system__body' },
          h(
            'div',
            { class: 'sci-system__map' },
            map,
            h(
              'div',
              { class: 'cluster cluster-2 sci-system__processes' },
              h('span', { class: 'technical-label' }, 'PROCESS'),
              ...processButtons,
            ),
            h(
              'p',
              { class: 'caption' },
              '图 2 · 河口系统概念图。橙色虚线为盐度锋；点击输入源查看通量构成（合成演示值）。',
            ),
          ),
          detail,
        ),
        h(
          'footer',
          { class: 'sci-system__foot' },
          dataNote('通量构成与过程参数均为演示设定，用于说明系统关系，不代表具体河口。'),
          h('span', { class: 'mono' }, 'SCHEMATIC · NOT TO SCALE'),
        ),
      ),
    );
  },
};
