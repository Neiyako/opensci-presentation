import katex from 'katex';
import 'katex/dist/katex.min.css';
import { h } from './dom';

export function renderMath(
  el: HTMLElement,
  tex: string,
  displayMode = false,
): void {
  try {
    katex.render(tex, el, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch (error) {
    el.textContent = tex;
    el.classList.add('math-error');
    console.error('[opensci] KaTeX render failed', error);
  }
}

export function mathBlock(tex: string, displayMode = true): HTMLElement {
  const el = h('div', { class: displayMode ? 'math math--block' : 'math' });
  renderMath(el, tex, displayMode);
  return el;
}
