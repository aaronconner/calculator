import { test, expect } from '@playwright/test';

test('ABV opens blank, without error or result', async ({ page }) => {
  await page.goto('/#abv');
  await expect(page.getByRole('heading', { name: 'Alcohol by volume' })).toBeVisible();
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-second')).toHaveValue('');
  await expect(page.locator('#abv-result')).toHaveText('—');
  await expect(page.locator('#abv-error')).toBeHidden();
  await expect(page.locator('#abv-copy')).toBeDisabled();
});

test('ABV calculates after both inputs, clears gracefully, and rejects invalid combinations', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-first').fill('1.148');
  await expect(page.locator('#abv-result')).toHaveText('—');
  await expect(page.locator('#abv-error')).toBeHidden();
  await page.locator('#abv-second').fill('1.052');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await expect(page.locator('#abv-copy')).toBeEnabled();
  await page.locator('#abv-second').fill('1.200');
  await expect(page.locator('#abv-error')).toBeVisible();
  await expect(page.locator('#abv-result')).toHaveText('—');
  await page.locator('#abv-second').fill('');
  await expect(page.locator('#abv-error')).toBeHidden();
  await expect(page.locator('#abv-result')).toHaveText('—');
});

test('Switching SG and Plato modes does not invent defaults if values are blank', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-second')).toHaveValue('');
  await expect(page.locator('#abv-label-1')).toContainText('Original extract');
  await expect(page.locator('#abv-error')).toBeHidden();
  await page.locator('#sg-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-second')).toHaveValue('');
});

test('Switching SG and Plato modes converts complete measurements', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-first').fill('1.148');
  await page.locator('#abv-second').fill('1.052');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-label-1')).toContainText('Original extract');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await page.locator('#sg-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('1.148');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
});

test('Length converter begins blank and converting left to right works', async ({ page }) => {
  await page.goto('/#length');
  await expect(page.getByRole('heading', {name:'Length converter'})).toBeVisible();
  await expect(page.locator('#length-left')).toHaveValue('');
  await expect(page.locator('#length-right')).toHaveValue('');
  await expect(page.locator('#length-copy')).toBeDisabled();
  await page.locator('#length-left').fill('12');
  await expect(page.locator('#length-right')).toHaveValue('304.8');
  await expect(page.locator('#length-details')).toBeVisible();
  await expect(page.locator('#length-copy')).toBeHidden();
});

test('Length converter works right to left and clears both fields on deletion', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right').fill('25.4');
  await expect(page.locator('#length-left')).toHaveValue('1');
  await page.locator('#length-right').fill('');
  await expect(page.locator('#length-left')).toHaveValue('');
  await expect(page.locator('#length-detail-inches')).toHaveText('—');
  await expect(page.locator('#length-error')).toBeHidden();
});

test('Length unit selection recalculates based on last edited field', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-left').fill('2');
  await page.locator('#length-right-unit').selectOption('cm');
  await expect(page.locator('#length-right')).toHaveValue('5.08');
  await page.locator('#length-right').fill('100');
  await expect(page.locator('#length-left')).toHaveValue('39.37008');
  await page.locator('#length-left-unit').selectOption('m');
  await expect(page.locator('#length-left')).toHaveValue('1');
});

test('Navigation works and retains filled inputs across calculators', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-first').fill('1.1');
  await page.locator('#abv-second').fill('1.0');
  await page.locator('#tool-length').click();
  await expect(page).toHaveURL(/#length$/);
  await expect(page.locator('#abv-panel')).toBeHidden();
  await page.locator('#length-left').fill('12');
  await page.locator('#tool-abv').click();
  await expect(page.locator('#abv-result')).toHaveText('13.28%');
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-right')).toHaveValue('304.8');
});

test('Mobile viewport has no horizontal overflow in either calculator', async ({ page }) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto('/#abv');
  await expect(page.locator('#abv-result')).toBeVisible();
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-left')).toBeVisible();
  await expect(page.locator('#length-right')).toBeVisible();
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(375);
});


test('desktop calculator cards align with active workspace and SG selector is centered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto('/#abv');
  const nav = await page.locator('.tool-list').boundingBox();
  const workspace = await page.locator('.workspace').boundingBox();
  const mode = await page.locator('.mode-picker').boundingBox();
  expect(Math.abs(nav.x - workspace.x)).toBeLessThan(1);
  expect(Math.abs(nav.width - workspace.width)).toBeLessThan(1);
  expect(Math.abs((mode.x + mode.width / 2) - (workspace.x + workspace.width / 2))).toBeLessThan(1);
});

test('no e.g. text and empty inputs remain blank until edited', async ({ page }) => {
  await page.goto('/#abv');
  await expect(page.locator('#abv-first')).toHaveAttribute('placeholder','1.100');
  await expect(page.locator('#abv-second')).toHaveAttribute('placeholder','1.000');
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-error')).toBeHidden();
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-first')).toHaveAttribute('placeholder','23.77');
  await expect(page.locator('#abv-second')).toHaveAttribute('placeholder','0.00');
});

test('custom up/down arrows nudge SG and bidirectional length conversion', async ({ page }) => {
  await page.goto('/#abv');
  await page.getByRole('button',{name:'Increase original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1.000');
  await page.getByRole('button',{name:'Increase original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1.001');
  await page.getByRole('button',{name:'Decrease original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1.000');
  await page.locator('#tool-length').click();
  await page.locator('#length-left').fill('12');
  await page.getByRole('button',{name:'Increase right length'}).click();
  await expect(page.locator('#length-right')).toHaveValue('305.8');
  await expect(page.locator('#length-left')).toHaveValue('12.03937');
});

test('selects use open-stroke chevrons with adequate right padding', async ({ page }) => {
  await page.goto('/#length');
  const style = await page.locator('#length-left-unit').evaluate(el => {
    const s = getComputedStyle(el);
    return {appearance:s.appearance, paddingRight:parseFloat(s.paddingRight), image:s.backgroundImage};
  });
  expect(style.appearance).toBe('none');
  expect(style.paddingRight).toBeGreaterThanOrEqual(30);
  expect(style.image).toContain('svg');
});


test('partial gravity fields convert independently without inventing another measurement', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-first').fill('1.100');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('23.77');
  await expect(page.locator('#abv-second')).toHaveValue('');
  await expect(page.locator('#abv-result')).toHaveText('—');
  await page.locator('#sg-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('1.100');
  await page.locator('#abv-second').fill('0.995');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-second')).toHaveValue('-1.30');
  await expect(page.locator('#abv-error')).toBeHidden();
});

test('plato measurement displays only 2 decimals while the calculation retains original SG precision', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-first').fill('1.148');
  await page.locator('#abv-second').fill('1.052');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('33.84');
  await expect(page.locator('#abv-second')).toHaveValue('12.86');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await page.locator('#abv-details').evaluate(el => el.open = true);
  await expect(page.locator('#detail-oe')).toHaveText('33.839907 °P');
});

test('keyboard and custom stepper use identical ABV increments and preserve zeros', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-first').fill('1.100');
  await page.locator('#abv-first').press('ArrowUp');
  await expect(page.locator('#abv-first')).toHaveValue('1.101');
  await page.getByRole('button', {name:'Increase original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1.102');
  await page.locator('#plato-mode').click();
  await page.locator('#abv-first').fill('20.00');
  await page.locator('#abv-first').press('ArrowUp');
  await expect(page.locator('#abv-first')).toHaveValue('20.01');
  await page.getByRole('button', {name:'Decrease original extract'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('20.00');
});

test('last edited field determines gravity comparison error wording', async ({ page }) => {
  await page.goto('/#abv');
  await page.locator('#abv-second').fill('1.050');
  await expect(page.locator('#abv-error')).toBeHidden();
  await page.locator('#abv-first').fill('1.040');
  await expect(page.locator('#abv-error')).toContainText('Original gravity (OG)');
  await page.locator('#abv-second').fill('1.060');
  await expect(page.locator('#abv-error')).toContainText('Final gravity (FG)');
});

test('fraction mode renders mixed numbers and accepts fractional keyboard entry', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right').fill('31.75');
  await expect(page.locator('#length-left')).toHaveValue('1.25');
  await page.locator('#length-fraction').click();
  await expect(page.locator('#length-left')).toHaveValue('1 1/4');
  await page.locator('#length-left').fill('2 3/8');
  await expect(page.locator('#length-right')).toHaveValue('60.325');
  await page.locator('#length-left').press('ArrowUp');
  await expect(page.locator('#length-left')).toHaveValue('3 3/8');
  await page.locator('#length-decimal').click();
  await expect(page.locator('#length-right')).toHaveValue('85.725');
});

test('length converter shows 5 decimal places maximum and hides redundant output', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right').fill('100');
  await expect(page.locator('#length-left')).toHaveValue('3.93701');
  await expect(page.locator('#length-summary')).toHaveCount(0);
  await expect(page.locator('#length-copy')).toBeHidden();
  await page.locator('#length-details').evaluate(el=>el.open=true);
  await expect(page.locator('#length-copy')).toBeVisible();
  await expect(page.locator('#length-detail-inches')).toHaveText('3.937007874016');
});

test('brand alignment matches calculator cards and workspace on desktop', async ({ page }) => {
  await page.setViewportSize({width:1280,height:960});
  await page.goto('/#abv');
  const brand = await page.locator('.brand-line').boundingBox();
  const nav = await page.locator('.tool-list').boundingBox();
  const workspace = await page.locator('.workspace').boundingBox();
  expect(Math.abs(brand.x - workspace.x)).toBeLessThan(1);
  expect(Math.abs(brand.width - nav.width)).toBeLessThan(1);
});


test('Length fraction selector is centered and helper subtitle is absent', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto('/#length');
  const control = await page.locator('.length-display-picker').boundingBox();
  const workspace = await page.locator('.workspace').boundingBox();
  expect(Math.abs((control.x + control.width / 2) - (workspace.x + workspace.width / 2))).toBeLessThan(1);
  await expect(page.locator('.field-help')).toHaveCount(0);
  await expect(page.locator('#length-fraction')).toHaveText('Fraction');
});

test('Same-unit inch decimal/fraction toggle preserves authoritative 1.127', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-left').fill('1.127');
  await expect(page.locator('#length-right')).toHaveValue('1.127');
  await page.locator('#length-fraction').click();
  await expect(page.locator('#length-left')).toHaveValue('1.127');
  await expect(page.locator('#length-right')).toHaveValue('1 1/8');
  await expect(page.locator('#length-right').locator('xpath=..')).toHaveClass(/is-approx/);
  await page.locator('#length-details').evaluate(el => el.open = true);
  await expect(page.locator('#length-detail-error-in')).toHaveText('-0.002 in');
  await expect(page.locator('#length-detail-error-mm')).toHaveText('-0.0508 mm');
  await expect(page.locator('#length-detail-fraction')).toHaveText('≈ 1 1/8');
  await page.locator('#length-decimal').click();
  await expect(page.locator('#length-left')).toHaveValue('1.127');
  await expect(page.locator('#length-right')).toHaveValue('1.127');
  await expect(page.locator('#length-right').locator('xpath=..')).not.toHaveClass(/is-approx/);
});

test('Exact inch fraction 0.125 displays 1/8 without approximation', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-left').fill('0.125');
  await page.locator('#length-fraction').click();
  await expect(page.locator('#length-right')).toHaveValue('1/8');
  await expect(page.locator('#length-right').locator('xpath=..')).not.toHaveClass(/is-approx/);
  await page.locator('#length-details').evaluate(el => el.open = true);
  await expect(page.locator('#length-detail-error-in')).toHaveText('0 in');
  await expect(page.locator('#length-detail-error-mm')).toHaveText('0 mm');
});

test('metric to inches shows rounded fraction and both signed offsets', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-fraction').click();
  await page.locator('#length-left-unit').selectOption('mm');
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-left').fill('28.6258');
  await expect(page.locator('#length-right')).toHaveValue('1 1/8');
  await expect(page.locator('#length-right').locator('xpath=..')).toHaveClass(/is-approx/);
  await page.locator('#length-details').evaluate(el => el.open = true);
  await expect(page.locator('#length-detail-error-in')).toHaveText('-0.002 in');
  await expect(page.locator('#length-detail-error-mm')).toHaveText('-0.0508 mm');
});

test('Fraction mode never renders fractional feet and editing the output resets the approximation marker', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right-unit').selectOption('ft');
  await page.locator('#length-fraction').click();
  await page.locator('#length-left').fill('15');
  await expect(page.locator('#length-right')).toHaveValue('1.25');
  await expect(page.locator('#length-right').locator('xpath=..')).not.toHaveClass(/is-approx/);
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-left').fill('1.127');
  await expect(page.locator('#length-right').locator('xpath=..')).toHaveClass(/is-approx/);
  await page.locator('#length-right').fill('2');
  await expect(page.locator('#length-right').locator('xpath=..')).not.toHaveClass(/is-approx/);
});


test('fraction controls match ABV toggle width, details use a single row divider', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto('/#abv');
  await expect(page.locator('#abv-panel')).toBeVisible();
  const abvWidth = (await page.locator('.mode-picker').boundingBox()).width;
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-panel')).toBeVisible();
  const fractionWidth = (await page.locator('.length-display-picker').boundingBox()).width;
  expect(Math.abs(abvWidth - fractionWidth)).toBeLessThan(1);
  await page.locator('#length-fraction').click();
  await page.locator('#length-details').evaluate(element => { element.open = true; });
  const details = await page.locator('#length-reference-start').evaluate(element => {
    const style = getComputedStyle(element);
    return { borderTopWidth: style.borderTopWidth, borderBottomWidth: style.borderBottomWidth };
  });
  expect(details.borderTopWidth).toBe('0px');
  expect(details.borderBottomWidth).toBe('1px');
  const selectArrow = await page.locator('#length-left-unit').evaluate(element => getComputedStyle(element).backgroundPosition);
  expect(selectArrow).toContain('12px');
});


test('Fraction offset display is metric-first and sign conveys cut direction', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-left-unit').selectOption('mm');
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-fraction').click();
  await page.locator('#length-details').evaluate(el => { el.open = true; });
  const metric = page.locator('#length-detail-error-mm');
  const imperial = page.locator('#length-detail-error-in');
  for (const [input, fraction, expectedMm] of [
    ['25', '31/32', '-0.39375 mm'],
    ['25.39375', '1', '+0.00625 mm'],
    ['25.39', '1', '+0.01 mm'],
    ['25.4', '1', '0 mm'],
  ]) {
    await page.locator('#length-left').fill(input);
    await expect(page.locator('#length-right')).toHaveValue(fraction);
    await expect(metric).toHaveText(expectedMm);
    await expect(imperial).toContainText(' in');
  }
  const order = await page.locator('#length-details dl > div').evaluateAll(rows => rows.map(row => row.querySelector('dt')?.textContent));
  expect(order).toEqual(['Millimeters', 'Inches (decimal)', 'Inches (fraction)', 'Fraction offset', 'Fraction resolution']);
  const valuesOrder = await page.locator('.stacked-values > span').evaluateAll(spans => spans.map(s => s.id));
  expect(valuesOrder).toEqual(['length-detail-error-mm', 'length-detail-error-in']);
});

test('Conversion details remain complete and open when switching between display modes', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-left').fill('1.127');
  await page.locator('#length-details').evaluate(el => { el.open = true; });
  await expect(page.locator('#length-fraction-display-row')).toBeVisible();
  await expect(page.locator('#length-fraction-difference-row')).toBeVisible();
  await expect(page.locator('#length-detail-fraction')).toHaveText('≈ 1 1/8');
  await expect(page.locator('#length-detail-error-mm')).toHaveText('-0.0508 mm');
  await page.locator('#length-fraction').click();
  await expect(page.locator('#length-right')).toHaveValue('1 1/8');
  await page.locator('#length-decimal').click();
  await expect(page.locator('#length-right')).toHaveValue('1.127');
  await expect(page.locator('#length-details')).toHaveJSProperty('open', true);
  await expect(page.locator('#length-fraction-display-row')).toBeVisible();
  await expect(page.locator('#length-fraction-difference-row')).toBeVisible();
  await expect(page.locator('#length-detail-error-mm')).toHaveText('-0.0508 mm');
});

test('conversion keypad enters mixed inch fractions with slash and space', async ({ page }) => {
  await page.goto('/#length');
  const key = action => page.locator(`.conversion-keypad [data-key="${action}"]`);
  for (const action of ['1','space','1','/','8']) await key(action).click();
  await expect(page.locator('#length-left')).toHaveValue('1 1/8');
  await expect(page.locator('#length-right')).toHaveValue('28.575');
  await expect(page.locator('#length-error')).toBeHidden();
});

test('switch fields places caret at right edge for immediate backspace', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-left').fill('1');
  await expect(page.locator('#length-right')).toHaveValue('25.4');
  await page.locator('.conversion-keypad [data-key="switch"]').click();
  const caret = await page.locator('#length-right').evaluate(el => ({
    active: document.activeElement === el,
    start: el.selectionStart, end: el.selectionEnd, length: el.value.length
  }));
  expect(caret.active).toBe(true);
  expect(caret.start).toBe(caret.length);
  expect(caret.end).toBe(caret.length);
  await page.locator('.conversion-keypad [data-key="backspace"]').click();
  await expect(page.locator('#length-right')).toHaveValue('25.');
  await expect(page.locator('#length-left')).toHaveValue('0.98425');
});

test('conversion keypad C clears current input, while physical typing continues to work', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right').fill('25.4');
  await page.locator('.conversion-keypad [data-key="clear"]').click();
  await expect(page.locator('#length-right')).toHaveValue('');
  await expect(page.locator('#length-left')).toHaveValue('');
  await page.locator('#length-left').fill('0.125');
  await page.locator('#length-right-unit').selectOption('in');
  await page.locator('#length-fraction').click();
  await expect(page.locator('#length-right')).toHaveValue('1/8');
});

test('conversion keypad colors affect icons and borders, not key backgrounds', async ({ page }) => {
  await page.goto('/#length');
  const result=await page.evaluate(()=>{
    const style=q=>getComputedStyle(document.querySelector(q));
    return {
      regular:style('[data-key="7"]').backgroundColor,
      utility:style('[data-key="/"]').backgroundColor,
      clear:style('[data-key="clear"]').backgroundColor,
      utilityBorder:style('[data-key="/"]').borderColor,
      regularBorder:style('[data-key="7"]').borderColor,
      utilityText:style('[data-key="/"]').color,
      clearText:style('[data-key="clear"]').color
    }
  });
  expect(result.utility).toBe(result.regular);
  expect(result.clear).toBe(result.regular);
  expect(result.utilityBorder).not.toBe(result.regularBorder);
  expect(result.utilityText).not.toBe(result.clearText);
});
