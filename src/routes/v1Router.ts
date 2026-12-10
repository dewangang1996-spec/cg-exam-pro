import {
  buildApiError,
  buildApiSuccess,
  type ApiErrorEnvelope,
  type ApiSuccessEnvelope,
  type AttemptStartRequest,
  type AttemptSubmitRequest,
  type AttemptSyncRequest,
} from '../lib/apiContracts.js';
import type { RankingCandidateInput } from '../lib/rankingEngine.js';
import type { SaleBreakdownInput } from '../lib/ledgerJournals.js';
import {
  createInitialAttemptRecord,
  finishAttemptTakeover,
  sanitizeQuestionForClient,
  startAttemptTakeover,
  submitAttemptForEvaluation,
  syncAttemptAnswers,
  type ServerAttemptRecord,
  type ServerQuestionRecord,
} from '../api/cbtService.js';
import {
  auditPersistedLedger,
  postChargebackHoldJournal,
  postChargebackLostJournal,
  postFailedSettlementReversalJournal,
  postPaymentCaptureJournal,
  postRefundJournal,
  postRevenueRecognitionJournal,
  postSettlementJournal,
} from '../api/ledgerService.js';
import {
  createAccountDeletionRequest,
  executeAccountPiiPurge,
  sanitizeSupportTicketMessage,
  type AccountDeletionRecord,
} from '../api/privacyService.js';
import {
  buildAnonymizedLeaderboard,
  type CandidateIdentityMeta,
} from '../api/leaderboardService.js';

export type HttpMethod = 'GET' | 'POST';

export interface RouteRequestContext {
  method: HttpMethod;
  path: string;
  body?: unknown;
  nowMs?: number;
}

export interface RouteDispatchResult<T = unknown> {
  status: number;
  payload: ApiSuccessEnvelope<T> | ApiErrorEnvelope;
}

export interface V1StoreAdapters {
  getAttempt: (attemptId: string) => ServerAttemptRecord | null;
  saveAttempt: (record: ServerAttemptRecord) => void;
  getQuestionsForTest: (testId: string) => ServerQuestionRecord[];
  getCutoffMarksForTest: (testId: string) => number;
  getTestConfig: (testId: string) => {
    durationMs: number;
    sectionId?: string | null;
    sectionDurationMs?: number | null;
    shuffleOptions: boolean;
    randomSeed: string;
    resultReleased?: boolean;
  };
  getExistingJournalIds: () => ReadonlySet<string>;
  getDeletionRecord: (uid: string) => AccountDeletionRecord | null;
  saveDeletionRecord: (record: AccountDeletionRecord) => void;
  getLeaderboardCandidates: (testId: string) => RankingCandidateInput[];
  getLeaderboardIdentities: (testId: string) => ReadonlyMap<string, CandidateIdentityMeta>;
  isResultReleased: (testId: string) => boolean;
}

function mapDomainErrorToApiResponse(err: unknown): RouteDispatchResult {
  const message = err instanceof Error ? err.message : 'Unexpected error';

  if (message.startsWith('EPOCH_CONFLICT')) {
    return {
      status: 409,
      payload: buildApiError('EPOCH_CONFLICT', message),
    };
  }
  if (message.startsWith('DEVICE_CONFLICT') || message.startsWith('ACTIVE_SESSION_CONFLICT')) {
    return {
      status: 409,
      payload: buildApiError('ACTIVE_SESSION_CONFLICT', message),
    };
  }
  if (message.startsWith('EXAM_PAUSED')) {
    return {
      status: 423,
      payload: buildApiError('EXAM_PAUSED', message),
    };
  }
  if (message.startsWith('INVALID_OPTION_KEYS')) {
    return {
      status: 400,
      payload: buildApiError('INVALID_OPTION_KEYS', message),
    };
  }
  if (message.startsWith('INVALID_NUMERICAL_FORMAT')) {
    return {
      status: 400,
      payload: buildApiError('INVALID_NUMERICAL_FORMAT', message),
    };
  }
  if (message.startsWith('RESULT_NOT_YET_RELEASED')) {
    return {
      status: 403,
      payload: buildApiError('RESULT_NOT_YET_RELEASED', message),
    };
  }
  if (message.includes('NOT_FOUND') || message.startsWith('UNKNOWN_')) {
    return {
      status: 404,
      payload: buildApiError('NOT_FOUND', message),
    };
  }
  if (message.startsWith('INVALID_') || message.startsWith('CANNOT_')) {
    return {
      status: 400,
      payload: buildApiError('VALIDATION_ERROR', message),
    };
  }

  return {
    status: 500,
    payload: buildApiError('INTERNAL_SERVER_ERROR', message),
  };
}

export function handleV1Request(
  ctx: RouteRequestContext,
  store: V1StoreAdapters
): RouteDispatchResult {
  const nowMs = ctx.nowMs ?? Date.now();
  const body = (ctx.body ?? {}) as Record<string, unknown>;

  try {
    if (ctx.method === 'POST' && ctx.path === '/api/v1/attempts/start') {
      const req = body as unknown as AttemptStartRequest & {
        attemptId: string;
        userId: string;
        testVersion?: number;
        attemptNumber?: number;
      };
      const testCfg = store.getTestConfig(req.testId);
      const created = createInitialAttemptRecord({
        attemptId: req.attemptId,
        userId: req.userId,
        testId: req.testId,
        testVersion: req.testVersion ?? 1,
        attemptNumber: req.attemptNumber ?? 1,
        deviceId: req.deviceId,
        nowMs,
        durationMs: testCfg.durationMs,
        sectionId: testCfg.sectionId ?? null,
        sectionDurationMs: testCfg.sectionDurationMs ?? null,
        resultReleased: testCfg.resultReleased ?? false,
      });
      store.saveAttempt(created.record);
      return {
        status: 201,
        payload: buildApiSuccess(created.response, nowMs),
      };
    }

    const stateMatch = ctx.path.match(/^\/api\/v1\/attempts\/([^/]+)\/state$/);
    if (ctx.method === 'GET' && stateMatch) {
      const attemptId = decodeURIComponent(stateMatch[1]);
      const record = store.getAttempt(attemptId);
      if (!record) {
        return {
          status: 404,
          payload: buildApiError('NOT_FOUND', `Attempt not found: ${attemptId}`),
        };
      }
      const testCfg = store.getTestConfig(record.testId);
      const rawQuestions = store.getQuestionsForTest(record.testId);
      const questions = rawQuestions.map((q) =>
        sanitizeQuestionForClient(q, testCfg.randomSeed, testCfg.shuffleOptions)
      );

      const savedAnswers: Record<
        string,
        {
          selectedKeys: ('A' | 'B' | 'C' | 'D' | 'E')[];
          numericalInput: string | null;
          markedForReview: boolean;
          clientSeq: number;
        }
      > = {};

      for (const [qid, ans] of Object.entries(record.answersByQuestionId)) {
        savedAnswers[qid] = {
          selectedKeys: ans.selectedKeys,
          numericalInput: ans.numericalInput,
          markedForReview: ans.markedForReview,
          clientSeq: ans.clientSeq,
        };
      }

      return {
        status: 200,
        payload: buildApiSuccess(
          {
            attempt: {
              attemptId: record.attemptId,
              testId: record.testId,
              testVersion: record.testVersion,
              status: record.status,
              sessionEpoch: record.sessionEpoch,
              activeDeviceId: record.activeDeviceId,
              startedAt: new Date(record.startedAtMs).toISOString(),
              expiresAt: new Date(record.expiresAtMs).toISOString(),
              activeSectionId: record.activeSectionId,
              sectionExpiresAt:
                record.sectionExpiresAtMs !== null
                  ? new Date(record.sectionExpiresAtMs).toISOString()
                  : null,
              hasUnsyncedTakeoverWarning: record.hasUnsyncedTakeoverWarning,
            },
            questions,
            savedAnswers,
          },
          nowMs
        ),
      };
    }

    const syncMatch = ctx.path.match(/^\/api\/v1\/attempts\/([^/]+)\/sync$/);
    if (ctx.method === 'POST' && syncMatch) {
      const attemptId = decodeURIComponent(syncMatch[1]);
      const record = store.getAttempt(attemptId);
      if (!record) {
        return {
          status: 404,
          payload: buildApiError('NOT_FOUND', `Attempt not found: ${attemptId}`),
        };
      }
      const questions = store.getQuestionsForTest(record.testId);
      const qMap = new Map(questions.map((q) => [q.questionId, q]));
      const synced = syncAttemptAnswers(record, qMap, body as unknown as AttemptSyncRequest, nowMs);
      store.saveAttempt(synced.nextRecord);
      return {
        status: 200,
        payload: buildApiSuccess(synced.response, nowMs),
      };
    }

    const takeoverMatch = ctx.path.match(/^\/api\/v1\/attempts\/([^/]+)\/takeover$/);
    if (ctx.method === 'POST' && takeoverMatch) {
      const attemptId = decodeURIComponent(takeoverMatch[1]);
      const record = store.getAttempt(attemptId);
      if (!record) {
        return {
          status: 404,
          payload: buildApiError('NOT_FOUND', `Attempt not found: ${attemptId}`),
        };
      }
      const action = String(body.action ?? 'INITIATE');
      const targetDeviceId = String(body.targetDeviceId ?? '');

      if (action === 'CONFIRM') {
        const confirmed = finishAttemptTakeover(record, targetDeviceId, nowMs);
        store.saveAttempt(confirmed.nextRecord);
        return {
          status: confirmed.takeover.httpStatus,
          payload: buildApiSuccess(confirmed.takeover, nowMs),
        };
      }

      const initiated = startAttemptTakeover(record, targetDeviceId, nowMs);
      store.saveAttempt(initiated.nextRecord);
      return {
        status: initiated.takeover.httpStatus,
        payload: buildApiSuccess(initiated.takeover, nowMs),
      };
    }

    const submitMatch = ctx.path.match(/^\/api\/v1\/attempts\/([^/]+)\/submit$/);
    if (ctx.method === 'POST' && submitMatch) {
      const attemptId = decodeURIComponent(submitMatch[1]);
      const record = store.getAttempt(attemptId);
      if (!record) {
        return {
          status: 404,
          payload: buildApiError('NOT_FOUND', `Attempt not found: ${attemptId}`),
        };
      }
      const req = body as unknown as AttemptSubmitRequest & { mode?: 'SUBMITTED' | 'AUTO_SUBMITTED' };
      const questions = store.getQuestionsForTest(record.testId);
      const cutoffMarks = store.getCutoffMarksForTest(record.testId);
      const submitted = submitAttemptForEvaluation(
        record,
        questions,
        cutoffMarks,
        req.deviceId,
        req.sessionEpoch,
        nowMs,
        req.mode ?? 'SUBMITTED'
      );
      store.saveAttempt(submitted.nextRecord);
      return {
        status: 200,
        payload: buildApiSuccess(submitted.response, nowMs),
      };
    }

    const lbMatch = ctx.path.match(/^\/api\/v1\/leaderboards\/([^/]+)$/);
    if (ctx.method === 'GET' && lbMatch) {
      const testId = decodeURIComponent(lbMatch[1]);
      const board = buildAnonymizedLeaderboard({
        testId,
        resultReleased: store.isResultReleased(testId),
        candidates: store.getLeaderboardCandidates(testId),
        identityByEntryId: store.getLeaderboardIdentities(testId),
      });
      return {
        status: 200,
        payload: buildApiSuccess(board, nowMs),
      };
    }

    if (ctx.method === 'POST' && ctx.path === '/api/v1/ledger/journals') {
      const eventKind = String(body.eventKind ?? '');
      const journalId = String(body.journalId ?? '');
      const idempotencyKey = String(body.idempotencyKey ?? '');
      const orderId = String(body.orderId ?? '');
      const userId = String(body.userId ?? '');
      const existingJournalIds = store.getExistingJournalIds();

      let posted;
      if (eventKind === 'CAPTURE') {
        posted = postPaymentCaptureJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          sale: body.sale as SaleBreakdownInput,
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else if (eventKind === 'REVENUE_RECOGNITION') {
        posted = postRevenueRecognitionJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          recognizedNetPaise: Number(body.recognizedNetPaise),
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else if (eventKind === 'SETTLEMENT') {
        posted = postSettlementJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          netSettledPaise: Number(body.netSettledPaise),
          gatewayFeePaise: Number(body.gatewayFeePaise ?? 0),
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else if (eventKind === 'SETTLEMENT_FAILED') {
        posted = postFailedSettlementReversalJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          reversedAmountPaise: Number(body.reversedAmountPaise),
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else if (eventKind === 'REFUND') {
        posted = postRefundJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          reversedNetRevenuePaise: Number(body.reversedNetRevenuePaise),
          reversedGstPaise: Number(body.reversedGstPaise ?? 0),
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else if (eventKind === 'CHARGEBACK_HOLD') {
        posted = postChargebackHoldJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          holdAmountPaise: Number(body.holdAmountPaise),
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else if (eventKind === 'CHARGEBACK_LOST') {
        posted = postChargebackLostJournal({
          journalId,
          idempotencyKey,
          orderId,
          userId,
          holdAmountPaise: Number(body.holdAmountPaise),
          reversedNetRevenuePaise: Number(body.reversedNetRevenuePaise),
          reversedGstPaise: Number(body.reversedGstPaise ?? 0),
          createdAtMs: nowMs,
          existingJournalIds,
        });
      } else {
        return {
          status: 400,
          payload: buildApiError('VALIDATION_ERROR', `Unsupported ledger eventKind: ${eventKind}`),
        };
      }

      const integrity = auditPersistedLedger(posted.postedEntries);
      return {
        status: posted.deduplicated ? 200 : 201,
        payload: buildApiSuccess({ ...posted, integrity }, nowMs),
      };
    }

    if (ctx.method === 'POST' && ctx.path === '/api/v1/privacy/deletion-request') {
      const uid = String(body.uid ?? '');
      const record = createAccountDeletionRequest(uid, nowMs);
      store.saveDeletionRecord(record);
      return {
        status: 201,
        payload: buildApiSuccess(record, nowMs),
      };
    }

    if (ctx.method === 'POST' && ctx.path === '/api/v1/privacy/purge') {
      const uid = String(body.uid ?? '');
      const existing = store.getDeletionRecord(uid);
      if (!existing) {
        return {
          status: 404,
          payload: buildApiError('NOT_FOUND', `Deletion request not found for uid: ${uid}`),
        };
      }
      const result = executeAccountPiiPurge(existing, nowMs);
      store.saveDeletionRecord(result.nextRecord);
      return {
        status: 200,
        payload: buildApiSuccess(result.scrubbed, nowMs),
      };
    }

    if (ctx.method === 'POST' && ctx.path === '/api/v1/privacy/scrub-message') {
      const rawText = String(body.text ?? '');
      return {
        status: 200,
        payload: buildApiSuccess({ scrubbedText: sanitizeSupportTicketMessage(rawText) }, nowMs),
      };
    }

    return {
      status: 404,
      payload: buildApiError('NOT_FOUND', `Route not found: ${ctx.method} ${ctx.path}`),
    };
  } catch (err) {
    return mapDomainErrorToApiResponse(err);
  }
}
