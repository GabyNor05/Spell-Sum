/** How a typed answer compares to the expected one. */
export type AnswerVerdict = 'correct' | 'close' | 'wrong';

/** Number of single-letter edits (insert, delete, swap) between two words. */
export function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]!;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j]!;
      prev[j] = Math.min(prev[j]! + 1, prev[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length]!;
}

/** Lowercase, trim, and drop a leading article ("a dog" -> "dog"). */
export function normaliseAnswer(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^(a|an|the|'n|die)\s+/, '');
}

/**
 * Spelling mistake or wrong word? Words of 3+ letters within 2 edits
 * (1 edit for 3-letter words) count as a spelling mistake.
 */
export function checkTypedAnswer(input: string, accepted: string[]): AnswerVerdict {
  const given = normaliseAnswer(input);
  if (!given) return 'wrong';
  const targets = accepted.map(normaliseAnswer);
  if (targets.includes(given)) return 'correct';
  const close = targets.some((t) => {
    if (t.length < 3) return false;
    const limit = t.length <= 3 ? 1 : 2;
    return editDistance(given, t) <= limit;
  });
  return close ? 'close' : 'wrong';
}

/** Letter positions that differ, for highlighting the letters to fix. */
export function differingPositions(input: string, target: string): number[] {
  const given = normaliseAnswer(input);
  const out: number[] = [];
  for (let i = 0; i < target.length; i++) if (given[i] !== target[i]) out.push(i);
  return out;
}
