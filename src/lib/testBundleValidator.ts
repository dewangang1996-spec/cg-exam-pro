import type { ReferenceTestBundle } from './referenceStore.js';

export interface TestBundleValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateTestBundle(bundle: ReferenceTestBundle): TestBundleValidationResult {
  const errors: string[] = [];

  if (!bundle.testId || !bundle.testId.trim()) {
    errors.push('Missing testId');
  }

  if (bundle.durationMs <= 0) {
    errors.push('durationMs must be greater than 0');
  }

  if (!Array.isArray(bundle.questions) || bundle.questions.length === 0) {
    errors.push('Bundle must contain at least one question');
  } else {
    const seenIds = new Set<string>();
    for (const q of bundle.questions) {
      if (!q.questionId || !q.questionId.trim()) {
        errors.push('Question missing questionId');
      } else if (seenIds.has(q.questionId)) {
        errors.push(`Duplicate questionId: ${q.questionId}`);
      } else {
        seenIds.add(q.questionId);
      }

      if (!q.isDropped && (!Array.isArray(q.correctKeys) || q.correctKeys.length === 0)) {
        errors.push(`Non-dropped question ${q.questionId || 'unknown'} missing correctKeys`);
      }

      if (q.maxMarks <= 0) {
        errors.push(`Question ${q.questionId || 'unknown'} maxMarks must be positive`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
