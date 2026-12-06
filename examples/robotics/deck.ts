import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { mission } from './slides/mission';
import { architecture } from './slides/architecture';
import { hardware } from './slides/hardware';
import { sensors } from './slides/sensors';
import { perception } from './slides/perception';
import { slam } from './slides/slam';
import { control } from './slides/control';
import { timing } from './slides/timing';
import { validation } from './slides/validation';
import { roadmap } from './slides/roadmap';

export const roboticsDeck: DeckOptions = {
  id: 'robotics',
  title: 'ORCA-1 自主巡检机器人',
  subtitle: 'SYSTEMS DEFENSE · AUTONOMOUS INSPECTION',
  theme: 'robotics',
  badge: 'SIMULATED / 设计目标与仿真',
  start: 'cover',
  slides: [
    cover,
    mission,
    architecture,
    hardware,
    sensors,
    perception,
    slam,
    control,
    timing,
    validation,
    roadmap,
  ],
};
