"use client";

import { buildAdjust } from "@/domain/adjust";
import { planAddCategory, planMoveCategory, planUpdateCategory, type CategoryPatch, type NewCategoryInput } from "@/domain/categories";
import { planRecompute } from "@/domain/recompute";
import { deleteBlockReason, restoreBlockReason } from "@/domain/debts";
import { planAddSource, planUpdateSource, type NewSourceInput, type SourcePatch } from "@/domain/sources";
import { isExpired } from "@/domain/trash";
import type { Category, Debt, Member, Source, Transaction, TxData } from "@/domain/types";
import { planCreate, planDelete, planPurge, planRestore, planUpdate, type Meta, type Write } from "@/domain/writes";
import { planSetup, type SetupSourceInput } from "@/domain/setup";
import { getBackend, type CommitStatus } from "./backend";
import { toDebt, toTransaction } from "./convert";

export type { CommitStatus };

export interface DebtInfo {
  person: string;
  dueDate: string | null;
}

function meta(): Meta {
  return { email: getBackend().email(), now: new Date() };
}

const newId = (col: string) => getBackend().newId(col);
const opensDebt = (t: TxData["type"]) => t === "lend" || t === "borrow";

export function commit(writes: Write[]): Promise<CommitStatus> {
  return getBackend().commit(writes);
}

/** Tạo nguồn tiền ban đầu và hạng mục mặc định (thiết lập lần đầu). */
export function setupBook(sources: SetupSourceInput[]): Promise<CommitStatus> {
  return commit(planSetup(sources));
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
  const docs = await getBackend().getQuery({ collection: "transactions", where: [["debtId", "==", debtId]] });
  return docs.map(toTransaction).filter((t) => t.type === "collect" || t.type === "repay");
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
  const docs = await getBackend().getQuery({ collection: "transactions", where: [["deletedAt", "!=", null]] });
  const expired = docs.map(toTransaction).filter((t) => t.deletedAt && isExpired(t.deletedAt, now));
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
  const b = getBackend();
  const [sources, debts, stats, txs] = await Promise.all(
    ["sources", "debts", "stats", "transactions"].map((c) => b.getQuery({ collection: c })),
  );
  const { writes, changes } = planRecompute({
    sources: sources.map((d) => ({ id: d.id, ...(d.data as Omit<Source, "id">) })),
    debts: debts.map(toDebt),
    stats: Object.fromEntries(stats.map((d) => [d.id, d.data])),
    txs: txs.map(toTransaction),
  });
  // Batch Firestore tối đa 500 thao tác; chia lô cho an toàn.
  for (let i = 0; i < writes.length; i += 400) await commit(writes.slice(i, i + 400));
  return changes;
}
