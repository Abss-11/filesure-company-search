import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseCompanies } from '../src/data/parseCsv.ts';
import { buildIndex, search } from '../src/search/search.ts';
import { similarCompanies } from '../src/search/similar.ts';
import { suggestName } from '../src/search/suggest.ts';

const all = parseCompanies(readFileSync(new URL('../public/data/companies.csv', import.meta.url), 'utf8'));
const index = buildIndex(all);

test('suggests a name when a query is too misspelled for search', () => {
  const query = 'Mnthn Lgstcs';
  assert.equal(search(index, query).length, 0);
  const suggestion = suggestName(index, query)!;
  assert.match(suggestion, /^Manthan Logistics/);
  assert.ok(search(index, suggestion).length > 0);
});

test('no suggestion for unrelated text or CIN-like input', () => {
  for (const query of ['zzzzzz', 'Tata Steel', 'Reliance', 'U99999XX', '']) {
    assert.equal(suggestName(index, query), null, query);
  }
});

test('similar companies: same state, not itself, at most five', () => {
  const company = all[0]!;
  const similar = similarCompanies(all, company);
  assert.equal(similar.length, 5);
  assert.ok(similar.every((c) => c.state === company.state && c !== company));
});
