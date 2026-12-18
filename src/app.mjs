import {
  calculateFromMeasurements, sgToPlato, platoToSg, FORMULA_VERSION
} from './balling.mjs';
import {
  convertLength, parseLength, formatFraction, fractionalInchesProjection, LENGTH_UNITS
} from './length.mjs';
import { editEntry } from './keyboard.mjs';
import { evaluateArithmetic, resultText, toLengthNumber } from './arithmetic.mjs';
import { editArithmetic } from './arithmetic-input.mjs';

const $ = id => document.getElementById(id);
let abvMode = 'sg';
let abvData = null;
let lastEditedAbvField = null;
let activeAbvIndex = 0; // Selection used by the custom keypad, independent of calculation state.
// Each measurement preserves its own authoritative input and unit.
// Rendering another view never rounds the stored value used for ABV.
const measurements = [null, null];
let lengthData = null;
let lastEditedLengthSide = null;
let lengthSourceRaw = '';
let lengthDisplayMode = 'decimal';
let activeLengthSide = 'left';

let lastVisibleTool = null;
let arithmeticSeed = null;
let afterEquals = false;
let committedForLength = null;
let liveArithmetic = null;

function showTool() {
  const current = location.hash === '#length' ? 'length' :
    location.hash === '#abv' ? 'abv' : 'calculator';
  for (const tool of ['calculator','length','abv']) {
    const on = tool === current;
    $(`${tool}-panel`).hidden = !on;
    $(`tool-${tool}`).classList.toggle('active', on);
    if (on) $(`tool-${tool}`).setAttribute('aria-current', 'page');
    else $(`tool-${tool}`).removeAttribute('aria-current');
  }
  // Only an explicitly committed, not-yet-transferred value is handed off.
  if (current === 'length' && lastVisibleTool === 'calculator' && committedForLength) {
    const target = $(`length-${activeLengthSide}`);
    try { target.value = String(toLengthNumber(committedForLength)); }
    catch { committedForLength = null; lastVisibleTool = current; return; }
    enterLength(activeLengthSide);
    committedForLength = null;
  }
  if (lastVisibleTool === 'calculator' && current !== 'length') committedForLength = null;
  lastVisibleTool = current;
}

function renderArithmetic() {
  const text = $('calc-expression').value;
  const evaluation = evaluateArithmetic(text, arithmeticSeed ? { seed: arithmeticSeed } : {});
  liveArithmetic = evaluation.status === 'valid' && evaluation.binary ? evaluation.value : null;
  $('calc-result').textContent = liveArithmetic ? resultText(liveArithmetic) : '';
  // Incomplete or standalone numbers are intentionally blank, not errors.
  showError('calc-error', evaluation.status === 'error' ? evaluation.message : '');
}
function actionArithmetic(action) {
  const field = $('calc-expression');
  if (action === 'equals') {
    const evaluation = evaluateArithmetic(field.value,
      arithmeticSeed ? { seed: arithmeticSeed } : {});
    if (evaluation.status !== 'valid') return;
    const exact = evaluation.value;
    field.value = resultText(exact);
    arithmeticSeed = { text: field.value, value: exact };
    committedForLength = exact;
    afterEquals = true;
    renderArithmetic(); // blank: the expression is now a single number
  } else {
    const prior = field.value;
    field.value = editArithmetic(prior, action, afterEquals);
    // Keep the exact committed rational when an operation continues from it;
    // only editing or replacing that first operand invalidates the seed.
    if (arithmeticSeed) {
      const prefix = arithmeticSeed.text;
      if (!(field.value === prefix || field.value.startsWith(prefix + ' '))) {
        arithmeticSeed = null;
      }
    }
    afterEquals = false;
    committedForLength = null;
    renderArithmetic();
  }
  field.focus({ preventScroll:true });
  field.setSelectionRange(field.value.length, field.value.length);
}

function clearFieldValues(ids) { for (const id of ids) $(id).textContent = '—'; }
function showError(id, message) { $(id).hidden = !message; $(id).textContent = message; }

function sourceToSG(measure) {
  return measure.unit === 'sg' ? Number(measure.value) : platoToSg(measure.value);
}
function sourceToPlato(measure) {
  return measure.unit === 'plato' ? Number(measure.value) : sgToPlato(measure.value);
}
function abvFieldView(measure, mode) {
  if (!measure) return '';
  try {
    const converted = mode === 'sg' ? sourceToSG(measure) : sourceToPlato(measure);
    return converted.toFixed(mode === 'sg' ? 3 : 2);
  } catch {
    // Invalid values remain stored for recovery when switching back.
    return measure.unit === mode ? String(measure.value) : '';
  }
}

function contextualAbvError(error) {
  const original = measurements[0], final = measurements[1];
  if (original && final) {
    try {
      const og = sourceToSG(original);
      const fg = sourceToSG(final);
      if (fg > og) {
        if (abvMode === 'sg') {
          return lastEditedAbvField === 0
            ? 'Original gravity (OG) must be at least final gravity (FG).'
            : 'Final gravity (FG) cannot exceed original gravity (OG).';
        }
        return lastEditedAbvField === 0
          ? 'Original extract (OE) must be at least apparent extract (AE).'
          : 'Apparent extract (AE) cannot exceed original extract (OE).';
      }
    } catch { /* Use the specific conversion or input validation error. */ }
  }
  return error.message;
}

function renderAbv() {
  if (!measurements[0] || !measurements[1]) {
    abvData = null;
    showError('abv-error', '');
    $('abv-result').textContent = '—';
    clearFieldValues(['detail-oe','detail-ae','detail-re','detail-abw','detail-q','detail-fg']);
    $('abv-copy').disabled = true;
    return;
  }
  try {
    const result = calculateFromMeasurements(measurements[0], measurements[1]);
    abvData = result;
    showError('abv-error', '');
    $('abv-result').textContent = result.abv.toFixed(2) + '%';
    $('detail-oe').textContent = result.oe.toFixed(6) + ' °P';
    $('detail-ae').textContent = result.ae.toFixed(6) + ' °P';
    $('detail-re').textContent = result.re.toFixed(6) + ' °P';
    $('detail-abw').textContent = result.abw.toFixed(6) + '%';
    $('detail-q').textContent = result.q.toFixed(6);
    $('detail-fg').textContent = result.fg.toFixed(6) + ' SG';
    $('abv-copy').disabled = false;
  } catch (error) {
    abvData = null;
    showError('abv-error', contextualAbvError(error));
    $('abv-result').textContent = '—';
    clearFieldValues(['detail-oe','detail-ae','detail-re','detail-abw','detail-q','detail-fg']);
    $('abv-copy').disabled = true;
  }
}

function updateAbvStepperLabels() {
  const terms = abvMode === 'sg'
    ? ['original gravity', 'final gravity']
    : ['original extract', 'apparent extract'];
  for (const [i, id] of ['abv-first', 'abv-second'].entries()) {
    for (const dir of [1, -1]) {
      const button = document.querySelector(`[data-step-target="${id}"][data-step-dir="${dir}"]`);
      button.setAttribute('aria-label', `${dir === 1 ? 'Increase' : 'Decrease'} ${terms[i]}`);
    }
  }
}

function setAbvMode(next) {
  if (next === abvMode) return;
  abvMode = next;
  $('sg-mode').setAttribute('aria-pressed', String(next === 'sg'));
  $('plato-mode').setAttribute('aria-pressed', String(next === 'plato'));
  updateAbvStepperLabels();
  $('abv-label-1').textContent = next === 'sg' ? 'Original gravity (OG)' : 'Original extract (OE, °P)';
  $('abv-label-2').textContent = next === 'sg' ? 'Final gravity (FG)' : 'Apparent extract (AE, °P)';
  $('abv-first').placeholder = next === 'sg' ? '1.100' : '23.77';
  $('abv-second').placeholder = next === 'sg' ? '1.000' : '0.00';
  for (const [i, id] of ['abv-first','abv-second'].entries()) {
    $(id).value = abvFieldView(measurements[i], next);
  }
  renderAbv();
}

function enterAbvValue(i) {
  const value = $(i === 0 ? 'abv-first' : 'abv-second').value;
  measurements[i] = value.trim() ? { unit: abvMode, value } : null;
  lastEditedAbvField = i;
  renderAbv();
}

function fmtDecimal(value) {
  // This only formats the opposite field; it never updates the stored input.
  const rounded = Number(value.toFixed(5));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}
function fmtDetail(value) {
  if (value === 0) return '0';
  return String(Number(value.toPrecision(13)));
}
function fmtOffset(value) {
  // Quantization is applied only to the display, not the source measurement.
  // Show an explicit sign for nonzero offsets. A mathematically exact fraction
  // reports 0, never +0 or -0.
  if (value === 0) return '0';
  const formatted = Number(value.toFixed(9));
  // Keep very small, real offsets legible rather than displaying a false zero.
  const magnitude = formatted === 0 ? Number(value.toPrecision(6)) : formatted;
  return `${magnitude > 0 ? '+' : ''}${magnitude}`;
}
function setApproximateMarker(fieldId, shown) {
  $(fieldId).closest('.number-control').classList.toggle('is-approx', shown);
}
function setFractionDetailsVisible(visible) {
  for (const id of ['length-fraction-difference-row','length-fraction-resolution-row','length-fraction-display-row']) {
    $(id).hidden = !visible;
  }
}
function clearLengthDetails() {
  clearFieldValues(['length-detail-inches','length-detail-mm','length-detail-fraction',
    'length-detail-error-in','length-detail-error-mm']);
  $('length-copy').disabled = true;
  setFractionDetailsVisible(false);
}
function renderLength(source = lastEditedLengthSide) {
  // Indicators are annotations beside read-only-by-convention converted
  // fields, not part of the editable numeric text.
  setApproximateMarker('length-left', false);
  setApproximateMarker('length-right', false);
  if (!source) {
    lengthData = null;
    showError('length-error', '');
    clearLengthDetails();
    return;
  }
  const inputField = $(source === 'left' ? 'length-left' : 'length-right');
  const outputField = $(source === 'left' ? 'length-right' : 'length-left');
  const from = $(source === 'left' ? 'length-left-unit' : 'length-right-unit').value;
  const to = $(source === 'left' ? 'length-right-unit' : 'length-left-unit').value;
  if (!lengthSourceRaw.trim()) {
    outputField.value = '';
    lengthData = null;
    showError('length-error', '');
    clearLengthDetails();
    return;
  }
  try {
    const converted = convertLength(lengthSourceRaw, from, to);
    // Both reference measurements derive directly from the last user input,
    // NEVER from the displayed (possibly quantized) opposite field.
    const inches = convertLength(lengthSourceRaw, from, 'in');
    const millimeters = convertLength(lengthSourceRaw, from, 'mm');
    const projection = fractionalInchesProjection(inches, 32);
    const fractionShownInOutput = lengthDisplayMode === 'fraction' && to === 'in';
    const shownValue = fractionShownInOutput ? fractionalInchesProjection(converted).display : fmtDecimal(converted);
    outputField.value = shownValue;
    setApproximateMarker(outputField.id, fractionShownInOutput && projection.approximate);
    lengthData = {
      left: $('length-left').value,
      right: $('length-right').value,
      leftUnit: $('length-left-unit').value,
      rightUnit: $('length-right-unit').value,
      source: lengthSourceRaw, from, to, precise: converted,
      approximate: fractionShownInOutput && projection.approximate,
      outputSide: outputField.id,
    };
    showError('length-error', '');
    $('length-detail-inches').textContent = fmtDetail(inches);
    $('length-detail-mm').textContent = fmtDetail(millimeters);
    $('length-detail-fraction').textContent = `${projection.approximate ? '≈ ' : ''}${projection.display}`;
    $('length-detail-error-in').textContent = fmtOffset(projection.offsetInches) + ' in';
    $('length-detail-error-mm').textContent = fmtOffset(projection.offsetMm) + ' mm';
    // Details are complete regardless of Decimal/Fraction display selection.
    // The <details> open state is not changed on mode switches.
    setFractionDetailsVisible(true);
    $('length-copy').disabled = false;
  } catch (error) {
    outputField.value = '';
    lengthData = null;
    showError('length-error', error.message);
    clearLengthDetails();
  }
}
function enterLength(side) {
  lastEditedLengthSide = side;
  lengthSourceRaw = $(`length-${side}`).value;
  renderLength(side);
}
function setLengthDisplayMode(mode) {
  if (mode === lengthDisplayMode) return;
  lengthDisplayMode = mode;
  $('length-decimal').setAttribute('aria-pressed', String(mode === 'decimal'));
  $('length-fraction').setAttribute('aria-pressed', String(mode === 'fraction'));
  renderLength();
}

async function copyText(text, id) {
  const button = $(id);
  const initialLabel = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
    setTimeout(() => button.textContent = initialLabel, 1400);
  } catch {
    button.textContent = 'Copy unavailable';
    setTimeout(() => button.textContent = initialLabel, 1700);
  }
}

for (const unit of LENGTH_UNITS) {
  for (const id of ['length-left-unit', 'length-right-unit']) {
    const option = document.createElement('option');
    option.value = unit.id;
    option.textContent = unit.label;
    $(id).append(option);
  }
}
$('length-left-unit').value = 'in';
$('length-right-unit').value = 'mm';
// The key controls mirror conversion-keyboard geometry but use an independent parser.
const calcKeyboard = document.querySelector('.arithmetic-keypad');
calcKeyboard.addEventListener('pointerdown', event => {
  if (event.target.closest('button[data-calc]')) event.preventDefault();
});
calcKeyboard.addEventListener('click', event => {
  const button = event.target.closest('button[data-calc]');
  if (button) actionArithmetic(button.dataset.calc);
});
$('calc-expression').addEventListener('input', event => {
  const field = event.currentTarget;
  field.value = field.value.replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−');
  afterEquals = false;
  arithmeticSeed = null;
  committedForLength = null;
  renderArithmetic();
});
$('calc-expression').addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  if (key === 'Enter' || key === '=') { event.preventDefault(); actionArithmetic('equals'); return; }
  if (key === 'Escape') { event.preventDefault(); actionArithmetic('clear'); return; }
  if (key === 'Backspace') { event.preventDefault(); actionArithmetic('backspace'); return; }
  const keyMap = {'/':'÷','*':'×','x':'×','X':'×','-':'−','(':'parentheses',')':'parentheses'};
  const action = keyMap[key] || key;
  if (/^[0-9.]$/.test(action) || ['+','−','×','÷','parentheses'].includes(action)) {
    event.preventDefault(); actionArithmetic(action);
  }
});
// Use the same selection-preserving editing engine as the Length keypad.
function focusAbvAtEnd(index) {
  activeAbvIndex = index;
  const field = $(index === 0 ? 'abv-first' : 'abv-second');
  field.focus({ preventScroll: true });
  const end = field.value.length;
  field.setSelectionRange(end, end);
}
const abvKeyboard = document.querySelector('.abv-keypad');
abvKeyboard.addEventListener('pointerdown', event => {
  if (event.target.closest('button[data-abv-key]')) event.preventDefault();
});
abvKeyboard.addEventListener('click', event => {
  const button = event.target.closest('button[data-abv-key]');
  if (!button) return;
  const key = button.dataset.abvKey;
  if (key === 'switch') { focusAbvAtEnd(1 - activeAbvIndex); return; }
  const field = $(activeAbvIndex === 0 ? 'abv-first' : 'abv-second');
  if (key === 'step-up' || key === 'step-down') {
    stepValue(field.id, key === 'step-up' ? 1 : -1);
    field.setSelectionRange(field.value.length, field.value.length);
    return;
  }
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? start;
  const edited = editEntry(field.value, key, start, end);
  field.value = edited.value;
  field.dispatchEvent(new Event('input', { bubbles:true }));
  field.focus({ preventScroll:true });
  field.setSelectionRange(edited.caret, edited.caret);
});
$('sg-mode').addEventListener('click', () => setAbvMode('sg'));
$('plato-mode').addEventListener('click', () => setAbvMode('plato'));
$('length-decimal').addEventListener('click', () => setLengthDisplayMode('decimal'));
$('length-fraction').addEventListener('click', () => setLengthDisplayMode('fraction'));
for (const [i,id] of ['abv-first','abv-second'].entries()) {
  $(id).addEventListener('focus', () => { activeAbvIndex = i; });
  $(id).addEventListener('input', () => { activeAbvIndex = i; enterAbvValue(i); });
}
for (const side of ['left', 'right']) {
  const input = $(`length-${side}`);
  input.addEventListener('focus', () => { activeLengthSide = side; });
  input.addEventListener('input', () => { activeLengthSide = side; enterLength(side); });
  $(`length-${side}-unit`).addEventListener('change', () => renderLength());
}
// A text field is still editable with a physical keyboard; the touch keyboard
// requests suppression of the native mobile keypad when the device is coarse-pointer.
if (window.matchMedia?.('(pointer: coarse)').matches) {
  for (const side of ['left','right']) $(`length-${side}`).inputMode = 'none';
  for (const id of ['abv-first', 'abv-second']) $(id).inputMode = 'none';
}
function focusLengthAtEnd(side) {
  const field = $(`length-${side}`);
  activeLengthSide = side;
  field.focus({ preventScroll: true });
  const end = field.value.length;
  field.setSelectionRange(end, end);
}
// Scope event delegation to Length; the ABV panel also uses conversion-keypad styling.
const keyboard = document.querySelector('#length-panel .conversion-keypad');
// Retain input focus and selection while tapping keys in desktop browsers.
keyboard.addEventListener('pointerdown', event => {
  if (event.target.closest('button[data-key]')) event.preventDefault();
});
keyboard.addEventListener('click', event => {
  const button = event.target.closest('button[data-key]');
  if (!button) return;
  const key = button.dataset.key;
  if (key === 'switch') {
    focusLengthAtEnd(activeLengthSide === 'left' ? 'right' : 'left');
    return;
  }
  const field = $(`length-${activeLengthSide}`);
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? start;
  const edited = editEntry(field.value, key, start, end);
  field.value = edited.value;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.focus({ preventScroll: true });
  field.setSelectionRange(edited.caret, edited.caret);
});
$('abv-copy').addEventListener('click', () => {
  if (!abvData) return;
  const r = abvData;
  copyText(`ABV: ${r.abv.toFixed(2)}% | OG: ${r.og.toFixed(6)} | FG: ${r.fg.toFixed(6)} | OE: ${r.oe.toFixed(6)} °P | AE: ${r.ae.toFixed(6)} °P`, 'abv-copy');
});
$('length-copy').addEventListener('click', () => {
  if (!lengthData) return;
  const r = lengthData;
  const rightMarker = r.outputSide === 'length-right' && r.approximate ? '≈ ' : '';
  const leftMarker = r.outputSide === 'length-left' && r.approximate ? '≈ ' : '';
  copyText(`${leftMarker}${r.left} ${r.leftUnit} = ${rightMarker}${r.right} ${r.rightUnit}`, 'length-copy');
});

function stepValue(id, direction) {
  const field = $(id);
  const isAbv = id.startsWith('abv-');
  const increment = isAbv ? (abvMode === 'sg' ? 0.001 : 0.01) : 1;
  const decimalPlaces = isAbv ? (abvMode === 'sg' ? 3 : 2) : 5;
  const empty = !field.value.trim();
  let current;
  if (empty) {
    current = isAbv && abvMode === 'sg' ? 1 : 0;
  } else {
    try { current = isAbv ? Number(field.value) : parseLength(field.value); }
    catch { return; }
    if (!Number.isFinite(current)) return;
    current += direction * increment;
  }
  if (isAbv) field.value = current.toFixed(decimalPlaces);
  else {
    const unit = $(id === 'length-left' ? 'length-left-unit' : 'length-right-unit').value;
    // A manually typed fraction stays fractional when nudged; feet stay decimal.
    field.value = unit === 'in' && field.value.includes('/')
      ? formatFraction(current, 32) : fmtDecimal(current);
  }
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.focus({ preventScroll: true });
}
for (const button of document.querySelectorAll('[data-step-target]')) {
  button.addEventListener('click', () =>
    stepValue(button.dataset.stepTarget, Number(button.dataset.stepDir)));
}
for (const field of document.querySelectorAll('.number-control input')) {
  field.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    stepValue(field.id, event.key === 'ArrowUp' ? 1 : -1);
  });
}
window.addEventListener('hashchange', showTool);
$('version').textContent = '0.6.0';
showTool();
updateAbvStepperLabels();
renderAbv();
renderLength();

renderArithmetic();
