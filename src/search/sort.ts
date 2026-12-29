import type { Company } from '../types.ts';
import type { SearchResult } from './search.ts';

export type SortKey = 'relevance' | 'capital' | 'date' | 'name';
export type SortDirection = 'asc' | 'desc';
export interface Sort {
  key: SortKey;
  direction?: SortDirection;
}

const COMPARE: Record<Exclude<SortKey, 'relevance'>, (a: Company, b: Company) => number> = {
  capital: (a, b) => a.paid_up_capital_inr - b.paid_up_capital_inr,
  date: (a, b) => a.incorporated.localeCompare(b.incorporated), // YYYY-MM-DD sorts as text
  name: (a, b) => a.name.localeCompare(b.name),
};

/** Largest capital first, newest first, names A to Z. */
const DEFAULT_DIRECTION: Record<Exclude<SortKey, 'relevance'>, SortDirection> = {
  capital: 'desc',
  date: 'desc',
  name: 'asc',
};

/**
 * Returns a new array. The input must be in relevance order: the sort is stable,
 * so equal values keep that order in both directions.
 */
export function sortResults(results: SearchResult[], sort: Sort = { key: 'relevance' }): SearchResult[] {
  const { key } = sort;
  if (key === 'relevance') return [...results];
  const sign = (sort.direction ?? DEFAULT_DIRECTION[key]) === 'asc' ? 1 : -1;
  return [...results].sort((a, b) => sign * COMPARE[key](a.company, b.company));
}
