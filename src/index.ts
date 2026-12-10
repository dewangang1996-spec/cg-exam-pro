export * from './lib/index.js';
export * from './api/index.js';
export * from './routes/v1Router.js';
export * from './ui/index.js';

export const CG_EXAM_PRO_LAYERS = [
  'lib',
  'api',
  'routes',
  'ui',
] as const;

export type CgExamProLayer = (typeof CG_EXAM_PRO_LAYERS)[number];
