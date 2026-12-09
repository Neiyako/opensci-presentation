import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { bySlug, fmt, gistemp } from '../data';
import { foot, kicker, page, pageHead } from '../ui';

const range = bySlug.fuzhou.annual - bySlug.qingdao.annual;

export const close: SlideMeta = {
  id: 'close',
  chapter: '结论',
  title: '一组同时成立的气候',
  kind: '结论',
  transition: 'mask',
  ambient: { mode: 'waves', opacity: 0.3, speed: 0.32, density: 0.5, palette: ['#b23a2e', '#a97142', '#2e5a73'] },
  notes:
    '收束约 50 秒。只留一句话：华东的 2024 不是一个平均温度，而是一组同时成立的气候。\n\n三个数字：南北年均差 7.9°C；杭州 65 个高温日；2024 年全球距平 +1.28°C。最后一个数字是全球背景，不是地方归因；如果被追问，回到第 8 页的边界。\n\n结束语不要说“我们必须立即行动”。这份数据支持的是描述与观察口径，不是政策处方。',
  factory: ({ root, motion, signal }) => {
    root.dataset.bgSystem = 'heat-bloom';
    root.append(
      page(
        pageHead('10', 'CONCLUSION / 结论', 'ONE YEAR, EIGHT CLIMATES'),
        h(
          'div',
          { class: 'ec-close' },
          h(
            'div',
            { class: 'ec-close__lead' },
            kicker('收束'),
            h(
              'h2',
              { class: 'ec-close__statement ec-songti', 'data-type-system': 'vermilion-emphasis', 'data-reveal': 'clip' },
              '华东的 2024，',
              h('br'),
              '不是一个平均温度，',
              h('br'),
              '而是一组同时成立的气候。',
            ),
          ),
          h(
            'div',
            { class: 'ec-close__numbers', 'data-reveal': 'up' },
            h(
              'article',
              {
                class: 'ec-close__num ec-close__num--1',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'cut-corner',
                'data-grid': 'free',
                'data-span': '2',
              },
              h('span', { class: 'ec-close__num-value ec-comic' }, fmt(range)),
              h('span', { class: 'ec-close__num-unit ec-mono' }, '°C'),
              h('span', { class: 'ec-close__num-label ec-pingfang' }, '南北年均差 / 青岛 → 福州'),
            ),
            h(
              'article',
              {
                class: 'ec-close__num ec-close__num--2',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'ticket',
                'data-grid': 'rail',
              },
              h('span', { class: 'ec-close__num-value ec-comic' }, String(bySlug.hangzhou.hot35)),
              h('span', { class: 'ec-close__num-unit ec-mono' }, '天'),
              h('span', { class: 'ec-close__num-label ec-pingfang' }, '杭州高温日 / 2024'),
            ),
            h(
              'article',
              {
                class: 'ec-close__num ec-close__num--3',
                'data-card': '',
                'data-card-kind': 'data',
                'data-shape': 'rule-only',
                'data-grid': 'stack',
                'data-card-repeat': 'stat-triad',
              },
              h('span', { class: 'ec-close__num-value ec-comic' }, `+${fmt(gistemp.top[0].anomaly, 2)}`),
              h('span', { class: 'ec-close__num-unit ec-mono' }, '°C'),
              h('span', { class: 'ec-close__num-label ec-pingfang' }, '全球 2024 距平 / 1951–1980 基准'),
            ),
          ),
          h(
            'article',
            {
              class: 'ec-close__note',
              'data-card': '',
              'data-card-kind': 'editorial',
              'data-shape': 'rule-only',
              'data-grid': 'stack',
              'data-reveal': 'up',
            },
            h(
              'p',
              { class: 'ec-close__quote ec-songti', 'data-type-system': 'ink-on-paper' },
              '“同一座城市的两端，决定了防暑与防寒不能二选一。”',
            ),
            h(
              'p',
              { class: 'ec-hand', 'data-type-system': 'hand-note' },
              '这是数据给出的读法，不是政策处方。',
            ),
          ),
          h(
            'p',
            { class: 'ec-close__source ec-mono', 'data-type-system': 'mineral-label' },
            '数据：ERA5 / Open-Meteo · NASA GISTEMP v4 · Natural Earth ｜ 脚本：examples/east-climate/figures',
          ),
        ),
        foot('华东地区气温变化 / 2024 实况', '10 — CLOSE'),
      ),
    );

    const values = [...root.querySelectorAll<HTMLElement>('.ec-close__num-value')];
    const targets = [
      { el: values[0], value: range, digits: 1, prefix: '' },
      { el: values[1], value: bySlug.hangzhou.hot35, digits: 0, prefix: '' },
      { el: values[2], value: gistemp.top[0].anomaly, digits: 2, prefix: '+' },
    ].filter((target): target is { el: HTMLElement; value: number; digits: number; prefix: string } => Boolean(target.el));

    let ticker: { dispose(): void } | null = null;
    let startAt: number | null = null;

    const final = (): void => {
      for (const target of targets) {
        target.el.textContent = `${target.prefix}${target.value.toFixed(target.digits)}`;
      }
    };
    const stop = (): void => {
      ticker?.dispose();
      ticker = null;
      startAt = null;
    };
    const start = (): void => {
      stop();
      if (motion.reduced || !motion.enabled) {
        final();
        return;
      }
      for (const target of targets) {
        target.el.textContent = `${target.prefix}${(0).toFixed(target.digits)}`;
      }
      ticker = motion.add('east-climate:close-count', (state) => {
        if (startAt === null) startAt = state.elapsed;
        const p = Math.min(1, Math.max(0, (state.elapsed - startAt - 0.18) / 0.85));
        const eased = 1 - Math.pow(1 - p, 3);
        for (const target of targets) {
          target.el.textContent = `${target.prefix}${(target.value * eased).toFixed(target.digits)}`;
        }
        if (p >= 1) {
          final();
          stop();
        }
      }, { layer: 'secondary' });
    };
    const onMotionChange = (): void => {
      if (motion.reduced || !motion.enabled) {
        stop();
        final();
      } else {
        start();
      }
    };
    window.addEventListener('opensci:motionchange', onMotionChange, { signal });

    return { enter: start, leave: stop, dispose: stop };
  },
};
