import type { TransitionName } from './types';
import { EASE_IN_OUT, EASE_OUT } from './motion';

export interface TransitionSpec {
  enter: Keyframe[];
  leave: Keyframe[];
  duration: number;
  easing: string;
}

export const TRANSITIONS: Record<Exclude<TransitionName, 'none'>, TransitionSpec> = {
  fade: {
    enter: [{ opacity: 0 }, { opacity: 1 }],
    leave: [{ opacity: 1 }, { opacity: 0 }],
    duration: 520,
    easing: EASE_OUT,
  },
  'push-left': {
    enter: [
      { transform: 'translateX(100%)', opacity: 0.6 },
      { transform: 'translateX(0)', opacity: 1 },
    ],
    leave: [
      { transform: 'translateX(0)', opacity: 1 },
      { transform: 'translateX(-26%)', opacity: 0.35 },
    ],
    duration: 680,
    easing: EASE_IN_OUT,
  },
  'push-up': {
    enter: [
      { transform: 'translateY(100%)', opacity: 0.7 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    leave: [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-14%)', opacity: 0.4 },
    ],
    duration: 680,
    easing: EASE_IN_OUT,
  },
  mask: {
    enter: [
      { clipPath: 'inset(0 100% 0 0)' },
      { clipPath: 'inset(0 0 0 0)' },
    ],
    leave: [
      { clipPath: 'inset(0 0 0 0)', opacity: 1 },
      { clipPath: 'inset(0 0 0 0)', opacity: 0.55 },
    ],
    duration: 760,
    easing: EASE_IN_OUT,
  },
  zoom: {
    enter: [
      { transform: 'scale(1.075)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    leave: [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(0.965)', opacity: 0 },
    ],
    duration: 620,
    easing: EASE_OUT,
  },
  blur: {
    enter: [
      { filter: 'blur(20px)', opacity: 0, transform: 'scale(1.015)' },
      { filter: 'blur(0px)', opacity: 1, transform: 'scale(1)' },
    ],
    leave: [
      { filter: 'blur(0px)', opacity: 1 },
      { filter: 'blur(14px)', opacity: 0 },
    ],
    duration: 700,
    easing: EASE_OUT,
  },
  spatial: {
    enter: [
      {
        transform: 'perspective(1600px) rotateY(-9deg) translateZ(-160px) translateX(7%)',
        opacity: 0,
      },
      {
        transform: 'perspective(1600px) rotateY(0deg) translateZ(0) translateX(0)',
        opacity: 1,
      },
    ],
    leave: [
      {
        transform: 'perspective(1600px) rotateY(0deg) translateZ(0)',
        opacity: 1,
      },
      {
        transform: 'perspective(1600px) rotateY(6deg) translateZ(-120px)',
        opacity: 0,
      },
    ],
    duration: 780,
    easing: EASE_IN_OUT,
  },
};
