import type { OptionKey, CbtRenderedOption } from './cbtShuffle.js';
import type { AttemptScoreSummary } from './cbtScoring.js';
import type { AttemptStatus } from './cbtTakeover.js';

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'ACCOUNT_SUSPENDED'
  | 'BATCH_NOT_ENROLLED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'CAPACITY_FULL'
  | 'REGISTRATION_CLOSED'
  | 'ACTIVE_SESSION_CONFLICT'
  | 'EPOCH_CONFLICT'
  | 'SECTION_EXPIRED'
  | 'EXAM_PAUSED'
  | 'INVALID_OPTION_KEYS'
  | 'INVALID_NUMERICAL_FORMAT'
  | 'RESULT_NOT_YET_RELEASED'
  | 'RATE_LIMITED'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_SERVER_ERROR';

export interface ApiErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface ApiSuccessEnvelope<T> {
  data: T;
  serverTime: string;
}

export interface AuthSessionRequest {
  deviceId: string;
  deviceLabel?: string;
  os: string;
  browser: string;
}

export interface AuthSessionResponse {
  uid: string;
  role: 'STUDENT' | 'CONTENT_REVIEWER' | 'SUPPORT_AGENT' | 'ADMIN' | 'SUPER_ADMIN';
  accountStatus:
    | 'ACTIVE'
    | 'DISABLED'
    | 'SUSPENDED'
    | 'BANNED'
    | 'PENDING_DELETION'
    | 'DELETED';
  authEpoch: number;
}

export interface AttemptStartRequest {
  testId: string;
  examSessionId?: string | null;
  deviceId: string;
}

export interface AttemptStartResponse {
  attemptId: string;
  sessionEpoch: number;
  expiresAt: string;
  sectionExpiresAt: string | null;
  testVersion: number;
}

export interface SyncAnswerItem {
  questionId: string;
  selectedKeys?: OptionKey[];
  numericalInput?: string | null;
  markedForReview?: boolean;
  timeSpentMs?: number;
  clientSeq: number;
}

export interface AttemptSyncRequest {
  sessionEpoch: number;
  deviceId: string;
  isFinalFlush?: boolean;
  answers: SyncAnswerItem[];
}

export interface AttemptSyncResponse {
  syncedQuestionIds: string[];
  rejectedExpiredQuestionIds: string[];
  serverTime: string;
}

export interface CbtRenderedQuestion {
  questionId: string;
  sectionId: string;
  questionNumber: number;
  questionType: string;
  prompt: { hi?: string; en?: string };
  options: CbtRenderedOption[];
  maxMarks: number;
  negativeMarks: number;
}

export interface AttemptStateResponse {
  attempt: {
    attemptId: string;
    testId: string;
    testVersion: number;
    status: AttemptStatus;
    sessionEpoch: number;
    activeDeviceId: string;
    startedAt: string;
    expiresAt: string;
    activeSectionId: string | null;
    sectionExpiresAt: string | null;
    hasUnsyncedTakeoverWarning: boolean;
  };
  questions: CbtRenderedQuestion[];
  savedAnswers: Record<
    string,
    {
      selectedKeys: OptionKey[];
      numericalInput: string | null;
      markedForReview: boolean;
      clientSeq: number;
    }
  >;
  serverTime: string;
}

export interface AttemptSubmitRequest {
  sessionEpoch: number;
  deviceId: string;
}

export interface AttemptSubmitResponse {
  attemptId: string;
  status: 'SUBMITTED' | 'AUTO_SUBMITTED';
  resultReleased: boolean;
  summaryScore?: AttemptScoreSummary;
}

export interface AnonymizedLeaderboardEntry {
  entryId: string;
  rank: number;
  maskedName: string;
  district: string | null;
  totalScore: number;
  wrongCount: number;
  timeTakenSeconds: number;
  percentile: number;
}

export function buildApiError(
  code: ApiErrorCode,
  message: string,
  details?: Record<string, unknown>
): ApiErrorEnvelope {
  const payload: ApiErrorEnvelope = {
    error: {
      code,
      message,
    },
  };
  if (details !== undefined) {
    payload.error.details = details;
  }
  return payload;
}

export function buildApiSuccess<T>(data: T, serverTimeMs: number = Date.now()): ApiSuccessEnvelope<T> {
  return {
    data,
    serverTime: new Date(serverTimeMs).toISOString(),
  };
}
