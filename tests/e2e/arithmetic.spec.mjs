import { test, expect } from '@playwright/test';

async function pressKeys(page, keys) {
  for (const key of keys) await page.locator(`[data-calc="${key}"]`).click();
}
test('calculator is the default tool and incomplete expressions have blank results', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#calculator-panel')).toBeVisible();
  await expect(page.locator('#calc-result')).toBeEmpty();
  await pressKeys(page,['1']);
  await expect(page.locator('#calc-expression')).toHaveValue('1');
  await expect(page.locator('#calc-result')).toBeEmpty();
  await pressKeys(page,['÷']);
  await expect(page.locator('#calc-result')).toBeEmpty();
  await pressKeys(page,['8']);
  await expect(page.locator('#calc-result')).toHaveText('0.125');
});
test('equals commits number and clears only live result', async ({ page }) => {
  await page.goto('/#calculator');
  await pressKeys(page,['1','÷','8','equals']);
  await expect(page.locator('#calc-expression')).toHaveValue('0.125');
  await expect(page.locator('#calc-result')).toBeEmpty();
  await pressKeys(page,['×','2']);
  await expect(page.locator('#calc-result')).toHaveText('0.25');
  await pressKeys(page,['equals']);
  await expect(page.locator('#calc-expression')).toHaveValue('0.25');
  await expect(page.locator('#calc-result')).toBeEmpty();
  await pressKeys(page,['7']);
  await expect(page.locator('#calc-expression')).toHaveValue('7');
  await expect(page.locator('#calc-result')).toBeEmpty();
});
test('backspace updates live result and invalid operations remain safe', async ({ page }) => {
  await page.goto('/#calculator');
  await page.locator('#calc-expression').fill('12 + 34');
  await expect(page.locator('#calc-result')).toHaveText('46');
  await page.locator('[data-calc="backspace"]').click();
  await expect(page.locator('#calc-expression')).toHaveValue('12 + 3');
  await expect(page.locator('#calc-result')).toHaveText('15');
  await page.locator('#calc-expression').fill('1 ÷ 0');
  await expect(page.locator('#calc-result')).toBeEmpty();
  await expect(page.locator('#calc-error')).toContainText('divide by zero');
});
test('exact recurring fraction continues after equals without rounding drift', async ({ page }) => {
  await page.goto('/#calculator');
  await pressKeys(page,['1','÷','3','equals','×','3']);
  await expect(page.locator('#calc-result')).toHaveText('1');
});
test('committed result transfers to selected length input once', async ({ page }) => {
  await page.goto('/#calculator');
  await pressKeys(page,['1','÷','8','equals']);
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-left')).toHaveValue('0.125');
  await expect(page.locator('#length-right')).toHaveValue('3.175');
  await page.locator('#length-left').fill('2');
  await page.locator('#tool-calculator').click();
  await page.locator('#tool-length').click();
  await expect(page.locator('#length-left')).toHaveValue('2');
});
test('desktop keypad proportions match conversion keyboard and equals is bottom right', async ({page}) => {
  await page.goto('/#calculator');
  const buttons = page.locator('.arithmetic-keypad button');
  await expect(buttons).toHaveCount(20);
  await expect(buttons.nth(19)).toHaveAttribute('data-calc','equals');
  const calcKey = await buttons.nth(4).boundingBox();
  await page.locator('#tool-length').click();
  // hashchange updates the visible tool asynchronously. Wait before measuring.
  await expect(page.locator('#length-panel')).toBeVisible();
  const conversionKey = await page.locator('#length-panel .conversion-keypad button').first().boundingBox();
  expect(Math.abs(calcKey.height - conversionKey.height)).toBeLessThanOrEqual(1);
});
test('physical keyboard can enter, calculate, backspace, and equals', async ({page}) => {
  await page.goto('/#calculator');
  const field = page.locator('#calc-expression');
  await field.focus();
  await page.keyboard.type('12+34');
  await expect(page.locator('#calc-result')).toHaveText('46');
  await page.keyboard.press('Backspace');
  await expect(page.locator('#calc-result')).toHaveText('15');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('15');
  await expect(page.locator('#calc-result')).toBeEmpty();
});
test('mobile navigation scrolls and no horizontal page overflow', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#calculator');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(await page.locator('.tool-list').evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  const equals = await page.locator('[data-calc="equals"]').boundingBox();
  expect(equals.x + equals.width).toBeLessThanOrEqual(390);
});
