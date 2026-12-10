export interface StudentAttemptRecord {
  testId: string;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
}

export interface StudentPerformanceSummary {
  attemptsCount: number;
  totalCorrect: number;
  totalWrong: number;
  totalUnattempted: number;
  accuracyPercent: number;
}

export function buildStudentPerformanceSummary(
  records: StudentAttemptRecord[]
): StudentPerformanceSummary {
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalUnattempted = 0;

  for (const r of records) {
    totalCorrect += Math.max(0, r.correctCount);
    totalWrong += Math.max(0, r.wrongCount);
    totalUnattempted += Math.max(0, r.unattemptedCount);
  }

  const attempted = totalCorrect + totalWrong;
  const accuracyPercent = attempted === 0 ? 0 : Math.round((totalCorrect / attempted) * 100);

  return {
    attemptsCount: records.length,
    totalCorrect,
    totalWrong,
    totalUnattempted,
    accuracyPercent,
  };
}
