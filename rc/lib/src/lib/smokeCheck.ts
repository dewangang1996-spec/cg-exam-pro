import { handleV1Request } from '../routes/v1Router.js';
import { InMemoryV1Store } from './referenceStore.js';
import { createCgDemoTestBundle } from './demoSeed.js';

export interface SmokeCheckSummary {
  allPassed: boolean;
  startStatus: number;
  syncStatus: number;
  submitStatus: number;
  leaderboardStatus: number;
  submittedScore: number | null;
}

export function runDemoSmokeCheck(nowMs = 1_770_000_000_000): SmokeCheckSummary {
  const store = new InMemoryV1Store();
  const bundle = createCgDemoTestBundle('cg-demo-1');
  store.registerTest(bundle);

  const attemptId = 'att_smoke_1';
  const userId = 'user_smoke_1';
  const deviceId = 'dev_smoke_1';

  const startRes = handleV1Request(
    {
      method: 'POST',
      path: '/api/v1/attempts/start',
      body: {
        attemptId,
        userId,
        testId: 'cg-demo-1',
        deviceId,
      },
      nowMs,
    },
    store
  );

  const syncRes = handleV1Request(
    {
      method: 'POST',
      path: `/api/v1/attempts/${attemptId}/sync`,
      body: {
        sessionEpoch: 1,
        deviceId,
        answers: [
          {
            questionId: 'q_cg_1',
            selectedKeys: ['B'],
            clientSeq: 1,
          },
        ],
      },
      nowMs: nowMs + 5000,
    },
    store
  );

  const submitRes = handleV1Request(
    {
      method: 'POST',
      path: `/api/v1/attempts/${attemptId}/submit`,
      body: {
        sessionEpoch: 1,
        deviceId,
      },
      nowMs: nowMs + 10_000,
    },
    store
  );

  const lbRes = handleV1Request(
    {
      method: 'GET',
      path: '/api/v1/leaderboards/cg-demo-1',
      nowMs: nowMs + 15_000,
    },
    store
  );

  const submitPayload = submitRes.payload as {
    ok?: boolean;
    data?: { totalScore?: number };
  };

  const submittedScore =
    submitPayload.ok && submitPayload.data && typeof submitPayload.data.totalScore === 'number'
      ? submitPayload.data.totalScore
      : null;

  const allPassed =
    startRes.status === 201 &&
    syncRes.status === 200 &&
    submitRes.status === 200 &&
    lbRes.status === 200 &&
    submittedScore === 2;

  return {
    allPassed,
    startStatus: startRes.status,
    syncStatus: syncRes.status,
    submitStatus: submitRes.status,
    leaderboardStatus: lbRes.status,
    submittedScore,
  };
}
