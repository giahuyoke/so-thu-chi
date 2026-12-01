import { addDays, formatDateVN, formatMonthVN, monthKey, monthRange, shiftMonth, weekRange, type DateRange } from "./dates";
import { computeEffects } from "./effects";
import { FEE_CATEGORY_ID, type Source, type TxData } from "./types";

export type Period = "week" | "month" | "year";

export function periodRange(period: Period, anchor: string): DateRange {
  if (period === "week") return weekRange(anchor);
  if (period === "month") return monthRange(monthKey(anchor));
  const y = anchor.slice(0, 4);
  return { start: `${y}-01-01`, end: `${y}-12-31` };
}

export function shiftPeriod(period: Period, anchor: string, n: number): string {
  if (period === "week") return addDays(anchor, 7 * n);
  if (period === "month") return `${shiftMonth(monthKey(anchor), n)}-01`;
  return `${Number(anchor.slice(0, 4)) + n}-01-01`;
}

export function periodLabel(period: Period, anchor: string): string {
  if (period === "week") {
    const r = weekRange(anchor);
    return `${formatDateVN(r.start).slice(0, 5)} – ${formatDateVN(r.end)}`;
  }
  if (period === "month") return formatMonthVN(monthKey(anchor));
  return `Năm ${anchor.slice(0, 4)}`;
}

export interface SeriesPoint {
  key: string;
  label: string;
  income: number;
  expense: number;
}

export interface Summary {
  income: number;
  expense: number;
  byCategory: Record<string, number>;
  series: SeriesPoint[];
}

const WEEK_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function buckets(period: Period, range: DateRange): SeriesPoint[] {
  const out: SeriesPoint[] = [];
  if (period === "year") {
    const y = range.start.slice(0, 4);
    for (let m = 1; m <= 12; m++) {
      out.push({ key: `${y}-${String(m).padStart(2, "0")}`, label: `T${m}`, income: 0, expense: 0 });
    }
    return out;
  }
  for (let date = range.start, i = 0; date <= range.end; date = addDays(date, 1), i++) {
    out.push({
      key: date,
      label: period === "week" ? WEEK_LABELS[i] : String(Number(date.slice(8, 10))),
      income: 0,
      expense: 0,
    });
  }
  return out;
}

const inRange = (date: string, r: DateRange) => date >= r.start && date <= r.end;

export function summarize(txs: TxData[], period: Period, range: DateRange): Summary {
  const series = buckets(period, range);
  const index = new Map(series.map((p, i) => [p.key, i]));
  const byCategory: Record<string, number> = {};
  let income = 0;
  let expense = 0;
  const addCat = (id: string, n: number) => (byCategory[id] = (byCategory[id] ?? 0) + n);

  for (const t of txs) {
    if (!inRange(t.date, range)) continue;
    const point = series[index.get(period === "year" ? monthKey(t.date) : t.date) ?? -1];
    const fee = t.fee ?? 0;
    if (t.type === "income") {
      income += t.amount;
      if (point) point.income += t.amount;
    }
    let out = fee;
    if (t.type === "expense") {
      out += t.amount;
      if (t.categoryId) addCat(t.categoryId, t.amount);
    }
    if (fee > 0) addCat(FEE_CATEGORY_ID, fee);
    expense += out;
    if (point) point.expense += out;
  }
  return { income, expense, byCategory, series };
}

export interface SourceFlow {
  id: string;
  name: string;
  color: string;
  inflow: number;
  outflow: number;
  endBalance: number;
}

export function sourceFlows(
  txs: TxData[],
  sources: Pick<Source, "id" | "name" | "color" | "balance">[],
  range: DateRange,
): SourceFlow[] {
  const acc = new Map(sources.map((s) => [s.id, { inflow: 0, outflow: 0, after: 0 }]));
  for (const t of txs) {
    if (t.date < range.start) continue;
    let effects;
    try {
      effects = computeEffects(t);
    } catch {
      continue;
    }
    for (const [doc, fields] of Object.entries(effects)) {
      const [col, id] = doc.split("/");
      const a = acc.get(id);
      if (col !== "sources" || !a) continue;
      const delta = fields.balance ?? 0;
      if (t.date > range.end) a.after += delta;
      else if (delta > 0) a.inflow += delta;
      else a.outflow -= delta;
    }
  }
  return sources.map((s) => {
    const a = acc.get(s.id)!;
    return { id: s.id, name: s.name, color: s.color, inflow: a.inflow, outflow: a.outflow, endBalance: s.balance - a.after };
  });
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}
