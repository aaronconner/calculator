/** Pure editing logic used by the four-column conversion keyboard.
 * Actions affect only the focused field. Decimal/fraction evaluation belongs
 * to length.mjs; this module never rounds, parses or converts measurements.
 */
export function editEntry(value, action, selectionStart = value.length, selectionEnd = selectionStart) {
  if (typeof value !== 'string') throw new TypeError('Entry must be text.');
  const start = Math.max(0, Math.min(value.length, selectionStart));
  const end = Math.max(start, Math.min(value.length, selectionEnd));
  if (action === 'clear') return { value: '', caret: 0 };
  if (action === 'backspace') {
    const from = start === end ? Math.max(0, start - 1) : start;
    return { value: value.slice(0, from) + value.slice(end), caret: from };
  }
  const insert = action === 'space' ? ' ' : action;
  if (!/^(?:[0-9]|\.|\/| )$/.test(insert)) throw new RangeError('Unsupported keyboard input.');
  return { value: value.slice(0, start) + insert + value.slice(end), caret: start + insert.length };
}
