import assert from 'node:assert/strict';
import { test } from 'node:test';
import { queryProblem } from '../src/search/limits.ts';
import { looksLikeCin } from '../src/search/notice.ts';

test('blank is not a search; one character asks for more', () => {
  assert.equal(queryProblem('    '), null);
  assert.equal(queryProblem(' a '), 'too-short');
  assert.equal(queryProblem('ab'), null);
  assert.equal(queryProblem('!!'), 'no-letters');
});

test('CIN shapes, whole or partial', () => {
  for (const q of ['U91543WB1991PTC100412', 'u91543 wb', '100411', 'KL2000', '2019PTC1697', 'V91543WB1991PTC100411']) {
    assert.equal(looksLikeCin(q), true, q);
  }
});

test('nonsense names with digits are not CINs', () => {
  for (const q of ['abc123', 'qwxz 4567 foods', 'agro 2000', 'shop24x7', 'zz9']) {
    assert.equal(looksLikeCin(q), false, q);
  }
});
