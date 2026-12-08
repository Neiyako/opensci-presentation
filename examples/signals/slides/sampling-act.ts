import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { makeCanvas } from '../figures';
import { RISO } from '../palette';

function drawOffsetWaves(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  g.setTransform(2, 0, 0, 2, 0, 0);
  const w = 1480;
  const hgt = 300;
  g.clearRect(0, 0, w, hgt);

  const wave = (color: string, dx: number) => {
    g.save();
    g.strokeStyle = color;
    g.globalAlpha = 0.9;
    g.lineWidth = 2.4;
    g.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const t = (x / w) * Math.PI * 10;
      const y = hgt * 0.5 - Math.sin(t) * 74 - Math.sin(3 * t) * 22;
      x === 0 ? g.moveTo(x + dx, y) : g.lineTo(x + dx, y);
    }
    g.stroke();
    g.restore();
  };

  wave(RISO.accent2, -5);
  wave(RISO.accent, 6);
}

export const samplingAct: SlideMeta = {
  id: 'sampling-act',
  chapter: '采样',
  title: '采样，是一次错位套印',
  kind: '章节',
  transition: 'mask',
  notes:
    '约 35 秒。章节转折。把采样比作孔版印刷的两次套印：如果印版对不齐，你看到的不是原图，而是一个新的、错误的图案。混叠正是这种错位。\n\n不要在这里讲公式细节，下一页用滑块演示。这里只留下一个意象和奈奎斯特条件。',
  factory: ({ root }) => {
    root.dataset.style = 'risograph-zine';
    const canvas = makeCanvas(1480, 300);
    drawOffsetWaves(canvas);

    root.append(
      h(
        'div',
        { class: 'sg-page sg-act sg-act--sampling' },
        h(
          'header',
          { class: 'sg-act__head' },
          h('span', null, 'ACT 05 / SAMPLING'),
          h('span', { class: 'sg-mono' }, 'f_s > 2 f_max'),
        ),
        h(
          'div',
          { class: 'sg-riso__hero' },
          h(
            'h2',
            { class: 'sg-riso__title', 'data-reveal': 'clip' },
            h('span', { 'data-text': '采样，是' }, '采样，是'),
            h('br'),
            h('span', { 'data-text': '一次错位套印。' }, '一次错位套印。'),
          ),
          h(
            'p',
            { class: 'sg-riso__sub', 'data-reveal': 'up', 'data-delay': '160' },
            '两次印版没有对齐，你看到的就不是原图。',
          ),
        ),
        h('div', { class: 'sg-riso__waves', 'aria-hidden': 'true' }, canvas),
        h(
          'figure',
          { class: 'sg-plate sg-plate--riso' },
          h('figcaption', null, 'RISOGRAPH / CC BY 2.0'),
        ),
        h(
          'footer',
          { class: 'sg-act__foot' },
          h('span', null, '采样率不足'),
          h('span', { class: 'sg-mono' }, '→'),
          h('span', null, '高频伪装成低频'),
        ),
      ),
    );
  },
};
