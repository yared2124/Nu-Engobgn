/** Spelling-tolerant search (FR-SRCH-01): case, diacritics and small typos such as "Lalibella". */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u1200-\u137f\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [
    i,
    ...Array<number>(b.length).fill(0),
  ]);
  for (let j = 1; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost);
    }
  }
  return dp[a.length]![b.length]!;
}

/** Score 0 = no match. Higher is better. Every query token must match something. */
export function searchScore(
  haystackParts: { text: string; weight: number }[],
  query: string,
): number {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return 1;
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const part of haystackParts) {
      const text = normalize(part.text);
      if (text.includes(token)) {
        best = Math.max(best, part.weight * 3);
        continue;
      }
      const maxDist = token.length > 6 ? 2 : token.length > 3 ? 1 : 0;
      if (maxDist === 0) continue;
      for (const word of text.split(' ')) {
        if (
          Math.abs(word.length - token.length) <= maxDist &&
          levenshtein(word, token) <= maxDist
        ) {
          best = Math.max(best, part.weight * 2);
        }
      }
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}
