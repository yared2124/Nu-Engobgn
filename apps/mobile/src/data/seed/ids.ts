/** Deterministic UUID-shaped ids so mock data is stable across launches and passes uuid() validation. */
export function mkId(
  prefix: 'a1' | 'a2' | 'a3' | 'b1' | 'c1' | 'd1' | 'e1' | 'f1',
  n: number,
): string {
  return `${prefix}000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}
