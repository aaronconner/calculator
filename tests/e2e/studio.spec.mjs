import { test, expect } from '@playwright/test';

test('ABV opens blank, without error or result', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Alcohol by volume' })).toBeVisible();
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-second')).toHaveValue('');
  await expect(page.locator('#abv-result')).toHaveText('—');
  await expect(page.locator('#abv-error')).toBeHidden();
  await expect(page.locator('#abv-copy')).toBeDisabled();
});

test('ABV calculates after both inputs, clears gracefully, and rejects invalid combinations', async ({ page }) => {
  await page.goto('/');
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
  await page.goto('/');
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
  await page.goto('/');
  await page.locator('#abv-first').fill('1.148');
  await page.locator('#abv-second').fill('1.052');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-label-1')).toContainText('Original extract');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await page.locator('#sg-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('1.148000');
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
  await expect(page.locator('#length-summary')).toContainText('12 in = 304.8 mm');
});

test('Length converter works right to left and clears both fields on deletion', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-right').fill('25.4');
  await expect(page.locator('#length-left')).toHaveValue('1');
  await page.locator('#length-right').fill('');
  await expect(page.locator('#length-left')).toHaveValue('');
  await expect(page.locator('#length-summary')).toHaveText('No measurement entered');
  await expect(page.locator('#length-error')).toBeHidden();
});

test('Length unit selection recalculates based on last edited field', async ({ page }) => {
  await page.goto('/#length');
  await page.locator('#length-left').fill('2');
  await page.locator('#length-right-unit').selectOption('cm');
  await expect(page.locator('#length-right')).toHaveValue('5.08');
  await page.locator('#length-right').fill('100');
  await expect(page.locator('#length-left')).toHaveValue('39.3700787402');
  await page.locator('#length-left-unit').selectOption('m');
  await expect(page.locator('#length-left')).toHaveValue('1');
});

test('Navigation works and retains filled inputs across calculators', async ({ page }) => {
  await page.goto('/');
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
  await page.goto('/');
  await expect(page.locator('#abv-result')).toBeVisible();
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-left')).toBeVisible();
  await expect(page.locator('#length-right')).toBeVisible();
  const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(documentWidth).toBeLessThanOrEqual(375);
});


test('desktop calculator cards align with active workspace and SG selector is centered', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.goto('/');
  const nav = await page.locator('.tool-list').boundingBox();
  const workspace = await page.locator('.workspace').boundingBox();
  const mode = await page.locator('.mode-picker').boundingBox();
  expect(Math.abs(nav.x - workspace.x)).toBeLessThan(1);
  expect(Math.abs(nav.width - workspace.width)).toBeLessThan(1);
  expect(Math.abs((mode.x + mode.width / 2) - (workspace.x + workspace.width / 2))).toBeLessThan(1);
});

test('no e.g. text and empty inputs remain blank until edited', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#abv-first')).toHaveAttribute('placeholder','1.100');
  await expect(page.locator('#abv-second')).toHaveAttribute('placeholder','1.000');
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-error')).toBeHidden();
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-first')).toHaveAttribute('placeholder','33.44');
});

test('custom up/down arrows nudge SG and bidirectional length conversion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:'Increase original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1');
  await page.getByRole('button',{name:'Increase original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1.001');
  await page.getByRole('button',{name:'Decrease original gravity'}).click();
  await expect(page.locator('#abv-first')).toHaveValue('1');
  await page.locator('#tool-length').click();
  await page.locator('#length-left').fill('12');
  await page.getByRole('button',{name:'Increase right length'}).click();
  await expect(page.locator('#length-right')).toHaveValue('305.8');
  await expect(page.locator('#length-left')).toHaveValue('12.0393700787');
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
