import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveChips } from './components/ActiveChips.tsx';
import { CompanyCard } from './components/CompanyCard.tsx';
import { CompanyDetail } from './components/CompanyDetail.tsx';
import { Stats } from './components/Stats.tsx';
import { Filters, SORT_OPTIONS, type Choices } from './components/Controls.tsx';
import { parseCompanies } from './data/parseCsv.ts';
import { queryCompanies } from './search/query.ts';
import { buildIndex, search, type IndexedCompany } from './search/search.ts';
import { similarCompanies } from './search/similar.ts';
import { MAX_QUERY_CHARS, MIN_QUERY_CHARS, queryProblem } from './search/limits.ts';
import { suggestName } from './search/suggest.ts';
import { looksLikeCin, searchNotice } from './search/notice.ts';
import { compactCin } from './search/normalize.ts';
import { useUrlState, type UrlState } from './useUrlState.ts';

const unique = (values: string[]) => [...new Set(values)].sort();

const PAGE = 25; // results added at a time

const EXAMPLES = [
  { label: 'a name', query: 'Bluepeak Chemicals' },
  { label: 'a misspelt name', query: 'Zephyrs Logistics' },
  { label: 'a CIN', query: 'U91543WB1991PTC100411' },
  { label: 'a former name', query: 'Everline Foods Pvt Ltd' },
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

  const companies = useMemo(() => index?.map((item) => item.company) ?? [], [index]);

  const choices = useMemo<Choices>(() => {
    return {
      states: unique(companies.map((c) => c.state)),
      statuses: unique(companies.map((c) => c.status)),
      years: unique(companies.map((c) => c.incorporated.slice(0, 4))),
    };
  }, [companies]);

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

  const problem = queryProblem(deferredQuery);

  // A single character is not searched yet: the full list stays, with a hint.
  const searchText = problem === 'too-short' ? '' : deferredQuery;
  const blocked = problem === 'too-long' || problem === 'no-letters';

  const results = useMemo(
    () =>
      index && !blocked
        ? queryCompanies(
            index,
            searchText,
            {
              state,
              status,
              yearFrom: from ? Number(from) : undefined,
              yearTo: to ? Number(to) : undefined,
            },
            sortOption?.sort,
          )
        : [],
    [index, blocked, searchText, state, status, from, to, sortOption],
  );

  // Show a page at a time. A new search, filter or sort starts from the first page;
  // opening and closing a company keeps the list as it was.
  const viewKey = JSON.stringify([searchText, state, status, from, to, values.sort]);
  const [more, setMore] = useState({ key: '', limit: PAGE });
  const limit = more.key === viewKey ? more.limit : PAGE;
  const list = useRef<HTMLUListElement>(null);
  const focusAt = useRef<number | null>(null);

  const showMore = () => {
    focusAt.current = limit; // first of the new rows
    setMore({ key: viewKey, limit: limit + PAGE });
  };

  useEffect(() => {
    if (focusAt.current === null) return;
    list.current?.querySelectorAll<HTMLButtonElement>('.open')[focusAt.current]?.focus({ preventScroll: true });
    focusAt.current = null;
  }, [limit]);

  const nameCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of companies) counts.set(c.name, (counts.get(c.name) ?? 0) + 1);
    return counts;
  }, [companies]);

  const filterCount = [state, status, from, to].filter(Boolean).length;
  const anythingSet = values.q.trim() !== '' || filterCount > 0 || Boolean(sortOption?.value);
  const reversed = from !== '' && to !== '' && Number(from) > Number(to);

  // Why is the list empty: do the filters hide matches, or did the search find none?
  const searched = !blocked && !reversed && results.length === 0 && searchText.trim() !== '';
  const matches = useMemo(
    () => (index && !blocked ? search(index, searchText) : []),
    [index, blocked, searchText],
  );
  const notice = searchNotice(searchText, matches, results);
  const unfiltered = searched ? matches.length : 0;
  const suggestion = searched && index && unfiltered === 0 ? suggestName(index, searchText) : null;
  const selected = companies.find((c) => c.company_number === compactCin(values.cin));

  const removeFilters = () => {
    update({ state: '', status: '', from: '', to: '' });
    count.current?.focus();
  };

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
      <header className="masthead">
        <div className="wrap">
          <p className="brand">FileSure internship project</p>
          <h1>Company search</h1>
          <p>Find a company by its name, former name or CIN.</p>
          <p className="disclaimer">
            Sample data: all companies are made up. Not an official FileSure service or record.
          </p>
        </div>
      </header>

      <main className="wrap">
        <div className="search" role="search">
          <input
            ref={input}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            value={values.q}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} // closes a phone keyboard
            placeholder="Name, former name or CIN"
            aria-label="Search by company name, former name or CIN"
            autoComplete="off"
            spellCheck={false}
          />
          {values.q && (
            <button type="button" onClick={clearSearch} aria-label="Clear search">Clear</button>
          )}
        </div>

        <p className="hint" role="status">
          {problem === 'too-short'
            ? `Type at least ${MIN_QUERY_CHARS} characters to search.`
            : 'Results update as you type.'}
        </p>
        <details className="help">
          <summary>What are CIN and status?</summary>
          <p>
            CIN (Corporate Identification Number) is a company’s 21-character registration number.
            Use it to tell apart companies with the same name.
          </p>
          <ul>
            <li><strong>Active:</strong> on the register and able to operate.</li>
            <li><strong>Strike Off:</strong> removed from the register.</li>
            <li><strong>Amalgamated:</strong> merged into another company.</li>
            <li><strong>Under Liquidation:</strong> being wound up.</li>
          </ul>
        </details>

        {!values.q.trim() && (
          <p className="examples">
            Try an example:{' '}
            {EXAMPLES.map((example) => (
              <button
                type="button"
                key={example.query}
                title={example.query}
                aria-label={`Search ${example.label}: ${example.query}`}
                onClick={() => update({ q: example.query })}
              >
                {example.label}
              </button>
            ))}
          </p>
        )}

        {error ? (
          <p className="message" role="alert">
            The company list could not be loaded. Refresh the page to try again. ({error})
          </p>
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
            {anythingSet && (
              <div className="active-row">
                <ActiveChips
                  values={applied}
                  onRemove={(patch) => {
                    update(patch);
                    count.current?.focus(); // the pressed chip disappears
                  }}
                />
                <button type="button" className="link" onClick={resetAll}>Clear all</button>
              </div>
            )}

            <div className="toolbar">
              <p ref={count} tabIndex={-1} className="count" aria-live="polite">
                {results.length} {results.length === 1 ? 'company' : 'companies'}
              </p>
              <label className="sort">
                Sort by
                <select value={sortOption?.value ?? ''} onChange={(e) => update({ sort: e.target.value })}>
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
            </div>

            {problem === 'too-long' ? (
              <div className="message">
                <h2>That search is too long</h2>
                <p>
                  Use up to {MAX_QUERY_CHARS} characters: one company name, part of a name, or a
                  21-character CIN.
                </p>
                <button type="button" onClick={clearSearch}>Clear search</button>
              </div>
            ) : problem === 'no-letters' ? (
              <div className="message">
                <h2>Type a name or CIN</h2>
                <p>Names in this list are written in English letters and numbers.</p>
                <button type="button" onClick={clearSearch}>Clear search</button>
              </div>
            ) : results.length === 0 && reversed ? (
              <div className="message">
                <h2>The year range is the wrong way round</h2>
                <p>“From” is {from} but “to” is {to}, so no company can match.</p>
                <button
                  type="button"
                  onClick={() => {
                    update({ from: to, to: from });
                    count.current?.focus();
                  }}
                >
                  Swap years
                </button>
              </div>
            ) : results.length === 0 ? (
              <div className="message">
                <h2>No companies found</h2>
                {suggestion ? (
                  <p>
                    Did you mean{' '}
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        update({ q: suggestion });
                        count.current?.focus();
                      }}
                    >
                      {suggestion}
                    </button>
                    ?
                  </p>
                ) : unfiltered > 0 ? (
                  <p>
                    Your search has {unfiltered} {matches.some((m) => m.exact) ? '' : 'close '}{unfiltered === 1 ? 'match' : 'matches'} outside these filters.{' '}
                    <button type="button" className="link" onClick={removeFilters}>Remove filters</button>
                  </p>
                ) : (
                  <p>
                    {looksLikeCin(searchText)
                      ? 'No company in this sample has this CIN. Check all 21 characters.'
                      : 'Check the spelling, or try part of the name.'}
                  </p>
                )}
                <button type="button" onClick={resetAll}>Clear all</button>
              </div>
            ) : (
              <>
                {notice && <p className="warning notice" role="status">{notice}</p>}
                <div className="columns" aria-hidden="true">
                  <span>Company and CIN</span>
                  <div><span>State</span><span>Incorporated</span><span>Paid-up capital</span><span>Status</span></div>
                </div>
                <ul className="results" ref={list}>
                  {results.slice(0, limit).map((r) => (
                    <CompanyCard
                      key={r.company.company_number}
                      result={r}
                      sameName={(nameCounts.get(r.company.name) ?? 1) - 1}
                      onOpen={openDetail}
                      query={searchText}
                    />
                  ))}
                </ul>
                {results.length > limit && (
                  <div className="more">
                    <p>Showing {limit} of {results.length}</p>
                    <button type="button" onClick={showMore}>
                      Show {Math.min(PAGE, results.length - limit)} more
                    </button>
                  </div>
                )}
              </>
            )}

            {values.cin && (
              <CompanyDetail
                key={values.cin}
                company={selected}
                cin={values.cin}
                total={companies.length}
                similar={selected ? similarCompanies(companies, selected) : []}
                onOpen={openDetail}
                onClose={closeDetail}
              />
            )}
            <Stats companies={companies} />
          </>
        )}
      </main>

      <footer className="wrap">
        <p>FileSure internship project with sample data. All companies listed here are made up.</p>
        <p>Turnover and industry are not available in this data.</p>
      </footer>
    </>
  );
}
