import type { DeckOptions } from '../../engine/src';
import { sxCover } from './slides/sx-cover';
import { sxTime } from './slides/sx-time';
import { sxSampling } from './slides/sx-sampling';
import { sxConvolution } from './slides/sx-convolution';
import { sxFrequency } from './slides/sx-frequency';
import { sxLaplace } from './slides/sx-laplace';
import { sxSystems } from './slides/sx-systems';
import { sxClose } from './slides/sx-close';

export const signalsDeck: DeckOptions = {
  id: 'signals',
  title: '同一个世界，六种写法',
  subtitle: 'SIGNALS & SYSTEMS · SIX VISUAL LANGUAGES',
  theme: 'signals',
  badge: '课程汇报 / 信号原生版',
  start: 'cover',
  slides: [sxCover, sxTime, sxSampling, sxConvolution, sxFrequency, sxLaplace, sxSystems, sxClose],
};
