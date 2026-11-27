import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const HEAD_BAKER = 'Clara Lindqvist';

test('smoke: loads centrepiece, switches lenses, focuses Today item, and toggles List view', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const phone = info.project.name === 'phone';

  await openApp(page, '/?nowebgl', HEAD_BAKER);
  await expect(page.getByTestId('bowl-total-grams')).toBeVisible();

  // Switch lens
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Grams/ }).click();
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Linear vs adjusted/ }).click();

  // Focus a Today item (open sheet on phone)
  if (phone) await page.getByRole('button', { name: /^Today/ }).click();
  await page.getByRole('button', { name: /Molasses Ginger Snaps/ }).first().click();

  // Toggle to List view
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByTestId('list-total-grams')).toBeVisible();

  expect(errors).toEqual([]);
});

test('AC2: 10x scale shows sublinear ghost lines and warns test at scale first', async ({ page }, info) => {
  const phone = info.project.name === 'phone';
  await openApp(page, '/', HEAD_BAKER);
  if (phone) await page.getByRole('button', { name: /^Today/ }).click();
  await page.getByRole('button', { name: /Molasses Ginger Snaps \(10×\)/ }).click();

  await expect(page.getByTestId('test-at-scale-warning')).toBeVisible();
  await expect(page.locator('[data-testid^="ghost-line-"]').first()).toBeVisible();
});

test('AC4: flags rounding error above 3% and offers a better factor that clears it', async ({ page }, info) => {
  const phone = info.project.name === 'phone';
  await openApp(page, '/', HEAD_BAKER);
  if (phone) await page.getByRole('button', { name: /^Today/ }).click();
  await page.getByRole('button', { name: /Brown-Butter Oat Rounds \(1\.5×\)/ }).click();

  const warning = page.getByTestId('rounding-warning');
  await expect(warning).toBeVisible();
  await warning.getByRole('button', { name: /Use / }).click();
  await expect(warning).toBeHidden();
});

test('AC5: printable scale sheet total equals bowl total and list view total', async ({ page }) => {
  await openApp(page, '/', HEAD_BAKER);
  const bowlText = (await page.getByTestId('bowl-total-grams').textContent())?.trim();

  await page.getByRole('radio', { name: 'List' }).click();
  const listText = (await page.getByTestId('list-total-grams').textContent())?.replace('Total:', '').trim();

  await page.getByRole('link', { name: 'Scale sheet' }).click();
  const sheetText = (await page.getByTestId('sheet-total-grams').textContent())?.replace('Total:', '').trim();

  expect(bowlText).toBeTruthy();
  expect(listText).toBe(bowlText);
  expect(sheetText).toBe(bowlText);
});

test('creates a scale note on Test notes page', async ({ page }) => {
  await openApp(page, '/notes', HEAD_BAKER);
  await page.getByLabel('Scale factor').fill('4');
  await page.getByLabel('Observation').fill('Even bake across four half sheets');
  await page.getByRole('button', { name: 'Save note' }).click();
  await expect(page.getByText('Even bake across four half sheets')).toBeVisible();
});
