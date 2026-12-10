import type { OptionKey } from './cbtShuffle.js';

export type QuestionType =
  | 'SINGLE_MCQ'
  | 'MULTIPLE_CORRECT'
  | 'NUMERICAL'
  | 'ASSERTION_REASON'
  | 'STATEMENT_BASED'
  | 'MATCH_THE_FOLLOWING'
  | 'CHRONOLOGICAL_ORDER'
  | 'TRUE_FALSE'
  | 'FILL_IN_BLANK'
  | 'CASE_STUDY_MCQ';

export type EvaluationOutcome =
  | 'CORRECT'
  | 'WRONG'
  | 'UNATTEMPTED'
  | 'PARTIAL'
  | 'DROPPED_COMPENSATED';

export interface QuestionAnswerKey {
  questionId: string;
  questionType: QuestionType;
  maxMarks: number;
  negativeMarks: number;
  isDropped?: boolean;
  correctKeys?: readonly OptionKey[];
  numericalRange?: {
    minInclusive: number;
    maxInclusive: number;
  };
  exactTextAnswers?: readonly string[];
  caseSensitiveText?: boolean;
}

export interface StudentAnswerPayload {
  questionId: string;
  selectedKeys?: readonly string[];
  numericalInput?: string | null;
  textInput?: string | null;
}

export interface EvaluatedQuestionItem {
  questionId: string;
  outcome: EvaluationOutcome;
  rawMarksAwarded: number;
  marksAwarded: number;
  maxMarks: number;
}

export interface AttemptScoreSummary {
  totalScore: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  accuracyPercent: number;
  passedOverallCutoff: boolean;
  items: EvaluatedQuestionItem[];
}

const VALID_OPTION_KEYS: ReadonlySet<string> = new Set<OptionKey>(['A', 'B', 'C', 'D', 'E']);
const NUMERICAL_REGEX = /^[+-]?(\d+(?:\.\d{1,4})?|\.\d{1,4})$/;
const SCALE_FACTOR = 10000;

function roundTo2Decimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function validateAndNormalizeKeys(keys: readonly string[] | undefined): OptionKey[] {
  if (!keys || keys.length === 0) {
    return [];
  }
  const seen = new Set<OptionKey>();
  for (const rawKey of keys) {
    if (!VALID_OPTION_KEYS.has(rawKey)) {
      throw new Error(`INVALID_OPTION_KEYS: invalid key "${rawKey}"`);
    }
    const typedKey = rawKey as OptionKey;
    if (seen.has(typedKey)) {
      throw new Error(`INVALID_OPTION_KEYS: duplicate key "${typedKey}"`);
    }
    seen.add(typedKey);
  }
  return Array.from(seen);
}

function parseScaledNumerical(raw: string): number {
  const trimmed = raw.trim();
  if (!NUMERICAL_REGEX.test(trimmed)) {
    throw new Error(`INVALID_NUMERICAL_FORMAT: "${raw}"`);
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new Error(`INVALID_NUMERICAL_FORMAT: non-finite "${raw}"`);
  }
  return Math.round(parsed * SCALE_FACTOR);
}

function arraysEqualUnordered(a: readonly OptionKey[], b: readonly OptionKey[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const setA = new Set(a);
  if (setA.size !== b.length) {
    return false;
  }
  for (const item of b) {
    if (!setA.has(item)) {
      return false;
    }
  }
  return true;
}

export function evaluateAttempt(
  questions: readonly QuestionAnswerKey[],
  answersByQuestionId: ReadonlyMap<string, StudentAnswerPayload>,
  cutoffMarks: number
): AttemptScoreSummary {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('EMPTY_QUESTION_SET: cannot evaluate attempt with zero questions');
  }

  let originalMaxMarks = 0;
  let theoreticalMinScore = 0;
  let rawTotalScore = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  const items: EvaluatedQuestionItem[] = [];

  for (const q of questions) {
    const penaltyMagnitude = Math.abs(q.negativeMarks);
    if (q.isDropped === true) {
      rawTotalScore += q.maxMarks;
      correctCount += 1;
      items.push({
        questionId: q.questionId,
        outcome: 'DROPPED_COMPENSATED',
        rawMarksAwarded: q.maxMarks,
        marksAwarded: q.maxMarks,
        maxMarks: q.maxMarks,
      });
      continue;
    }

    originalMaxMarks += q.maxMarks;
    theoreticalMinScore -= penaltyMagnitude;

    const studentAns = answersByQuestionId.get(q.questionId);
    const normalizedKeys = validateAndNormalizeKeys(studentAns?.selectedKeys);
    const trimmedNum =
      studentAns?.numericalInput !== undefined && studentAns?.numericalInput !== null
        ? studentAns.numericalInput.trim()
        : '';
    const trimmedText =
      studentAns?.textInput !== undefined && studentAns?.textInput !== null
        ? studentAns.textInput.trim()
        : '';

    const hasNumerical = trimmedNum.length > 0;
    const hasText = trimmedText.length > 0;
    const hasKeys = normalizedKeys.length > 0;

    if (!hasNumerical && !hasText && !hasKeys) {
      unattemptedCount += 1;
      items.push({
        questionId: q.questionId,
        outcome: 'UNATTEMPTED',
        rawMarksAwarded: 0,
        marksAwarded: 0,
        maxMarks: q.maxMarks,
      });
      continue;
    }

    let isCorrect = false;

    if (q.questionType === 'NUMERICAL') {
      if (!hasNumerical || !q.numericalRange) {
        throw new Error(`INVALID_NUMERICAL_FORMAT: missing numerical answer for ${q.questionId}`);
      }
      const studentScaled = parseScaledNumerical(trimmedNum);
      const minScaled = Math.round(q.numericalRange.minInclusive * SCALE_FACTOR);
      const maxScaled = Math.round(q.numericalRange.maxInclusive * SCALE_FACTOR);
      isCorrect = studentScaled >= minScaled && studentScaled <= maxScaled;
    } else if (q.questionType === 'FILL_IN_BLANK') {
      const allowed = q.exactTextAnswers ?? [];
      if (q.caseSensitiveText === true) {
        isCorrect = allowed.includes(trimmedText);
      } else {
        const lowerTarget = trimmedText.toLowerCase();
        isCorrect = allowed.some((ans) => ans.toLowerCase() === lowerTarget);
      }
    } else {
      const expectedKeys = validateAndNormalizeKeys(q.correctKeys);
      isCorrect = arraysEqualUnordered(normalizedKeys, expectedKeys);
    }

    if (isCorrect) {
      correctCount += 1;
      rawTotalScore += q.maxMarks;
      items.push({
        questionId: q.questionId,
        outcome: 'CORRECT',
        rawMarksAwarded: q.maxMarks,
        marksAwarded: q.maxMarks,
        maxMarks: q.maxMarks,
      });
    } else {
      wrongCount += 1;
      const penalty = -penaltyMagnitude;
      rawTotalScore += penalty;
      items.push({
        questionId: q.questionId,
        outcome: 'WRONG',
        rawMarksAwarded: penalty,
        marksAwarded: penalty,
        maxMarks: q.maxMarks,
      });
    }
  }

  const clampedScore = Math.max(theoreticalMinScore, Math.min(originalMaxMarks, rawTotalScore));
  const totalScore = roundTo2Decimals(clampedScore);
  const attemptedTotal = correctCount + wrongCount;
  const accuracyPercent =
    attemptedTotal > 0 ? roundTo2Decimals((correctCount / attemptedTotal) * 100) : 0;

  return {
    totalScore,
    maxScore: roundTo2Decimals(originalMaxMarks),
    correctCount,
    wrongCount,
    unattemptedCount,
    accuracyPercent,
    passedOverallCutoff: totalScore >= cutoffMarks,
    items,
  };
}
