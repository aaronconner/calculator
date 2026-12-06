import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertLength } from '../src/length.mjs';

test('24 inches is 609.6 millimeters', () => {
  assert.ok(Math.abs(convertLength('24', 'in', 'mm') - 609.6) < 1e-9);
});

test('metric and imperial conversions are reversible', () => {
  for(const value of [0,2.5,17,100]) {
    const mm = convertLength(value, 'ft', 'mm');
    assert.ok(Math.abs(convertLength(mm, 'mm', 'ft') - value) < 1e-10);
  }
});

test('invalid length conversion rejects missing values and unknown units', () => {
  assert.throws(() => convertLength('', 'in', 'mm'), /required/);
  assert.throws(() => convertLength('NaN', 'in', 'mm'), /finite/);
  assert.throws(() => convertLength(12, 'parsec', 'mm'), /Unsupported/);
});
