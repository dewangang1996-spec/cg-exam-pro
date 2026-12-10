export interface LegacyAttemptRecord {
  attemptId: string;
  userId: string;
  testId: string;
  attemptNumber?: number;
  sessionEpoch?: number;
  status?: string;
}

export interface NormalizedAttemptRecord {
  attemptId: string;
  userId: string;
  testId: string;
  attemptNumber: number;
  sessionEpoch: number;
  status: string;
  migrated: boolean;
}

export interface BackfillSummary {
  totalScanned: number;
  updatedCount: number;
  skippedCount: number;
}

export function chunkArray<T>(items: readonly T[], chunkSize: number): T[][] {
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
    throw new Error(`INVALID_CHUNK_SIZE: chunkSize must be a positive integer, got ${chunkSize}`);
  }
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

export function normalizeLegacyAttempt(record: LegacyAttemptRecord): NormalizedAttemptRecord {
  if (!record.attemptId || !record.userId || !record.testId) {
    throw new Error('INVALID_LEGACY_ATTEMPT: attemptId, userId, and testId are required');
  }

  const hasValidAttemptNumber =
    typeof record.attemptNumber === 'number' &&
    Number.isInteger(record.attemptNumber) &&
    record.attemptNumber >= 1;

  const hasValidEpoch =
    typeof record.sessionEpoch === 'number' &&
    Number.isInteger(record.sessionEpoch) &&
    record.sessionEpoch >= 1;

  const hasValidStatus = typeof record.status === 'string' && record.status.trim().length > 0;

  const attemptNumber = hasValidAttemptNumber ? (record.attemptNumber as number) : 1;
  const sessionEpoch = hasValidEpoch ? (record.sessionEpoch as number) : 1;
  const status = hasValidStatus ? (record.status as string).trim() : 'SUBMITTED';

  const migrated = !hasValidAttemptNumber || !hasValidEpoch || !hasValidStatus;

  return {
    attemptId: record.attemptId,
    userId: record.userId,
    testId: record.testId,
    attemptNumber,
    sessionEpoch,
    status,
    migrated,
  };
}

export function planAttemptBackfill(
  records: readonly LegacyAttemptRecord[],
  batchSize = 250
): {
  batches: NormalizedAttemptRecord[][];
  summary: BackfillSummary;
} {
  const normalizedAll = records.map(normalizeLegacyAttempt);
  let updatedCount = 0;
  let skippedCount = 0;

  for (const item of normalizedAll) {
    if (item.migrated) {
      updatedCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  const batches = chunkArray(normalizedAll, batchSize);

  return {
    batches,
    summary: {
      totalScanned: records.length,
      updatedCount,
      skippedCount,
    },
  };
}
