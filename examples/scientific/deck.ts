import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { problem } from './slides/problem';
import { system } from './slides/system';
import { methods } from './slides/methods';
import { dataSlide } from './slides/data';
import { profile } from './slides/profile';
import { mechanism } from './slides/mechanism';
import { model } from './slides/model';
import { limits } from './slides/limits';
import { conclusions } from './slides/conclusions';
import { repro } from './slides/repro';

export const scientificDeck: DeckOptions = {
  id: 'scientific',
  title: '潮汐边缘的微塑料',
  subtitle: 'MICROPLASTICS AT THE TIDAL EDGE',
  theme: 'scientific',
  badge: 'DEMO DATA / 合成数据',
  start: 'cover',
  slides: [
    cover,
    problem,
    system,
    methods,
    dataSlide,
    profile,
    mechanism,
    model,
    limits,
    conclusions,
    repro,
  ],
};
