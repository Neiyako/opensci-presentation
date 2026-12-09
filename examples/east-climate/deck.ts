import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { method } from './slides/method';
import { space } from './slides/space';
import { season } from './slides/season';
import { extremes } from './slides/extremes';
import { daily } from './slides/daily';
import { global } from './slides/global';
import { limits } from './slides/limits';
import { implications } from './slides/implications';
import { close } from './slides/close';

export const eastClimateDeck: DeckOptions = {
  id: 'east-climate',
  title: '华东地区气温变化',
  subtitle: '2024 实况与全球背景',
  theme: 'east-climate',
  badge: 'REAL DATA / ERA5 + GISTEMP',
  start: 'cover',
  slides: [
    cover,
    method,
    space,
    season,
    extremes,
    daily,
    global,
    limits,
    implications,
    close,
  ],
};
