// Warns when what is on screen is not exactly what was typed. It never changes results.
import { compactCin } from './normalize.ts';
import { Tier, type SearchResult } from './search.ts';

/** Company names here have no digits, so a query with digits is meant as a CIN. */
export function looksLikeCin(query: string): boolean {
  return compactCin(query).length >= 4 && /\d/.test(query);
}

/**
 * `all` is every match for the query, `shown` is what is left after filters.
 * Null when there is nothing to warn about, or nothing to show.
 */
export function searchNotice(query: string, all: SearchResult[], shown: SearchResult[]): string | null {
  if (query.trim() === '' || shown.length === 0 || shown.some((r) => r.exact)) return null;
  if (all.some((r) => r.exact)) return 'The exact match is hidden by your filters. Showing close matches.';
  if (!looksLikeCin(query)) return 'No exact name match. Showing close matches.';
  return shown.some((r) => r.field === 'cin' && r.tier === Tier.Fuzzy)
    ? 'No exact match for this CIN. Closest match shown. Check the CIN carefully.'
    : 'No exact match for this CIN. Showing CINs that contain what you typed.';
}
