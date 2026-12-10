export interface LeaderboardRowInput {
  userId: string;
  score: number;
  accuracyPercent?: number;
}

export interface RankedLeaderboardEntry {
  rank: number;
  userId: string;
  score: number;
  accuracyPercent: number | null;
}

export function formatRankedLeaderboard(rows: LeaderboardRowInput[]): RankedLeaderboardEntry[] {
  const sorted = [...rows].sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return (b.accuracyPercent ?? 0) - (a.accuracyPercent ?? 0);
  });

  return sorted.map((row, index) => ({
    rank: index + 1,
    userId: row.userId,
    score: row.score,
    accuracyPercent: typeof row.accuracyPercent === 'number' ? row.accuracyPercent : null,
  }));
}
