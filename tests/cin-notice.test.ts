import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseCompanies } from '../src/data/parseCsv.ts';
import { applyFilters, type Filters } from '../src/search/filters.ts';
import { searchNotice } from '../src/search/notice.ts';
import { buildIndex, search, Tier } from '../src/search/search.ts';

const csv = readFileSync(new URL('../public/data/companies.csv', import.meta.url), 'utf8');
const index = buildIndex(parseCompanies(csv));
const REAL = 'U91543WB1991PTC100411';
const TYPO = 'U91543WB1991PTC100412';

function run(query: string, filters: Filters = {}) {
  const all = search(index, query);
  const shown = applyFilters(all, filters);
  return { shown, notice: searchNotice(query, all, shown) };
}

test('CIN with one wrong digit is a warned close match, never exact', () => {
  const { shown, notice } = run(TYPO);
  assert.equal(shown[0]!.company.company_number, REAL);
  assert.equal(shown[0]!.tier, Tier.Fuzzy);
  assert.ok(shown.every((r) => !r.exact));
  assert.match(notice!, /No exact match for this CIN.*Check the CIN carefully/);
});

test('correct CIN has no warning', () => {
  const { shown, notice } = run(REAL.toLowerCase());
  assert.equal(shown[0]!.exact, true);
  assert.equal(notice, null);
});

test('CIN typo is still warned about under filters', () => {
  assert.match(run(TYPO, { state: 'West Bengal' }).notice!, /No exact match for this CIN/);
});

test('partial CIN says it is not exact', () => {
  assert.match(run('100411').notice!, /No exact match for this CIN.*contain/);
});

test('two wrong digits return nothing', () => {
  assert.equal(run('U91543WB1991PTC100499').shown.length, 0);
});

test('exact match hidden by filters is reported', () => {
  const { notice } = run('Manthan Logistics', {});
  assert.equal(notice, 'No exact name match. Showing close matches.');
  assert.match(run('Manthan Logistics Private Limited', { state: 'Kerala' }).notice!, /hidden by your filters/);
});

test('mild name typo is noticed; exact current or former name is not', () => {
  assert.match(run('Zephyrs Logistics').notice!, /close matches/);
  assert.equal(run('Zephyrus Logistics Private Limited').notice, null);
  assert.equal(run('Everline Foods Private Limited').notice, null);
});
