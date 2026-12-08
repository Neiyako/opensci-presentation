import type { DeckOptions, SlideAmbient, SlideMeta } from '../../engine/src';
import { cover } from './slides/cover';
import { mission } from './slides/mission';
import { architecture } from './slides/architecture';
import { hardware } from './slides/hardware';
import { sensors } from './slides/sensors';
import { perception } from './slides/perception';
import { slam } from './slides/slam';
import { planning } from './slides/planning';
import { control } from './slides/control';
import { timing } from './slides/timing';
import { validation } from './slides/validation';
import { roadmap } from './slides/roadmap';

const AMBIENT: Record<string, SlideAmbient> = {
  cover: { mode: 'nebula', opacity: 0.55 },
  mission: { mode: 'waves', opacity: 0.34 },
  architecture: { mode: 'grid', opacity: 0.36 },
  hardware: { mode: 'lightfield', opacity: 0.34 },
  sensors: { mode: 'noise', opacity: 0.3 },
  perception: { mode: 'grid', opacity: 0.28 },
  slam: { mode: 'waves', opacity: 0.26 },
  planning: { mode: 'grid', opacity: 0.28 },
  control: { mode: 'lightfield', opacity: 0.3 },
  timing: { mode: 'blobs', opacity: 0.28 },
  validation: { mode: 'mesh', opacity: 0.24 },
  roadmap: { mode: 'aurora', opacity: 0.42 },
};

const withAmbient = (slide: SlideMeta): SlideMeta => ({
  ...slide,
  ambient: AMBIENT[slide.id] ?? slide.ambient,
});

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
    planning,
    control,
    timing,
    validation,
    roadmap,
  ].map(withAmbient),
};
