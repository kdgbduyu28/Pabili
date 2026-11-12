import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../data/catalog';
import { SLOT_MS, slotStart, unitPrice } from '../data/promos';
import type { Order } from '../store/useShop';
import { checkBudget, monthSpent } from './budget';
import { hitSince, nextHitAt } from './priceAlerts';

const NOW = new Date(2026, 9, 20, 12).getTime();
const order = (total: number, createdAt: number, extra: Partial<Order> = {}) => ({ id: `o${createdAt}`, total, createdAt, ...extra }) as Order;

describe('monthSpent', () => {
  it('counts this month only, skipping cancelled and returned orders', () => {
    const orders = [
      order(100, new Date(2026, 9, 2).getTime()),
      order(50, new Date(2026, 9, 3).getTime(), { cancelledAt: 1 }),
      order(70, new Date(2026, 9, 4).getTime(), { returnedAt: 1 }),
      order(999, new Date(2026, 8, 30).getTime()),
    ];
    expect(monthSpent(orders, NOW)).toBe(100);
  });
});

describe('checkBudget', () => {
  it('is ok under 80%, near from 80%, over past the budget', () => {
    expect(checkBudget(0, 1000, 500).level).toBe('ok');
    expect(checkBudget(500, 1000, 300)).toMatchObject({ level: 'near', left: 200 });
    expect(checkBudget(900, 1000, 200)).toMatchObject({ level: 'over', left: -100 });
  });
});

describe('price alerts', () => {
  const p = PRODUCTS[0];
  const price = (at: number) => unitPrice(p, {}, at).price;

  it('hitSince is null while the price is above the target', () => {
    expect(hitSince(p, price(NOW) - 1, NOW)).toBeNull();
    expect(hitSince(p, price(NOW), NOW)).not.toBeNull();
  });

  it('nextHitAt fires only on a drop from above the target', () => {
    // A target equal to today's price can only fire after the price first rises above it.
    const target = price(NOW);
    const at = nextHitAt(p, target, NOW);
    if (at === null) return;
    expect(price(at)).toBeLessThanOrEqual(target);
    expect(price(at - SLOT_MS)).toBeGreaterThan(target);
    expect(at).toBeGreaterThan(slotStart(NOW));
  });
});
