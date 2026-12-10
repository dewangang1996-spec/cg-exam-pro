export interface MarkingRule {
  correctMarks: number;
  wrongPenalty: number;
}

export interface NetScoreResult {
  correctCount: number;
  wrongCount: number;
  positiveMarks: number;
  penaltyMarks: number;
  netScore: number;
}

export function calculateNetScore(
  correctCount: number,
  wrongCount: number,
  rule: MarkingRule = { correctMarks: 1, wrongPenalty: 0.25 }
): NetScoreResult {
  const safeCorrect = Math.max(0, correctCount);
  const safeWrong = Math.max(0, wrongCount);
  const safePositiveUnit = Math.max(0, rule.correctMarks);
  const safePenaltyUnit = Math.max(0, rule.wrongPenalty);

  const positiveMarks = Number((safeCorrect * safePositiveUnit).toFixed(4));
  const penaltyMarks = Number((safeWrong * safePenaltyUnit).toFixed(4));
  const netScore = Number((positiveMarks - penaltyMarks).toFixed(4));

  return {
    correctCount: safeCorrect,
    wrongCount: safeWrong,
    positiveMarks,
    penaltyMarks,
    netScore,
  };
}
