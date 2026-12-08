import { MotionOrchestrator } from '../../engine/src/motion/orchestrator';
import {
  detectQualityTier,
  isQualityTier,
  persistMotionEnabled,
  persistTier,
  readMotionEnabled,
} from '../../engine/src/motion/quality';
import type { QualityTier } from '../../engine/src/motion/types';
import { DEMOS } from './demos/index';
import type { DemoDefinition, DemoInstance, DemoParam } from './types';
import './gallery.css';

const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const motion = new MotionOrchestrator({
  tier: detectQualityTier(reducedQuery.matches),
  reduced: reducedQuery.matches,
  enabled: readMotionEnabled(),
});

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const shell = el('div', 'mg-shell');
const head = el('header', 'mg-head');
const headCopy = el('div');
headCopy.append(
  el('div', 'mg-kicker', 'OPENSCI / MOTION DESIGN ENGINE V5'),
  el('h1', 'mg-title', 'Motion Gallery'),
  el('p', 'mg-lede', '15 个真实运行的动态组件：每个都能独立启动、暂停、重置和调参；没有 GIF，没有录屏，没有静态截图冒充动画。'),
);
const status = el('div', 'mg-head__status');
const fpsChip = el('span', 'mg-chip mg-chip--live');
const fpsValue = el('b', undefined, '60');
fpsChip.append(document.createTextNode('FPS '), fpsValue);
const tierChip = el('span', 'mg-chip');
const tierValue = el('b', undefined, motion.tier);
tierChip.append(document.createTextNode('TIER '), tierValue);
const motionChip = el('span', 'mg-chip', motion.enabled ? 'MOTION ON' : 'MOTION OFF');
const reducedChip = el('span', 'mg-chip', motion.reduced ? 'REDUCED ON' : 'REDUCED OFF');
status.append(fpsChip, tierChip, motionChip, reducedChip);
head.append(headCopy, status);

const toolbar = el('div', 'mg-toolbar');
const tierField = el('label', 'mg-field');
tierField.append(document.createTextNode('性能档位'));
const tierSelect = el('select');
for (const tier of ['high', 'balanced', 'lite'] as QualityTier[]) {
  const option = el('option', undefined, tier.toUpperCase());
  option.value = tier;
  option.selected = tier === motion.tier;
  tierSelect.append(option);
}
tierField.append(tierSelect);
const motionBtn = el('button', 'mg-btn');
motionBtn.type = 'button';
motionBtn.textContent = motion.enabled ? '暂停全部' : '恢复全部';
motionBtn.setAttribute('aria-pressed', String(motion.enabled));
const note = el('span', 'mg-note', '真实 Canvas / SVG / WebGL 组件 · 离开视口自动暂停 · 全局开关持久化');
toolbar.append(tierField, motionBtn, note);

const grid = el('div', 'mg-grid');
const foot = el('div', 'mg-foot');
foot.innerHTML =
  '<span>OPENSCI PRESENTATION · MOTION ENGINE / 2026</span><span><a href="./">返回首页</a> · <a href="./examples/robotics/">ORCA-1 演示</a></span>';
shell.append(head, toolbar, grid, foot);
document.getElementById('gallery')?.append(shell);

interface Card {
  def: DemoDefinition;
  node: HTMLElement;
  stage: HTMLElement;
  host: HTMLElement;
  statusEl: HTMLElement;
  instance: DemoInstance | null;
  visible: boolean;
  paused: boolean;
  params: Map<string, string | number>;
  applyParams(): void;
}

const cards: Card[] = [];
let cardSequence = 0;

function paramControl(card: Card, param: DemoParam): HTMLElement {
  const field = el('label', 'mg-param');
  const label = el('span', 'mg-param__label');
  label.append(document.createTextNode(param.label));
  const output =
    param.kind === 'range' ? el('output', undefined, param.format ? param.format(param.value) : String(param.value)) : null;
  if (output) label.append(output);

  if (param.kind === 'range') {
    const input = el('input');
    input.type = 'range';
    input.min = String(param.min);
    input.max = String(param.max);
    input.step = String(param.step ?? 1);
    input.value = String(param.value);
    input.addEventListener('input', () => {
      const value = Number(input.value);
      card.params.set(param.key, value);
      output!.textContent = param.format ? param.format(value) : String(value);
      card.instance?.setParam(param.key, value);
    });
    field.append(label, input);
    return field;
  }

  if (param.kind === 'select') {
    const select = el('select');
    for (const option of param.options) {
      const item = el('option', undefined, option.label);
      item.value = option.value;
      item.selected = option.value === param.value;
      select.append(item);
    }
    select.addEventListener('change', () => {
      card.params.set(param.key, select.value);
      card.instance?.setParam(param.key, select.value);
    });
    field.append(label, select);
    return field;
  }

  const row = el('span', 'mg-param__label');
  const buttons = el('span');
  for (const option of param.options) {
    const button = el('button', 'mg-btn');
    button.type = 'button';
    button.textContent = option.label;
    button.setAttribute('aria-pressed', String(option.value === param.value));
    button.addEventListener('click', () => {
      card.params.set(param.key, option.value);
      for (const sibling of buttons.querySelectorAll('button')) {
        sibling.setAttribute('aria-pressed', String(sibling === button));
      }
      card.instance?.setParam(param.key, option.value);
    });
    buttons.append(button);
  }
  row.append(document.createTextNode(param.label));
  field.append(row, buttons);
  return field;
}

function setStatus(card: Card, state: 'live' | 'paused' | 'off' | 'reduced' | 'idle'): void {
  const text =
    state === 'live'
      ? 'LIVE'
      : state === 'paused'
        ? 'PAUSED'
        : state === 'reduced'
          ? 'REDUCED / 静态'
          : state === 'idle'
            ? 'IDLE'
            : 'MOTION OFF';
  card.statusEl.textContent = text;
  card.statusEl.dataset.state = state;
}

function mountCard(card: Card): void {
  if (card.instance) return;
  card.instance = card.def.mount({
    host: card.host,
    stage: card.stage,
    motion,
    reduced: motion.reduced,
  });
  card.applyParams();
}

function unmountCard(card: Card): void {
  card.instance?.dispose();
  card.instance = null;
  card.host.replaceChildren();
}

function playCard(card: Card): void {
  if (!motion.enabled) {
    setStatus(card, 'off');
    return;
  }
  mountCard(card);
  card.paused = false;
  card.instance?.play();
  setStatus(card, motion.reduced ? 'reduced' : 'live');
}

function pauseCard(card: Card): void {
  card.paused = true;
  card.instance?.pause();
  setStatus(card, 'paused');
}

function buildCard(def: DemoDefinition): Card {
  cardSequence += 1;
  const node = el('article', 'mg-card');
  node.id = `demo-${def.id}`;
  node.dataset.quality = motion.tier;

  const headEl = el('div', 'mg-card__head');
  const titleWrap = el('div');
  titleWrap.append(
    el('div', 'mg-card__no', String(cardSequence).padStart(2, '0')),
    el('h2', 'mg-card__title', def.title),
  );
  titleWrap.querySelector('.mg-card__title')!.append(el('span', undefined, def.latin));
  const tagClass =
    def.tag === 'WEBGL' ? 'mg-tag mg-tag--webgl' : def.tag === 'SVG' ? 'mg-tag mg-tag--svg' : def.tag === 'DOM' ? 'mg-tag mg-tag--dom' : 'mg-tag';
  headEl.append(titleWrap, el('span', tagClass, def.tag));

  const stage = el('div', 'mg-stage');
  const stageLabel = el('span', 'mg-stage__label', def.latin.toUpperCase());
  stage.append(stageLabel);
  if (def.simulated) stage.append(el('span', 'mg-stage__sim', 'SIMULATED'));
  const host = el('div', 'mg-demo');
  stage.append(host);

  const controls = el('div', 'mg-controls');
  const playBtn = el('button', 'mg-btn', 'PLAY');
  playBtn.type = 'button';
  playBtn.dataset.act = 'play';
  const pauseBtn = el('button', 'mg-btn', 'PAUSE');
  pauseBtn.type = 'button';
  pauseBtn.dataset.act = 'pause';
  const resetBtn = el('button', 'mg-btn', 'RESET');
  resetBtn.type = 'button';
  resetBtn.dataset.act = 'reset';
  const spacer = el('span', 'mg-controls__spacer');
  const statusEl = el('span', 'mg-status', 'IDLE');
  statusEl.dataset.state = 'idle';
  controls.append(playBtn, pauseBtn, resetBtn, spacer, statusEl);

  const params = new Map<string, string | number>();
  for (const param of def.params ?? []) params.set(param.key, param.value);
  const paramsEl = el('div', 'mg-params');
  const card: Card = {
    def,
    node,
    stage,
    host,
    statusEl,
    instance: null,
    visible: false,
    paused: false,
    params,
    applyParams: () => {
      for (const [key, value] of card.params) card.instance?.setParam(key, value);
    },
  };
  for (const param of def.params ?? []) paramsEl.append(paramControl(card, param));

  const details = el('details', 'mg-details');
  const summary = el('summary', undefined, '实现说明 / IMPLEMENTATION');
  const body = el('div');
  body.append(el('p', undefined, def.description), el('p', undefined, def.technique), el('code', undefined, def.source));
  details.append(summary, body);

  node.append(headEl, stage, controls, paramsEl, details);
  playBtn.addEventListener('click', () => playCard(card));
  pauseBtn.addEventListener('click', () => pauseCard(card));
  resetBtn.addEventListener('click', () => {
    if (!motion.enabled) {
      setStatus(card, 'off');
      return;
    }
    mountCard(card);
    card.instance?.reset();
    card.paused = false;
    card.instance?.play();
    setStatus(card, motion.reduced ? 'reduced' : 'live');
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        card.visible = entry.isIntersecting;
        if (!motion.enabled) {
          setStatus(card, 'off');
          continue;
        }
        if (card.visible) {
          if (!card.paused) playCard(card);
        } else {
          card.instance?.pause();
          setStatus(card, card.paused ? 'paused' : 'idle');
        }
      }
    },
    { rootMargin: '240px 0px', threshold: 0.05 },
  );
  observer.observe(stage);
  (card as Card & { observer?: IntersectionObserver }).observer = observer;
  return card;
}

for (const def of DEMOS) {
  const card = buildCard(def);
  cards.push(card);
  grid.append(card.node);
}

function syncGlobal(): void {
  tierValue.textContent = motion.tier;
  motionChip.textContent = motion.enabled ? 'MOTION ON' : 'MOTION OFF';
  reducedChip.textContent = motion.reduced ? 'REDUCED ON' : 'REDUCED OFF';
  motionBtn.textContent = motion.enabled ? '暂停全部' : '恢复全部';
  motionBtn.setAttribute('aria-pressed', String(motion.enabled));
  motionBtn.style.borderColor = motion.enabled ? '' : 'rgba(255,100,89,.5)';
  for (const card of cards) {
    card.node.dataset.quality = motion.tier;
    if (!motion.enabled) {
      card.instance?.pause();
      setStatus(card, 'off');
    } else if (motion.reduced) {
      if (card.visible) mountCard(card);
      setStatus(card, 'reduced');
    } else if (card.visible && !card.paused && card.instance) {
      card.instance.play();
      setStatus(card, 'live');
    }
  }
}

tierSelect.addEventListener('change', () => {
  const value = tierSelect.value;
  if (!isQualityTier(value)) return;
  persistTier(value);
  motion.setTier(value);
  for (const card of cards) {
    const wasVisible = card.visible;
    unmountCard(card);
    if (wasVisible) {
      mountCard(card);
      if (!card.paused) card.instance?.play();
    }
  }
  syncGlobal();
});

motionBtn.addEventListener('click', () => {
  const next = !motion.enabled;
  motion.setEnabled(next);
  persistMotionEnabled(next);
  syncGlobal();
});

window.addEventListener('opensci:motionchange', syncGlobal);
window.setInterval(() => {
  fpsValue.textContent = String(motion.fps);
}, 500);

syncGlobal();
