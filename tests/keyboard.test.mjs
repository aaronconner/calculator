import test from 'node:test';
import assert from 'node:assert/strict';
import { editEntry } from '../src/keyboard.mjs';

test('fraction keypad builds slash fractions and mixed numbers', () => {
  let state={value:'',caret:0};
  for(const action of ['1','space','1','/','8']) state=editEntry(state.value,action,state.caret);
  assert.deepEqual(state,{value:'1 1/8',caret:5});
});
test('backspace removes final character with caret at end',()=> {
  assert.deepEqual(editEntry('1 1/8','backspace',5,5),{value:'1 1/',caret:4});
});
test('backspace deletes a highlighted range',()=> {
  assert.deepEqual(editEntry('12345','backspace',1,4),{value:'15',caret:1});
});
test('backspace respects caret position rather than deleting the last digit',()=> {
  assert.deepEqual(editEntry('1234','backspace',2,2),{value:'134',caret:1});
});
test('clear removes only the edited entry',()=> {
  assert.deepEqual(editEntry('1 3/8','clear',2),{value:'',caret:0});
});
test('allows decimal and fractional separators as text without rounding',()=> {
  let state=editEntry('1.127','/');
  assert.deepEqual(state,{value:'1.127/',caret:6});
});
test('invalid keypad action is rejected',()=> {
  assert.throws(()=>editEntry('1','×'),RangeError);
});
