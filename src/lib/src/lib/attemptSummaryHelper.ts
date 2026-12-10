export interface AttemptProgressInput {
  attemptId: string;
  testId: string;
  totalQuestions: number;
  answeredQuestions: number;
  score?: number;
}

export interface AttemptProgressSummary {
  attemptId: string;
  testId: string;
  totalQuestions: number;
  answeredQuestions: number;
  unansweredQuestions: number;
  completionPercent: number;
  score: number | null;
}

export function buildAttemptProgressSummary(input: AttemptProgressInput): AttemptProgressSummary {
  const safeTotal = Math.max(0, input.totalQuestions);
  const safeAnswered = Math.max(0, Math.min(safeTotal, input.answeredQuestions));
  const unansweredQuestions = safeTotal - safeAnswered;
  const completionPercent = safeTotal === 0 ? 0 : Math.round((safeAnswered / safeTotal) * 100);

  return {
    attemptId: input.attemptId,
    testId: input.testId,
    totalQuestions: safeTotal,
    answeredQuestions: safeAnswered,
    unansweredQuestions,
    completionPercent,
    score: typeof input.score === 'number' ? input.score : null,
  };
}
