/** Pure keypad operations. UI focus is managed by app.mjs. */
export function editArithmetic(current, action, afterEquals = false) {
  if (action === 'clear') return '';
  if (action === 'backspace') return afterEquals ? '' : current.slice(0, -1).trimEnd();
  if (/^[0-9.]$/.test(action)) {
    // After =, digits start over; an operator continues from committed value.
    const text = afterEquals ? '' : current;
    if (action === '.') {
      const operand = text.match(/(?:^|[+−×÷(])\s*(\d*\.?\d*)$/)?.[1] ?? '';
      if (operand.includes('.')) return text;
      return text + (operand === '' ? '0.' : '.');
    }
    return text + action;
  }
  if (['+','−','×','÷'].includes(action)) {
    if (!current.trim()) return action === '−' ? '−' : current;
    if (/[+−×÷]\s*$/.test(current)) return current.replace(/[+−×÷]\s*$/, action);
    return current + ' ' + action + ' ';
  }
  if (action === 'parentheses') {
    const open = (current.match(/\(/g) || []).length;
    const close = (current.match(/\)/g) || []).length;
    const last = current.trimEnd();
    if (open > close && /[\d)]$/.test(last)) return last + ')';
    if (/[\d)]$/.test(last)) return last + ' × (';
    return current + '(';
  }
  if (action === 'sign') {
    const text = current.trimEnd();
    if (!text) return '−';
    const negative = text.match(/\(−((?:\d+\.?\d*|\.\d+))\)$/);
    if (negative) return text.slice(0, negative.index) + negative[1];
    const last = text.match(/(?:\d+\.?\d*|\.\d+)$/);
    if (last) return text.slice(0, last.index) + '(−' + last[0] + ')';
    return text + '−';
  }
  throw new RangeError('Unsupported arithmetic key.');
}
