import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../data/catalog';
import { unitPrice } from '../data/promos';
import { bestPick, compareRows } from './compare';

const NORMAL = new Date(2026, 9, 7, 12).getTime();
const row = (rows: ReturnType<typeof compareRows>, label: string) => rows.find((r) => r.label === label)!;

describe('compareRows', () => {
  const [a, b, c] = PRODUCTS;

  it('gives one value per product on every row', () => {
    const rows = compareRows([a, b, c], NORMAL);
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) expect(r.values).toHaveLength(3);
  });

  it('marks the cheapest product as best on price', () => {
    const rows = compareRows([a, b, c], NORMAL);
    const prices = [a, b, c].map((p) => unitPrice(p, {}, NORMAL).price);
    const cheapest = Math.min(...prices);
    const price = row(rows, 'Price');
    if (prices.every((x) => x === cheapest)) expect(price.best).toEqual([]);
    else expect(price.best.map((i) => prices[i])).toEqual(price.best.map(() => cheapest));
  });

  it('marks the most sold product as best on sold', () => {
    const rows = compareRows([a, b], NORMAL);
    const sold = row(rows, 'Sold');
    expect(sold.best).toEqual(a.sold === b.sold ? [] : [a.sold > b.sold ? 0 : 1]);
  });

  it('highlights nothing for a single product or unrankable rows', () => {
    expect(compareRows([a], NORMAL).every((r) => r.best.length === 0)).toBe(true);
    expect(row(compareRows([a, b], NORMAL), 'Ships from').best).toEqual([]);
  });

  it('highlights nothing when every product ties', () => {
    expect(compareRows([a, a], NORMAL).every((r) => r.best.length === 0)).toBe(true);
  });
});

describe('bestPick', () => {
  it('picks the column with the most wins', () => {
    const rows = [
      { label: 'x', values: [], best: [1] },
      { label: 'y', values: [], best: [1] },
      { label: 'z', values: [], best: [0] },
    ];
    expect(bestPick(rows, 2)).toBe(1);
  });

  it('returns null on a tie or with one column', () => {
    expect(bestPick([{ label: 'x', values: [], best: [0, 1] }], 2)).toBeNull();
    expect(bestPick([{ label: 'x', values: [], best: [0] }], 1)).toBeNull();
  });
});
