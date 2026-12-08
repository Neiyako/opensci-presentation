import type { DemoDefinition } from '../types';
import { demosLines } from './lines';
import { demosParticles } from './particles';
import { demosSpatial } from './spatial';

/* Demo groups are registered here in display order: particles, lines, spatial. */
export const DEMOS: DemoDefinition[] = [...demosParticles, ...demosLines, ...demosSpatial];
