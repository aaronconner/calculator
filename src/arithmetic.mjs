/** Calculator Studio arithmetic engine.
 * No eval, Function, or floating-point arithmetic for + - * /.
 * Decimal literals are parsed exactly as rational numbers using BigInt.
 * Expression grammar: sum -> product -> unary -> primary.
 */
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
function fraction(n, d = 1n) {
  if (d === 0n) throw new RangeError('Cannot divide by zero.');
  if (d < 0n) { n = -n; d = -d; }
  const g = gcd(n, d);
  return Object.freeze({ n: n / g, d: d / g });
}
const add = (a,b) => fraction(a.n*b.d + b.n*a.d,a.d*b.d);
const subtract = (a,b) => fraction(a.n*b.d - b.n*a.d,a.d*b.d);
const multiply = (a,b) => fraction(a.n*b.n,a.d*b.d);
const divide = (a,b) => fraction(a.n*b.d,a.d*b.n);
const negate = a => fraction(-a.n,a.d);

function literal(s) {
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new SyntaxError('Invalid number.');
  const [w, f = ''] = s.split('.');
  return fraction(BigInt((w || '0') + f), 10n ** BigInt(f.length));
}
function tokenize(source) {
  if (source.length > 300) throw new RangeError('Expression is too long.');
  const result = [];
  const regex = /\s+|(?:\d+\.?\d*|\.\d+)|[+\-−×*÷/()]/gy;
  let at = 0;
  while (at < source.length) {
    regex.lastIndex = at;
    const match = regex.exec(source);
    if (!match) throw new SyntaxError('Unsupported character in expression.');
    const token = match[0];
    if (!/^\s+$/.test(token)) result.push(token);
    at = regex.lastIndex;
  }
  return result;
}
export function evaluateArithmetic(expression, options = {}) {
  if (!expression.trim()) return { status: 'empty' };
  let tokens;
  try { tokens = tokenize(expression); }
  catch (error) { return { status: 'error', message: error.message }; }
  let index = 0;
  let hasBinaryOperator = false;
  function primary() {
    const token = tokens[index];
    if (token === undefined) throw new SyntaxError('Incomplete expression.');
    if (token === '(') {
      index++;
      const inner = sum();
      if (tokens[index] === undefined) throw new SyntaxError('Incomplete expression.');
      if (tokens[index] !== ')') throw new SyntaxError('Check parentheses.');
      index++;
      return inner;
    }
    if (token === ')') throw new SyntaxError('Unexpected closing parenthesis.');
    index++;
    if (options.seed && index === 1 && token === options.seed.text) return options.seed.value;
    return literal(token);
  }
  function unary() {
    if (tokens[index] === '+' || tokens[index] === '-' || tokens[index] === '−') {
      const op = tokens[index++];
      const v = unary();
      return op === '+' ? v : negate(v);
    }
    return primary();
  }
  function product() {
    let value = unary();
    while (['×','*','÷','/'].includes(tokens[index])) {
      const op = tokens[index++];
      hasBinaryOperator = true;
      const b = unary();
      value = op === '×' || op === '*' ? multiply(value,b) : divide(value,b);
    }
    return value;
  }
  function sum() {
    let value = product();
    while (['+','-','−'].includes(tokens[index])) {
      const op = tokens[index++];
      hasBinaryOperator = true;
      const b = product();
      value = op === '+' ? add(value,b) : subtract(value,b);
    }
    return value;
  }
  try {
    const value = sum();
    if (index !== tokens.length) throw new SyntaxError('Check expression.');
    // A sole operand (including a signed operand) isn't a calculation preview.
    return { status: 'valid', value, binary: hasBinaryOperator };
  } catch (error) {
    const incomplete = error instanceof SyntaxError && error.message === 'Incomplete expression.';
    return incomplete ? { status: 'incomplete' } : { status:'error', message:error.message };
  }
}

/** Decimal representation of an exact rational. Round for display only. */
export function decimalText(value, fractionalDigits = 16) {
  if (!value || typeof value.n !== 'bigint' || typeof value.d !== 'bigint') throw new TypeError('Expected rational number.');
  if (!Number.isInteger(fractionalDigits) || fractionalDigits < 0 || fractionalDigits > 30) throw new RangeError('Decimal precision out of range.');
  const sign = value.n < 0n ? '-' : '';
  const n = value.n < 0n ? -value.n : value.n;
  const scale = 10n ** BigInt(fractionalDigits);
  const rounded = (n * scale * 2n + value.d) / (2n * value.d);
  const whole = rounded / scale;
  const part = String(rounded % scale).padStart(fractionalDigits, '0').replace(/0+$/, '');
  if (whole === 0n && !part) return '0';
  return sign + String(whole) + (part ? '.' + part : '');
}

/** UI formatting is intentionally independent from the exact value. */
export function resultText(value) {
  const text = decimalText(value, 20);
  if (text.length <= 18) return text;
  // Never produce scientific notation or an ellipsis in an editable result.
  // Either would break continued expressions in the parser.
  const integerPart = text.replace(/^-/, '').split('.')[0];
  if (integerPart.length > 15) return text;
  return decimalText(value, Math.max(0, 14 - (integerPart === '0' ? 0 : integerPart.length)));
}

/** Hand off the closest representable JS Number to the existing length engine.
 * The length engine uses Number, so retain all of its usable precision.
 * Do not hand it the deliberately shortened resultText() string.
 */
export function toLengthNumber(value) {
  let number = Number(value.n) / Number(value.d);
  if (!Number.isFinite(number)) number = Number(decimalText(value, 30));
  if (!Number.isFinite(number)) throw new RangeError('Result exceeds conversion range.');
  return number;
}
