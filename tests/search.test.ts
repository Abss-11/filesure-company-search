import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseCompanies } from '../src/data/parseCsv.ts';
import { buildIndex, search, Tier } from '../src/search/search.ts';
import type { Company } from '../src/types.ts';

// Small hand-written fixtures, so each expected result is unambiguous.
const company = (company_number: string, name: string, old_name = ''): Company => ({
  company_number, name, old_name,
  state: 'Kerala', incorporated: '2000-01-01', status: 'Active', paid_up_capital_inr: 100000,
});
const A = 'U11111KL2000PTC100001';
const B = 'U22222KL2000PLC100002';
const C = 'U33333KL2000PTC100003';
const D = 'U44444KL2000PTC100004';
const index = buildIndex([
  company(A, 'Bluepeak Foods Private Limited'),
  company(B, 'Bluepeak Foods Limited'),
  company(C, 'Manthan Logistics Private Limited', 'Harbourly Electricals Pvt Ltd'),
  company(D, 'Harbourly Electricals Private Limited'),
]);
const ids = (q: string) => search(index, q).map((r) => r.company.company_number);
const top = (q: string) => search(index, q)[0]!;

test('exact name ranks first and is flagged exact', () => {
  assert.equal(top('bluepeak foods private limited').company.company_number, A);
  assert.equal(top('bluepeak foods private limited').tier, Tier.ExactName);
  assert.deepEqual(ids('Bluepeak Foods Private Limited'), [A, B]);
});

test('exact CIN, ignoring case and spaces', () => {
  const r = search(index, '  u11111 kl 2000 ptc 100001 ');
  assert.equal(r[0]!.tier, Tier.ExactCin);
  assert.equal(r[0]!.company.company_number, A);
});

test('Ltd/Limited, Pvt/Private, punctuation and extra spaces are equivalent', () => {
  for (const q of ['Bluepeak Foods Pvt Ltd', 'bluepeak   foods pvt. ltd.', 'Bluepeak Foods Private Ltd']) {
    assert.equal(top(q).company.company_number, A, q);
    assert.equal(top(q).exact, true, q);
  }
  assert.equal(top('Bluepeak Foods Ltd').company.company_number, B);
});

test('misspellings are close matches, not exact', () => {
  for (const q of ['Manthn Logistics', 'Manthan Logsitics', 'Mnathan Logistcs Pvt Ltd', 'Manthan Logistics Privte Limted']) {
    assert.equal(top(q).company.company_number, C, q);
    assert.equal(top(q).tier, Tier.Fuzzy, q);
    assert.equal(top(q).exact, false, q);
  }
});

test('split, joined and reordered words', () => {
  assert.deepEqual(ids('blue peak foods'), [B, A]);
  assert.deepEqual(ids('foods bluepeak'), [B, A]); // same tier, so ordered by name
  assert.deepEqual(ids('manthanlogistics'), [C]);
});

test('old name is searchable and ranks above a partial match', () => {
  const r = search(index, 'Harbourly Electricals Private Limited');
  assert.deepEqual(r.map((x) => [x.company.company_number, x.field, x.tier]), [
    [D, 'name', Tier.ExactName],
    [C, 'old_name', Tier.ExactOldName],
  ]);
});

test('partial CIN', () => {
  assert.deepEqual(ids('100003'), [C]);
  assert.equal(top('100003').tier, Tier.Partial);
  assert.equal(ids('KL2000').length, 4);
});

test('one wrong character in a full CIN is a close match', () => {
  const r = search(index, 'U11111KL2000PTC100009');
  assert.equal(r[0]!.company.company_number, A);
  assert.equal(r[0]!.tier, Tier.Fuzzy);
});

test('no match, punctuation only, and blank query', () => {
  assert.deepEqual(ids('zzzzzz'), []);
  assert.deepEqual(ids('!!!'), []);
  assert.equal(ids('   ').length, 4);
});

test('supplied CSV loads and searches', () => {
  const all = parseCompanies(readFileSync(new URL('../public/data/companies.csv', import.meta.url), 'utf8'));
  assert.equal(all.length, 600);
  const real = buildIndex(all);
  for (const c of all) {
    assert.equal(search(real, c.company_number)[0]!.company, c);
  }
  const hits = search(real, 'Manthan Logistics Pvt Ltd').filter((r) => r.tier === Tier.ExactName);
  assert.equal(hits.length, all.filter((c) => c.name === 'Manthan Logistics Private Limited').length);
});
