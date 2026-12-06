/**
 * Calculator Studio: Balling/Hall real-extract ABV implementation.
 * Inputs are temperature-corrected hydrometer/density SG or extract in °Plato.
 * Fermented refractometer readings require a separate correction and are NOT AE.
 *
 * One SG↔Plato implementation, the widely-used cubic approximation to
 * tabulated Plato/ASBC data (not an ASBC-published polynomial).
 * Original source references: see REFERENCES.md.
 */
export const FORMULA_VERSION = '0.3.2-review';

export const PLATO_CUBIC = Object.freeze({
  coefficients: Object.freeze([-616.868, 1111.14, -630.272, 135.997]),
  reference: 'Common cubic fit associated with Plato/ASBC extract tables',
});

function finite(input, name) {
  if (input === '' || input === null || input === undefined ||
      (typeof input === 'string' && input.trim() === '')) {
    throw new RangeError(`${name} is required.`);
  }
  const number = Number(input);
  if (!Number.isFinite(number)) throw new RangeError(`${name} must be finite.`);
  return number;
}

function cubic(sg) {
  // Horner evaluation of the published fit; coefficients remain unchanged.
  const [a, b, c, d] = PLATO_CUBIC.coefficients;
  return a + sg * (b + sg * (c + sg * d));
}

export function sgToPlato(sgInput) {
  const sg = finite(sgInput, 'Specific gravity');
  if (sg < 0.9 || sg > 1.3) {
    throw new RangeError('Specific gravity must be between 0.900 and 1.300.');
  }
  const approx = cubic(sg);
  // A polynomial fit does not pass exactly through (SG 1.000, 0 °P).
  // Normalize its tiny negative artifact in the narrow near-water interval;
  // no modification is made to the published conversion coefficients.
  return sg >= 1 && approx < 0 ? 0 : approx;
}

export function platoToSg(platoInput) {
  const plato = finite(platoInput, 'Extract');
  if (plato === 0) return 1;
  let lo = 0.9, hi = 1.3;
  if (plato < sgToPlato(lo) || plato > sgToPlato(hi)) {
    throw new RangeError('Extract outside the supported SG conversion range.');
  }
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (sgToPlato(mid) < plato) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function calculate({ og, fg, oe, ae, inputMode }) {
  if (oe < 0 || oe > 65) throw new RangeError('OE must be between 0 and 65 °P.');
  if (ae > oe) throw new RangeError('AE cannot exceed OE.');
  if (fg < 0.9 || fg > og) throw new RangeError('FG must be between 0.900 and OG.');
  const q = 0.22 + 0.001 * oe;
  const re = (q * oe + ae) / (1 + q);
  const abw = (oe - re) / (2.0665 - 0.010665 * oe);
  const abv = abw * (fg / 0.794);
  return { formulaVersion: FORMULA_VERSION, inputMode, og, fg, oe, ae, q, re, abw, abv };
}

export function calculateFromGravity(ogInput, fgInput) {
  const og = finite(ogInput, 'OG');
  const fg = finite(fgInput, 'FG');
  if (og < 1 || og > 1.3) throw new RangeError('OG must be between 1.000 and 1.300.');
  if (fg < 0.9 || fg > og) throw new RangeError('FG must be between 0.900 and OG.');
  return calculate({ og, fg, oe: sgToPlato(og), ae: sgToPlato(fg), inputMode: 'sg' });
}

export function calculateFromExtract(oeInput, aeInput) {
  const oe = finite(oeInput, 'OE');
  const ae = finite(aeInput, 'AE');
  if (oe < 0 || oe > 65) throw new RangeError('OE must be between 0 and 65 °P.');
  if (ae > oe) throw new RangeError('AE cannot exceed OE.');
  return calculate({ og: platoToSg(oe), fg: platoToSg(ae), oe, ae, inputMode: 'plato' });
}
