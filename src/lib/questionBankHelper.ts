import type { ReferenceTestBundle } from './referenceStore.js';

export interface QuestionBundleSummary {
  testId: string;
  totalQuestions: number;
  activeQuestions: number;
  droppedQuestions: number;
  totalMaxMarks: number;
}

export function summarizeQuestionBundle(bundle: ReferenceTestBundle): QuestionBundleSummary {
  let activeQuestions = 0;
  let droppedQuestions = 0;
  let totalMaxMarks = 0;

  for (const q of bundle.questions) {
    if (q.isDropped) {
      droppedQuestions += 1;
    } else {
      activeQuestions += 1;
      totalMaxMarks += q.maxMarks;
    }
  }

  return {
    testId: bundle.testId,
    totalQuestions: bundle.questions.length,
    activeQuestions,
    droppedQuestions,
    totalMaxMarks,
  };
}
