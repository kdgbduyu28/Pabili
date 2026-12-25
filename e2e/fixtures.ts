import { Locator, Page, expect, test as base } from '@playwright/test';
import { PRODUCTS, Product } from '../src/data/catalog';

/** An ordinary Wednesday: no mega sale day, and well inside a flash sale slot. */
export const NOW = new Date('2026-10-07T12:30:00+08:00');

export const STORE = 'pabili-v1';

const SETTINGS = { sound: false, coolOff: false, coolOffMins: 10, theme: 'light', notifications: true, lang: 'en' };

export type Saved = { settings?: Partial<typeof SETTINGS>; [key: string]: unknown };

/**
 * What an earlier visit left on the device. Only used when nothing is saved yet, so a
 * reload keeps what the test did. An empty `interests` list means onboarding is done.
 */
export async function startWith(page: Page, { settings, ...state }: Saved = {}) {
  const value = JSON.stringify({ state: { interests: [], ...state, settings: { ...SETTINGS, ...settings } }, version: 0 });
  await page.addInitScript(
    ([key, saved]) => {
      if (location.protocol.startsWith('http') && localStorage.getItem(key) === null) localStorage.setItem(key, saved);
    },
    [STORE, value] as const,
  );
}

export async function saved(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"state":{}}').state, STORE);
}

export const test = base.extend<{ guard: void }>({
  // Runs for every test: fixed clock, repeatable randomness, and nothing leaves this machine.
  guard: [
    async ({ page, context, baseURL }, use) => {
      const outside: string[] = [];
      const crashes: string[] = [];
      const local = new URL(baseURL!).origin;

      await context.route(
        (url) => /^https?:$/.test(url.protocol) && url.origin !== local,
        (route) => {
          outside.push(route.request().url());
          return route.abort();
        },
      );
      await context.routeWebSocket(/.*/, (ws) => {
        outside.push(ws.url());
        return ws.close();
      });
      page.on('pageerror', (e) => crashes.push(e.message));

      await page.clock.install({ time: NOW });
      await page.addInitScript(() => {
        let seed = 42;
        Math.random = () => {
          seed = (seed * 1103515245 + 12345) % 2147483648;
          return seed / 2147483648;
        };
      });

      await use();

      expect(crashes, 'errors thrown in the page').toEqual([]);
      expect(outside, 'requests to other hosts').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Written out rather than shared with the app, so the tests check what the screen says. */
export const peso = (n: number) => `₱${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

export function product(id: string, expected: { price: number; stockOver?: number }): Product {
  const p = PRODUCTS.find((x) => x.id === id);
  // The catalog is generated; if it changes, say so here instead of failing on a sum later.
  if (!p || p.price !== expected.price) throw new Error(`Catalog changed: ${id} no longer costs ₱${expected.price}. Update the fixtures.`);
  return p;
}

/**
 * Barako coffee at ₱459, shipped from Pampanga (₱65). Not on sale, in a bundle or shipping
 * free on NOW. Its bigger packs cost more, and two of the smallest pass the ₱499 free-shipping mark.
 */
export const COFFEE = product('p71', { price: 459 });

export function button(scope: Page | Locator, name: string | RegExp) {
  return scope.getByRole('button', { name });
}

/** Pick options in the product sheet and add to the cart (or buy right away). */
export async function choose(page: Page, action: 'Add to Cart' | 'Buy Now', options: string[]) {
  await button(page, action).first().click();
  const sheet = page.getByRole('dialog', { name: action });
  for (const name of options) await sheet.getByRole('radio', { name, exact: true }).click();
  await button(sheet, action).click();
  await expect(sheet).toHaveCount(0);
}

export async function toCheckout(page: Page) {
  await button(page, /Check Out \(/).click();
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible();
}

/** The value beside a label such as "Shipping Subtotal". */
export function amount(page: Page, label: string) {
  return page.getByText(label, { exact: true }).locator('..');
}

/** Place the order and land on its tracking screen. Returns its address. */
export async function placeOrder(page: Page): Promise<string> {
  await button(page, 'Place Order').click();
  await expect(page.getByRole('heading', { name: 'Order placed!' })).toBeVisible();
  await button(page, 'Track Order').click();
  await expect(page.getByRole('heading', { name: 'Order Details' })).toBeVisible();
  return new URL(page.url()).pathname;
}
