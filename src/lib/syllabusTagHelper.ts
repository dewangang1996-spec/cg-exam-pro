export interface SyllabusTagCount {
  tag: string;
  count: number;
}

export function normalizeSyllabusTag(rawTag: string): string {
  return rawTag.trim().toUpperCase().replace(/\s+/g, '_');
}

export function countSyllabusTags(rawTags: string[]): SyllabusTagCount[] {
  const counts = new Map<string, number>();

  for (const raw of rawTags) {
    const clean = normalizeSyllabusTag(raw);
    if (!clean) {
      continue;
    }
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
