import { dayKey, monthKey } from "./dates";
import { FEE_CATEGORY_ID, type TxData } from "./types";

/** đường dẫn document → (field path → giá trị cộng thêm) */
export type Effects = Record<string, Record<string, number>>;

function add(e: Effects, doc: string, field: string, n: number): void {
  if (n === 0) return;
  e[doc] ??= {};
  e[doc][field] = (e[doc][field] ?? 0) + n;
}

function addStat(e: Effects, date: string, kind: "income" | "expense", categoryId: string, n: number): void {
  const doc = `stats/${monthKey(date)}`;
  add(e, doc, kind, n);
  add(e, doc, `byCategory.${categoryId}`, n);
  add(e, doc, `byDay.${dayKey(date)}.${kind}`, n);
}

function need(value: string | undefined, name: string): string {
  if (!value) throw new Error(`Giao dịch thiếu ${name}`);
  return value;
}

export function computeEffects(tx: TxData): Effects {
  const e: Effects = {};
  const { amount } = tx;
  const fee = tx.fee ?? 0;
  const source = (id: string | undefined, name: string, n: number) =>
    add(e, `sources/${need(id, name)}`, "balance", n);
  const debt = (n: number) => add(e, `debts/${need(tx.debtId, "debtId")}`, "paid", n);

  switch (tx.type) {
    case "expense":
      source(tx.fromSourceId, "fromSourceId", -amount);
      addStat(e, tx.date, "expense", need(tx.categoryId, "categoryId"), amount);
      break;
    case "income":
      source(tx.toSourceId, "toSourceId", amount);
      addStat(e, tx.date, "income", need(tx.categoryId, "categoryId"), amount);
      break;
    case "transfer":
      source(tx.fromSourceId, "fromSourceId", -(amount + fee));
      source(tx.toSourceId, "toSourceId", amount);
      break;
    case "lend":
      source(tx.fromSourceId, "fromSourceId", -amount);
      break;
    case "borrow":
      source(tx.toSourceId, "toSourceId", amount);
      break;
    case "collect":
      source(tx.toSourceId, "toSourceId", amount - fee);
      debt(amount);
      break;
    case "repay":
      source(tx.fromSourceId, "fromSourceId", -(amount + fee));
      debt(amount);
      break;
    case "adjust":
      source(tx.toSourceId, "toSourceId", amount);
      break;
  }

  if (fee > 0) addStat(e, tx.date, "expense", FEE_CATEGORY_ID, fee);
  return e;
}

export function negateEffects(e: Effects): Effects {
  const out: Effects = {};
  for (const [doc, fields] of Object.entries(e)) {
    for (const [field, n] of Object.entries(fields)) add(out, doc, field, -n);
  }
  return out;
}

export function mergeEffects(...list: Effects[]): Effects {
  const sum: Effects = {};
  for (const e of list) {
    for (const [doc, fields] of Object.entries(e)) {
      for (const [field, n] of Object.entries(fields)) {
        sum[doc] ??= {};
        sum[doc][field] = (sum[doc][field] ?? 0) + n;
      }
    }
  }
  const out: Effects = {};
  for (const [doc, fields] of Object.entries(sum)) {
    for (const [field, n] of Object.entries(fields)) add(out, doc, field, n);
  }
  return out;
}
