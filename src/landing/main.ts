import './landing.css';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* -------------------------------------------------------------------------
   Reading progress
   ------------------------------------------------------------------------- */

const progress = document.querySelector<HTMLElement>('#read-progress');
let progressRaf = 0;

function updateProgress(): void {
  if (!progress) return;
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
  progress.style.width = `${(ratio * 100).toFixed(2)}%`;
}

window.addEventListener(
  'scroll',
  () => {
    if (progressRaf) return;
    progressRaf = requestAnimationFrame(() => {
      progressRaf = 0;
      updateProgress();
    });
  },
  { passive: true },
);

updateProgress();

/* -------------------------------------------------------------------------
   Section navigation state
   ------------------------------------------------------------------------- */

const navLinks = Array.from(
  document.querySelectorAll<HTMLAnchorElement>('.masthead__nav a[data-nav]'),
);
const sections = navLinks
  .map((link) => {
    const id = link.dataset.nav;
    const el = id ? document.getElementById(id) : null;
    return el ? { link, el } : null;
  })
  .filter((entry): entry is { link: HTMLAnchorElement; el: HTMLElement } => entry !== null);

if ('IntersectionObserver' in window && sections.length > 0) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const match = sections.find(({ el }) => el === entry.target);
        if (!match) continue;
        for (const { link } of sections) link.classList.remove('is-active');
        match.link.classList.add('is-active');
      }
    },
    { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
  );
  for (const { el } of sections) navObserver.observe(el);
}

/* -------------------------------------------------------------------------
   Case preview tabs
   ------------------------------------------------------------------------- */

const captions: Record<string, string[]> = {
  scientific: ['封面 · 潮汐边缘的微塑料', '证据图版 · 垂向迁移剖面', '机制 · 絮凝与沉降'],
  robotics: ['封面 · ORCA-1', '爆炸图 · 执行与传感层', '感知管线 · 点云到栅格'],
  product: ['封面 · Aperture', '洞察图谱 · 冲突优先', '产品界面 · READ / MAP / COMPOSE'],
};

for (const plate of Array.from(document.querySelectorAll<HTMLElement>('[data-plate]'))) {
  const key = plate.dataset.plate ?? '';
  const images = Array.from(plate.querySelectorAll<HTMLImageElement>('.plate__img'));
  const tabs = Array.from(plate.querySelectorAll<HTMLButtonElement>('.plate__tabs button'));
  const caption = plate.querySelector<HTMLElement>('[data-caption]');

  const select = (index: number): void => {
    images.forEach((img, i) => img.classList.toggle('is-active', i === index));
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    if (caption && captions[key]?.[index]) caption.textContent = captions[key][index];
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
  });
}

/* -------------------------------------------------------------------------
   Copy commands
   ------------------------------------------------------------------------- */

for (const button of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-copy]'))) {
  button.addEventListener('click', async () => {
    const selector = button.dataset.copy;
    const source = selector ? document.querySelector<HTMLElement>(selector) : null;
    if (!source) return;
    const text = source.textContent?.trim() ?? '';
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = '已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      button.textContent = '请手动复制';
    }
    window.setTimeout(() => {
      button.textContent = '复制';
    }, 1600);
  });
}

/* -------------------------------------------------------------------------
   Hero stage parallax — subtle, pointer only, disabled for reduced motion
   ------------------------------------------------------------------------- */

const stage = document.querySelector<HTMLElement>('#hero-stage');

if (stage && !reduceMotion.matches) {
  const layers = Array.from(stage.querySelectorAll<HTMLElement>('.stack'));
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let raf = 0;
  let active = false;

  const tick = (): void => {
    currentX += (targetX - currentX) * 0.08;
    currentY += (targetY - currentY) * 0.08;
    for (const layer of layers) {
      const depth = Number(layer.dataset.depth ?? '1');
      layer.style.setProperty('--px', `${(currentX * depth).toFixed(2)}px`);
      layer.style.setProperty('--py', `${(currentY * depth).toFixed(2)}px`);
    }
    if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
    }
  };

  stage.addEventListener('pointermove', (event) => {
    const rect = stage.getBoundingClientRect();
    targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 22;
    targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 16;
    if (!active) {
      active = true;
      if (!raf) raf = requestAnimationFrame(tick);
    }
  });

  stage.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
    active = false;
    if (!raf) raf = requestAnimationFrame(tick);
  });

  stage.addEventListener('pointerenter', () => {
    active = true;
  });
}

/* -------------------------------------------------------------------------
   Pointer parallax is the only entrance motion on the page. Content is never
   hidden behind an observer: the index must read in screenshots, print and
   reduced-motion alike.
   ------------------------------------------------------------------------- */
