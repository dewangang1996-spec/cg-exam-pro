import type { ServerAttemptRecord, ServerQuestionRecord } from '../api/cbtService.js';
import type { AccountDeletionRecord } from '../api/privacyService.js';
import type { CandidateIdentityMeta } from '../api/leaderboardService.js';
import type { RankingCandidateInput } from '../lib/rankingEngine.js';
import type { V1StoreAdapters } from '../routes/v1Router.js';

export interface ReferenceTestBundle {
  testId: string;
  durationMs: number;
  sectionId?: string | null;
  sectionDurationMs?: number | null;
  shuffleOptions: boolean;
  randomSeed: string;
  cutoffMarks: number;
  resultReleased: boolean;
  questions: ServerQuestionRecord[];
  leaderboardCandidates: RankingCandidateInput[];
  leaderboardIdentities: Record<string, CandidateIdentityMeta>;
}

export class InMemoryV1Store implements V1StoreAdapters {
  private readonly attempts = new Map<string, ServerAttemptRecord>();
  private readonly tests = new Map<string, ReferenceTestBundle>();
  private readonly existingJournalIds = new Set<string>();
  private readonly deletions = new Map<string, AccountDeletionRecord>();

  public registerTest(bundle: ReferenceTestBundle): void {
    this.tests.set(bundle.testId, bundle);
  }

  public getAttempt(attemptId: string): ServerAttemptRecord | null {
    return this.attempts.get(attemptId) ?? null;
  }

  public saveAttempt(record: ServerAttemptRecord): void {
    this.attempts.set(record.attemptId, record);
  }

  public getQuestionsForTest(testId: string): ServerQuestionRecord[] {
    return this.tests.get(testId)?.questions ?? [];
  }

  public getCutoffMarksForTest(testId: string): number {
    return this.tests.get(testId)?.cutoffMarks ?? 0;
  }

  public getTestConfig(testId: string): {
    durationMs: number;
    sectionId?: string | null;
    sectionDurationMs?: number | null;
    shuffleOptions: boolean;
    randomSeed: string;
    resultReleased?: boolean;
  } {
    const t = this.tests.get(testId);
    if (!t) {
      throw new Error(`TEST_NOT_FOUND: testId=${testId}`);
    }
    return {
      durationMs: t.durationMs,
      sectionId: t.sectionId ?? null,
      sectionDurationMs: t.sectionDurationMs ?? null,
      shuffleOptions: t.shuffleOptions,
      randomSeed: t.randomSeed,
      resultReleased: t.resultReleased,
    };
  }

  public getExistingJournalIds(): ReadonlySet<string> {
    return this.existingJournalIds;
  }

  public recordPostedJournalIds(journalIds: readonly string[]): void {
    for (const id of journalIds) {
      this.existingJournalIds.add(id);
    }
  }

  public getDeletionRecord(uid: string): AccountDeletionRecord | null {
    return this.deletions.get(uid) ?? null;
  }

  public saveDeletionRecord(record: AccountDeletionRecord): void {
    this.deletions.set(record.uid, record);
  }

  public getLeaderboardCandidates(testId: string): RankingCandidateInput[] {
    return this.tests.get(testId)?.leaderboardCandidates ?? [];
  }

  public getLeaderboardIdentities(testId: string): ReadonlyMap<string, CandidateIdentityMeta> {
    const raw = this.tests.get(testId)?.leaderboardIdentities ?? {};
    return new Map<string, CandidateIdentityMeta>(Object.entries(raw));
  }

  public isResultReleased(testId: string): boolean {
    return this.tests.get(testId)?.resultReleased ?? false;
  }
}
