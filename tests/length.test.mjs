import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertLength, parseLength, formatFraction, fractionalInchesProjection } from '../src/length.mjs';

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
  assert.throws(() => convertLength('NaN', 'in', 'mm'), /decimal or fraction/);
  assert.throws(() => convertLength(12, 'parsec', 'mm'), /Unsupported/);
});


test('fraction parsing and rounding handles imperial mixed numbers', () => {
  assert.equal(parseLength('1 3/8'), 1.375);
  assert.equal(parseLength('-1 1/2'), -1.5);
  assert.equal(parseLength('3/16'), 0.1875);
  assert.equal(parseLength('1-1/2'), 1.5);
  assert.equal(formatFraction(1.375), '1 3/8');
  assert.equal(formatFraction(0.5), '1/2');
  assert.equal(formatFraction(-2.25), '-2 1/4');
  assert.equal(formatFraction(1.999), '2');
  assert.equal(formatFraction(-0.001), '0');
  assert.equal(convertLength('1 1/4', 'in', 'mm'), 31.75);
});

test('fraction formatting reduces and rounds to nearest 1/32', () => {
  assert.equal(formatFraction(1.21875), '1 7/32');
  assert.equal(formatFraction(1.5), '1 1/2');
  assert.throws(() => parseLength('1/0'), /denominator/);
  assert.throws(() => parseLength('abc'), /decimal or fraction/);
});


test('fraction projection reports signed offsets in inches and mm', () => {
  const p = fractionalInchesProjection(1.127);
  assert.equal(p.display, '1 1/8');
  assert.equal(p.quantizedInches, 1.125);
  assert.equal(p.approximate, true);
  assert.ok(Math.abs(p.offsetInches - (-0.002)) < 1e-12);
  assert.ok(Math.abs(p.offsetMm - (-0.0508)) < 1e-12);
  const neg = fractionalInchesProjection(-1.127);
  assert.equal(neg.display, '-1 1/8');
  assert.ok(Math.abs(neg.offsetMm - 0.0508) < 1e-12);
});

test('exact fractional lengths do not receive approximation flags', () => {
  for (const measurement of [0, 0.125, 1.125, 2.25, -0.5]) {
    const p = fractionalInchesProjection(measurement);
    assert.equal(p.approximate, false);
    assert.equal(p.offsetInches, 0);
    assert.equal(p.offsetMm, 0);
  }
  const backFromMm = convertLength('28.575', 'mm', 'in');
  assert.equal(fractionalInchesProjection(backFromMm).approximate, false);
});

test('fraction halfway cases round away from zero', () => {
  assert.equal(fractionalInchesProjection(1.015625).display, '1 1/32');
  assert.equal(fractionalInchesProjection(-1.015625).display, '-1 1/32');
  assert.equal(fractionalInchesProjection(0.015625).display, '1/32');
  assert.ok(Math.abs(fractionalInchesProjection(0.015625).offsetInches - 1/64) < 1e-12);
});

test('fractions are always defined in inches, including when the selected unit is feet', () => {
  const feet = convertLength('2.125', 'ft', 'in');
  assert.ok(Math.abs(feet - 25.5) < 1e-12);
  assert.equal(fractionalInchesProjection(feet).display, '25 1/2');
});


test('fraction offsets make cutting direction explicit for metric inputs', () => {
  const cases = [
    {mm: 25, fraction: '31/32', offsetMm: -0.39375},
    {mm: 25.39375, fraction: '1', offsetMm: +0.00625},
    {mm: 25.39, fraction: '1', offsetMm: +0.01},
    {mm: 25.4, fraction: '1', offsetMm: 0},
  ];
  for (const {mm, fraction, offsetMm} of cases) {
    const p = fractionalInchesProjection(convertLength(String(mm), 'mm', 'in'));
    assert.equal(p.display, fraction);
    assert.ok(Math.abs(p.offsetMm - offsetMm) < 1e-10,
      `For ${mm} mm, expected offset ${offsetMm} mm but got ${p.offsetMm}`);
    assert.ok(Math.abs(p.offsetInches * 25.4 - p.offsetMm) < 1e-12);
  }
});
