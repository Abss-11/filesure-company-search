import assert from 'node:assert/strict';
import { test } from 'node:test';
import { queryCompanies } from '../src/search/query.ts';
import { buildIndex, Tier } from '../src/search/search.ts';
import { sortResults, type Sort } from '../src/search/sort.ts';
import type { Company } from '../src/types.ts';

const company = (
  company_number: string, name: string, state: string, status: string,
  incorporated: string, paid_up_capital_inr: number,
): Company => ({ company_number, name, old_name: '', state, status, incorporated, paid_up_capital_inr });

const index = buildIndex([
  company('C1', 'Alpha Foods Limited', 'Kerala', 'Active', '1999-12-31', 500000),
  company('C2', 'Alpha Foods India Limited', 'Kerala', 'Active', '2000-01-01', 900000),
  company('C3', 'Alpha Foods Trading Limited', 'Delhi', 'Active', '2005-06-15', 500000),
  company('C4', 'Beta Steels Limited', 'Kerala', 'Strike Off', '2010-12-31', 500000),
  company('C5', 'Gamma Agro Limited', 'Kerala', 'Active', '2011-01-01', 100000),
]);
const ids = (...args: Parameters<typeof queryCompanies> extends [unknown, ...infer R] ? R : never) =>
  queryCompanies(index, ...args).map((r) => r.company.company_number);

test('filters combine, each one narrowing the result', () => {
  assert.deepEqual(ids('', { state: 'Kerala' }), ['C2', 'C1', 'C4', 'C5']);
  assert.deepEqual(ids('', { state: 'Kerala', status: 'Active' }), ['C2', 'C1', 'C5']);
  assert.deepEqual(ids('', { state: 'Kerala', status: 'Active', yearFrom: 2000 }), ['C2', 'C5']);
  assert.deepEqual(ids('alpha', { state: 'Kerala', status: 'Active', yearTo: 1999 }), ['C1']);
});

test('year range includes both boundary years', () => {
  assert.deepEqual(ids('', { yearFrom: 2000, yearTo: 2010 }).sort(), ['C2', 'C3', 'C4']);
  assert.deepEqual(ids('', { yearFrom: 1999, yearTo: 1999 }), ['C1']);
  assert.deepEqual(ids('', { yearFrom: 2011 }), ['C5']);
});

test('sorting by capital, date and name, in both directions', () => {
  assert.deepEqual(ids('', {}, { key: 'capital' }), ['C2', 'C1', 'C3', 'C4', 'C5']);
  assert.deepEqual(ids('', {}, { key: 'capital', direction: 'asc' }), ['C5', 'C1', 'C3', 'C4', 'C2']);
  assert.deepEqual(ids('', {}, { key: 'date' }), ['C5', 'C4', 'C3', 'C2', 'C1']);
  assert.deepEqual(ids('', {}, { key: 'date', direction: 'asc' }), ['C1', 'C2', 'C3', 'C4', 'C5']);
  assert.deepEqual(ids('', {}, { key: 'name', direction: 'desc' }), ['C5', 'C4', 'C3', 'C1', 'C2']);
});

test('sort is stable: ties keep relevance order, and input is not changed', () => {
  const relevance = queryCompanies(index, 'alpha foods limited');
  const before = relevance.map((r) => r.company.company_number);
  const tied = before.filter((id) => id !== 'C2'); // C1 and C3 have equal capital
  for (const direction of ['asc', 'desc'] as const) {
    const sorted = sortResults(relevance, { key: 'capital', direction }).map((r) => r.company.company_number);
    assert.deepEqual(sorted.filter((id) => id !== 'C2'), tied, direction);
  }
  assert.deepEqual(relevance.map((r) => r.company.company_number), before);
});

test('relevance is the default sort', () => {
  assert.deepEqual(ids('alpha foods limited'), ids('alpha foods limited', {}, { key: 'relevance' }));
  assert.equal(ids('alpha foods limited')[0], 'C1');
});

test('exact flag survives filtering and every sort', () => {
  const sorts: Sort[] = [{ key: 'relevance' }, { key: 'capital' }, { key: 'date' }, { key: 'name' }];
  for (const sort of sorts) {
    const results = queryCompanies(index, 'alpha foods limited', { status: 'Active' }, sort);
    assert.deepEqual(results.filter((r) => r.exact).map((r) => r.company.company_number), ['C1'], sort.key);
  }
  // Under a capital sort the exact match need not be first.
  assert.equal(queryCompanies(index, 'alpha foods limited', {}, { key: 'capital' })[0]!.exact, false);
});

test('name without legal suffix is partial, not exact', () => {
  const [first] = queryCompanies(index, 'alpha foods');
  assert.equal(first!.tier, Tier.Partial);
  assert.equal(first!.exact, false);
});

test('empty results', () => {
  assert.deepEqual(ids('zzzzzz'), []);
  assert.deepEqual(ids('beta', { status: 'Active' }), []);
  assert.deepEqual(ids('', { state: 'Gujarat' }), []);
  assert.deepEqual(ids('', { yearFrom: 2010, yearTo: 2000 }), []); // reversed range
  assert.deepEqual(ids('zzzzzz', { state: 'Kerala' }, { key: 'capital' }), []);
});
