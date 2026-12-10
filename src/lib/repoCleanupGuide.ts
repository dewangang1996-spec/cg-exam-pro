export interface RepoHealthChecklist {
  coreEntrypoints: string[];
  suspectedExtraPaths: string[];
  nextActions: string[];
}

export function getCgExamProHealthChecklist(): RepoHealthChecklist {
  return {
    coreEntrypoints: [
      'src/index.ts',
      'src/lib/index.ts',
      'src/api/index.ts',
      'src/ui/index.ts',
      'api/v1.ts',
      'public/index.html',
    ],
    suspectedExtraPaths: ['rc/lib/src/lib'],
    nextActions: [
      'Verify GitHub Actions TypeScript typecheck passes on latest commit',
      'Test live /api/v1 and UI flow on Vercel deployment',
      'Remove misplaced rc/lib/src/lib folder if unused',
      'Connect real question bank and persistent storage',
    ],
  };
}
