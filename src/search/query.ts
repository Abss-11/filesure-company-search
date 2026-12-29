import { applyFilters, type Filters } from './filters.ts';
import { search, type IndexedCompany, type SearchResult } from './search.ts';
import { sortResults, type Sort } from './sort.ts';

/** The single call the UI will need: search, then filter, then sort. */
export function queryCompanies(
  index: IndexedCompany[],
  text: string,
  filters: Filters = {},
  sort?: Sort,
): SearchResult[] {
  return sortResults(applyFilters(search(index, text), filters), sort);
}
