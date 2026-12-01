import type { DocumentData, QueryDocumentSnapshot, Timestamp } from "firebase/firestore";
import type { Debt, Transaction, TxData } from "@/domain/types";

function toDate(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (v && typeof (v as Timestamp).toDate === "function") return (v as Timestamp).toDate();
  return null;
}

export function toTransaction(d: QueryDocumentSnapshot<DocumentData>): Transaction {
  const x = d.data();
  return {
    ...(x as TxData),
    id: d.id,
    createdBy: x.createdBy,
    createdAt: toDate(x.createdAt) ?? new Date(0),
    updatedBy: x.updatedBy,
    updatedAt: toDate(x.updatedAt) ?? new Date(0),
    deletedAt: toDate(x.deletedAt),
    deletedBy: x.deletedBy ?? null,
  };
}

export function toDebt(d: QueryDocumentSnapshot<DocumentData>): Debt {
  const x = d.data();
  return {
    id: d.id,
    direction: x.direction,
    person: x.person,
    principal: x.principal,
    paid: x.paid ?? 0,
    date: x.date,
    dueDate: x.dueDate ?? null,
    note: x.note ?? "",
    deleted: !!x.deleted,
    createdBy: x.createdBy,
    createdAt: toDate(x.createdAt) ?? new Date(0),
  };
}
