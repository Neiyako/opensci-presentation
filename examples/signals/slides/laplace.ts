import { h, mathBlock } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { drawImpulseResponse, drawPolePlane, makeCanvas } from '../figures';
import { DECO } from '../palette';
import { chip, pageFoot, pageHead } from '../ui';

const cases: Array<{ sigma: number; label: string; verdict: string; desc: string }> = [
  { sigma: -0.6, label: 'σ = −0.6', verdict: '稳定', desc: '极点落在左半平面，冲激响应指数衰减。' },
  { sigma: 0, label: 'σ = 0', verdict: '临界', desc: '极点停在虚轴上，响应等幅振荡，不收敛。' },
  { sigma: 0.3, label: 'σ = +0.3', verdict: '不稳定', desc: '极点进入右半平面，响应发散。' },
];

export const laplace: SlideMeta = {
  id: 'laplace',
  chapter: '复平面',
  title: 's 平面：系统的性格地图',
  kind: '交互',
  transition: 'push-left',
  notes:
    '约 100 秒。切换三个极点位置，观察右图冲激响应的包络。结论只有一句：极点实部的符号决定稳定性。\n\n要强调这是二阶系统的简化演示，H(s)=1/((s−σ)²+4)，ω0=2 固定。实际系统可能有多对极点，但判据不变：所有极点都在左半平面才稳定。\n\n虚轴本身是边界：极点落在虚轴上对应临界稳定，任何微小扰动都可能推向两侧。',
  factory: ({ root, signal }) => {
    root.dataset.style = 'art-deco-metropolis';

    const plane = makeCanvas(500, 440);
    const impulse = makeCanvas(620, 420);
    const verdict = h('strong', { class: 'sg-laplace__verdict' }, '');
    const desc = h('p', { class: 'sg-laplace__desc' }, '');
    let active = 0;

    const buttons = cases.map((c, i) => {
      const b = chip(c.label, i === 0);
      b.addEventListener(
        'click',
        () => {
          active = i;
          buttons.forEach((btn, j) => {
            btn.classList.toggle('is-active', j === i);
            btn.setAttribute('aria-pressed', String(j === i));
          });
          sync();
        },
        { signal },
      );
      return b;
    });

    const sync = () => {
      const c = cases[active];
      drawPolePlane(plane, c.sigma, DECO);
      drawImpulseResponse(impulse, c.sigma, DECO);
      verdict.textContent = c.verdict;
      verdict.dataset.state = c.verdict;
      desc.textContent = c.desc;
    };
    sync();

    root.append(
      h(
        'div',
        { class: 'sg-page sg-laplace' },
        pageHead('06', 'LAPLACE / 复频域'),
        h(
          'div',
          { class: 'sg-laplace__head' },
          h(
            'div',
            null,
            h('h2', { class: 'sg-title' }, 's 平面：系统的', h('em', null, '性格地图')),
            mathBlock('H(s)=\\frac{1}{(s-\\sigma)^2+\\omega_0^2},\\quad \\omega_0=2', false),
          ),
          h('div', { class: 'sg-seg' }, ...buttons),
        ),
        h(
          'div',
          { class: 'sg-laplace__body' },
          h(
            'div',
            { class: 'sg-laplace__panel' },
            plane,
            h('p', { class: 'sg-figcap' }, '复平面：× 为极点，左侧浅色区为稳定区'),
          ),
          h(
            'div',
            { class: 'sg-laplace__panel' },
            impulse,
            h('p', { class: 'sg-figcap' }, '冲激响应 h(t) = e^{σt}·cos(ω₀t)'),
          ),
          h(
            'aside',
            { class: 'sg-laplace__aside' },
            h('span', { class: 'sg-laplace__label' }, '判据'),
            verdict,
            desc,
            h('p', { class: 'sg-laplace__rule' }, '实部 < 0 → 衰减；实部 = 0 → 等幅；实部 > 0 → 发散。'),
            h(
              'figure',
              { class: 'sg-aside-photo sg-aside-photo--deco' },
              h('figcaption', null, 'REFERENCE / JAPANESE RAIL POSTER, 1930s'),
            ),
          ),
        ),
        h(
          'div',
          { class: 'sg-facts' },
          h('div', null, h('b', null, 'σ'), h('span', null, '决定包络：衰减 / 等幅 / 发散')),
          h('div', null, h('b', null, 'ω₀ = 2'), h('span', null, '决定振荡周期：π ≈ 3.14 s')),
          h('div', null, h('b', null, '稳定判据'), h('span', null, '全部极点满足 Re(s) < 0')),
        ),
        pageFoot('同一个世界，六种写法 / 信号与系统', '06 — LAPLACE'),
      ),
    );
  },
};
