import './styles/presenter.css';
import { formatTime, h, qs } from './dom';
import { icon } from './icons';
import type { PresenterCommand, PresenterState } from './types';

const params = new URLSearchParams(location.search);
const deckId = params.get('deck') || 'opensci';
const deckTitle = params.get('title') || 'OpenSci Presentation';
const channelName = `opensci:${deckId}`;

const channel = new BroadcastChannel(channelName);
let state: PresenterState | null = null;
let receivedAt = performance.now();
let connected = false;

const app = qs<HTMLElement>(document, '#app');
app.className = 'presenter';

const statusDot = h('span', { class: 'presenter__dot' });
const statusText = h('span', null, '等待演示窗口…');
const status = h('div', { class: 'presenter__status' }, statusDot, statusText);

const timerEl = h('div', { class: 'presenter__timer' }, '00:00');
const timerState = h('span', { class: 'presenter__timer-state' }, '未开始');
const startBtn = h(
  'button',
  {
    class: 'presenter__btn presenter__btn--primary',
    type: 'button',
    onclick: () => send(state?.running ? 'timer:pause' : 'timer:start'),
  },
  icon('play', 15),
  ' 开始',
);
const resetBtn = h(
  'button',
  {
    class: 'presenter__btn',
    type: 'button',
    onclick: () => send('timer:reset'),
  },
  icon('reset', 15),
  ' 重置',
);

const counterEl = h('div', { class: 'presenter__counter' }, '— / —');
const chapterEl = h('div', { class: 'presenter__chapter' }, 'OPENSCI PRESENTER');
const stepEl = h('div', { class: 'presenter__step' }, 'STEP —/—');
const titleEl = h('h2', { class: 'presenter__slide-title' }, '等待演示开始');
const screenEl = h('div', { class: 'presenter__screen' }, 'SCREEN · LIVE');
const notesEl = h('div', { class: 'presenter__notes' }, '请从演示窗口按 P 打开演讲者窗口。');
const nextTitleEl = h('div', { class: 'presenter__next-title' }, '—');
const nextNotesEl = h('div', { class: 'presenter__next-notes' }, '');
const clockEl = h('div', { class: 'presenter__clock' }, '--:--');
const progressEl = h('span', { class: 'presenter__progress' });
const progressBar = h('div', { class: 'presenter__progress-track' }, progressEl);
const blackBtn = h(
  'button',
  {
    class: 'presenter__btn',
    type: 'button',
    'aria-pressed': 'false',
    onclick: () => send('black'),
  },
  icon('black', 15),
  ' 黑屏',
);

type CommandName =
  | 'advance'
  | 'retreat'
  | 'first'
  | 'last'
  | 'black'
  | 'timer:start'
  | 'timer:pause'
  | 'timer:reset';

const makeNav = (name: 'prev' | 'next' | 'first' | 'last', label: string, cmd: CommandName) =>
  h(
    'button',
    {
      class: 'presenter__nav',
      type: 'button',
      'aria-label': label,
      onclick: () => send(cmd),
    },
    icon(name === 'first' ? 'prev' : name === 'last' ? 'next' : name, 18),
  );

const nav = h(
  'div',
  { class: 'presenter__nav-group' },
  makeNav('first', '第一页', 'first'),
  makeNav('prev', '上一步', 'retreat'),
  makeNav('next', '下一步', 'advance'),
  makeNav('last', '最后一页', 'last'),
);

const hint = h(
  'div',
  { class: 'presenter__hint' },
  h('strong', null, '没有收到演示状态？'),
  h('span', null, '请在演示窗口按 P，或确认两个窗口都通过 http://127.0.0.1 访问。'),
);

app.append(
  h(
    'header',
    { class: 'presenter__head' },
    h(
      'div',
      { class: 'presenter__brand' },
      h('span', { class: 'presenter__mark' }, 'OPENSCI'),
      h('span', { class: 'presenter__sep' }, '/'),
      h('span', null, 'PRESENTER'),
    ),
    h('div', { class: 'presenter__head-right' }, clockEl, status),
  ),
  h(
    'div',
    { class: 'presenter__layout' },
    h(
      'section',
      { class: 'presenter__main' },
      h(
        'div',
        { class: 'presenter__meta' },
        counterEl,
        stepEl,
        chapterEl,
        h('span', { class: 'presenter__deck-title' }, deckTitle),
      ),
      titleEl,
      h('div', { class: 'presenter__screen-row' }, screenEl, progressBar),
      notesEl,
    ),
    h(
      'aside',
      { class: 'presenter__side' },
      h(
        'div',
        { class: 'presenter__timer-card' },
        h('span', { class: 'presenter__label' }, 'ELAPSED / 演讲计时'),
        timerEl,
        timerState,
        h('div', { class: 'presenter__timer-actions' }, startBtn, resetBtn, blackBtn),
      ),
      h(
        'div',
        { class: 'presenter__next' },
        h('span', { class: 'presenter__label' }, 'NEXT / 下一页'),
        nextTitleEl,
        nextNotesEl,
      ),
      nav,
      hint,
    ),
  ),
  h(
    'footer',
    { class: 'presenter__foot' },
    h('span', null, '方向键 / Space 步进翻页 · T 计时 · R 重置 · B 黑屏'),
    h('span', null, '此窗口保持置顶更便于现场使用'),
  ),
);

channel.postMessage({ type: 'hello' } satisfies PresenterCommand);
channel.addEventListener('message', (event: MessageEvent) => {
  const data = event.data as PresenterState | undefined;
  if (!data || data.type !== 'state') return;
  state = data;
  receivedAt = performance.now();
  connected = true;
  status.classList.add('is-connected');
  statusText.textContent = '已连接演示窗口';
  hint.hidden = true;
  render();
});

function send(cmd: CommandName): void {
  channel.postMessage({ type: 'cmd', cmd } satisfies PresenterCommand);
}

function displayedElapsed(): number {
  if (!state) return 0;
  return state.running ? state.elapsed + (performance.now() - receivedAt) : state.elapsed;
}

function render(): void {
  if (!state) return;
  counterEl.textContent = `${String(state.index + 1).padStart(2, '0')} / ${String(state.total).padStart(2, '0')}`;
  chapterEl.textContent = state.chapter;
  titleEl.textContent = state.slideTitle;
  nextTitleEl.textContent = state.nextTitle;
  nextNotesEl.textContent = state.nextNotes;
  stepEl.textContent =
    state.steps > 0 ? `STEP ${state.step}/${state.steps}` : 'STEP —';
  stepEl.classList.toggle('is-active', state.steps > 0 && state.step > 0);
  screenEl.textContent = state.black ? 'SCREEN · BLACK' : 'SCREEN · LIVE';
  screenEl.classList.toggle('is-black', state.black);
  progressEl.style.width = `${(state.index + 1) / state.total * 100}%`;
  blackBtn.setAttribute('aria-pressed', String(state.black));
  blackBtn.classList.toggle('is-active', state.black);
  clockEl.textContent = state.clock;

  const blocks = state.notes.trim()
    ? state.notes.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean)
    : ['此页没有备注。'];
  notesEl.replaceChildren(
    ...blocks.map((block) => {
      const lines = block.split('\n').map((line) => line.trim());
      if (lines.every((line) => line.startsWith('- '))) {
        return h(
          'ul',
          null,
          ...lines.map((line) => h('li', null, line.slice(2))),
        );
      }
      return h('p', null, block);
    }),
  );

  timerState.textContent = state.running
    ? '计时中'
    : state.timerStarted
      ? '已暂停'
      : '未开始';
  startBtn.replaceChildren(
    icon(state.running ? 'pause' : 'play', 15),
    state.running ? ' 暂停' : state.timerStarted ? ' 继续' : ' 开始',
  );
}

function clockNow(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

setInterval(() => {
  timerEl.textContent = formatTime(displayedElapsed());
  if (!state) clockEl.textContent = clockNow();
}, 250);

window.setTimeout(() => {
  if (!connected) {
    statusText.textContent = '未连接';
    hint.hidden = false;
  }
}, 2600);

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
    return;
  }
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'arrowright' || key === 'pagedown') {
    event.preventDefault();
    send('advance');
  } else if (key === 'arrowleft' || key === 'arrowup' || key === 'pageup') {
    event.preventDefault();
    send('retreat');
  } else if (key === 'home') {
    send('first');
  } else if (key === 'end') {
    send('last');
  } else if (key === 'b') {
    send('black');
  } else if (key === 't') {
    send(state?.running ? 'timer:pause' : 'timer:start');
  } else if (key === 'r') {
    send('timer:reset');
  }
});

window.addEventListener('pagehide', () => channel.close());
