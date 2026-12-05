import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateFromGravity, calculateFromExtract, sgToPlato, platoToSg } from '../src/balling.mjs';

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} !== ${expected}`);
}

test('historical SG inputs: ASBC polynomial and density-corrected ABV', () => {
  const r = calculateFromGravity('1.148', '1.052');
  near(r.oe, 33.839906962624, 1e-10);
  near(r.ae, 12.861598442176, 1e-10);
  near(r.abw, 9.809612595979998, 1e-8);
  near(r.abv, 12.9971189559, 1e-8);
  assert.equal(r.abv.toFixed(2), '13.00');
});

test('same SG inputs with Hall 1995 conversion method are explicitly different', () => {
  const r = calculateFromGravity(1.148, 1.052, 'hall');
  assert.equal(r.abv.toFixed(2), '13.01');
  assert.ok(r.warnings.length > 0);
});

test('historical Plato inputs include reconstructed final density', () => {
  const cases = [
    [33.64, 13.10, '12.72'],
    [33.39, 12.57, '12.85'],
    [33.84, 12.62, '13.13'],
    [33.44, 12.39, '12.99'],
  ];
  for (const [oe, ae, expected] of cases) {
    assert.equal(calculateFromExtract(oe, ae).abv.toFixed(2), expected);
  }
});

test('no fermentation results in zero ABV', () => {
  assert.equal(calculateFromExtract('20', '20').abv.toFixed(2), '0.00');
});

test('SG ↔ °P conversion round-trips using the same polynomial', () => {
  for (const method of ['asbc', 'hall']) {
    for (const sg of [0.99, 1, 1.052, 1.148, 1.25]) {
      near(platoToSg(sgToPlato(sg, method), method), sg, 1e-12);
    }
  }
});

test('invalid inputs fail instead of creating misleading results', () => {
  assert.throws(() => calculateFromGravity(1.05, 1.06), /FG/);
  assert.throws(() => calculateFromExtract(20, 21), /AE/);
  assert.throws(() => calculateFromExtract('NaN', 10), /finite/);
  assert.throws(() => calculateFromGravity('', 1.02), /required/);
  assert.throws(() => calculateFromGravity(1.05, 1.01, 'custom'), /Unknown/);
});

test('repeatability: same input produces exact same result', () => {
  const expected = calculateFromGravity(1.148, 1.052);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(calculateFromGravity(1.148, 1.052), expected);
  }
});
