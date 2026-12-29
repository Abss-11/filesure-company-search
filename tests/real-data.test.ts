import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseCompanies } from '../src/data/parseCsv.ts';
import { queryCompanies } from '../src/search/query.ts';
import { buildIndex, Tier } from '../src/search/search.ts';

const csv = readFileSync(new URL('../public/data/companies.csv', import.meta.url), 'utf8');
const index = buildIndex(parseCompanies(csv));

test('real CSV: misspelled name finds the right company first', () => {
  const [first] = queryCompanies(index, 'Zephyrs Logistcis Pvt Ltd');
  assert.equal(first!.company.company_number, 'U43191KA2020PTC101644');
  assert.equal(first!.company.name, 'Zephyrus Logistics Private Limited');
  assert.equal(first!.tier, Tier.Fuzzy);
  assert.equal(first!.exact, false);
});

test('real CSV: old_name finds the renamed company first', () => {
  const [first] = queryCompanies(index, 'Everline Foods Private Limited');
  assert.equal(first!.company.company_number, 'U91543WB1991PTC100411');
  assert.equal(first!.company.name, 'Quillon Agro India Private Limited');
  assert.equal(first!.field, 'old_name');
  assert.equal(first!.exact, true);
});
