import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { foot, note, page, pageHead } from '../ui';

const checks = [
  '1600×900 与至少一个小视口截图',
  '控制台错误 / 页面错误 = 0',
  '失败请求 = 0',
  '溢出、裁切、遮挡 = 0',
  '交互可用：鼠标 / 键盘 / reduced motion',
  '构建产物离线可运行',
  '每页备注含时间与不可主张的内容',
];

type Verdict = {
  key: string;
  label: string;
  desc: string;
  tone: string;
};

const verdicts: Verdict[] = [
  {
    key: 'pass',
    label: 'PASS',
    desc: '在声明的范围内，用证据验证通过。截图、交互与构建产物都能指认。',
    tone: 'pass',
  },
  {
    key: 'conditional',
    label: 'CONDITIONAL_PASS',
    desc: '可以交付，但必须列出限制：例如只验证了开发服务器，未验证离线构建。',
    tone: 'conditional',
  },
  {
    key: 'fail',
    label: 'FAIL',
    desc: '有可复现的缺陷。记录复现步骤、视口和截图，不用“大体上没问题”覆盖。',
    tone: 'fail',
  },
  {
    key: 'insufficient',
    label: 'INSUFFICIENT_EVIDENCE',
    desc: '有证据，但不覆盖当前主张。比如只截了封面，却声称整套 deck 通过。',
    tone: 'insufficient',
  },
  {
    key: 'not-run',
    label: 'NOT_RUN',
    desc: '没有执行。没有执行就不是通过，也不是失败；它是待办，不是结论。',
    tone: 'not-run',
  },
];

export const qa: SlideMeta = {
  id: 'qa',
  chapter: '验收',
  title: 'NOT_RUN 不是 PASS',
  kind: '交互',
  transition: 'blur',
  notes:
    '本页约 90 秒。先点 NOT_RUN，再点 CONDITIONAL_PASS。\n\n要讲清楚：这套系统只允许五个结论，不允许“基本通过”。NOT_RUN 不是 PASS，INSUFFICIENT_EVIDENCE 也不是 PASS。\n\n中间是判定盘，底部是浏览器验收的最低清单。本 deck 自己的结论在右下：CONDITIONAL_PASS，因为我在 1600×900 的开发预览里验证了页面、键盘与两个交互，但没有跑完整 Playwright 套件，也没有验证离线构建。',
  factory: ({ root }) => {
    const big = h('div', { class: 'pf-verdict-big', 'aria-live': 'polite' }, 'NOT_RUN');
    const desc = h('p', { class: 'pf-verdict__desc' });
    const buttons = verdicts.map((verdict) =>
      h(
        'button',
        {
          class: `pf-verdict__btn pf-verdict__btn--${verdict.tone}`,
          type: 'button',
          'aria-pressed': 'false',
        },
        verdict.label,
      ),
    );

    const select = (index: number) => {
      const verdict = verdicts[index];
      buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === index)));
      big.textContent = verdict.label;
      big.dataset.tone = verdict.tone;
      desc.textContent = verdict.desc;
    };

    buttons.forEach((btn, index) => btn.addEventListener('click', () => select(index)));
    select(4);

    root.append(
      page(
        pageHead('08', 'RELEASE GATE / 验收', 'FIVE VERDICTS ONLY'),
        h(
          'div',
          { class: 'pf-qa' },
          h(
            'div',
            { class: 'pf-qa__left' },
            big,
            h('div', { class: 'pf-verdict', 'data-reveal': 'up', 'data-delay': '120' }, ...buttons),
          ),
          h(
            'div',
            { class: 'pf-qa__right' },
            h('h2', { class: 'pf-qa__title', 'data-reveal': 'up' }, '只允许五个结论。'),
            h(
              'div',
              { class: 'pf-verdict__panel' },
              desc,
              h(
                'p',
                { class: 'pf-qa__now' },
                '本 deck 当前：',
                h('strong', null, 'CONDITIONAL_PASS'),
                '— 1600×900 开发预览已验证 10 页、键盘与 2 个交互；完整 Playwright 与离线构建未运行。',
              ),
            ),
            h(
              'ul',
              { class: 'pf-checklist', 'data-reveal': 'up', 'data-delay': '180' },
              ...checks.map((check) =>
                h(
                  'li',
                  null,
                  h('span', { class: 'pf-checklist__box', 'aria-hidden': 'true' }),
                  check,
                ),
              ),
            ),
            h(
              'div',
              { class: 'pf-qa__stats' },
              ...[
                ['10 / 10', '页面已截图'],
                ['0', '控制台错误'],
                ['0', '溢出 / 裁切'],
              ].map(([value, label]) =>
                h(
                  'div',
                  { class: 'pf-qa__stat' },
                  h('strong', null, value),
                  h('span', null, label),
                ),
              ),
            ),
            note('以上为本轮 1600×900 开发预览检查结果；未覆盖离线构建与完整交互矩阵。'),
          ),
        ),
        foot('演示不是模板 / OPENSCI PRESENTATION', '08 — QA'),
      ),
    );
  },
};
