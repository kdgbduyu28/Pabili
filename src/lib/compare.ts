import { Product, getShop } from '../data/catalog';
import { bundleFor, unitPrice } from '../data/promos';
import { t } from '../i18n';
import { baseShipping, deliveryDays } from './checkout';
import { compact, peso } from './format';

export const COMPARE_MAX = 3;

/** One line of the comparison table. Labels are untranslated (the screen runs them through t()); values are ready to show. */
export type CompareRow = {
  label: string;
  values: string[];
  /** Columns that win this row. Empty when the row has no winner (all tied, or not rankable). */
  best: number[];
};

type Spec = {
  label: string;
  show: (p: Product, now: number) => string;
  /** Higher is better. Rows without a score are shown but never highlighted. */
  score?: (p: Product, now: number) => number;
};

const SPECS: Spec[] = [
  { label: 'Price', show: (p, now) => peso(unitPrice(p, {}, now).price), score: (p, now) => -unitPrice(p, {}, now).price },
  {
    label: 'Discount',
    show: (p, now) => `${discount(p, now)}%`,
    score: (p, now) => discount(p, now),
  },
  { label: 'Rating', show: (p) => `${p.rating.toFixed(1)} ★`, score: (p) => p.rating },
  { label: 'Ratings', show: (p) => compact(p.ratingCount), score: (p) => p.ratingCount },
  { label: 'Sold', show: (p) => compact(p.sold), score: (p) => p.sold },
  {
    label: 'Shipping',
    show: (p) => (p.freeShipping ? t('Free') : peso(baseShipping(getShop(p.shopId)))),
    score: (p) => -(p.freeShipping ? 0 : baseShipping(getShop(p.shopId))),
  },
  {
    label: 'Delivery',
    show: (p) => {
      const [a, b] = deliveryDays(getShop(p.shopId), false);
      return t('{a}–{b} days', { a, b });
    },
    score: (p) => -deliveryDays(getShop(p.shopId), false)[1],
  },
  { label: 'Ships from', show: (p) => getShop(p.shopId).location },
  { label: 'Shop rating', show: (p) => `${getShop(p.shopId).rating} ★`, score: (p) => getShop(p.shopId).rating },
  { label: 'Cash on Delivery', show: (p) => (p.cod ? t('Yes') : t('No')), score: (p) => (p.cod ? 1 : 0) },
  { label: 'Bundle Deal', show: (p) => (bundleFor(p) ? t('Yes') : t('No')), score: (p) => (bundleFor(p) ? 1 : 0) },
  { label: 'Stock', show: (p) => compact(p.stock) },
];

function discount(p: Product, now: number): number {
  const { price, original } = unitPrice(p, {}, now);
  return Math.max(0, Math.round((1 - price / original) * 100));
}

export function compareRows(products: Product[], now = Date.now()): CompareRow[] {
  return SPECS.map((s) => {
    const values = products.map((p) => s.show(p, now));
    if (!s.score || products.length < 2) return { label: s.label, values, best: [] };
    const scores = products.map((p) => s.score!(p, now));
    const top = Math.max(...scores);
    const best = scores.every((x) => x === top) ? [] : scores.flatMap((x, i) => (x === top ? [i] : []));
    return { label: s.label, values, best };
  });
}

/** Column that wins the most rows, or null on a tie for first. */
export function bestPick(rows: CompareRow[], columns: number): number | null {
  if (columns < 2) return null;
  const wins = Array.from({ length: columns }, (_, i) => rows.filter((r) => r.best.includes(i)).length);
  const top = Math.max(...wins);
  const leaders = wins.flatMap((w, i) => (w === top ? [i] : []));
  return top > 0 && leaders.length === 1 ? leaders[0] : null;
}
