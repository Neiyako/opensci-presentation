import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import scientificCover from '../../../assets/previews/scientific-cover.webp';
import roboticsCover from '../../../assets/previews/robotics-cover.webp';
import productCover from '../../../assets/previews/product-cover.webp';
import { foot, note, page, pageHead } from '../ui';

const decks: Array<{
  tag: string;
  title: string;
  direction: string;
  palette: string;
  colors: string[];
  proves: string;
  image: string;
}> = [
  {
    tag: 'A / RESEARCH',
    title: '潮汐边缘的微塑料',
    direction: 'Scientific Journal × Field Notebook',
    palette: '纸色 · 墨绿 · 赭石 · 朱红',
    colors: ['#00468b', '#1f77b4', '#86cbd0', '#e69f00', '#e64b35'],
    proves: '误差棒、对数轴、联动面板、残差诊断',
    image: scientificCover,
  },
  {
    tag: 'B / ENGINEERING',
    title: 'ORCA-1 巡检机器人',
    direction: 'Technical Blueprint × Cinematic Engineering',
    palette: '深海军蓝 · 米白 · 青 · 琥珀',
    colors: ['#332288', '#33539e', '#7facd6', '#e9b7d4', '#a5678e'],
    proves: '程序化 Three.js、爆炸装配、视场切换、PID 滑杆',
    image: roboticsCover,
  },
  {
    tag: 'C / PRODUCT',
    title: 'Aperture 空间知识工作台',
    direction: 'Premium Product Editorial',
    palette: '暖黑 · 米白 · 朱红 · 鼠尾草绿',
    colors: ['#dc3972', '#ee709f', '#f3b3cd', '#abe5e8', '#32aeae'],
    proves: '3D 光圈封面、知识图谱、定价切换、2×2 地图',
    image: productCover,
  },
];

export const benchmarks: SlideMeta = {
  id: 'benchmarks',
  chapter: '系统',
  title: '三套基准 deck',
  kind: '案例',
  transition: 'push-left',
  notes:
    '本页约 100 秒。不要逐项念功能。只讲一件事：三套 deck 共享引擎，但没有共享皮肤。\n\n每套 deck 的字体、颜色、动效语法和图表语言都不同，因为它们的内容世界不同。科研 deck 用纸和期刊版式；工程 deck 用蓝图和控制台；产品 deck 用暖黑编辑风格。\n\n截图来自仓库 assets/previews，是静态预览，不是现场运行截图。交互能力在对应 deck 中可运行验证。',
  factory: ({ root }) => {
    root.append(
      page(
        pageHead('06', 'BENCHMARKS / 三套完整 deck', 'SHARED ENGINE · DIFFERENT SKINS'),
        h(
          'div',
          { class: 'pf-bench' },
          ...decks.map((deck) =>
            h(
              'article',
              { class: 'pf-bench__card' },
              h(
                'div',
                { class: 'pf-bench__frame' },
                h('img', {
                  class: 'pf-bench__img',
                  src: deck.image,
                  alt: `${deck.title} 预览`,
                  loading: 'lazy',
                }),
              ),
              h('div', { class: 'pf-bench__tag pf-mono' }, deck.tag),
              h('h3', { class: 'pf-bench__title' }, deck.title),
              h('p', { class: 'pf-bench__direction' }, deck.direction),
              h('p', { class: 'pf-bench__palette' }, deck.palette),
              h(
                'div',
                { class: 'pf-bench__swatches', 'aria-hidden': 'true' },
                ...deck.colors.map((color) =>
                  h('i', { class: 'pf-bench__swatch', style: { background: color } }),
                ),
              ),
              h(
                'p',
                { class: 'pf-bench__proves' },
                h('span', { class: 'pf-bench__proves-label' }, 'PROVES'),
                deck.proves,
              ),
            ),
          ),
          note('预览图为仓库静态截图；交互、图表与 3D 需运行对应 deck 验证。'),
        ),
        foot('演示不是模板 / OPENSCI PRESENTATION', '06 — BENCHMARKS'),
      ),
    );
  },
};
