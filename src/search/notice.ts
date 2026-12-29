// Warns when what is on screen is not exactly what was typed. It never changes results.
import { compactCin } from './normalize.ts';
import { Tier, type SearchResult } from './search.ts';

// Shapes that occur inside a CIN, such as U91543..., 100411, KL2000 or 2019PTC1697.
const CIN_SHAPES = [
  /^[LU]\d{3}/, // from the start
  /^\d{4,}$/, // a run of digits
  /^\d*[A-Z]{2}(19|20)\d{2}([A-Z]{3}\d*)?$/, // state and year
  /^(19|20)\d{2}(PTC|PLC)\d*$/,
  /^(PTC|PLC)\d+$/,
  /^(?=(?:\D*\d){8})[A-Z0-9]{19,23}$/, // full length, with a mistake in it
];

/** Digits alone are not enough: "abc 123" is a mistyped name, not a CIN. */
export function looksLikeCin(query: string): boolean {
  const cin = compactCin(query);
  return CIN_SHAPES.some((shape) => shape.test(cin));
}

/**
 * `all` is every match for the query, `shown` is what is left after filters.
 * Null when there is nothing to warn about, or nothing to show.
 */
export function searchNotice(query: string, all: SearchResult[], shown: SearchResult[]): string | null {
  if (query.trim() === '' || shown.length === 0 || shown.some((r) => r.exact)) return null;
  if (all.some((r) => r.exact)) return 'The exact match is hidden by your filters. Showing other matches.';
  const byCin = shown.some((r) => r.field === 'cin');
  if (byCin || looksLikeCin(query)) {
    return shown.some((r) => r.field === 'cin' && r.tier === Tier.Fuzzy)
      ? 'No exact match for this CIN. Closest match shown. Check the CIN carefully.'
      : 'Showing CINs that contain what you typed. Enter all 21 characters for an exact match.';
  }
  return shown.some((r) => r.tier !== Tier.Fuzzy)
    ? 'Showing names and former names that match what you typed.'
    : 'No exact name match. Showing close matches.';
}
