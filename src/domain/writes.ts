import { computeEffects, mergeEffects, negateEffects, type Effects } from "./effects";
import type { Transaction, TxData, TxType } from "./types";

export type Write =
  | { kind: "set"; path: string; data: Record<string, unknown> }
  | { kind: "merge"; path: string; data: Record<string, unknown> }
  | { kind: "increment"; path: string; fields: Record<string, number> }
  | { kind: "delete"; path: string };

export interface Meta {
  email: string;
  now: Date;
}

export interface NewDebtInfo {
  id: string;
  person: string;
  dueDate: string | null;
}

const opensDebt = (t: TxType) => t === "lend" || t === "borrow";

function clean<T extends object>(obj: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function txFields(data: TxData): Record<string, unknown> {
  const { type, amount, fee, fromSourceId, toSourceId, categoryId, debtId, date, note } = data;
  return clean({ type, amount, fee, fromSourceId, toSourceId, categoryId, debtId, date, note });
}

function increments(e: Effects): Write[] {
  return Object.entries(e).map(([path, fields]) => ({ kind: "increment" as const, path, fields }));
}

export function planCreate(id: string, data: TxData, meta: Meta, debt?: NewDebtInfo): Write[] {
  const tx: TxData = { ...data };
  const writes: Write[] = [];
  if (opensDebt(data.type)) {
    if (!debt) throw new Error("Thiếu thông tin khoản nợ");
    tx.debtId = debt.id;
    writes.push({
      kind: "set",
      path: `debts/${debt.id}`,
      data: {
        direction: data.type, person: debt.person, principal: data.amount, paid: 0, date: data.date,
        dueDate: debt.dueDate, note: data.note, deleted: false, createdBy: meta.email, createdAt: meta.now,
      },
    });
  }
  writes.unshift({
    kind: "set",
    path: `transactions/${id}`,
    data: {
      ...txFields(tx),
      createdBy: meta.email, createdAt: meta.now, updatedBy: meta.email, updatedAt: meta.now,
      deletedAt: null, deletedBy: null,
    },
  });
  writes.push(...increments(computeEffects(tx)));
  return writes;
}

export function planUpdate(old: Transaction, next: TxData, meta: Meta): Write[] {
  if (old.deletedAt) throw new Error("Không thể sửa giao dịch trong thùng rác");
  if (old.type !== next.type) throw new Error("Không thể đổi loại giao dịch");
  const tx: TxData = opensDebt(old.type) ? { ...next, debtId: old.debtId } : next;
  const writes: Write[] = [
    { kind: "merge", path: `transactions/${old.id}`, data: { ...txFields(tx), updatedBy: meta.email, updatedAt: meta.now } },
  ];
  if (opensDebt(old.type)) {
    writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { principal: tx.amount, date: tx.date, note: tx.note } });
  }
  writes.push(...increments(mergeEffects(negateEffects(computeEffects(old)), computeEffects(tx))));
  return writes;
}

export function planDelete(old: Transaction, meta: Meta): Write[] {
  if (old.deletedAt) throw new Error("Giao dịch đã ở trong thùng rác");
  const writes: Write[] = [
    {
      kind: "merge",
      path: `transactions/${old.id}`,
      // updatedBy bắt buộc: Security Rules yêu cầu updatedBy == người ghi ở mọi lần update
      data: { deletedAt: meta.now, deletedBy: meta.email, updatedBy: meta.email, updatedAt: meta.now },
    },
  ];
  if (opensDebt(old.type)) writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { deleted: true } });
  writes.push(...increments(negateEffects(computeEffects(old))));
  return writes;
}

export function planRestore(old: Transaction, meta: Meta): Write[] {
  if (!old.deletedAt) throw new Error("Giao dịch không ở trong thùng rác");
  const writes: Write[] = [
    {
      kind: "merge",
      path: `transactions/${old.id}`,
      data: { deletedAt: null, deletedBy: null, updatedBy: meta.email, updatedAt: meta.now },
    },
  ];
  if (opensDebt(old.type)) writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { deleted: false } });
  writes.push(...increments(computeEffects(old)));
  return writes;
}

export function planPurge(old: Transaction): Write[] {
  if (!old.deletedAt) throw new Error("Chỉ xóa vĩnh viễn giao dịch trong thùng rác");
  const writes: Write[] = [{ kind: "delete", path: `transactions/${old.id}` }];
  if (opensDebt(old.type)) writes.push({ kind: "delete", path: `debts/${old.debtId}` });
  return writes;
}
