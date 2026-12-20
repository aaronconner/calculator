import { test, expect } from '@playwright/test';

test('ABV result precedes the keypad and remains more prominent than measurements', async ({ page }) => {
  await page.goto('/#abv');
  await expect(page.locator('#abv-panel')).toBeVisible();
  await page.locator('#abv-first').fill('1.148');
  await page.locator('#abv-second').fill('1.052');
  await expect(page.locator('#abv-result')).toHaveText('13.00%');
  const geometry = await page.evaluate(() => {
    const result = document.querySelector('#abv-panel .output');
    const keypad = document.querySelector('#abv-panel .abv-keypad');
    const resultText = document.querySelector('#abv-result');
    const input = document.querySelector('#abv-first');
    return {
      resultBottom: result.getBoundingClientRect().bottom,
      keypadTop: keypad.getBoundingClientRect().top,
      resultFont: parseFloat(getComputedStyle(resultText).fontSize),
      inputFont: parseFloat(getComputedStyle(input).fontSize),
    };
  });
  expect(geometry.keypadTop).toBeGreaterThan(geometry.resultBottom);
  expect(geometry.resultFont).toBeGreaterThan(geometry.inputFont);
});

test('Calculator and Length use recognizable distinct icons, including on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('/#calculator');
  await expect(page.locator('#tool-calculator .tool-icon svg')).toBeVisible();
  await expect(page.locator('#tool-length .tool-icon svg')).toBeVisible();
  await expect(page.locator('#tool-abv .tool-icon svg')).toBeAttached();
  const hasRectangles = await page.locator('#tool-length .tool-icon svg rect').count();
  expect(hasRectangles).toBeGreaterThan(0); // ruler, not the previous tapered pencil path
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('equals result survives ABV navigation and transfers to Length once', async ({ page }) => {
  await page.goto('/#calculator');
  await expect(page.locator('#calculator-panel')).toBeVisible();
  await page.locator('#calc-expression').fill('1 ÷ 8');
  await expect(page.locator('#calc-result')).toHaveText('0.125');
  await page.locator('[data-calc="equals"]').click();
  await expect(page.locator('#calc-result')).toBeEmpty();
  await expect(page.locator('#calc-expression')).toHaveValue('0.125');
  await page.locator('#tool-abv').click();
  await expect(page.locator('#abv-panel')).toBeVisible();
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-panel')).toBeVisible();
  await expect(page.locator('#length-left')).toHaveValue('0.125');
  await page.locator('#length-left').fill('2.54');
  await page.locator('#tool-abv').click();
  await expect(page.locator('#abv-panel')).toBeVisible();
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-left')).toHaveValue('2.54');
});

test('an uncommitted arithmetic preview does not overwrite Length', async ({ page }) => {
  await page.goto('/#length');
  await expect(page.locator('#length-panel')).toBeVisible();
  await page.locator('#length-left').fill('3');
  await page.locator('#tool-calculator').click();
  await expect(page.locator('#calculator-panel')).toBeVisible();
  await page.locator('#calc-expression').fill('1 + 8');
  await expect(page.locator('#calc-result')).toHaveText('9');
  await page.locator('#tool-abv').click();
  await expect(page.locator('#abv-panel')).toBeVisible();
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-left')).toHaveValue('3');
});

test('Length keypad still accepts fraction input after adding ABV keypad', async ({ page }) => {
  await page.goto('/#length');
  await expect(page.locator('#length-panel')).toBeVisible();
  for (const key of ['1','space','1','/','8']) {
    await page.locator(`.conversion-keypad [data-key="${key}"]`).click();
  }
  await expect(page.locator('#length-left')).toHaveValue('1 1/8');
  await expect(page.locator('#length-right')).toHaveValue('28.575');
});
