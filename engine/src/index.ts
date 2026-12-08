export * from './types';
export { Deck, mountDeck } from './deck';
export {
  h,
  svg,
  qs,
  qsa,
  clamp,
  nextFrame,
  formatTime,
  readToken,
  parseHashIndex,
} from './dom';
export { icon } from './icons';
export {
  animate,
  countUp,
  drawSVGLine,
  prepareReveal,
  runReveal,
  prefersReducedMotion,
  EASE_OUT,
  EASE_IN_OUT,
} from './motion';
export { createChart, chartTokens, axisStyle, tooltipStyle, echarts } from './charts';
export type { ChartTokens, ChartInstance } from './charts';
export { renderMath, mathBlock } from './math';
export {
  collectSteps,
  prepareSteps,
  revealStep,
  hideStep,
  revealAllSteps,
} from './steps';
export { createStage, webglAvailable } from './three';
export type { Stage, StageOptions } from './three';
export {
  particleField,
  shaderBackground,
  wireObject,
  dataSculpture,
  dotSphere,
  networkField,
} from './scenes';
export type {
  SceneOptions,
  SceneHandle,
  ParticleFieldOptions,
  WireOptions,
  DataSculptureOptions,
  DotSphereOptions,
  NetworkNode,
  NetworkEdge,
} from './scenes';
export {
  tabs,
  disclosure,
  revealAnswer,
  rangeControl,
  compareSlider,
  hotspots,
  lightbox,
  stepper,
  timeline,
} from './interact';
export type {
  TabItem,
  TabsOptions,
  TabsApi,
  RevealApi,
  RangeOptions,
  RangeApi,
  CompareOptions,
  Hotspot,
  LightboxApi,
  StepItem,
  StepperOptions,
  StepperApi,
  TimelineItem,
  TimelineOptions,
} from './interact';

/* ---------------------------------------------------------- motion engine */

export * from './motion/types';
export { MotionOrchestrator } from './motion/orchestrator';
export type { OrchestratorOptions } from './motion/orchestrator';
export {
  TIER_LIMITS,
  TIER_STORAGE_KEY,
  MOTION_STORAGE_KEY,
  detectQualityTier,
  readQualityOverride,
  readMotionEnabled,
  persistMotionEnabled,
  persistTier,
  isQualityTier,
  tierValue,
  scaleCount,
  dprCap,
} from './motion/quality';
export { createSurface, cssColor, rgba, mixColor, withAlpha } from './motion/surface';
export type { SurfaceHandle, SurfaceOptions } from './motion/surface';
export { createParticles } from './motion/particles';
export type {
  ParticleMode,
  ParticleConfig,
  ParticleHandle,
  MorphConfig,
  ScientificData,
} from './motion/particles';
export {
  drawPaths,
  flowingPath,
  networkLines,
  geometricLines,
} from './motion/lines';
export type {
  SvgDrawOptions,
  NetworkLineNode,
  NetworkLinesOptions,
  GeometricMode,
  GeometricLinesOptions,
} from './motion/lines';
export { ambientBackground, mountAmbient } from './motion/background';
export type { AmbientMode, AmbientOptions, AmbientHandle } from './motion/background';
export { kineticText } from './motion/kinetic';
export type { KineticSplit, KineticVariant, KineticOptions, KineticHandle } from './motion/kinetic';
export { createScrollMotion } from './motion/scroll';
export type { ScrollController, ScrollTargetOptions } from './motion/scroll';
export { pointerParallax, clickRipple, hoverMagnet, dragFeedback } from './motion/interaction';
export type { ParallaxOptions } from './motion/interaction';

export { playCinematicTransition } from './motion/cinematic';
export type { CinematicName, CinematicOptions, CinematicPlayback } from './motion/cinematic';
export { flowCurves, connectionNetwork3D } from './motion/three-lines';
export type { FlowCurvesOptions, ThreeNetworkOptions } from './motion/three-lines';
