export interface ReleaseCheckItem {
  id: string;
  area: 'ci' | 'api' | 'ui' | 'cleanup';
  description: string;
  requiredBeforePublicLaunch: boolean;
}

export function getCgExamProReleaseChecklist(): ReleaseCheckItem[] {
  return [
    {
      id: 'ci-typecheck',
      area: 'ci',
      description: 'GitHub Actions TypeScript typecheck workflow completes without errors',
      requiredBeforePublicLaunch: true,
    },
    {
      id: 'api-attempt-flow',
      area: 'api',
      description: 'Attempt start, state load, sync, submit, and leaderboard endpoints respond on /api/v1',
      requiredBeforePublicLaunch: true,
    },
    {
      id: 'ui-portal-preview',
      area: 'ui',
      description: 'public/index.html renders bilingual header, attempt controls, catalog audit, and live smoke test',
      requiredBeforePublicLaunch: true,
    },
    {
      id: 'repo-path-cleanup',
      area: 'cleanup',
      description: 'Remove unused/misplaced rc/lib/src/lib path if not needed',
      requiredBeforePublicLaunch: false,
    },
  ];
}
