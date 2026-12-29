import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatInr } from '../src/format/inr.ts';

test('crore', () => {
  assert.equal(formatInr(14_200_000), 'Rs 1.42 crore');
  assert.equal(formatInr(10_000_000), 'Rs 1 crore');
  assert.equal(formatInr(49_900_000), 'Rs 4.99 crore');
  assert.equal(formatInr(12_345_000_000), 'Rs 1,234.5 crore');
});

test('lakh', () => {
  assert.equal(formatInr(100_000), 'Rs 1 lakh');
  assert.equal(formatInr(1_500_000), 'Rs 15 lakh');
  assert.equal(formatInr(250_000), 'Rs 2.5 lakh');
  assert.equal(formatInr(9_999_000), 'Rs 99.99 lakh');
  assert.equal(formatInr(9_999_999), 'Rs 1 crore'); // rounds up to the next unit
});

test('small values', () => {
  assert.equal(formatInr(0), 'Rs 0');
  assert.equal(formatInr(500), 'Rs 500');
  assert.equal(formatInr(99_999), 'Rs 99,999');
});

test('invalid amounts are rejected', () => {
  assert.throws(() => formatInr(-1), RangeError);
  assert.throws(() => formatInr(NaN), RangeError);
});
