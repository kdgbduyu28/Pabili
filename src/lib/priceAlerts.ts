import { Product } from '../data/catalog';
import { SLOT_MS, slotStart, unitPrice } from '../data/promos';

/** How far ahead a phone notification is planned. Prices are seeded, so the future is known. */
export const ALERT_HORIZON_SLOTS = 24; // 3 days

// Prices only change when a flash slot starts (midnight is a slot start too),
// so checking each slot start is exact.
const priceAt = (p: Product, at: number) => unitPrice(p, {}, at).price;

/** When the price first fell to the target in the current run of low prices, or null if it is above it now. */
export function hitSince(p: Product, target: number, now: number): number | null {
  if (priceAt(p, now) > target) return null;
  let at = slotStart(now);
  // Walk back at most a day so a long low streak still reads as recent.
  for (let i = 0; i < 8 && priceAt(p, at - SLOT_MS) <= target; i++) at -= SLOT_MS;
  return at;
}

/**
 * The next slot start when the price drops to the target from above it, within
 * the horizon. A price that is already low doesn't alert again until it rises and falls.
 */
export function nextHitAt(p: Product, target: number, now: number): number | null {
  const first = slotStart(now, 1);
  let above = priceAt(p, now) > target;
  for (let i = 0; i < ALERT_HORIZON_SLOTS; i++) {
    const at = first + i * SLOT_MS;
    const hit = priceAt(p, at) <= target;
    if (hit && above) return at;
    above = !hit;
  }
  return null;
}

/** Suggested targets: round numbers a little under today's price, plus the 30-day low when it is lower. */
export function suggestedTargets(price: number, low30: number): number[] {
  const round = (n: number) => Math.max(1, Math.floor(n / 10) * 10 - 1);
  const xs = [round(price * 0.95), round(price * 0.9), round(price * 0.8)];
  if (low30 < price) xs.push(low30);
  return [...new Set(xs.filter((x) => x < price))].sort((a, b) => b - a);
}
