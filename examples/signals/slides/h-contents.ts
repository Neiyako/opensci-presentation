import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import monet from '../../../references/style-atlas/assets/monet-waterlily.webp';
import ukiyo from '../../../references/style-atlas/assets/ukiyo-e-woodblock.webp';
import botanical from '../../../references/style-atlas/assets/botanical-herbarium.webp';
import screenprint from '../../../references/style-atlas/assets/french-cafe-screenprint.webp';
import film from '../../../references/style-atlas/assets/film-noir-title.webp';
import bauhaus from '../../../references/style-atlas/assets/constructivist-agitprop.webp';

const rows: Array<{
  no: string;
  zh: string;
  en: string;
  desc: string;
  img: string;
  dots: string[];
  page: string;
}> = [
  {
    no: '01',
    zh: '时域 · 连续时间',
    en: 'Monet Waterlily · Continuous Time',
    desc: '每个瞬间都有定义。冲激、阶跃与复指数是三种探针。',
    img: monet,
    dots: ['#F4F5F0', '#4A746E', '#B898C8'],
    page: '01',
  },
  {
    no: '02',
    zh: '采样 · 离散切片',
    en: 'Ukiyo-e · Sampling & Aliasing',
    desc: '把连续世界刻成离散的点；低于两倍最高频率就会错位。',
    img: ukiyo,
    dots: ['#F3ECD8', '#1E4663', '#CC3B2E'],
    page: '02',
  },
  {
    no: '03',
    zh: '卷积 · 系统的标本',
    en: 'Herbarium · Convolution',
    desc: '翻转、平移、相乘、积分。冲激响应是系统的完整档案。',
    img: botanical,
    dots: ['#F6F2E7', '#2A4D3E', '#C98A2E'],
    page: '03',
  },
  {
    no: '04',
    zh: '频域 · 正弦的合唱',
    en: 'Screenprint · Fourier',
    desc: '时间轴换成分量轴，方波变成奇次谐波的叠加。',
    img: screenprint,
    dots: ['#FBF0EA', '#6B1D2F', '#2B7BBB'],
    page: '04',
  },
  {
    no: '05',
    zh: '复平面 · 时间的痕迹',
    en: 'Film Noir · Poles & Stability',
    desc: '极点的实部决定包络：衰减、等幅，还是发散。',
    img: film,
    dots: ['#101113', '#E9E4D9', '#D2A24C'],
    page: '05',
  },
  {
    no: '06',
    zh: '系统 · 几何的语法',
    en: 'Bauhaus · Systems',
    desc: '滤波、反馈、调制：三种操作，一套输入—系统—输出语言。',
    img: bauhaus,
    dots: ['#EFECE4', '#252629', '#E8A817'],
    page: '06',
  },
];

export const hContents: SlideMeta = {
  id: 'contents',
  chapter: '目录',
  title: '六种写法 · 六种视觉语言',
  kind: '目录',
  transition: 'push-left',
  notes:
    '约 40 秒。目录不是知识点列表，而是六种视觉语言的索引。每一章用一张公共领域图像作为语法：莫奈＝连续、浮世绘＝离散切片、植物标本＝解剖、法式丝网＝叠印频谱、胶片＝时间痕迹、包豪斯＝系统几何。\n\n提示观众：接下来每一页的色板与关键词都来自对应风格，形式本身在解释内容。',
  factory: ({ root }) => {
    root.dataset.style = 'handbook';
    root.append(
      h(
        'div',
        { class: 'hb-page' },
        h(
          'header',
          { class: 'hb-top' },
          h('span', null, 'SIGNALS & SYSTEMS'),
          h('span', { class: 'hb-top__rule' }),
          h('span', null, 'CONTENTS / 六章'),
        ),
        h(
          'div',
          { class: 'hb-head' },
          h('span', { class: 'hb-no hb-no--text' }, '目录'),
          h(
            'div',
            { class: 'hb-title' },
            h('h2', null, '六种写法 · 六种视觉语言'),
            h('p', { class: 'hb-en' }, 'One Signal, Six Grammars'),
          ),
          h(
            'div',
            { class: 'hb-use' },
            h('b', null, '结构'),
            '每一章 = 一种表示 + 一种风格',
          ),
        ),
        h(
          'div',
          { class: 'hb-toc' },
          ...rows.map((r) =>
            h(
              'div',
              { class: 'hb-toc__row' },
              h('span', { class: 'hb-toc__no' }, r.no),
              h(
                'div',
                { class: 'hb-toc__title' },
                r.zh,
                h('small', null, r.en),
              ),
              h('p', { class: 'hb-toc__desc' }, r.desc),
              h(
                'div',
                { class: 'hb-toc__dots' },
                ...r.dots.map((c) => h('i', { style: { background: c } })),
              ),
              h('div', {
                class: 'hb-toc__img',
                style: { backgroundImage: `url(${r.img})` },
              }),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'hb-foot' },
          h('span', null, 'CONTENTS · 01—06'),
          h('span', { class: 'hb-foot__rule' }),
          h('span', null, 'SIGNALS & SYSTEMS · HANDBOOK'),
        ),
      ),
    );
  },
};
