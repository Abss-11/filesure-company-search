import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveChips } from './components/ActiveChips.tsx';
import { CompanyCard } from './components/CompanyCard.tsx';
import { CompanyDetail } from './components/CompanyDetail.tsx';
import { Filters, SORT_OPTIONS, type Choices } from './components/Controls.tsx';
import { parseCompanies } from './data/parseCsv.ts';
import { queryCompanies } from './search/query.ts';
import { buildIndex, type IndexedCompany } from './search/search.ts';
import { useUrlState, type UrlState } from './useUrlState.ts';

const unique = (values: string[]) => [...new Set(values)].sort();

const EXAMPLES = [
  { label: 'Company name', query: 'Bluepeak Chemicals Private Limited' },
  { label: 'Name with a typo', query: 'Zephyrs Logistics' },
  { label: 'CIN', query: 'U91543WB1991PTC100411' },
  { label: 'Former name', query: 'Everline Foods Pvt Ltd' },
];

export default function App() {
  const [index, setIndex] = useState<IndexedCompany[] | null>(null);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { values, type, update, openDetail, closeDetail, clearAll } = useUrlState();
  const deferredQuery = useDeferredValue(values.q); // keeps typing responsive
  const input = useRef<HTMLInputElement>(null);
  const count = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/companies.csv`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then((text) => setIndex(buildIndex(parseCompanies(text))))
      .catch((e: Error) => setError(e.message));
  }, []);

  const choices = useMemo<Choices>(() => {
    const companies = index?.map((item) => item.company) ?? [];
    return {
      states: unique(companies.map((c) => c.state)),
      statuses: unique(companies.map((c) => c.status)),
      years: unique(companies.map((c) => c.incorporated.slice(0, 4))),
    };
  }, [index]);

  // Ignore values typed into the URL that are not real choices.
  const valid = (value: string, options: string[]) => (options.includes(value) ? value : '');
  const applied: UrlState = {
    ...values,
    state: valid(values.state, choices.states),
    status: valid(values.status, choices.statuses),
    from: valid(values.from, choices.years),
    to: valid(values.to, choices.years),
  };
  const sortOption = SORT_OPTIONS.find((o) => o.value === values.sort);
  const { state, status, from, to } = applied;

  const results = useMemo(
    () =>
      index
        ? queryCompanies(
            index,
            deferredQuery,
            {
              state,
              status,
              yearFrom: from ? Number(from) : undefined,
              yearTo: to ? Number(to) : undefined,
            },
            sortOption?.sort,
          )
        : [],
    [index, deferredQuery, state, status, from, to, sortOption],
  );

  const filterCount = [state, status, from, to].filter(Boolean).length;
  const anythingSet = values.q !== '' || filterCount > 0 || Boolean(sortOption?.value);
  const reversed = from !== '' && to !== '' && Number(from) > Number(to);

  const clearSearch = () => {
    update({ q: '' });
    input.current?.focus();
  };

  // The button that was pressed disappears, so give keyboard users a place to land.
  // The count is used because focusing the input would open a phone keyboard.
  const resetAll = () => {
    clearAll();
    count.current?.focus();
  };

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <h1>Company search</h1>
          <p>Search by company name or CIN. Small spelling mistakes and Ltd/Limited are handled.</p>
        </div>
      </header>
      <main className="wrap">
        <div className="search" role="search">
          <input
            ref={input}
            type="text"
            value={values.q}
            onChange={(e) => type(e.target.value)}
            placeholder="Company name or CIN"
            aria-label="Search by company name or CIN"
            autoComplete="off"
            spellCheck={false}
          />
          {values.q && (
            <button type="button" onClick={clearSearch} aria-label="Clear search">Clear</button>
          )}
        </div>

        <ul className="examples" aria-label="Example searches">
          {EXAMPLES.map((example) => (
            <li key={example.query}>
              <button type="button" onClick={() => update({ q: example.query })}>
                <span>{example.label}</span> {example.query}
              </button>
            </li>
          ))}
        </ul>

        {error ? (
          <p className="message" role="alert">Could not load companies: {error}</p>
        ) : !index ? (
          <p className="message">Loading companies…</p>
        ) : (
          <>
            <button
              type="button"
              className="filter-toggle"
              aria-expanded={filtersOpen}
              aria-controls="filters"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              Filters{filterCount > 0 && ` (${filterCount})`}
            </button>
            <div id="filters" className={filtersOpen ? 'filters is-open' : 'filters'}>
              <Filters values={applied} choices={choices} onChange={update} />
            </div>
            {reversed && (
              <p className="warning" role="alert">
                “From” year is later than “To” year, so nothing can match.
              </p>
            )}

            <ActiveChips
              values={applied}
              onRemove={(patch) => {
                update(patch);
                count.current?.focus(); // the pressed chip disappears
              }}
            />

            <div className="toolbar">
              <p ref={count} tabIndex={-1} className="count" aria-live="polite">
                {results.length} {results.length === 1 ? 'company' : 'companies'}
              </p>
              <label className="sort">
                Sort
                <select value={sortOption?.value ?? ''} onChange={(e) => update({ sort: e.target.value })}>
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
              {anythingSet && <button type="button" onClick={resetAll}>Clear all</button>}
            </div>

            {results.length === 0 ? (
              <div className="message">
                <p>No companies match your search and filters.</p>
                <p>Check the spelling, or remove a filter.</p>
                <button type="button" onClick={resetAll}>Clear all</button>
              </div>
            ) : (
              <ul className="results">
                {results.map((r) => (
                  <CompanyCard key={r.company.company_number} result={r} onOpen={openDetail} query={deferredQuery} />
                ))}
              </ul>
            )}

            {values.cin && (
              <CompanyDetail
                key={values.cin}
                company={index.find((i) => i.company.company_number === values.cin)?.company}
                onClose={closeDetail}
              />
            )}
        </>
      )}

      <footer>
        <p>Sample data: 600 made-up Indian companies.</p>
        <p>
          The supplied CSV has no turnover field, so results can be sorted by paid-up capital,
          incorporation date or name, but not by turnover.
        </p>
      </footer>
    </main>
    </>
  );
}
