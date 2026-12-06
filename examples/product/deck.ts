import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { problem } from './slides/problem';
import { insight } from './slides/insight';
import { product } from './slides/product';
import { flow } from './slides/flow';
import { map } from './slides/map';
import { workflow } from './slides/workflow';
import { market } from './slides/market';
import { business } from './slides/business';
import { competition } from './slides/competition';
import { close } from './slides/close';

export const productDeck: DeckOptions = {
  id: 'product',
  title: 'Aperture 空间知识工作台',
  subtitle: 'PRODUCT NARRATIVE · SPATIAL KNOWLEDGE',
  theme: 'product',
  badge: 'PROTOTYPE / 演示数据',
  start: 'cover',
  slides: [cover, problem, insight, product, flow, map, workflow, market, business, competition, close],
};
