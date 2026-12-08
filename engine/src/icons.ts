import { svg } from './dom';

const PATHS: Record<string, string[]> = {
  prev: ['M15 18l-6-6 6-6'],
  next: ['M9 18l6-6-6-6'],
  grid: [
    'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  ],
  notes: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z', 'M7 8h10M7 12h7'],
  presenter: ['M2 4h20v13H2z', 'M8 21h8M12 17v4'],
  fullscreen: ['M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3'],
  close: ['M18 6L6 18M6 6l12 12'],
  chevron: ['M6 9l6 6 6-6'],
  play: ['M8 5l11 7-11 7z'],
  pause: ['M8 5h3v14H8zM14 5h3v14h-3z'],
  reset: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5'],
  help: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M9.2 9a3 3 0 1 1 5.6 1.1c-.6 1-2.3 1.4-2.6 2.9', 'M12 17h.01'],
  timer: ['M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M12 9v4l2.5 2.5', 'M9 2h6'],
  link: ['M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1', 'M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1'],
  external: ['M7 17L17 7M9 7h8v8'],
  print: ['M6 9V2h12v7', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v8H6z'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  rotate: ['M21 12a9 9 0 1 1-2.6-6.4', 'M21 3v6h-6'],
  chapters: ['M8 6h13M8 12h13M8 18h13', 'M3.5 6h.01M3.5 12h.01M3.5 18h.01'],
  black: ['M4 5h16v14H4z', 'M9 10h6v4H9z'],
};

export type IconName = keyof typeof PATHS;

export function icon(name: IconName, size = 18, className = 'icon'): SVGElement {
  const el = svg(
    'svg',
    {
      viewBox: '0 0 24 24',
      width: size,
      height: size,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 1.6,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      class: className,
      'aria-hidden': 'true',
      focusable: 'false',
    },
  );
  for (const d of PATHS[name] ?? []) {
    el.append(svg('path', { d }));
  }
  return el;
}
