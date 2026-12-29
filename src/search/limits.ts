import { words } from './normalize.ts';

// Company names here are far shorter. Very long queries are not searched, because
// matching many words against every company can freeze the page.
export const MAX_QUERY_CHARS = 100;
export const MAX_QUERY_WORDS = 12;
export const MIN_QUERY_CHARS = 2;

export type QueryProblem = 'too-long' | 'too-short' | 'no-letters' | null;

export function queryProblem(query: string): QueryProblem {
  const text = query.trim();
  if (text === '') return null; // browse everything
  if (text.length > MAX_QUERY_CHARS || words(text).length > MAX_QUERY_WORDS) return 'too-long';
  const typed = words(text).join('');
  if (typed === '') return 'no-letters';
  return typed.length < MIN_QUERY_CHARS ? 'too-short' : null;
}
