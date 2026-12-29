import { words } from './normalize.ts';

// Company names here are far shorter. Very long queries are not searched, because
// matching many words against every company can freeze the page.
export const MAX_QUERY_CHARS = 100;
export const MAX_QUERY_WORDS = 12;

export type QueryProblem = 'too-long' | 'no-letters' | null;

export function queryProblem(query: string): QueryProblem {
  const text = query.trim();
  if (text === '') return null; // browse everything
  if (text.length > MAX_QUERY_CHARS || words(text).length > MAX_QUERY_WORDS) return 'too-long';
  return words(text).length === 0 ? 'no-letters' : null;
}
