import { computeEffects } from "./effects";
import { addAtPath } from "./paths";
import type { MonthStats, TxData } from "./types";

export interface RecomputeResult {
  balances: Record<string, number>;
  stats: Record<string, MonthStats>;
  debtsPaid: Record<string, number>;
}

export function emptyMonthStats(): MonthStats {
  return { income: 0, expense: 0, byCategory: {}, byDay: {} };
}

export function recompute(
  sources: { id: string; openingBalance: number }[],
  debts: { id: string }[],
  txs: (TxData & { deletedAt?: Date | null })[],
): RecomputeResult {
  const balances: Record<string, number> = Object.fromEntries(sources.map((s) => [s.id, s.openingBalance]));
  const debtsPaid: Record<string, number> = Object.fromEntries(debts.map((d) => [d.id, 0]));
  const stats: Record<string, MonthStats> = {};

  for (const tx of txs) {
    if (tx.deletedAt) continue;
    for (const [doc, fields] of Object.entries(computeEffects(tx))) {
      const [collection, id] = doc.split("/");
      if (collection === "sources") {
        balances[id] = (balances[id] ?? 0) + fields.balance;
      } else if (collection === "debts") {
        debtsPaid[id] = (debtsPaid[id] ?? 0) + fields.paid;
      } else if (collection === "stats") {
        stats[id] ??= emptyMonthStats();
        for (const [path, n] of Object.entries(fields)) {
          addAtPath(stats[id] as unknown as Record<string, unknown>, path, n);
        }
      }
    }
  }
  return { balances, stats, debtsPaid };
}
