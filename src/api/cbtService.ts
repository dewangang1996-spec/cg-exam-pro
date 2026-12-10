import {
  buildRenderedOptions,
  type CbtRenderedOption,
  type LocalizedText,
  type OptionKey,
  type SourceOption,
} from '../lib/cbtShuffle.js';
import {
  evaluateAttempt,
  type AttemptScoreSummary,
  type QuestionAnswerKey,
  type QuestionType,
  type StudentAnswerPayload,
} from '../lib/cbtScoring.js';
import {
  assertActiveDeviceEpoch,
  confirmDeviceTakeover,
  initiateDeviceTakeover,
  type AttemptLeaseState,
  type AttemptStatus,
  type TakeoverConfirmResult,
  type TakeoverInitiateResult,
} from '../lib/cbtTakeover.js';
import type {
  AttemptStartResponse,
  AttemptSubmitResponse,
  AttemptSyncRequest,
  AttemptSyncResponse,
  CbtRenderedQuestion,
  SyncAnswerItem,
} from '../lib/apiContracts.js';

export interface ServerQuestionRecord extends QuestionAnswerKey {
  sectionId: string;
  questionNumber: number;
  prompt: LocalizedText;
  options: SourceOption[];
}

export interface ServerAttemptRecord extends AttemptLeaseState {
  attemptId: string;
  userId: string;
  testId: string;
  testVersion: number;
  attemptNumber: number;
  startedAtMs: number;
  expiresAtMs: number;
  activeSectionId: string | null;
  sectionExpiresAtMs: number | null;
  resultReleased: boolean;
  answersByQuestionId: Record<
    string,
    {
      selectedKeys: OptionKey[];
      numericalInput: string | null;
      textInput: string | null;
      markedForReview: boolean;
      timeSpentMs: number;
      clientSeq: number;
    }
  >;
}

export function sanitizeQuestionForClient(
  question: ServerQuestionRecord,
  randomSeed: string,
  shuffleOptions: boolean
): CbtRenderedQuestion {
  const renderedOptions: CbtRenderedOption[] = buildRenderedOptions(question.options, {
    shuffleOptions,
    randomSeed,
    questionId: question.questionId,
  });

  // Never expose canonical correctKeys, numericalRange, or exactTextAnswers to client
  return {
    questionId: question.questionId,
    sectionId: question.sectionId,
    questionNumber: question.questionNumber,
    questionType: question.questionType as QuestionType,
    prompt: question.prompt,
    options: renderedOptions,
    maxMarks: question.maxMarks,
    negativeMarks: question.negativeMarks,
  };
}

export function createInitialAttemptRecord(params: {
  attemptId: string;
  userId: string;
  testId: string;
  testVersion: number;
  attemptNumber: number;
  deviceId: string;
  nowMs: number;
  durationMs: number;
  sectionId?: string | null;
  sectionDurationMs?: number | null;
  leaseDurationMs?: number;
  resultReleased?: boolean;
}): { record: ServerAttemptRecord; response: AttemptStartResponse } {
  const leaseDurationMs = params.leaseDurationMs ?? 60000;
  const expiresAtMs = params.nowMs + params.durationMs;
  const sectionExpiresAtMs =
    params.sectionDurationMs && params.sectionDurationMs > 0
      ? params.nowMs + params.sectionDurationMs
      : null;

  const record: ServerAttemptRecord = {
    attemptId: params.attemptId,
    userId: params.userId,
    testId: params.testId,
    testVersion: params.testVersion,
    attemptNumber: params.attemptNumber,
    status: 'IN_PROGRESS',
    sessionEpoch: 1,
    activeDeviceId: params.deviceId,
    leaseExpiresAtMs: params.nowMs + leaseDurationMs,
    takeoverPendingForDevice: null,
    takeoverInitiatedAtMs: null,
    takeoverDeadlineMs: null,
    lastDeviceSyncAtMs: params.nowMs,
    hasUnsyncedTakeoverWarning: false,
    startedAtMs: params.nowMs,
    expiresAtMs,
    activeSectionId: params.sectionId ?? null,
    sectionExpiresAtMs,
    resultReleased: params.resultReleased ?? false,
    answersByQuestionId: {},
  };

  return {
    record,
    response: {
      attemptId: record.attemptId,
      sessionEpoch: record.sessionEpoch,
      expiresAt: new Date(record.expiresAtMs).toISOString(),
      sectionExpiresAt:
        record.sectionExpiresAtMs !== null
          ? new Date(record.sectionExpiresAtMs).toISOString()
          : null,
      testVersion: record.testVersion,
    },
  };
}

export function syncAttemptAnswers(
  record: ServerAttemptRecord,
  questionsById: ReadonlyMap<string, ServerQuestionRecord>,
  payload: AttemptSyncRequest,
  nowMs: number,
  leaseDurationMs = 60000
): { nextRecord: ServerAttemptRecord; response: AttemptSyncResponse } {
  assertActiveDeviceEpoch(record, payload.deviceId, payload.sessionEpoch, nowMs);

  const syncedQuestionIds: string[] = [];
  const rejectedExpiredQuestionIds: string[] = [];
  const nextAnswers = { ...record.answersByQuestionId };

  for (const item of payload.answers) {
    const q = questionsById.get(item.questionId);
    if (!q) {
      throw new Error(`UNKNOWN_QUESTION: questionId=${item.questionId}`);
    }

    if (
      record.activeSectionId !== null &&
      record.sectionExpiresAtMs !== null &&
      q.sectionId === record.activeSectionId &&
      nowMs > record.sectionExpiresAtMs
    ) {
      rejectedExpiredQuestionIds.push(item.questionId);
      continue;
    }

    const existing = nextAnswers[item.questionId];
    if (existing && item.clientSeq < existing.clientSeq) {
      continue;
    }

    const selectedKeys: OptionKey[] = item.selectedKeys ? [...item.selectedKeys] : [];
    const numericalInput =
      item.numericalInput !== undefined ? item.numericalInput : (existing?.numericalInput ?? null);
    const markedForReview =
      item.markedForReview !== undefined
        ? item.markedForReview
        : (existing?.markedForReview ?? false);
    const timeSpentMs =
      item.timeSpentMs !== undefined ? item.timeSpentMs : (existing?.timeSpentMs ?? 0);

    nextAnswers[item.questionId] = {
      selectedKeys,
      numericalInput,
      textInput: existing?.textInput ?? null,
      markedForReview,
      timeSpentMs,
      clientSeq: item.clientSeq,
    };
    syncedQuestionIds.push(item.questionId);
  }

  const nextRecord: ServerAttemptRecord = {
    ...record,
    answersByQuestionId: nextAnswers,
    lastDeviceSyncAtMs: nowMs,
    leaseExpiresAtMs: nowMs + leaseDurationMs,
    hasUnsyncedTakeoverWarning: payload.isFinalFlush ? false : record.hasUnsyncedTakeoverWarning,
  };

  return {
    nextRecord,
    response: {
      syncedQuestionIds,
      rejectedExpiredQuestionIds,
      serverTime: new Date(nowMs).toISOString(),
    },
  };
}

export function startAttemptTakeover(
  record: ServerAttemptRecord,
  targetDeviceId: string,
  nowMs: number
): { nextRecord: ServerAttemptRecord; takeover: TakeoverInitiateResult } {
  const takeover = initiateDeviceTakeover(record, targetDeviceId, nowMs);
  return {
    nextRecord: {
      ...record,
      ...takeover.nextState,
    },
    takeover,
  };
}

export function finishAttemptTakeover(
  record: ServerAttemptRecord,
  targetDeviceId: string,
  nowMs: number
): { nextRecord: ServerAttemptRecord; takeover: TakeoverConfirmResult } {
  const takeover = confirmDeviceTakeover(record, targetDeviceId, nowMs);
  return {
    nextRecord: {
      ...record,
      ...takeover.nextState,
    },
    takeover,
  };
}

export function submitAttemptForEvaluation(
  record: ServerAttemptRecord,
  questions: readonly ServerQuestionRecord[],
  cutoffMarks: number,
  deviceId: string,
  sessionEpoch: number,
  nowMs: number,
  mode: 'SUBMITTED' | 'AUTO_SUBMITTED' = 'SUBMITTED'
): {
  nextRecord: ServerAttemptRecord;
  summary: AttemptScoreSummary;
  response: AttemptSubmitResponse;
} {
  if (mode === 'SUBMITTED') {
    assertActiveDeviceEpoch(record, deviceId, sessionEpoch, nowMs);
  }

  const answerMap = new Map<string, StudentAnswerPayload>();
  for (const [questionId, ans] of Object.entries(record.answersByQuestionId)) {
    answerMap.set(questionId, {
      questionId,
      selectedKeys: ans.selectedKeys,
      numericalInput: ans.numericalInput,
      textInput: ans.textInput,
    });
  }

  const summary = evaluateAttempt(questions, answerMap, cutoffMarks);
  const finalStatus: AttemptStatus = mode;

  const nextRecord: ServerAttemptRecord = {
    ...record,
    status: finalStatus,
    takeoverPendingForDevice: null,
    takeoverInitiatedAtMs: null,
    takeoverDeadlineMs: null,
    lastDeviceSyncAtMs: nowMs,
  };

  return {
    nextRecord,
    summary,
    response: {
      attemptId: record.attemptId,
      status: finalStatus,
      resultReleased: record.resultReleased,
      ...(record.resultReleased ? { summaryScore: summary } : {}),
    },
  };
}
