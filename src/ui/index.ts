export * from './cbtPortalController.js';
export * from './adminPortalController.js';

export const UI_CONTROLLER_MODULES = [
  'cbtPortalController',
  'adminPortalController',
] as const;

export type UiControllerModuleName = (typeof UI_CONTROLLER_MODULES)[number];
