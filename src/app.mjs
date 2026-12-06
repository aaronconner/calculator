import { calculateFromGravity, calculateFromExtract, FORMULA_VERSION } from './balling.mjs';
import { convertLength, LENGTH_UNITS } from './length.mjs';

const $ = id => document.getElementById(id);
let abvMode = 'sg';
let abvData = null;
let lengthData = null;
let lastEditedLengthSide = null;
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 });

function showTool() {
  const current = location.hash === '#length' ? 'length' : 'abv';
  for (const tool of ['abv', 'length']) {
    const on = tool === current;
    $(`${tool}-panel`).hidden = !on;
    $(`tool-${tool}`).classList.toggle('active', on);
    if (on) $(`tool-${tool}`).setAttribute('aria-current', 'page');
    else $(`tool-${tool}`).removeAttribute('aria-current');
  }
}

function clearFieldValues(ids) { for (const id of ids) $(id).textContent = '—'; }
function showError(id, message) { $(id).hidden = !message; $(id).textContent = message; }

function renderAbv() {
  const first = $('abv-first').value;
  const second = $('abv-second').value;
  // A temporarily empty field is a normal editing state, not an error.
  if (!first.trim() || !second.trim()) {
    abvData = null;
    showError('abv-error', '');
    $('abv-result').textContent = '—';
    clearFieldValues(['detail-oe','detail-ae','detail-re','detail-abw','detail-q','detail-fg']);
    $('abv-copy').disabled = true;
    return;
  }
  try {
    const result = abvMode === 'sg'
      ? calculateFromGravity(first, second)
      : calculateFromExtract(first, second);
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
    showError('abv-error', error.message);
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
      const button = document.querySelector(
        `[data-step-target="${id}"][data-step-dir="${dir}"]`);
      button.setAttribute('aria-label',
        `${dir === 1 ? 'Increase' : 'Decrease'} ${terms[i]}`);
    }
  }
}

function setAbvMode(next) {
  if (next === abvMode) return;
  const prior = abvData;
  abvMode = next;
  $('sg-mode').setAttribute('aria-pressed', String(next === 'sg'));
  $('plato-mode').setAttribute('aria-pressed', String(next === 'plato'));
  updateAbvStepperLabels();
  $('abv-label-1').textContent = next === 'sg' ? 'Original gravity (OG)' : 'Original extract (OE, °P)';
  $('abv-label-2').textContent = next === 'sg' ? 'Final gravity (FG)' : 'Apparent extract (AE, °P)';
  $('abv-first').placeholder = next === 'sg' ? '1.100' : '33.44';
  $('abv-second').placeholder = next === 'sg' ? '1.000' : '12.39';
  if (prior) {
    $('abv-first').value = (next === 'sg' ? prior.og : prior.oe).toFixed(6);
    $('abv-second').value = (next === 'sg' ? prior.fg : prior.ae).toFixed(6);
  } else {
    // No complete measurement to convert; never invent defaults.
    $('abv-first').value = '';
    $('abv-second').value = '';
  }
  renderAbv();
}

function formatLengthValue(value) {
  // Round binary floating-point noise without changing the active input.
  return String(Number(value.toPrecision(12)));
}

function renderLength(source = lastEditedLengthSide) {
  const leftField = $('length-left');
  const rightField = $('length-right');
  const left = leftField.value;
  const right = rightField.value;

  if (!source) {
    lengthData = null;
    showError('length-error', '');
    $('length-summary').textContent = 'No measurement entered';
    $('length-copy').disabled = true;
    return;
  }

  const inputField = source === 'left' ? leftField : rightField;
  const outputField = source === 'left' ? rightField : leftField;
  const from = $(source === 'left' ? 'length-left-unit' : 'length-right-unit').value;
  const to = $(source === 'left' ? 'length-right-unit' : 'length-left-unit').value;
  const sourceValue = inputField.value;

  if (!sourceValue.trim()) {
    outputField.value = '';
    lengthData = null;
    showError('length-error', '');
    $('length-summary').textContent = 'No measurement entered';
    $('length-copy').disabled = true;
    return;
  }

  try {
    const converted = convertLength(sourceValue, from, to);
    outputField.value = formatLengthValue(converted);
    lengthData = {
      left: leftField.value,
      right: rightField.value,
      leftUnit: $('length-left-unit').value,
      rightUnit: $('length-right-unit').value
    };
    showError('length-error', '');
    $('length-summary').textContent =
      `${numberFormat.format(Number(lengthData.left))} ${lengthData.leftUnit} = ` +
      `${numberFormat.format(Number(lengthData.right))} ${lengthData.rightUnit}`;
    $('length-copy').disabled = false;
  } catch (error) {
    outputField.value = '';
    lengthData = null;
    showError('length-error', error.message);
    $('length-summary').textContent = 'No valid conversion';
    $('length-copy').disabled = true;
  }
}

async function copyText(text, id) {
  const button = $(id);
  const initialLabel = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
    setTimeout(() => button.textContent = initialLabel, 1400);
  } catch {
    // Unsupported browser contexts must not break the calculator.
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
$('sg-mode').addEventListener('click', () => setAbvMode('sg'));
$('plato-mode').addEventListener('click', () => setAbvMode('plato'));
for (const id of ['abv-first', 'abv-second']) $(id).addEventListener('input', renderAbv);
for (const side of ['left', 'right']) {
  $(`length-${side}`).addEventListener('input', () => {
    lastEditedLengthSide = side;
    renderLength(side);
  });
  $(`length-${side}-unit`).addEventListener('change', () => {
    // Unit changes reinterpret the last intentionally entered value.
    renderLength();
  });
}
$('abv-copy').addEventListener('click', () => {
  if (!abvData) return;
  const r = abvData;
  copyText(`ABV: ${r.abv.toFixed(2)}% | OG: ${r.og.toFixed(6)} | FG: ${r.fg.toFixed(6)} | OE: ${r.oe.toFixed(6)} °P | AE: ${r.ae.toFixed(6)} °P`, 'abv-copy');
});
$('length-copy').addEventListener('click', () => {
  if (!lengthData) return;
  const r = lengthData;
  copyText(`${r.left} ${r.leftUnit} = ${r.right} ${r.rightUnit}`, 'length-copy');
});
// Native number spinners use platform-specific filled arrows. These open-stroke
// steppers retain the same keyboard-accessible interaction on every browser.
function stepValue(id, direction) {
  const field = $(id);
  const isAbv = id.startsWith('abv-');
  const increment = isAbv ? (abvMode === 'sg' ? 0.001 : 0.01) : 1;
  const decimalPlaces = isAbv ? (abvMode === 'sg' ? 3 : 2) : 6;
  let current = Number(field.value);
  if (!field.value.trim() || !Number.isFinite(current)) {
    current = isAbv && abvMode === 'sg' ? 1 : 0;
  } else {
    current += direction * increment;
  }
  field.value = String(Number(current.toFixed(decimalPlaces)));
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.focus({ preventScroll: true });
}
for (const button of document.querySelectorAll('[data-step-target]')) {
  button.addEventListener('click', () =>
    stepValue(button.dataset.stepTarget, Number(button.dataset.stepDir)));
}
window.addEventListener('hashchange', showTool);
$('version').textContent = FORMULA_VERSION;
showTool();
updateAbvStepperLabels();
renderAbv();
renderLength();
