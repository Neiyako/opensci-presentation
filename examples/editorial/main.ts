import '../../design-system/typography/fonts.css';
import '../../design-system/backgrounds/backgrounds.css';
import '../../design-system/cards/cards.css';
import '../../engine/src/styles/motion.css';
import './report.css';
import {
  MotionOrchestrator,
  createScrollMotion,
  detectQualityTier,
  readMotionEnabled,
} from '../../engine/src';

/* Reading progress ------------------------------------------------------- */

const progressBar = document.getElementById('progress-bar');

const updateProgress = (): void => {
  if (!progressBar) return;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
  progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
};

window.addEventListener('scroll', updateProgress, { passive: true });
window.addEventListener('resize', updateProgress);
updateProgress();

/* Timeline tabs ---------------------------------------------------------- */

interface TimelineEntry {
  title: string;
  visible: string;
  hidden: string;
  tag?: string;
}

const timeline: Record<string, TimelineEntry> = {
  '1543': {
    title: '维萨里《人体构造》出版。',
    visible: '木刻解剖图把身体内部变成可重复教学的结构。',
    hidden: '个体差异被平均化，活体的运动被固定为姿态。',
  },
  '1843': {
    title: '阿特金斯《英国藻类照片》印行，使用蓝晒法。',
    visible: '植物可以直接在感光纸上留下轮廓。',
    hidden: '颜色、质感与尺度被转译为蓝白两色。',
  },
  '1899': {
    title: '莫奈在吉维尼描绘睡莲池：反例。',
    visible: '油画把光线与空气的变化留在笔触里。',
    hidden: '它不提供可测量的结构，也不声称自己是证据。',
    tag: '反例 / COUNTER-IMAGE',
  },
};

const tabList = document.querySelector<HTMLElement>('[role="tablist"]');
const tabs = tabList
  ? Array.from(tabList.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  : [];
const panel = document.getElementById('timeline-panel');
const yearEl = panel?.querySelector<HTMLElement>('[data-panel-year]') ?? null;
const titleEl = panel?.querySelector<HTMLElement>('[data-panel-title]') ?? null;
const visibleEl = panel?.querySelector<HTMLElement>('[data-panel-visible]') ?? null;
const hiddenEl = panel?.querySelector<HTMLElement>('[data-panel-hidden]') ?? null;
const tagEl = panel?.querySelector<HTMLElement>('[data-panel-tag]') ?? null;

const selectTab = (tab: HTMLButtonElement, focus: boolean): void => {
  const key = tab.dataset.year ?? '';
  const entry = timeline[key];
  if (!entry || !panel) return;

  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  }

  panel.setAttribute('aria-labelledby', tab.id);
  if (yearEl) yearEl.textContent = key;
  if (titleEl) titleEl.textContent = entry.title;
  if (visibleEl) visibleEl.textContent = entry.visible;
  if (hiddenEl) hiddenEl.textContent = entry.hidden;
  if (tagEl) tagEl.textContent = entry.tag ?? '';

  if (focus) tab.focus();
};

const narrow = window.matchMedia('(max-width: 980px)');
const syncOrientation = (): void => {
  tabList?.setAttribute('aria-orientation', narrow.matches ? 'horizontal' : 'vertical');
};
syncOrientation();
narrow.addEventListener('change', syncOrientation);

if (tabs.length > 0) {
  for (const tab of tabs) {
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', (event: KeyboardEvent) => {
      const current = tabs.indexOf(tab);
      if (current < 0) return;
      let next = current;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        next = (current + 1) % tabs.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        next = (current - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        next = 0;
      } else if (event.key === 'End') {
        next = tabs.length - 1;
      } else {
        return;
      }
      event.preventDefault();
      const target = tabs[next];
      if (target) selectTab(target, true);
    });
  }
}


/* Scroll-driven motion ---------------------------------------------------- */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion = new MotionOrchestrator({
  tier: detectQualityTier(reduced),
  reduced,
  enabled: readMotionEnabled(),
});

if (!reduced) {
  const scrollMotion = createScrollMotion(motion);
  scrollMotion.reveal('.s-title, .media, .timeline-panel', { stagger: 60, y: 22 });
  for (const image of document.querySelectorAll<HTMLElement>('.media img')) {
    scrollMotion.add(image, { parallax: 18, scale: [1.045, 1], start: 0.12, end: 0.9 });
  }
  window.addEventListener('pagehide', () => scrollMotion.dispose(), { once: true });
}
window.addEventListener('pagehide', () => motion.dispose(), { once: true });
