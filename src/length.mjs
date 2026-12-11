/** Exact SI-definitional linear length conversions. */
export const LENGTH_UNITS = Object.freeze([
  Object.freeze({ id: 'in', label: 'Inches (in)', meters: 0.0254 }),
  Object.freeze({ id: 'ft', label: 'Feet (ft)', meters: 0.3048 }),
  Object.freeze({ id: 'mm', label: 'Millimeters (mm)', meters: 0.001 }),
  Object.freeze({ id: 'cm', label: 'Centimeters (cm)', meters: 0.01 }),
  Object.freeze({ id: 'm', label: 'Meters (m)', meters: 1 }),
]);

/** Accept decimal measurements or mixed fractions (e.g. 1 3/8, -1/2). */
export function parseLength(input) {
  if (input === '' || input === null || input === undefined ||
      (typeof input === 'string' && input.trim() === '')) {
    throw new RangeError('Length is required.');
  }
  const s = String(input).trim();
  const mixed = s.match(/^([+-]?\d+)[ \-]+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const numerator = Number(mixed[2]);
    const denominator = Number(mixed[3]);
    if (!denominator) throw new RangeError('Fraction denominator must be positive.');
    return (mixed[1].startsWith('-') ? -1 : 1) * (Math.abs(whole) + numerator / denominator);
  }
  const simple = s.match(/^([+-]?)(\d+)\/(\d+)$/);
  if (simple) {
    const denominator = Number(simple[3]);
    if (!denominator) throw new RangeError('Fraction denominator must be positive.');
    return (simple[1] === '-' ? -1 : 1) * Number(simple[2]) / denominator;
  }
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) {
    throw new RangeError('Enter a decimal or fraction such as 1 1/2.');
  }
  const value = Number(s);
  if (!Number.isFinite(value)) throw new RangeError('Length must be finite.');
  return value;
}

export function formatFraction(value, denominator = 32) {
  if (!Number.isFinite(value)) throw new RangeError('Length must be finite.');
  if (![2, 4, 8, 16, 32, 64].includes(denominator)) throw new RangeError('Unsupported fraction precision.');
  const sign = value < 0 ? '-' : '';
  const rounded = Math.round(Math.abs(value) * denominator);
  if (rounded === 0) return '0';
  let whole = Math.floor(rounded / denominator);
  let remainder = rounded % denominator;
  if (!remainder) return sign + String(whole);
  function gcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }
  const common = gcd(remainder, denominator);
  const fraction = `${remainder / common}/${denominator / common}`;
  return `${sign}${whole ? whole + ' ' : ''}${fraction}`;
}

export function convertLength(input, from, to) {
  const value = parseLength(input);
  const fromUnit = LENGTH_UNITS.find(u => u.id === from);
  const toUnit = LENGTH_UNITS.find(u => u.id === to);
  if (!fromUnit || !toUnit) throw new RangeError('Unsupported length unit.');
  return value * fromUnit.meters / toUnit.meters;
}

/**
 * Project a real-world measurement onto a 1/denominator-inch fractional grid.
 * Fraction mode changes the DISPLAY only: never use projected values as
 * the next computation's input unless a user explicitly edits that field.
 * Halfway ties round away from zero, including negative measurements.
 */
export function fractionalInchesProjection(inches, denominator = 32) {
  if (!Number.isFinite(inches)) throw new RangeError('Length must be finite.');
  if (![2, 4, 8, 16, 32, 64].includes(denominator)) {
    throw new RangeError('Unsupported fraction precision.');
  }
  const quantizedInches = Math.sign(inches) * Math.round(Math.abs(inches) * denominator) / denominator;
  // Signed offset = displayed fractional length minus unrounded actual length.
  // Positive: cut to the displayed fraction would be longer.
  // Negative: cut to the displayed fraction would be shorter.
  const rawOffset = quantizedInches - inches;
  // Tolerate tiny IEEE-754 residue from exactly equivalent unit conversions.
  const tolerance = Math.max(1e-12, Math.abs(inches) * Number.EPSILON * 16);
  const approximate = Math.abs(rawOffset) > tolerance;
  const offsetInches = approximate ? rawOffset : 0;
  return {
    display: formatFraction(inches, denominator),
    quantizedInches,
    approximate,
    offsetInches,
    offsetMm: offsetInches * 25.4,
  };
}
