import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#abv');
  await expect(page.locator('#abv-panel')).toBeVisible();
});

test('ABV measurement fields start empty and the keypad is visible', async ({ page }) => {
  await expect(page.locator('#abv-first')).toHaveValue('');
  await expect(page.locator('#abv-second')).toHaveValue('');
  await expect(page.locator('.abv-keypad button')).toHaveCount(16);
  await expect(page.locator('#abv-result')).toHaveText('—');
});

test('first interaction Switch Field focuses FG at end of field', async ({ page }) => {
  await page.locator('#abv-second').fill('1.05');
  await page.locator('#abv-first').fill('1.100');
  await page.locator('[data-abv-key="switch"]').click();
  await expect(page.locator('#abv-second')).toBeFocused();
  const caret = await page.locator('#abv-second').evaluate(el => el.selectionStart);
  expect(caret).toBe(4);
  await page.locator('[data-abv-key="backspace"]').click();
  await expect(page.locator('#abv-second')).toHaveValue('1.0');
});

test('on-screen keypad enters SG and calculates known ABV', async ({ page }) => {
  for (const key of ['1','.','1','4','8']) {
    await page.locator(`[data-abv-key="${key}"]`).click();
  }
  await page.locator('[data-abv-key="switch"]').click();
  for (const key of ['1','.','0','5','2']) {
    await page.locator(`[data-abv-key="${key}"]`).click();
  }
  await expect(page.locator('#abv-first')).toHaveValue('1.148');
  await expect(page.locator('#abv-second')).toHaveValue('1.052');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
});

test('Clear affects only active ABV field', async ({ page }) => {
  await page.locator('#abv-first').fill('1.100');
  await page.locator('#abv-second').fill('1.010');
  await page.locator('[data-abv-key="clear"]').click();
  await expect(page.locator('#abv-second')).toHaveValue('');
  await expect(page.locator('#abv-first')).toHaveValue('1.100');
});

test('ABV keypad steppers preserve SG and Plato precision', async ({ page }) => {
  await page.locator('#abv-first').fill('1.100');
  await page.locator('[data-abv-key="step-up"]').click();
  await expect(page.locator('#abv-first')).toHaveValue('1.101');
  await page.locator('[data-abv-key="step-down"]').click();
  await expect(page.locator('#abv-first')).toHaveValue('1.100');
  await page.locator('#plato-mode').click();
  await page.locator('#abv-first').fill('20.00');
  await page.locator('[data-abv-key="step-up"]').click();
  await expect(page.locator('#abv-first')).toHaveValue('20.01');
});

test('switching SG/Plato keeps calculation precision after input', async ({ page }) => {
  await page.locator('#abv-first').fill('1.148');
  await page.locator('#abv-second').fill('1.052');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await page.locator('#plato-mode').click();
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  await page.locator('#sg-mode').click();
  await expect(page.locator('#abv-first')).toHaveValue('1.148');
  await expect(page.locator('#abv-second')).toHaveValue('1.052');
});

test('mobile tool strip shows icon, two-plus cards, and does not overflow page', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  const icon = page.locator('#tool-abv .tool-icon');
  await expect(icon).toBeVisible();
  const dims = await page.locator('.tool-list').evaluate(el => ({
    scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
    firstWidth: el.querySelector('.tool').getBoundingClientRect().width,
  }));
  expect(dims.scrollWidth).toBeGreaterThan(dims.clientWidth);
  expect(dims.firstWidth / dims.clientWidth).toBeLessThan(0.47);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
});

test('mobile ABV fields use a text caret for touch editing', async ({ page }) => {
  await expect(page.locator('#abv-first')).toHaveAttribute('type', 'text');
  await expect(page.locator('#abv-second')).toHaveAttribute('type', 'text');
  await page.locator('[data-abv-key="switch"]').click();
  await expect(page.locator('#abv-second')).toBeFocused();
});
