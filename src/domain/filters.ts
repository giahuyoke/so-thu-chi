import type { Transaction, TxData, TxType } from "./types";

export interface TxFilter {
  types?: TxType[];
  categoryId?: string;
  sourceId?: string;
  member?: string;
  q?: string;
}

export function filterTxs<T extends Transaction>(txs: T[], f: TxFilter): T[] {
  const q = f.q?.trim().toLowerCase();
  return txs.filter(
    (t) =>
      (!f.types?.length || f.types.includes(t.type)) &&
      (!f.categoryId || t.categoryId === f.categoryId) &&
      (!f.sourceId || t.fromSourceId === f.sourceId || t.toSourceId === f.sourceId) &&
      (!f.member || t.createdBy === f.member) &&
      (!q || t.note.toLowerCase().includes(q)),
  );
}

export interface DayGroup<T> {
  date: string;
  items: T[];
  income: number;
  expense: number;
}

export function groupByDate<T extends TxData>(txs: T[]): DayGroup<T>[] {
  const map = new Map<string, DayGroup<T>>();
  for (const t of txs) {
    let g = map.get(t.date);
    if (!g) {
      g = { date: t.date, items: [], income: 0, expense: 0 };
      map.set(t.date, g);
    }
    g.items.push(t);
    if (t.type === "income") g.income += t.amount;
    if (t.type === "expense") g.expense += t.amount;
    g.expense += t.fee ?? 0;
  }
  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
}
