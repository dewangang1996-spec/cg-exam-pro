import type { QuestionAnswerKey } from './cbtScoring.js';
import {
  auditQuestionBankForPublish,
  createInitialAdminDashboardState,
  type AdminDashboardUiState,
  type AdminTestOverviewItem,
  type QuestionBankAuditSummary,
} from '../ui/adminPortalController.js';
import { createCgDemoTestBundle } from './demoSeed.js';

export function createInitialAdminPortalWithDemo(): {
  dashboard: AdminDashboardUiState;
  demoAudit: QuestionBankAuditSummary;
} {
  const demoBundle = createCgDemoTestBundle('cg-demo-1');

  const answerKeys: QuestionAnswerKey[] = demoBundle.questions.map((q) => ({
    questionId: q.questionId,
    questionType: q.questionType,
    correctKeys: q.correctKeys,
    maxMarks: q.maxMarks,
    negativeMarks: q.negativeMarks,
    isDropped: q.isDropped,
  }));

  const demoAudit = auditQuestionBankForPublish(answerKeys);

  const tests: AdminTestOverviewItem[] = [
    {
      testId: demoBundle.testId,
      title: 'CG GK Mini CBT Mock Test',
      category: 'CG Vyapam / State GK',
      totalQuestions: demoBundle.questions.length,
      cutoffMarks: demoBundle.cutoffMarks,
      resultReleased: demoBundle.resultReleased,
      totalAttempts: demoBundle.leaderboardCandidates.length,
    },
    {
      testId: 'cgpsc-pre-demo',
      title: 'CGPSC Prelims General Studies Practice',
      category: 'CGPSC',
      totalQuestions: 50,
      cutoffMarks: 105,
      resultReleased: false,
      totalAttempts: 0,
    },
  ];

  return {
    dashboard: createInitialAdminDashboardState(tests),
    demoAudit,
  };
}
