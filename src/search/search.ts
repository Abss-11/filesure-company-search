import type { Company } from '../types.ts';
import { editDistance } from './distance.ts';
import { compactCin, words } from './normalize.ts';

export const Tier = {
  ExactCin: 1,
  ExactName: 2,
  ExactOldName: 3,
  Partial: 4,
  AllWords: 5,
  Fuzzy: 6,
} as const;
export type Tier = (typeof Tier)[keyof typeof Tier];

export type MatchedField = 'cin' | 'name' | 'old_name';

export interface SearchResult {
  company: Company;
  tier: Tier | null; // null when there is no query
  field: MatchedField | null;
  edits: number;
  exact: boolean; // stays true after the UI re-sorts, so it can be highlighted
}

interface NameParts {
  full: string;
  core: string[]; // words without the trailing "private limited"
  suffix: string;
  suffixEdits: number;
}

const SUFFIXES = ['private', 'limited'];

/** fuzzySuffix is for queries only, so "Limted" is still read as a suffix. */
function parseName(text: string, fuzzySuffix = false): NameParts {
  const all = words(text);
  const core = [...all];
  const suffix: string[] = [];
  let suffixEdits = 0;
  while (core.length > 0) {
    const last = core[core.length - 1]!;
    const match = SUFFIXES.find(
      (s) => s === last || (fuzzySuffix && last.length >= 5 && editDistance(last, s) === 1),
    );
    if (!match) break;
    if (match !== last) suffixEdits++;
    suffix.unshift(match);
    core.pop();
  }
  return { full: all.join(' '), core, suffix: suffix.join(' '), suffixEdits };
}

export interface IndexedCompany {
  company: Company;
  cin: string;
  name: NameParts;
  oldName: NameParts | null;
}

/** Normalise every company once, so typing does not repeat the work. */
export function buildIndex(companies: Company[]): IndexedCompany[] {
  return companies.map((company) => ({
    company,
    cin: compactCin(company.company_number),
    name: parseName(company.name),
    oldName: company.old_name ? parseName(company.old_name) : null,
  }));
}

function allowedEdits(word: string): number {
  if (/\d/.test(word) || word.length <= 3) return 0;
  return word.length <= 7 ? 1 : 2;
}

/** Edits needed for a query word to match a name word, or null if it cannot. */
function wordCost(query: string, target: string): number | null {
  if (target.startsWith(query)) return 0;
  const d = editDistance(query, target);
  return d <= allowedEdits(query) ? d : null;
}

/**
 * Fewest edits to match every query word to a different name word, in any order.
 * Two neighbouring words may be joined on either side ("blue peak" = "bluepeak").
 */
function matchWords(query: string[], target: string[]): number | null {
  const used = new Array<boolean>(target.length).fill(false);

  function from(i: number): number | null {
    if (i === query.length) return 0;
    let best: number | null = null;
    const attempt = (q: string, qCount: number, slots: number[]) => {
      if (slots.some((s) => used[s])) return;
      const cost = wordCost(q, slots.map((s) => target[s]).join(''));
      if (cost === null) return;
      slots.forEach((s) => (used[s] = true));
      const rest = from(i + qCount);
      slots.forEach((s) => (used[s] = false));
      if (rest !== null && (best === null || cost + rest < best)) best = cost + rest;
    };
    for (let j = 0; j < target.length; j++) {
      attempt(query[i]!, 1, [j]);
      if (i + 1 < query.length) attempt(query[i]! + query[i + 1]!, 2, [j]);
      if (j + 1 < target.length) attempt(query[i]!, 1, [j, j + 1]);
    }
    return best;
  }

  return from(0);
}

interface Match {
  tier: Tier;
  field: MatchedField;
  edits: number;
  suffixMatch: boolean;
}

function matchName(query: NameParts, target: NameParts, field: 'name' | 'old_name'): Match | null {
  const suffixMatch = query.suffix !== '' && query.suffix === target.suffix;
  const found = (tier: Tier, edits = 0): Match => ({ tier, field, edits, suffixMatch });

  if (query.full === target.full) {
    return found(field === 'name' ? Tier.ExactName : Tier.ExactOldName);
  }

  const qCore = query.core.join('');
  const tCore = target.core.join('');
  // With a typed suffix the rest of the name must be complete, not just a prefix.
  const joinedMatch = qCore !== '' && (query.suffix ? tCore === qCore : tCore.startsWith(qCore));
  // A misspelled suffix must fall through, so that it is counted as a typo.
  if (query.suffixEdits === 0 && (target.full.startsWith(query.full) || joinedMatch)) {
    return found(Tier.Partial);
  }

  // A query made only of suffix words is matched against the whole name.
  const suffixOnly = query.core.length === 0;
  const edits = suffixOnly
    ? matchWords(query.full.split(' '), target.full.split(' '))
    : matchWords(query.core, target.core);
  if (edits === null) return null;
  const total = edits + (suffixOnly ? 0 : query.suffixEdits);
  return found(total === 0 ? Tier.AllWords : Tier.Fuzzy, total);
}

function matchCin(query: string, cin: string): Match | null {
  const found = (tier: Tier, edits = 0): Match => ({ tier, field: 'cin', edits, suffixMatch: false });
  if (query === cin) return found(Tier.ExactCin);
  // Digits are required so that ordinary words are never read as part of a CIN.
  if (query.length >= 4 && /\d/.test(query) && cin.includes(query)) return found(Tier.Partial);
  if (query.length >= cin.length - 2 && editDistance(query, cin) === 1) return found(Tier.Fuzzy, 1);
  return null;
}

const FIELD_ORDER: Record<MatchedField, number> = { cin: 0, name: 1, old_name: 2 };

function compareMatches(a: Match, b: Match): number {
  return (
    a.tier - b.tier ||
    FIELD_ORDER[a.field] - FIELD_ORDER[b.field] ||
    a.edits - b.edits ||
    Number(b.suffixMatch) - Number(a.suffixMatch)
  );
}

function compareCompanies(a: Company, b: Company): number {
  return a.name.localeCompare(b.name) || a.company_number.localeCompare(b.company_number);
}

/** Returns matches in relevance order. A blank query returns everything by name. */
export function search(index: IndexedCompany[], rawQuery: string): SearchResult[] {
  if (rawQuery.trim() === '') {
    return index
      .map(({ company }) => ({ company, tier: null, field: null, edits: 0, exact: false }))
      .sort((a, b) => compareCompanies(a.company, b.company));
  }

  const query = parseName(rawQuery, true);
  if (query.full === '') return []; // punctuation only
  const cinQuery = compactCin(rawQuery);

  const hits: { company: Company; match: Match }[] = [];
  for (const item of index) {
    const [best] = [
      matchCin(cinQuery, item.cin),
      matchName(query, item.name, 'name'),
      item.oldName && matchName(query, item.oldName, 'old_name'),
    ]
      .filter((m): m is Match => m !== null)
      .sort(compareMatches);
    if (best) hits.push({ company: item.company, match: best });
  }

  return hits
    .sort((a, b) => compareMatches(a.match, b.match) || compareCompanies(a.company, b.company))
    .map(({ company, match }) => ({
      company,
      tier: match.tier,
      field: match.field,
      edits: match.edits,
      exact: match.tier <= Tier.ExactOldName,
    }));
}
