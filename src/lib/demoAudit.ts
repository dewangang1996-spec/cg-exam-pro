import { createInitialAdminPortalWithDemo } from './adminSeed.js';
import { executeSmokeCheckAndFormat } from './smokeRunner.js';

export function runCombinedDemoAudit(nowMs = Date.now()) {
  const portalSeed = createInitialAdminPortalWithDemo();
  const smoke = executeSmokeCheckAndFormat(nowMs);

  return {
    smokeLine: smoke.formattedLine,
    smokePassed: smoke.summary.allPassed,
    publishedTestsCount: portalSeed.dashboard.publishedTestsCount,
    draftTestsCount: portalSeed.dashboard.draftTestsCount,
    demoAuditReady: portalSeed.demoAudit.isReadyForPublish,
  };
}
