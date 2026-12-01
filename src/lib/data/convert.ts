import type { Timestamp } from "firebase/firestore";
import type { Debt, Transaction, TxData } from "@/domain/types";
import type { DocResult } from "./localStore";

function toDate(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (v && typeof (v as Timestamp).toDate === "function") return (v as Timestamp).toDate();
  return null;
}

export function toTransaction({ id, data: x }: DocResult): Transaction {
  return {
    ...(x as unknown as TxData),
    id,
    createdBy: x.createdBy as string,
    createdAt: toDate(x.createdAt) ?? new Date(0),
    updatedBy: x.updatedBy as string,
    updatedAt: toDate(x.updatedAt) ?? new Date(0),
    deletedAt: toDate(x.deletedAt),
    deletedBy: (x.deletedBy as string | null | undefined) ?? null,
  };
}

export function toDebt({ id, data: x }: DocResult): Debt {
  return {
    id,
    direction: x.direction as Debt["direction"],
    person: x.person as string,
    principal: x.principal as number,
    paid: (x.paid as number | undefined) ?? 0,
    date: x.date as string,
    dueDate: (x.dueDate as string | null | undefined) ?? null,
    note: (x.note as string | undefined) ?? "",
    deleted: !!x.deleted,
    createdBy: x.createdBy as string,
    createdAt: toDate(x.createdAt) ?? new Date(0),
  };
}
