import type { MotionRuntime } from '../../engine/src/motion/types';

export type DemoParam =
  | {
      kind: 'range';
      key: string;
      label: string;
      min: number;
      max: number;
      step?: number;
      value: number;
      format?: (value: number) => string;
    }
  | {
      kind: 'select';
      key: string;
      label: string;
      value: string;
      options: Array<{ value: string; label: string }>;
    }
  | {
      kind: 'buttons';
      key: string;
      label: string;
      value: string;
      options: Array<{ value: string; label: string }>;
    };

export interface DemoContext {
  /** Card body where the demo mounts its own host element. */
  host: HTMLElement;
  /** Fixed-ratio stage element. */
  stage: HTMLElement;
  motion: MotionRuntime;
  reduced: boolean;
}

export interface DemoInstance {
  play(): void;
  pause(): void;
  reset(): void;
  setParam(key: string, value: string | number): void;
  dispose(): void;
}

export interface DemoDefinition {
  id: string;
  title: string;
  latin: string;
  tag: 'CANVAS 2D' | 'WEBGL' | 'SVG' | 'DOM';
  description: string;
  technique: string;
  source: string;
  simulated?: boolean;
  params?: DemoParam[];
  mount(context: DemoContext): DemoInstance;
}
