import type { SearchResult } from './search.ts';

/** An unset field means "do not filter on it". */
export interface Filters {
  state?: string;
  status?: string;
  yearFrom?: number; // inclusive
  yearTo?: number; // inclusive
}

/** Keeps results matching every set filter. Order and `exact` are untouched. */
export function applyFilters(results: SearchResult[], filters: Filters): SearchResult[] {
  const { state, status, yearFrom, yearTo } = filters;
  return results.filter(({ company }) => {
    const year = Number(company.incorporated.slice(0, 4));
    return (
      (!state || company.state === state) &&
      (!status || company.status === status) &&
      (yearFrom === undefined || year >= yearFrom) &&
      (yearTo === undefined || year <= yearTo)
    );
  });
}
