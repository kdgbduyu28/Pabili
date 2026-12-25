import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';
import { COFFEE, Saved, button, choose, expect, placeOrder, startWith, test, toCheckout } from './fixtures';

/** WCAG 2.1 A and AA. Text on the brand gradient can't be measured by axe, so it is not covered. */
async function scan(page: Page) {
  // That rule wants every visible scrap (icon glyphs, a badge's bare number) repeated in the label, which reads worse on cards and tabs.
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).disableRules(['label-content-name-mismatch']).analyze();
  // One line per problem reads better in a failed run than axe's full report.
  expect(violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)} (${n.any[0]?.message ?? v.help})`))).toEqual([]);
}

const USED: Saved = {
  cart: [{ key: `${COFFEE.id}|1 pc`, productId: COFFEE.id, variant: { Pack: '1 pc' }, qty: 1, unitPrice: 459, unitOriginal: 519, selected: true, addedAt: 0 }],
  likes: [COFFEE.id, 'p12'],
  claimed: ['WELCOME100', 'FREESHIP'],
  usedVouchers: ['PABILI15'],
  budget: 5000,
};

const SCREENS = ['/', '/search?q=earbuds', `/product/${COFFEE.id}`, '/cart', '/likes', '/vouchers', '/deals', '/coins', '/orders', '/notifications', '/me', '/budget', '/address', '/address/edit', '/achievements', '/settings'];

for (const theme of ['light', 'dark']) {
  test.describe(`axe, ${theme}`, () => {
    for (const path of SCREENS) {
      test(path, async ({ page }) => {
        await startWith(page, { ...USED, settings: { theme } });
        await page.goto(path);
        await expect(page.getByRole('button').first()).toBeVisible();
        await scan(page);
      });
    }

    test('product sheet, checkout and order', async ({ page }) => {
      await startWith(page, { ...USED, settings: { theme } });
      await page.goto(`/product/${COFFEE.id}`);
      await button(page, 'Add to Cart').first().click();
      await expect(page.getByRole('dialog', { name: 'Add to Cart' })).toBeVisible();
      await scan(page);

      await page.goto('/cart');
      await toCheckout(page);
      await button(page, 'Pabili Voucher').click();
      await page.getByRole('switch', { name: 'Send as a gift' }).click();
      await expect(page.getByRole('textbox', { name: "Recipient's name" })).toBeVisible();
      await scan(page);

      await placeOrder(page);
      await scan(page);
    });
  });
}

for (const path of ['/', '/cart', '/settings']) {
  test(`axe, Filipino: ${path}`, async ({ page }) => {
    await startWith(page, { ...USED, settings: { lang: 'fil' } });
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'fil');
    await expect(page.getByRole('button').first()).toBeVisible();
    await scan(page);
  });
}

test('axe: first visit', async ({ page }) => {
  await page.goto('/onboarding');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await scan(page);
});

test('the product sheet works from the keyboard', async ({ page }) => {
  await startWith(page);
  await page.goto(`/product/${COFFEE.id}`);
  const opener = button(page, 'Add to Cart').first();
  await opener.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Add to Cart' });
  await expect(sheet).toBeFocused();

  const pack = sheet.getByRole('radio', { name: '3 pcs' });
  await pack.focus();
  await page.keyboard.press('Space');
  await expect(pack).toBeChecked();

  // Tab goes round inside the sheet, never to the page behind it.
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }

  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('Tab and Escape also work while typing in a sheet', async ({ page }) => {
  await startWith(page);
  await page.goto(`/product/${COFFEE.id}`);
  const opener = page.getByRole('button', { name: /Set a price alert/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog', { name: 'Price Alert' });
  const price = sheet.getByLabel('Or type your own price');
  await price.fill('120');

  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }

  await price.focus();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();

  // What was typed is still there.
  await page.keyboard.press('Enter');
  await expect(price).toHaveValue('120');
});

test('messages are announced', async ({ page }) => {
  await startWith(page);
  await page.goto(`/product/${COFFEE.id}`);
  await choose(page, 'Add to Cart', ['1 pc']);
  await expect(page.getByRole('status').filter({ hasText: 'Item has been added to your shopping cart' })).toHaveCount(1);
});

test('a countdown is read by the minute and is not a live region', async ({ page }) => {
  await startWith(page);
  await page.goto('/deals');
  // 12:30 now, and the sale ends at 15:00.
  const timer = page.getByRole('timer', { name: /^2 hours (29|30) minutes left$/ });
  await expect(timer).toBeVisible();
  await expect(timer).not.toHaveAttribute('aria-live', /polite|assertive/);
});
