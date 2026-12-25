import { expect, startWith, test } from './fixtures';

test('switching to Filipino changes the page and its language, and survives a reload', async ({ page }) => {
  await startWith(page);
  await page.goto('/settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('radio', { name: 'Filipino' }).click();
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(page.getByRole('heading', { name: 'Mga Setting' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fil');
    await expect(page.getByRole('radio', { name: 'Filipino' })).toBeChecked();
  }
});

test('dark mode changes the colors and survives a reload', async ({ page }) => {
  await startWith(page);
  await page.goto('/settings');
  const title = page.getByRole('heading', { name: 'Settings' });
  await expect(title).toHaveCSS('color', 'rgb(31, 35, 40)');
  await page.getByRole('radio', { name: 'Dark' }).click();
  await expect(title).toHaveCSS('color', 'rgb(244, 244, 245)');
  await page.reload();
  await expect(title).toHaveCSS('color', 'rgb(244, 244, 245)');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
});

test('the System theme follows the device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await startWith(page, { settings: { theme: 'system' } });
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toHaveCSS('color', 'rgb(244, 244, 245)');
});
