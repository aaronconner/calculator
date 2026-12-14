import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateArithmetic as evaluate, decimalText, resultText, toLengthNumber } from '../src/arithmetic.mjs';
import { editArithmetic } from '../src/arithmetic-input.mjs';
const result = e => {
  const r = evaluate(e);
  assert.equal(r.status, 'valid');
  return decimalText(r.value);
};
test('1 / 8 equals exact 0.125', () => assert.equal(result('1 ÷ 8'),'0.125'));
test('parentheses and precedence', () => assert.equal(result('2 × (1 + 1 ÷ 8)'),'2.25'));
test('12 + 34, backspace -> 12 + 3 = 15', () => {
  const edit = editArithmetic('12 + 34','backspace');
  assert.equal(edit,'12 + 3');
  assert.equal(result(edit),'15');
});
test('trailing operator and unmatched open parenthesis are incomplete', () => {
  assert.equal(evaluate('1 ÷').status,'incomplete');
  assert.equal(evaluate('2 × (1 + 1').status,'incomplete');
});
test('a single number or signed number is not a calculation preview', () => {
  assert.equal(evaluate('46').binary,false);
  assert.equal(evaluate('(−3)').binary,false);
});
test('division by zero shows a distinct error', () => {
  const e = evaluate('1 ÷ 0');
  assert.equal(e.status,'error');
  assert.match(e.message,/divide by zero/i);
});
test('decimal arithmetic is exact rather than binary approximate', () => {
  assert.equal(result('0.1 + 0.2'),'0.3');
});
test('negative operand and grouping', () => assert.equal(result('5 + (−3)'),'2'));
test('format rational rounds display but preserves exact value through seed', () => {
  const exact = evaluate('1 ÷ 3').value;
  const shown = resultText(exact);
  const continued = evaluate(`${shown} × 3`, {seed:{text:shown,value:exact}});
  assert.equal(decimalText(continued.value),'1');
});
test('equals edit semantics: digits replace committed number, operators continue', () => {
  assert.equal(editArithmetic('46','7',true),'7');
  assert.equal(editArithmetic('46','×',true),'46 × ');
});
test('parentheses and operand sign controls', () => {
  assert.equal(editArithmetic('2 × ','parentheses'),'2 × (');
  assert.equal(editArithmetic('2 × (1 + 3','parentheses'),'2 × (1 + 3)');
  assert.equal(editArithmetic('5 + 3','sign'),'5 + (−3)');
  assert.equal(editArithmetic('5 + (−3)','sign'),'5 + 3');
});
test('no eval or dynamic code execution from expression input', () => {
  assert.equal(evaluate('process.exit(0)').status,'error');
});

test('length transfer bypasses rounded UI representation', () => {
  const exact = evaluate('1 ÷ 7').value;
  assert.equal(toLengthNumber(exact), 1/7);
});
