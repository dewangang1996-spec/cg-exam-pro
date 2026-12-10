import type { OptionKey } from '../lib/cbtShuffle.js';
import type { AttemptStatus } from '../lib/cbtTakeover.js';
import type {
  AttemptStartResponse,
  AttemptStateResponse,
  AttemptSyncRequest,
  CbtRenderedQuestion,
} from '../lib/apiContracts.js';

export type UiLanguage = 'hi' | 'en';

export interface LocalAnswerDraft {
  questionId: string;
  selectedKeys: OptionKey[];
  numericalInput: string;
  markedForReview: boolean;
  clientSeq: number;
  dirty: boolean;
}

export interface CbtPortalUiState {
  attemptId: string | null;
  testId: string | null;
  testVersion: number;
  status: AttemptStatus | 'IDLE';
  sessionEpoch: number;
  deviceId: string;
  language: UiLanguage;
  currentIndex: number;
  expiresAt: string | null;
  sectionExpiresAt: string | null;
  hasUnsyncedTakeoverWarning: boolean;
  takeoverPending: boolean;
  questions: CbtRenderedQuestion[];
  drafts: Record<string, LocalAnswerDraft>;
  lastErrorMessage: string | null;
}

export function createInitialPortalUiState(
  deviceId: string,
  language: UiLanguage = 'hi'
): CbtPortalUiState {
  return {
    attemptId: null,
    testId: null,
    testVersion: 1,
    status: 'IDLE',
    sessionEpoch: 0,
    deviceId,
    language,
    currentIndex: 0,
    expiresAt: null,
    sectionExpiresAt: null,
    hasUnsyncedTakeoverWarning: false,
    takeoverPending: false,
    questions: [],
    drafts: {},
    lastErrorMessage: null,
  };
}

export function applyAttemptStarted(
  state: CbtPortalUiState,
  testId: string,
  started: AttemptStartResponse
): CbtPortalUiState {
  return {
    ...state,
    attemptId: started.attemptId,
    testId,
    testVersion: started.testVersion,
    status: 'IN_PROGRESS',
    sessionEpoch: started.sessionEpoch,
    currentIndex: 0,
    expiresAt: started.expiresAt,
    sectionExpiresAt: started.sectionExpiresAt,
    hasUnsyncedTakeoverWarning: false,
    takeoverPending: false,
    lastErrorMessage: null,
  };
}

export function applyAttemptStateSnapshot(
  state: CbtPortalUiState,
  snapshot: AttemptStateResponse
): CbtPortalUiState {
  const nextDrafts: Record<string, LocalAnswerDraft> = {};

  for (const q of snapshot.questions) {
    const saved = snapshot.savedAnswers[q.questionId];
    nextDrafts[q.questionId] = {
      questionId: q.questionId,
      selectedKeys: saved ? [...saved.selectedKeys] : [],
      numericalInput: saved?.numericalInput ?? '',
      markedForReview: saved?.markedForReview ?? false,
      clientSeq: saved?.clientSeq ?? 0,
      dirty: false,
    };
  }

  const clampedIndex =
    snapshot.questions.length === 0
      ? 0
      : Math.min(state.currentIndex, snapshot.questions.length - 1);

  return {
    ...state,
    attemptId: snapshot.attempt.attemptId,
    testId: snapshot.attempt.testId,
    testVersion: snapshot.attempt.testVersion,
    status: snapshot.attempt.status,
    sessionEpoch: snapshot.attempt.sessionEpoch,
    currentIndex: clampedIndex,
    expiresAt: snapshot.attempt.expiresAt,
    sectionExpiresAt: snapshot.attempt.sectionExpiresAt,
    hasUnsyncedTakeoverWarning: snapshot.attempt.hasUnsyncedTakeoverWarning,
    questions: snapshot.questions,
    drafts: nextDrafts,
    lastErrorMessage: null,
  };
}

export function selectQuestionOption(
  state: CbtPortalUiState,
  questionId: string,
  optionKey: OptionKey,
  allowMultiple = false
): CbtPortalUiState {
  const existing = state.drafts[questionId] ?? {
    questionId,
    selectedKeys: [],
    numericalInput: '',
    markedForReview: false,
    clientSeq: 0,
    dirty: false,
  };

  let nextKeys: OptionKey[];
  if (allowMultiple) {
    nextKeys = existing.selectedKeys.includes(optionKey)
      ? existing.selectedKeys.filter((k) => k !== optionKey)
      : [...existing.selectedKeys, optionKey];
  } else {
    nextKeys =
      existing.selectedKeys.length === 1 && existing.selectedKeys[0] === optionKey
        ? []
        : [optionKey];
  }

  return {
    ...state,
    drafts: {
      ...state.drafts,
      [questionId]: {
        ...existing,
        selectedKeys: nextKeys,
        clientSeq: existing.clientSeq + 1,
        dirty: true,
      },
    },
    lastErrorMessage: null,
  };
}

export function buildPendingSyncPayload(
  state: CbtPortalUiState,
  isFinalFlush = false
): AttemptSyncRequest | null {
  if (!state.attemptId || state.sessionEpoch <= 0) {
    return null;
  }

  const dirtyDrafts = Object.values(state.drafts).filter((d) => d.dirty);
  if (dirtyDrafts.length === 0 && !isFinalFlush) {
    return null;
  }

  return {
    sessionEpoch: state.sessionEpoch,
    deviceId: state.deviceId,
    isFinalFlush,
    answers: dirtyDrafts.map((d) => ({
      questionId: d.questionId,
      selectedKeys: d.selectedKeys,
      numericalInput: d.numericalInput.trim().length > 0 ? d.numericalInput.trim() : null,
      markedForReview: d.markedForReview,
      clientSeq: d.clientSeq,
    })),
  };
}

export function markDraftsSynced(
  state: CbtPortalUiState,
  syncedQuestionIds: readonly string[]
): CbtPortalUiState {
  if (syncedQuestionIds.length === 0) {
    return state;
  }
  const syncedSet = new Set(syncedQuestionIds);
  const nextDrafts: Record<string, LocalAnswerDraft> = { ...state.drafts };

  for (const qid of syncedSet) {
    const current = nextDrafts[qid];
    if (current) {
      nextDrafts[qid] = {
        ...current,
        dirty: false,
      };
    }
  }

  return {
    ...state,
    drafts: nextDrafts,
  };
}

export function getLocalizedText(
  text: { hi?: string; en?: string },
  language: UiLanguage
): string {
  if (language === 'hi') {
    return text.hi ?? text.en ?? '';
  }
  return text.en ?? text.hi ?? '';
}
