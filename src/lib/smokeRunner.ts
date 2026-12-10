import { runDemoSmokeCheck, type SmokeCheckSummary } from './smokeCheck.js';

export function executeSmokeCheckAndFormat(nowMs = Date.now()): {
  summary: SmokeCheckSummary;
  formattedLine: string;
} {
  const summary = runDemoSmokeCheck(nowMs);
  const formattedLine = summary.allPassed
    ? `PASS: start=${summary.startStatus}, sync=${summary.syncStatus}, submit=${summary.submitStatus}, lb=${summary.leaderboardStatus}, score=${summary.submittedScore}`
    : `FAIL: start=${summary.startStatus}, sync=${summary.syncStatus}, submit=${summary.submitStatus}, lb=${summary.leaderboardStatus}, score=${summary.submittedScore}`;

  return { summary, formattedLine };
}
