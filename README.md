# Company search

A search page over 600 made-up Indian companies.

## What it does
- Search by company name, former name or CIN. Exact matches come first, then close matches.
- Tolerates misspellings, extra spaces, punctuation, `Ltd`/`Limited` and `Pvt`/`Private`.
- Filters by state, status and incorporation year range.
- Sorts by relevance (default), paid-up capital, incorporation date or name.
- Shows a detail view with every CSV field, a Copy CIN button and up to 5 companies from the
  same state, nearest in paid-up capital.
- Renders results incrementally: 25 at first, then 25 more with "Show more".
- Suggests "did you mean" when a misspelling is too large for search, and says when filters
  are hiding matches.
- Notes when several companies share a name, and shows totals for the dataset.
- Warns when nothing matches exactly, with a stronger warning for a mistyped or partial CIN,
  and labels former-name exact matches separately.
- Starts searching from 2 characters; blank input shows the full list.
- Explains searches it cannot run: over 100 characters or 12 words, or no English letters
  or digits.
- Keeps search, filters, sort and the open company in the URL, so refresh, Back and links work.

## Data note: no turnover
The brief mentions sorting by turnover, but the supplied CSV has **no turnover field**
(and no industry field). No data has been invented, and paid-up capital is not presented
as a stand-in for turnover.

CSV fields: `company_number` (CIN), `name`, `old_name`, `state`, `incorporated`,
`status`, `paid_up_capital_inr`.

## How to run
Needs Node 22.12 or newer.

```bash
npm install
npm run dev        # development, http://localhost:5173
npm test
npm run typecheck
npm run build      # type check, then production build into dist/
npm run preview    # serve the build, http://localhost:4173
```

## Architecture
React, TypeScript and Vite. A static site with no backend: the browser loads the CSV once,
normalises it into an in-memory index, and searches that.

`queryCompanies()` runs **search, then filter, then sort**. These are plain functions that
do not depend on React, so they are tested directly.

| Path | Role |
|---|---|
| `src/types.ts` | The company record |
| `src/data/parseCsv.ts` | CSV reader; fails on a wrong header or a bad row |
| `src/search/normalize.ts` | Text and CIN normalisation |
| `src/search/distance.ts` | Edit distance, with a swap of two letters counted as one |
| `src/search/search.ts` | Index, matching and ranking |
| `src/search/filters.ts`, `sort.ts`, `query.ts` | Filtering, sorting and the combined call |
| `src/search/suggest.ts`, `similar.ts`, `limits.ts`, `notice.ts` | Did-you-mean, similar companies, query limits and warnings; none affects ranking |
| `src/format/` | Indian money format, dates and match highlighting (display only) |
| `src/useUrlState.ts` | State kept in the URL, and history behaviour |
| `src/App.tsx`, `src/components/` | Page, cards, filters and detail view |

## Search ranking
| Tier | Match | Highlighted as exact |
|---|---|---|
| 1 | Full CIN | Yes |
| 2 | Full current name | Yes |
| 3 | Full former name | Yes |
| 4 | Part of a CIN, or the start of a name | No |
| 5 | Every query word found, in any order | No |
| 6 | Close match with typos | No |

Within a tier: CIN, then current name, then former name; fewer typos; matching legal
suffix; name; CIN.

Rules:
- Case, punctuation and extra spaces are ignored. `Ltd` is `Limited`; `Pvt` is `Private`.
- A name typed without its legal suffix is a **partial** match, not exact, because both
  "X Limited" and "X Private Limited" can exist.
- Typos allowed per word: none up to 3 letters, 1 for 4 to 7, 2 for 8 or more.
- A query word may be the start of a name word. Split or joined words match
  ("blue peak" finds "Bluepeak").
- Partial CIN needs at least 4 characters including a digit. A nearly complete CIN may
  have one wrong character.

## Decisions and rejected alternatives
| Decision | Rejected | Why |
|---|---|---|
| Static site | Backend or database | 600 read-only rows do not need a server |
| Own ranking tiers | Fuse.js or one similarity score | Exact-first must be guaranteed and explainable |
| Edit distance | Soundex and other phonetic matching | Built around English pronunciation |
| Small CSV reader | Papa Parse | One known, simple file |
| Query string for state | A routing library | One page |
| Native `<dialog>` for details | A modal library | Built-in focus handling and Esc key |
| Single-select filters | Multi-select | Simpler, especially on phones |
| A chosen sort applies to all results | Keeping exact matches pinned on top | The chosen order is respected; exact matches stay highlighted |
| Empty result for a reversed year range, with a warning | Swapping the years silently | The user sees what happened |

Many companies share a name, so cards always show the CIN.

## Testing
`npm test` runs 37 tests with Node's built-in runner: exact, suffix, typo, former-name and
CIN matching, warnings for near-miss CINs, filter combinations, boundary years, sort stability, money formatting,
empty results, suggestions, similar companies, and searches against the real CSV.

There are no automated UI tests; the page is checked by hand.

## Limits
- The whole CSV is downloaded and searched in the browser. Only the rows shown are rendered,
  but a much larger set would need server-side search.
- A refresh returns the list to the first 25 results.
- Very short queries match many companies.

## Links

- Live: https://filesure-company-search-liart.vercel.app
- Repo: https://github.com/Abss-11/filesure-company-search
