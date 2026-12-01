import { computeEffects } from "./effects";
import { addAtPath } from "./paths";
import { formatVnd } from "./money";
import type { MonthStats, TxData } from "./types";
import type { Write } from "./writes";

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

/** Bỏ mọi giá trị 0 và object rỗng để so sánh hai bản thống kê. */
function normalize(v: unknown): unknown {
  if (typeof v === "number") return v === 0 ? undefined : v;
  if (!v || typeof v !== "object") return v;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v as object).sort()) {
    const n = normalize((v as Record<string, unknown>)[k]);
    if (n !== undefined) out[k] = n;
  }
  return Object.keys(out).length ? out : undefined;
}

const sameStats = (a: unknown, b: unknown) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));

export interface RecomputeInput {
  sources: { id: string; name: string; openingBalance: number; balance: number }[];
  debts: { id: string; person: string; paid: number }[];
  stats: Record<string, unknown>;
  txs: (TxData & { deletedAt?: Date | null })[];
}

export function planRecompute(input: RecomputeInput): { writes: Write[]; changes: string[] } {
  const r = recompute(input.sources, input.debts, input.txs);
  const writes: Write[] = [];
  const changes: string[] = [];

  for (const s of input.sources) {
    const want = r.balances[s.id] ?? s.openingBalance;
    if (want !== s.balance) {
      writes.push({ kind: "merge", path: `sources/${s.id}`, data: { balance: want } });
      changes.push(`Số dư ${s.name}: ${formatVnd(s.balance)} → ${formatVnd(want)}`);
    }
  }
  for (const d of input.debts) {
    const want = r.debtsPaid[d.id] ?? 0;
    if (want !== d.paid) {
      writes.push({ kind: "merge", path: `debts/${d.id}`, data: { paid: want } });
      changes.push(`Đã trả của ${d.person}: ${formatVnd(d.paid)} → ${formatVnd(want)}`);
    }
  }
  const months = [...new Set([...Object.keys(r.stats), ...Object.keys(input.stats)])].sort().reverse();
  for (const m of months) {
    const want = r.stats[m];
    const have = input.stats[m];
    if (!want) {
      writes.push({ kind: "delete", path: `stats/${m}` });
      changes.push(`Xóa thống kê tháng ${m}`);
    } else if (!sameStats(want, have)) {
      writes.push({ kind: "set", path: `stats/${m}`, data: want as unknown as Record<string, unknown> });
      changes.push(`Thống kê tháng ${m}`);
    }
  }
  return { writes, changes };
}
