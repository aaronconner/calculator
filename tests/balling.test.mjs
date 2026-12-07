import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateFromGravity, calculateFromExtract, sgToPlato, platoToSg, PLATO_CUBIC, calculateFromMeasurements } from '../src/balling.mjs';

function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

test('documented SG-to-Plato polynomial retains its published coefficients', () => {
  assert.deepEqual(PLATO_CUBIC.coefficients, [-616.868, 1111.14, -630.272, 135.997]);
});

test('SG test fixture: OG 1.148 FG 1.052 => approximately 13.00% ABV', () => {
  const result = calculateFromGravity('1.148', '1.052');
  near(result.abv, 12.997118955942124, 1e-7);
  assert.equal(result.abv.toFixed(2), '13.00');
});

test('new default SG case is valid and gives stable ABV', () => {
  const result = calculateFromGravity('1.100', '1.000');
  assert.equal(result.ae, 0);
  assert.equal(result.abv.toFixed(2), '13.28');
});

test('SG 1.000 is exactly zero extract and zero-fermentation case succeeds', () => {
  assert.equal(sgToPlato(1), 0);
  assert.equal(platoToSg(0), 1);
  assert.equal(calculateFromGravity('1.000', '1.000').abv, 0);
});

test('historical Plato results retain their 2-decimal values', () => {
  const fixtures = [[33.64,13.10,'12.72'],[33.39,12.57,'12.85'],
                    [33.84,12.62,'13.13'],[33.44,12.39,'12.99']];
  for (const [oe, ae, expected] of fixtures) {
    assert.equal(calculateFromExtract(oe,ae).abv.toFixed(2), expected);
  }
});

test('Plato and SG round-trip across representative density inputs', () => {
  for (const sg of [0.99,1,1.052,1.148,1.2]) {
    near(platoToSg(sgToPlato(sg)), sg, 1e-11);
  }
});

test('input validation fails safely for invalid measurements', () => {
  assert.throws(() => calculateFromGravity('', '1.00'), /required/);
  assert.throws(() => calculateFromGravity(1.05, 1.06), /FG/);
  assert.throws(() => calculateFromExtract(20, 21), /AE/);
  assert.throws(() => calculateFromGravity('NaN', 1.0), /finite/);
});

test('repeat calculations produce identical outputs', () => {
  const expected = calculateFromGravity('1.148','1.052');
  for (let i=0;i<100;i++) assert.deepEqual(calculateFromGravity('1.148','1.052'),expected);
});


test('individual SG/Plato measurements remain full precision across display changes', () => {
  const og = {unit:'sg',value:'1.148'};
  const fg = {unit:'sg',value:'1.052'};
  const result = calculateFromMeasurements(og, fg);
  const converted = calculateFromMeasurements({unit:'plato',value:sgToPlato(1.148)}, fg);
  near(result.abv, converted.abv, 1e-10);
  near(result.fg, 1.052, 1e-12);
});

test('negative apparent extract is supported while negative original extract is rejected', () => {
  const result = calculateFromGravity('1.100', '0.995');
  assert.ok(result.ae < 0);
  assert.ok(result.re >= 0);
  assert.ok(result.abv > 0);
  assert.throws(() => calculateFromExtract('-1', '-2'), /OE/);
  const same = calculateFromExtract(sgToPlato(1.100), sgToPlato(0.995));
  near(result.abv, same.abv, 1e-10);
});
