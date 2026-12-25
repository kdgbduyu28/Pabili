import { Page } from '@playwright/test';
import { COFFEE, amount, button, choose, expect, peso, placeOrder, product, saved, startWith, test, toCheckout } from './fixtures';

// Runs on desktop and at phone size.

const total = (page: Page, n: number) => expect(page.getByText(`Total Payment ${peso(n)}`, { exact: true })).toBeVisible();

/** A cart line saved by an earlier visit. */
const inCart = (qty: number) => ({
  key: `${COFFEE.id}|1 pc`,
  productId: COFFEE.id,
  variant: { Pack: '1 pc' },
  qty,
  unitPrice: 459,
  unitOriginal: 519,
  selected: true,
  addedAt: 0,
});

test.describe('finding things', () => {
  test('browse a category from Home and open a product', async ({ page }) => {
    await startWith(page);
    await page.goto('/');
    await button(page, "Women's Fashion").first().click();
    await expect(page.getByRole('heading', { name: "Women's Fashion" })).toBeVisible();
    const pajamas = product('p12', { price: 479 });
    await button(page, pajamas.title).click();
    await expect(page.getByRole('heading', { name: pajamas.title })).toBeVisible();
  });

  test('search, then filter by price', async ({ page }) => {
    await startWith(page);
    await page.goto('/');
    await button(page, 'Search Pabili').click();
    const box = page.getByRole('textbox', { name: 'Search Pabili' });
    await box.fill('earbuds');
    await box.press('Enter');
    await expect(page.getByText('2 products', { exact: true })).toBeVisible();

    await button(page, 'Filter').click();
    const sheet = page.getByRole('dialog', { name: 'Search Filter' });
    await sheet.getByRole('textbox', { name: 'Highest price' }).fill('1');
    await button(sheet, 'Apply').click();
    await expect(page.getByRole('heading', { name: 'No products found' })).toBeVisible();
    await button(page, 'Clear filters').click();
    await expect(page.getByText('2 products', { exact: true })).toBeVisible();
  });
});

test('options must be picked, and change the price', async ({ page }) => {
  await startWith(page);
  await page.goto(`/product/${COFFEE.id}`);
  await button(page, 'Add to Cart').first().click();
  const sheet = page.getByRole('dialog', { name: 'Add to Cart' });
  await button(sheet, 'Add to Cart').click();
  await expect(page.getByRole('status').filter({ hasText: 'Please select pack' })).toHaveCount(1);
  await expect(sheet).toBeVisible();

  await sheet.getByRole('radio', { name: '3 pcs' }).click();
  await expect(sheet.getByRole('radio', { name: '3 pcs' })).toBeChecked();
  await expect(sheet.getByText('Selected: 3 pcs')).toBeVisible();
  await expect(sheet).toContainText('₱1,285'); // 459 × 2.8

  await sheet.getByRole('radio', { name: '1 pc', exact: true }).click();
  await expect(sheet.getByRole('radio', { name: '3 pcs' })).not.toBeChecked();
  await expect(sheet).toContainText('₱459');
});

test('cart: quantity, free-shipping bar, untick, remove, and a reload in between', async ({ page }) => {
  await startWith(page);
  await page.goto(`/product/${COFFEE.id}`);
  await choose(page, 'Add to Cart', ['1 pc']);

  await page.goto('/cart');
  await expect(page.getByText('Total ₱459', { exact: true })).toBeVisible();
  await expect(page.getByText('Add ₱40 more for FREE shipping')).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Free shipping' })).toHaveAttribute('aria-valuenow', '92');

  await button(page, `Increase quantity: ${COFFEE.title}`).click();
  await expect(page.getByText('Total ₱918', { exact: true })).toBeVisible();
  await expect(page.getByText('Free shipping unlocked!')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Total ₱918', { exact: true })).toBeVisible();

  const tick = page.getByRole('checkbox', { name: `Select ${COFFEE.title}` });
  await expect(tick).toBeChecked();
  await tick.click();
  await expect(tick).not.toBeChecked();
  await expect(page.getByText('Total ₱0', { exact: true })).toBeVisible();

  await button(page, 'Edit').click();
  await button(page, `Remove ${COFFEE.title}`).click();
  await expect(page.getByRole('heading', { name: 'Your shopping cart is empty' })).toBeVisible();
});

test.describe('checkout sums', () => {
  test('voucher, express shipping and coins on one item', async ({ page }) => {
    await startWith(page, { cart: [inCart(1)], claimed: ['WELCOME100', 'FREESHIP'], coins: 50 });
    await page.goto('/cart');
    await toCheckout(page);

    // ₱100 off beats ₱65 of free shipping, so it is picked: 459 + 65 - 100.
    await expect(amount(page, 'Merchandise Subtotal')).toContainText('₱459');
    await expect(amount(page, 'Shipping Subtotal')).toContainText('₱65');
    await expect(amount(page, 'Voucher Discount')).toContainText('-₱100');
    await total(page, 424);

    // Express adds ₱40.
    await button(page, 'Shipping Option').click();
    await total(page, 464);
    await button(page, 'Shipping Option').click();
    await total(page, 424);

    // 50 coins, well under the half-price limit.
    await page.getByRole('switch', { name: 'Use Pabili Coins' }).click();
    await expect(amount(page, 'Coins Redeemed')).toContainText('-₱50');
    await total(page, 374);
    await page.getByRole('switch', { name: 'Use Pabili Coins' }).click();

    // The shipping voucher instead, then none.
    const vouchers = button(page, 'Pabili Voucher');
    await vouchers.click();
    await expect(vouchers).toHaveAttribute('aria-expanded', 'true');
    const freeShipping = page.getByRole('checkbox', { name: 'Free Shipping' });
    await freeShipping.click();
    await expect(freeShipping).toBeChecked();
    await expect(page.getByRole('checkbox', { name: '₱100 off' })).not.toBeChecked();
    await total(page, 459);
    await freeShipping.click();
    await total(page, 524);
  });

  test('a shipping voucher is not spent on an order that already ships free', async ({ page }) => {
    await startWith(page, { cart: [inCart(2)], claimed: ['FREESHIP'] });
    await page.goto('/cart');
    await toCheckout(page);
    await expect(amount(page, 'Shipping Discount')).toContainText('-₱65');
    await total(page, 918);
    await button(page, 'Pabili Voucher').click();
    await expect(page.getByRole('checkbox', { name: 'Free Shipping' })).toBeDisabled();
    await expect(page.getByText('Shipping on this order is already free')).toBeVisible();
    await placeOrder(page);
    expect((await saved(page)).claimed).toEqual(['FREESHIP']);
  });

  test('says it is pretend where payment and address are asked for', async ({ page }) => {
    await startWith(page, { cart: [inCart(1)] });
    await page.goto('/cart');
    await toCheckout(page);
    await expect(page.getByText('Pabili never asks for card, bank or e-wallet details')).toBeVisible();
    await expect(page.getByText('Placing an order never charges you, and nothing will be delivered.')).toBeVisible();
    await page.goto('/address/edit');
    await expect(page.getByText('It stays on this device and nothing is ever shipped.')).toBeVisible();
  });
});

test('order: buy, track, unbox and return', async ({ page }) => {
  await startWith(page, { coins: 50 });
  await page.goto(`/product/${COFFEE.id}`);
  await choose(page, 'Buy Now', ['1 pc']);
  await total(page, 424); // the welcome voucher every new user has
  const order = await placeOrder(page);

  await expect(page.getByRole('status').filter({ hasText: 'Preparing to ship' })).toBeVisible();
  await page.clock.fastForward('01:05');
  await expect(page.getByRole('status').filter({ hasText: 'Order is on the way' })).toBeVisible();
  await expect(page.getByText('Parcel has been shipped out')).toBeVisible();
  // Long enough for a parcel that runs late, too.
  await page.clock.fastForward('06:00');
  await expect(page.getByRole('status').filter({ hasText: 'Parcel delivered!' })).toBeVisible();

  await button(page, 'Unbox Parcel').click();
  for (let taps = 0; taps < 3; taps++) await button(page, 'Open parcel').click();
  await expect(page.getByRole('heading', { name: 'Your haul is here!' })).toBeVisible();

  await page.goto(order);
  await button(page, 'Return/Refund').click();
  const sheet = page.getByRole('dialog', { name: 'Return/Refund' });
  await sheet.getByRole('radio', { name: 'Wrong size or color' }).click();
  await button(sheet, 'Submit Return').click();
  await expect(page.getByRole('status').filter({ hasText: 'Returned & refunded' })).toBeVisible();
  await expect(page.getByText('Reason: Wrong size or color')).toBeVisible();
  // The 8 coins earned went back with it.
  expect((await saved(page)).coins).toBe(50);
});

test('an order can be cancelled before it ships', async ({ page }) => {
  await startWith(page, { cart: [inCart(1)], coins: 50 });
  await page.goto('/cart');
  await toCheckout(page);
  await placeOrder(page);
  await button(page, 'Cancel Order').click();
  await expect(page.getByRole('status').filter({ hasText: 'Nothing was charged' })).toBeVisible();
  expect((await saved(page)).coins).toBe(50);
});

test('likes are kept until removed', async ({ page }) => {
  await startWith(page);
  await page.goto(`/product/${COFFEE.id}`);
  await button(page, 'Add to My Likes').click();
  await expect(button(page, 'Remove from My Likes')).toBeVisible();

  await page.goto('/likes');
  await button(page, COFFEE.title).click();
  await button(page, 'Remove from My Likes').click();
  await page.goto('/likes');
  await expect(page.getByRole('heading', { name: 'No likes yet' })).toBeVisible();
});
