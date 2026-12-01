import { debtRemaining, type Debt, type Transaction } from "./types";

export function openDebts(debts: Debt[], direction: Debt["direction"], keepId?: string): Debt[] {
  return debts
    .filter((d) => !d.deleted && d.direction === direction && (debtRemaining(d) > 0 || d.id === keepId))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function deleteBlockReason(
  tx: Pick<Transaction, "type">,
  payments: Pick<Transaction, "deletedAt">[],
): string | null {
  if (tx.type !== "lend" && tx.type !== "borrow") return null;
  return payments.some((p) => !p.deletedAt)
    ? "Khoản nợ này đã có lần trả. Hãy xóa các lần trả trước."
    : null;
}

export function restoreBlockReason(
  tx: Pick<Transaction, "type">,
  debt: Pick<Debt, "deleted"> | undefined,
): string | null {
  if (tx.type !== "collect" && tx.type !== "repay") return null;
  return !debt || debt.deleted ? "Khoản nợ gốc đang ở thùng rác. Hãy khôi phục khoản nợ trước." : null;
}

export function isOverdue(debt: Pick<Debt, "dueDate" | "principal" | "paid" | "deleted">, today: string): boolean {
  return !debt.deleted && debtRemaining(debt) > 0 && !!debt.dueDate && debt.dueDate < today;
}
