"use client";

import { collection, doc, getDocs, query, where } from "firebase/firestore";
import { toast } from "sonner";
import { buildAdjust } from "@/domain/adjust";
import { planAddCategory, planMoveCategory, planUpdateCategory, type CategoryPatch, type NewCategoryInput } from "@/domain/categories";
import { planRecompute } from "@/domain/recompute";
import { deleteBlockReason, restoreBlockReason } from "@/domain/debts";
import { planAddSource, planUpdateSource, type NewSourceInput, type SourcePatch } from "@/domain/sources";
import { isExpired } from "@/domain/trash";
import type { Category, Debt, Member, Source, Transaction, TxData } from "@/domain/types";
import { planCreate, planDelete, planPurge, planRestore, planUpdate, type Meta, type Write } from "@/domain/writes";
import { applyWrites } from "@/lib/firebase/apply";
import { firebaseAuth, firestore } from "@/lib/firebase/client";
import { toDebt, toTransaction } from "./convert";

export type CommitStatus = "synced" | "queued";

export interface DebtInfo {
  person: string;
  dueDate: string | null;
}

function meta(): Meta {
  const email = firebaseAuth().currentUser?.email;
  if (!email) throw new Error("Chưa đăng nhập");
  return { email, now: new Date() };
}

const newId = (col: string) => doc(collection(firestore(), col)).id;
const opensDebt = (t: TxData["type"]) => t === "lend" || t === "borrow";

export async function commit(writes: Write[]): Promise<CommitStatus> {
  const pending = applyWrites(firestore(), writes);
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    pending.catch((e: Error) => toast.error(`Đồng bộ thất bại: ${e.message}`));
    return "queued";
  }
  await pending;
  return "synced";
}

export function createTx(data: TxData, debt?: DebtInfo): Promise<CommitStatus> {
  const debtInfo = opensDebt(data.type)
    ? { id: newId("debts"), person: debt?.person ?? "", dueDate: debt?.dueDate ?? null }
    : undefined;
  return commit(planCreate(newId("transactions"), data, meta(), debtInfo));
}

export function updateTx(old: Transaction, next: TxData, debt?: DebtInfo): Promise<CommitStatus> {
  const writes = planUpdate(old, next, meta());
  if (debt && old.debtId && opensDebt(old.type)) {
    writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { person: debt.person, dueDate: debt.dueDate } });
  }
  return commit(writes);
}

async function paymentsOf(debtId: string): Promise<Transaction[]> {
  const snap = await getDocs(query(collection(firestore(), "transactions"), where("debtId", "==", debtId)));
  return snap.docs.map(toTransaction).filter((t) => t.type === "collect" || t.type === "repay");
}

export async function deleteTx(tx: Transaction): Promise<CommitStatus> {
  if (opensDebt(tx.type) && tx.debtId) {
    const reason = deleteBlockReason(tx, await paymentsOf(tx.debtId));
    if (reason) throw new Error(reason);
  }
  return commit(planDelete(tx, meta()));
}

export function restoreTx(tx: Transaction, debts: Record<string, Debt>): Promise<CommitStatus> {
  const reason = restoreBlockReason(tx, tx.debtId ? debts[tx.debtId] : undefined);
  if (reason) return Promise.reject(new Error(reason));
  return commit(planRestore(tx, meta()));
}

export function purgeTx(tx: Transaction): Promise<CommitStatus> {
  return commit(planPurge(tx));
}

/** Xóa vĩnh viễn giao dịch đã ở thùng rác quá 30 ngày. Trả về số giao dịch đã xóa. */
export async function purgeExpired(now: Date = new Date()): Promise<number> {
  const snap = await getDocs(query(collection(firestore(), "transactions"), where("deletedAt", "!=", null)));
  const expired = snap.docs.map(toTransaction).filter((t) => t.deletedAt && isExpired(t.deletedAt, now));
  if (expired.length) await commit(expired.flatMap(planPurge));
  return expired.length;
}

export function addSource(input: NewSourceInput, order: number): Promise<CommitStatus> {
  return commit(planAddSource(newId("sources"), input, order));
}

export function updateSource(id: string, patch: SourcePatch): Promise<CommitStatus> {
  return commit(planUpdateSource(id, patch));
}

/** Trả về null nếu số dư thực tế bằng số dư hiện tại (không cần điều chỉnh). */
export function adjustSource(
  source: Pick<Source, "id" | "balance">,
  actualBalance: number,
  date: string,
  note: string,
): Promise<CommitStatus> | null {
  const tx = buildAdjust(source, actualBalance, date, note);
  return tx ? createTx(tx) : null;
}

export function savedMessage(status: CommitStatus, done = "Đã lưu"): string {
  return status === "queued" ? "Đã lưu, sẽ đồng bộ khi có mạng" : done;
}

export function addCategory(input: NewCategoryInput, order: number): Promise<CommitStatus> {
  return commit(planAddCategory(newId("categories"), input, order));
}

export function updateCategory(id: string, patch: CategoryPatch): Promise<CommitStatus> {
  return commit(planUpdateCategory(id, patch));
}

export function moveCategory(list: Category[], id: string, dir: -1 | 1): Promise<CommitStatus> | null {
  const writes = planMoveCategory(list, id, dir);
  return writes.length ? commit(writes) : null;
}

export function updateMembers(members: Member[]): Promise<CommitStatus> {
  return commit([{ kind: "merge", path: "config/app", data: { members } }]);
}

/** Đọc toàn bộ dữ liệu, tính lại số dư/thống kê/nợ và ghi phần khác biệt. Trả về danh sách thay đổi. */
export async function runRecompute(): Promise<string[]> {
  const db = firestore();
  const [sources, debts, stats, txs] = await Promise.all(
    ["sources", "debts", "stats", "transactions"].map((c) => getDocs(collection(db, c))),
  );
  const { writes, changes } = planRecompute({
    sources: sources.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Source, "id">) })),
    debts: debts.docs.map(toDebt),
    stats: Object.fromEntries(stats.docs.map((d) => [d.id, d.data()])),
    txs: txs.docs.map(toTransaction),
  });
  // Batch Firestore tối đa 500 thao tác; chia lô cho an toàn.
  for (let i = 0; i < writes.length; i += 400) await commit(writes.slice(i, i + 400));
  return changes;
}
