const ABBREVIATIONS: Record<string, string> = { ltd: 'limited', pvt: 'private' };

/** Lowercase, drop punctuation, collapse spaces, expand Ltd and Pvt. */
export function words(text: string): string[] {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => ABBREVIATIONS[w] ?? w);
}

/** CIN form: uppercase letters and digits only. */
export function compactCin(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
