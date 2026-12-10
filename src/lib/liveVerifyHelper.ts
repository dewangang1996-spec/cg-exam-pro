export interface LiveEndpointCheckItem {
  endpoint: string;
  method: 'GET' | 'POST';
  expectedStatus: number;
  purpose: string;
}

export function getLiveApiVerificationPlan(testId = 'cg-demo-1'): LiveEndpointCheckItem[] {
  return [
    {
      endpoint: '/api/v1/attempts/start',
      method: 'POST',
      expectedStatus: 200,
      purpose: 'Create demo attempt and initialize sessionEpoch',
    },
    {
      endpoint: '/api/v1/attempts/<attemptId>/state',
      method: 'GET',
      expectedStatus: 200,
      purpose: 'Load shuffled questions for attempt',
    },
    {
      endpoint: '/api/v1/attempts/<attemptId>/sync',
      method: 'POST',
      expectedStatus: 200,
      purpose: 'Save selected answer keys with clientSeq',
    },
    {
      endpoint: '/api/v1/attempts/<attemptId>/submit',
      method: 'POST',
      expectedStatus: 200,
      purpose: 'Score attempt and finalize result',
    },
    {
      endpoint: `/api/v1/leaderboards/${encodeURIComponent(testId)}`,
      method: 'GET',
      expectedStatus: 200,
      purpose: 'Fetch updated leaderboard rankings',
    },
  ];
}
