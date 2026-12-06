import { h } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { PRICING } from '../data';
import { head, note, tag } from '../ui';

export const business: SlideMeta = {
  id: 'business',
  chapter: '商业',
  title: '按席位收费，按关系增值',
  kind: '定价模型',
  transition: 'zoom',
  notes:
    '本页约 80 秒。定价原则：个人可以用免费版进入，团队为协作与治理付费。\n\n切换月付 / 年付，数字会变。年付约省 17%，是演示假设，不是已签合同。\n\n不要说「已有多少付费用户」；没有真实收入数据。',
  factory: ({ root }) => {
    let annual = false;
    const cards = new Map<string, HTMLElement>();
    const priceEls = new Map<string, HTMLElement>();
    const cycleLabel = h('span', { class: 'ap-mono' }, 'BILLED MONTHLY');
    const saveBadge = h('span', { class: 'ap-billing__save' }, 'ANNUAL / 约省 17%');

    function update(): void {
      cycleLabel.textContent = annual ? 'BILLED ANNUALLY' : 'BILLED MONTHLY';
      saveBadge.classList.toggle('is-on', annual);
      PRICING.forEach((tier) => {
        const el = priceEls.get(tier.id);
        if (!el) return;
        const value = annual ? tier.annual : tier.monthly;
        el.textContent = value === 0 ? '$0' : `$${value}`;
        const suffix = el.parentElement?.querySelector('.ap-price__suffix');
        if (suffix) suffix.textContent = value === 0 ? '永久免费' : annual ? '/ 席位 / 月（年付）' : '/ 席位 / 月';
      });
    }

    root.append(
      h(
        'div',
        { class: 'ap-slide ap-business' },
        head({
          kicker: '08 / BUSINESS',
          title: '按席位收费，按关系增值',
          lede: '个人免费进入；团队为协作、治理与可追溯性付费。',
          index: '08',
          meta: 'PRICING / DEMO MODEL',
          tagText: 'ILLUSTRATIVE',
          tagTone: 'sage',
        }),
        h(
          'div',
          { class: 'ap-business__toggle' },
          h(
            'div',
            { class: 'ap-billing', role: 'group', 'aria-label': '计费周期' },
            h(
              'button',
              {
                class: 'ap-billing__btn is-active',
                type: 'button',
                'aria-pressed': 'true',
                onclick: (event: Event) => {
                  annual = false;
                  (event.currentTarget as HTMLElement).classList.add('is-active');
                  (event.currentTarget as HTMLElement).nextElementSibling?.classList.remove('is-active');
                  update();
                },
              },
              '月付',
            ),
            h(
              'button',
              {
                class: 'ap-billing__btn',
                type: 'button',
                'aria-pressed': 'false',
                onclick: (event: Event) => {
                  annual = true;
                  (event.currentTarget as HTMLElement).classList.add('is-active');
                  (event.currentTarget as HTMLElement).previousElementSibling?.classList.remove('is-active');
                  update();
                },
              },
              '年付',
            ),
          ),
          saveBadge,
          cycleLabel,
        ),
        h(
          'div',
          { class: 'ap-business__plans' },
          ...PRICING.map((tier, index) => {
            const price = h('strong', { class: 'ap-price__value' }, tier.monthly === 0 ? '$0' : `$${tier.monthly}`);
            priceEls.set(tier.id, price);
            const card = h(
              'article',
              { class: `ap-plan ${index === 1 ? 'ap-plan--featured' : ''}` },
              h(
                'div',
                { class: 'ap-plan__head' },
                h('span', { class: 'ap-kicker' }, `PLAN / 0${index + 1}`),
                index === 1 ? tag('MOST LIKELY', 'red') : tag(tier.seats, 'dark'),
              ),
              h('h2', { class: 'ap-plan__name' }, tier.name),
              h(
                'div',
                { class: 'ap-price' },
                price,
                h('span', { class: 'ap-price__suffix' }, tier.monthly === 0 ? '永久免费' : '/ 席位 / 月'),
              ),
              h('span', { class: 'ap-plan__seats' }, tier.seats),
              h(
                'ul',
                { class: 'ap-plan__features' },
                ...tier.features.map((feature) => h('li', null, feature)),
              ),
              h(
                'button',
                { class: `ap-plan__cta ${index === 1 ? 'is-primary' : ''}`, type: 'button' },
                index === 1 ? '开始 14 天试用' : index === 0 ? '免费开始' : '联系团队',
              ),
            );
            cards.set(tier.id, card);
            return card;
          }),
        ),
        h(
          'div',
          { class: 'ap-business__bottom' },
          h(
            'div',
            { class: 'ap-business__note' },
            h('span', { class: 'ap-kicker' }, 'PRICING LOGIC / 定价逻辑'),
            h(
              'p',
              null,
              '免费版让个人先建立关系图；团队版收费点是',
              h('em', null, '协作、权限与审计'),
              '，不是存储空间。',
            ),
          ),
          h(
            'div',
            { class: 'ap-business__metrics' },
            h('div', null, h('strong', null, '~17%'), h('span', null, '年付折扣（演示）')),
            h('div', null, h('strong', null, '2 / 10'), h('span', null, '免费转团队的目标比例（假设）')),
            h('div', null, h('strong', null, 'N/A'), h('span', null, '真实收入 / 无数据')),
          ),
        ),
        h(
          'div',
          { class: 'ap-slide__foot' },
          h('span', { class: 'ap-mono' }, 'FREE → STUDIO → LAB'),
          note('价格为演示定价，不含真实合同、收入或转化数据；折扣与转化比例为假设。'),
          h('span', { class: 'ap-mono' }, '09 / 11'),
        ),
      ),
    );

    update();
  },
};
