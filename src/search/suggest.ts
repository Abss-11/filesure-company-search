// "Did you mean" for the empty state. It is separate from search and never changes its results.
import { editDistance } from './distance.ts';
import type { IndexedCompany } from './search.ts';
import { words } from './normalize.ts';

const SUFFIXES = new Set(['private', 'limited']);
const MIN_WORD = 0.5; // every typed word must be at least this similar to a name word
const MIN_AVERAGE = 0.6;

const similarity = (a: string, b: string) => 1 - editDistance(a, b) / Math.max(a.length, b.length);

/** The closest current or former name, looser than search. Null if nothing is close. */
export function suggestName(index: IndexedCompany[], query: string): string | null {
  const typed = words(query).filter((w) => !SUFFIXES.has(w));
  // Numbers mean a CIN, where a guess would point at a different company.
  if (typed.join('').length < 4 || typed.some((w) => /\d/.test(w))) return null;

  let best: { name: string; score: number } | null = null;
  const uses = new Map<string, number>();
  for (const { company } of index) {
    for (const name of [company.name, company.old_name]) {
      if (name) uses.set(name, (uses.get(name) ?? 0) + 1);
    }
  }
  // On equal scores prefer the plainer name, then the one more companies share.
  const coreLength = (name: string) => words(name).filter((w) => !SUFFIXES.has(w)).length;
  const names = [...uses.keys()].sort(
    (a, b) => coreLength(a) - coreLength(b) || uses.get(b)! - uses.get(a)! || a.localeCompare(b),
  );
  for (const name of names) {
    const target = words(name).filter((w) => !SUFFIXES.has(w));
    const scores = typed.map((t) => Math.max(...target.map((w) => similarity(t, w))));
    const score = scores.reduce((sum, s) => sum + s, 0) / scores.length;
    if (Math.min(...scores) >= MIN_WORD && score >= MIN_AVERAGE && score > (best?.score ?? 0)) {
      best = { name, score };
    }
  }
  return best?.name ?? null;
}
