import { formatVnd, formatVndInput, parseVndInput } from "./money";
import { checkDebtPayment, txDataSchema, type ValidTxData } from "./schemas";
import type { Debt, TxData, TxType } from "./types";

export type EntryTab = "expense" | "income" | "debt" | "transfer";

export interface TxFormState {
  type: TxType;
  amount: string;
  fee: string;
  fromSourceId: string;
  toSourceId: string;
  categoryId: string;
  debtId: string;
  date: string;
  note: string;
  person: string;
  dueDate: string;
}

const has = (types: TxType[]) => (t: TxType) => types.includes(t);
export const needsFrom = has(["expense", "transfer", "lend", "repay"]);
export const needsTo = has(["income", "transfer", "borrow", "collect"]);
export const needsCategory = has(["expense", "income"]);
export const needsDebt = has(["collect", "repay"]);
export const hasFee = has(["transfer", "collect", "repay"]);
export const opensDebt = has(["lend", "borrow"]);

export function emptyForm(type: TxType, date: string): TxFormState {
  return {
    type, amount: "", fee: "", fromSourceId: "", toSourceId: "", categoryId: "", debtId: "",
    date, note: "", person: "", dueDate: "",
  };
}

export function tabOf(type: TxType): EntryTab {
  if (type === "expense" || type === "income" || type === "transfer") return type;
  return "debt";
}

export function formToInput(s: TxFormState): Record<string, unknown> {
  const input: Record<string, unknown> = {
    type: s.type,
    amount: parseVndInput(s.amount),
    fee: hasFee(s.type) ? parseVndInput(s.fee) : 0,
    date: s.date,
    note: s.note.trim(),
  };
  if (needsFrom(s.type)) input.fromSourceId = s.fromSourceId;
  if (needsTo(s.type)) input.toSourceId = s.toSourceId;
  if (needsCategory(s.type)) input.categoryId = s.categoryId;
  if (needsDebt(s.type)) input.debtId = s.debtId;
  return input;
}

export function txToForm(tx: TxData, debt?: Pick<Debt, "person" | "dueDate">): TxFormState {
  return {
    type: tx.type,
    amount: tx.amount ? formatVndInput(String(tx.amount)) : "",
    fee: tx.fee ? formatVndInput(String(tx.fee)) : "",
    fromSourceId: tx.fromSourceId ?? "",
    toSourceId: tx.toSourceId ?? "",
    categoryId: tx.categoryId ?? "",
    debtId: tx.debtId ?? "",
    date: tx.date,
    note: tx.note,
    person: debt?.person ?? "",
    dueDate: debt?.dueDate ?? "",
  };
}

export type FormResult = { ok: true; data: ValidTxData } | { ok: false; errors: Record<string, string> };

export interface FormContext {
  debts: Record<string, Pick<Debt, "principal" | "paid">>;
  /** Giao dịch cũ khi đang sửa. */
  previous?: Pick<TxData, "type" | "debtId" | "amount">;
}

export function validateForm(s: TxFormState, ctx: FormContext): FormResult {
  const errors: Record<string, string> = {};
  const parsed = txDataSchema.safeParse(formToInput(s));
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      errors[key] ??= issue.message;
    }
  }

  if (opensDebt(s.type) && !s.person.trim()) errors.person = "Nhập tên người";

  const amount = parseVndInput(s.amount);
  const debt = s.debtId ? ctx.debts[s.debtId] : undefined;
  if (debt && !errors.amount && needsDebt(s.type)) {
    const prev = ctx.previous && ctx.previous.debtId === s.debtId && needsDebt(ctx.previous.type) ? ctx.previous.amount : 0;
    const msg = checkDebtPayment(amount, debt, prev);
    if (msg) errors.amount = msg;
  }
  if (debt && !errors.amount && opensDebt(s.type) && amount < debt.paid) {
    errors.amount = `Số tiền gốc không được nhỏ hơn số đã trả (${formatVnd(debt.paid)})`;
  }

  if (!parsed.success || Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: parsed.data };
}
