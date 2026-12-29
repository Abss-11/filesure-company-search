// Display only: marks the text that relates to the query. It does not affect matching.
import { editDistance } from '../search/distance.ts';
import { compactCin, words } from '../search/normalize.ts';

export interface Part {
  text: string;
  hit: boolean;
}

const SUFFIXES = new Set(['private', 'limited']);

/** Characters of a name word to mark for one query word (0 = none). */
function markedLength(query: string, word: string, shown: string): number {
  const target = words(word)[0] ?? '';
  if (target === query) return shown.length;
  if (target.startsWith(query)) return Math.min(query.length, shown.length);
  const allowed = /\d/.test(query) || query.length <= 3 ? 0 : query.length <= 7 ? 1 : 2;
  return editDistance(query, target) <= allowed ? shown.length : 0;
}

export function highlightName(name: string, rawQuery: string): Part[] {
  const all = words(rawQuery);
  // "Private Limited" is in most names, so mark it only when nothing else was typed.
  const core = all.filter((w) => !SUFFIXES.has(w));
  const query = core.length > 0 ? core : all;
  const pieces = name.split(/([A-Za-z0-9]+)/); // words are at the odd positions
  const marked = pieces.map(() => 0);
  const joinedQuery = query.slice(1).map((w, i) => query[i] + w); // "blue peak"

  for (let i = 1; i < pieces.length; i += 2) {
    for (const q of [...query, ...joinedQuery]) {
      marked[i] = Math.max(marked[i]!, markedLength(q, pieces[i]!, pieces[i]!));
    }
    // One typed word covering two name words, such as "manthanlogistics".
    const next = pieces[i + 2];
    if (next && query.includes((pieces[i]! + next).toLowerCase())) {
      marked[i] = pieces[i]!.length;
      marked[i + 2] = next.length;
    }
  }

  return pieces.flatMap((piece, i) => {
    const n = marked[i]!;
    return [
      { text: piece.slice(0, n), hit: true },
      { text: piece.slice(n), hit: false },
    ].filter((part) => part.text !== '');
  });
}

export function highlightCin(cin: string, rawQuery: string): Part[] {
  const query = compactCin(rawQuery);
  const at = query ? cin.indexOf(query) : -1;
  if (at < 0) return [{ text: cin, hit: false }];
  return [
    { text: cin.slice(0, at), hit: false },
    { text: query, hit: true },
    { text: cin.slice(at + query.length), hit: false },
  ].filter((part) => part.text !== '');
}
