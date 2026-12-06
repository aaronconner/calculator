/** Exact SI-definitional linear length conversions. */
export const LENGTH_UNITS = Object.freeze([
  Object.freeze({ id: 'in', label: 'Inches (in)', meters: 0.0254 }),
  Object.freeze({ id: 'ft', label: 'Feet (ft)', meters: 0.3048 }),
  Object.freeze({ id: 'mm', label: 'Millimeters (mm)', meters: 0.001 }),
  Object.freeze({ id: 'cm', label: 'Centimeters (cm)', meters: 0.01 }),
  Object.freeze({ id: 'm', label: 'Meters (m)', meters: 1 }),
]);

export function convertLength(input, from, to) {
  if (input === '' || input === null || input === undefined ||
      (typeof input === 'string' && input.trim() === '')) {
    throw new RangeError('Length is required.');
  }
  const value = Number(input);
  if (!Number.isFinite(value)) throw new RangeError('Length must be finite.');
  const fromUnit = LENGTH_UNITS.find(u => u.id === from);
  const toUnit = LENGTH_UNITS.find(u => u.id === to);
  if (!fromUnit || !toUnit) throw new RangeError('Unsupported length unit.');
  return value * fromUnit.meters / toUnit.meters;
}
