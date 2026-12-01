import { debtRemaining, type Debt, type Source } from "./types";

export interface DebtTotals {
  lent: number;
  borrowed: number;
}

export function debtTotals(debts: Debt[]): DebtTotals {
  let lent = 0;
  let borrowed = 0;
  for (const d of debts) {
    if (d.deleted) continue;
    const remaining = Math.max(0, debtRemaining(d));
    if (d.direction === "lend") lent += remaining;
    else borrowed += remaining;
  }
  return { lent, borrowed };
}

export function cashOnHand(sources: Pick<Source, "balance">[]): number {
  return sources.reduce((sum, s) => sum + s.balance, 0);
}

export function totalAssets(sources: Pick<Source, "balance">[], debts: Debt[]): number {
  const { lent, borrowed } = debtTotals(debts);
  return cashOnHand(sources) + lent - borrowed;
}
