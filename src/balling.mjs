/**
 * Calculator Studio — Balling/Hall alcohol-by-volume calculation.
 * All percentages are numerical percentage points, e.g. 13.00 means 13% ABV.
 *
 * The SG ↔ Plato polynomial is explicitly selected; no silent formula changes.
 * Input readings must be hydrometer/density-derived and temperature-corrected.
 * Fermented refractometer Brix readings must NOT be entered as apparent extract.
 */

export const FORMULA_VERSION = '0.2.0';

export const CONVERSION_METHODS = Object.freeze({
  asbc: Object.freeze({
    label: 'ASBC cubic approximation',
    coefficients: [-616.868, 1111.14, -630.272, 135.997],
  }),
  hall: Object.freeze({
    label: 'Hall 1995 cubic approximation',
    coefficients: [-668.962, 1262.45, -776.43, 182.94],
  }),
});

function number(value, name) {
  if (value === '' || value === null || value === undefined) {
    throw new RangeError(`${name} is required.`);
  }
  const n = Number(value);
  if (!Number.isFinite(n)) {
    throw new RangeError(`${name} must be a finite number.`);
  }
  return n;
}

function getMethod(method) {
  if (!Object.hasOwn(CONVERSION_METHODS, method)) {
    throw new RangeError('Unknown SG/Plato conversion method.');
  }
  return CONVERSION_METHODS[method];
}

function polynomial(sg, method) {
  const [a, b, c, d] = getMethod(method).coefficients;
  return a + b * sg + c * sg ** 2 + d * sg ** 3;
}

/** Pure-sucrose-density approximation; valid as apparent extract on fermented samples. */
export function sgToPlato(sgInput, method = 'asbc') {
  const sg = number(sgInput, 'Specific gravity');
  if (sg < 0.9 || sg > 1.3) {
    throw new RangeError('Specific gravity must be between 0.900 and 1.300.');
  }
  return polynomial(sg, method);
}

/** Numerically invert the *same* selected polynomial, avoiding mismatched conversions. */
export function platoToSg(platoInput, method = 'asbc') {
  const plato = number(platoInput, 'Extract');
  getMethod(method);
  let lo = 0.9;
  let hi = 1.3;
  if (plato < polynomial(lo, method) || plato > polynomial(hi, method)) {
    throw new RangeError('Extract outside the supported SG inversion interval.');
  }
  // Deterministic binary search over a monotonic interval.
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (polynomial(mid, method) < plato) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function calculate({ og, fg, oe, ae, method, inputMode }) {
  if (oe < 0 || oe > 65) throw new RangeError('OE must be between 0 and 65 °P.');
  if (ae > oe) throw new RangeError('AE cannot exceed OE.');
  if (fg < 0.9 || fg > og) throw new RangeError('FG must be at least 0.900 and no greater than OG.');

  const q = 0.22 + 0.001 * oe;
  const re = (q * oe + ae) / (1 + q);
  const abw = (oe - re) / (2.0665 - 0.010665 * oe);
  // CRITICAL: The final density factor must not be omitted.
  const abv = abw * (fg / 0.794);

  const warnings = [];
  if (method === 'hall' && (og > 1.144 || fg > 1.144)) {
    warnings.push('Hall’s SG-to-Plato cubic is being extrapolated beyond its stated ~1.144 SG upper range.');
  }

  return {
    formulaVersion: FORMULA_VERSION,
    inputMode,
    conversionMethod: method,
    og, fg, oe, ae, q, re, abw, abv, warnings,
  };
}

export function calculateFromGravity(ogInput, fgInput, method = 'asbc') {
  const og = number(ogInput, 'OG');
  const fg = number(fgInput, 'FG');
  if (og < 1 || og > 1.3) throw new RangeError('OG must be between 1.000 and 1.300.');
  if (fg < 0.9 || fg > og) throw new RangeError('FG must be between 0.900 and OG.');
  const oe = sgToPlato(og, method);
  const ae = sgToPlato(fg, method);
  return calculate({ og, fg, oe, ae, method, inputMode: 'sg' });
}

export function calculateFromExtract(oeInput, aeInput, method = 'asbc') {
  const oe = number(oeInput, 'OE');
  const ae = number(aeInput, 'AE');
  if (oe < 0 || oe > 65) throw new RangeError('OE must be between 0 and 65 °P.');
  if (ae > oe) throw new RangeError('AE cannot exceed OE.');
  const og = platoToSg(oe, method);
  const fg = platoToSg(ae, method);
  return calculate({ og, fg, oe, ae, method, inputMode: 'plato' });
}
