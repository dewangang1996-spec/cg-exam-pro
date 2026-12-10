export * from './cbtService.js';
export * from './ledgerService.js';
export * from './privacyService.js';
export * from './leaderboardService.js';

export const API_SERVICE_MODULES = [
  'cbtService',
  'ledgerService',
  'privacyService',
  'leaderboardService',
] as const;

export type ApiServiceModuleName = (typeof API_SERVICE_MODULES)[number];
