import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { statement } from './slides/statement';
import { antiTemplate } from './slides/anti-template';
import { pipeline } from './slides/pipeline';
import { numbers } from './slides/numbers';
import { benchmarks } from './slides/benchmarks';
import { evidence } from './slides/evidence';
import { qa } from './slides/qa';
import { runtime } from './slides/runtime';
import { close } from './slides/close';

export const proofDeck: DeckOptions = {
  id: 'journal',
  title: '演示不是模板',
  subtitle: 'A DECK IS A FRONTEND ARTIFACT',
  theme: 'journal',
  badge: 'SYSTEM DEMO / 仓库事实',
  start: 'cover',
  slides: [
    cover,
    statement,
    antiTemplate,
    pipeline,
    numbers,
    benchmarks,
    evidence,
    qa,
    runtime,
    close,
  ],
};
