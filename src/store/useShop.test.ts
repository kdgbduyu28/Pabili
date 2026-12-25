import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PRODUCTS, defaultVariant } from '../data/catalog';
import { computeCheckout } from '../lib/checkout';
import { PATIENCE_COINS, useShop } from './useShop';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} },
}));

const p = PRODUCTS.find((x) => x.stock > 20)!;
const variant = defaultVariant(p);
const regular = { productId: p.id, variant, qty: 1, unitPrice: 200, unitOriginal: 300 };
const deal = { ...regular, unitPrice: 1, maxQty: 1 };

const shop = () => useShop.getState();

function order(kind: { patience?: boolean } = {}, useCoins = false) {
  shop().addToCart(regular);
  shop().startCheckout(shop().cart, true, kind);
  const sum = computeCheckout(shop().draft!.lines, { voucher: null, useCoins, coins: shop().coins, express: {}, shopVouchers: [] });
  return { sum, placed: shop().placeOrder(sum, { payment: 'Pretend Pay', messages: {} }) };
}

beforeEach(() => shop().resetAll());

describe('cart quantities', () => {
  it('never goes above the stock, however the units are added', () => {
    shop().addToCart({ ...regular, qty: p.stock });
    shop().addToCart({ ...regular, qty: 5 });
    expect(shop().cart[0].qty).toBe(p.stock);
    shop().setQty(shop().cart[0].key, p.stock + 1);
    expect(shop().cart[0].qty).toBe(p.stock);
    shop().setQty(shop().cart[0].key, 0);
    expect(shop().cart[0].qty).toBe(1);
  });

  it('keeps a ₱1 deal apart from regular units of the same product', () => {
    shop().addToCart({ ...regular, qty: 3 });
    shop().addToCart(deal);
    expect(shop().cart.map((c) => [c.qty, c.unitPrice])).toEqual([[1, 1], [3, 200]]);
  });

  it('sells only as many ₱1 units as were paid for in coins', () => {
    shop().addToCart(deal);
    const { key } = shop().cart[0];
    shop().setQty(key, 50);
    expect(shop().cart[0].qty).toBe(1);
    shop().addToCart(deal); // the next day's deal
    expect(shop().cart[0].qty).toBe(2);
    shop().setQty(key, 50);
    expect(shop().cart[0].qty).toBe(2);
  });
});

describe('coins', () => {
  it('pays the patience bonus once, when the order is placed', () => {
    const start = shop().coins;
    shop().startCheckout([], true, { patience: true });
    shop().startCheckout([], true, { patience: true });
    expect(shop().coins).toBe(start);
    const { sum, placed } = order({ patience: true });
    expect(placed.coinsEarned).toBe(sum.coinsEarned + PATIENCE_COINS);
    expect(shop().coins).toBe(start + placed.coinsEarned);
    expect(shop().stats.patience).toBe(1);
  });

  it('puts the balance back when an order is cancelled', () => {
    const start = shop().coins;
    const { placed } = order({}, true);
    expect(placed.coinsUsed).toBeGreaterThan(0);
    shop().cancelOrder(placed.id);
    shop().cancelOrder(placed.id);
    expect(shop().coins).toBe(start);
  });

  it('does the same for a return, so buying and returning cannot farm coins', () => {
    const start = shop().coins;
    const { placed } = order({}, true);
    shop().receiveOrder(placed.id);
    shop().returnOrder(placed.id, 'Change of mind');
    shop().returnOrder(placed.id, 'Wrong size or color');
    expect(shop().coins).toBe(start);
    expect(shop().orders[0].returnReason).toBe('Change of mind');
  });
});
