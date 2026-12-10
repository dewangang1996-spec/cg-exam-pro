export interface VerificationCheckStep {
  stepNumber: number;
  area: 'API' | 'UI' | 'DATA';
  title: string;
  details: string;
}

export function getLiveVerificationSteps(): VerificationCheckStep[] {
  return [
    {
      stepNumber: 1,
      area: 'API',
      title: 'Start Attempt & Verify sessionEpoch',
      details: 'POST /api/v1/attempts/start ke response mein attemptId aur sessionEpoch check karein.',
    },
    {
      stepNumber: 2,
      area: 'API',
      title: 'Load Attempt State & Shuffled Questions',
      details: 'GET /api/v1/attempts/<attemptId>/state se questions aur options order verify karein.',
    },
    {
      stepNumber: 3,
      area: 'API',
      title: 'Sync Answers & Submit Attempt',
      details: 'POST /api/v1/attempts/<attemptId>/sync aur /submit ke baad final score verify karein.',
    },
    {
      stepNumber: 4,
      area: 'DATA',
      title: 'Verify Leaderboard Ranking',
      details: 'GET /api/v1/leaderboards/<testId> par updated rank aur score reflect ho raha hai ya nahi check karein.',
    },
    {
      stepNumber: 5,
      area: 'UI',
      title: 'Mobile & Desktop Browser Check on public/index.html',
      details: 'Live URL par timer, option selection, submit flow, aur layout overflow bina console error ke verify karein.',
    },
  ];
}
