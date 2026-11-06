import type { Order } from '../store/useShop';

/** Share of the budget at which checkout starts warning. */
export const BUDGET_WARN_AT = 0.8;

function monthStart(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

/** Pretend money spent this calendar month. Cancelled and returned orders don't count. */
export function monthSpent(orders: Order[], now = Date.now()): number {
  const from = monthStart(now);
  return orders.filter((o) => o.createdAt >= from && !o.cancelledAt && !o.returnedAt).reduce((n, o) => n + o.total, 0);
}

export type BudgetCheck = { after: number; left: number; pct: number; level: 'ok' | 'near' | 'over' };

/** Where the month stands once an order of `adding` goes through. */
export function checkBudget(spent: number, budget: number, adding = 0): BudgetCheck {
  const after = spent + adding;
  const pct = budget > 0 ? after / budget : 1;
  return { after, left: budget - after, pct, level: after > budget ? 'over' : pct >= BUDGET_WARN_AT ? 'near' : 'ok' };
}
