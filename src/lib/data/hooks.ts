"use client";

import { useEffect, useState } from "react";
import type { DateRange } from "@/domain/dates";
import type { AppConfig, Category, Debt, MonthStats, Source, Transaction } from "@/domain/types";
import { getBackend, type Unsubscribe } from "./backend";
import { toDebt, toTransaction } from "./convert";
import type { DocResult, QuerySpec } from "./localStore";

export interface Live<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

type Listen<T> = (next: (v: T) => void, fail: (e: Error) => void) => Unsubscribe;

const NONE: never[] = [];

/** Nghe một nguồn dữ liệu realtime xác định hoàn toàn bởi `key`. `key = null` thì không nghe. */
export function useSnapshot<T>(key: string | null, listen: Listen<T>, initial: T): Live<T> {
  const [state, setState] = useState<{ key: string | null; data: T; error: Error | null }>({
    key: null,
    data: initial,
    error: null,
  });
  useEffect(() => {
    if (key === null) return;
    return listen(
      (data) => setState({ key, data, error: null }),
      (error) => setState({ key, data: initial, error }),
    );
    // listen và initial được xác định hoàn toàn bởi key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const fresh = state.key === key;
  return {
    data: fresh ? state.data : initial,
    loading: key !== null && !fresh,
    error: fresh ? state.error : null,
  };
}

/** Truy vấn realtime qua backend hiện tại; key gồm cả chế độ (thật / dùng thử). */
function useQuery<T>(key: string, spec: QuerySpec, map: (docs: DocResult[]) => T, initial: T): Live<T> {
  const b = getBackend();
  return useSnapshot<T>(`${b.mode}:${key}`, (next, fail) => b.listenQuery(spec, (docs) => next(map(docs)), fail), initial);
}

function useDoc<T>(path: string, initial: T): Live<T> {
  const b = getBackend();
  return useSnapshot<T>(`${b.mode}:doc:${path}`, (next, fail) => b.listenDoc(path, (d) => next((d as T) ?? initial), fail), initial);
}

function withId<T>(docs: DocResult[]): T[] {
  return docs.map((d) => ({ id: d.id, ...d.data }) as T);
}

const byNewest = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt.getTime() - a.createdAt.getTime();

const liveTxs = (docs: DocResult[]) => docs.map(toTransaction).filter((t) => !t.deletedAt).sort(byNewest);

export function useSources(): Live<Source[]> {
  return useQuery("sources", { collection: "sources", orderBy: [["order", "asc"]] }, withId<Source>, NONE);
}

export function useCategories(): Live<Category[]> {
  return useQuery("categories", { collection: "categories", orderBy: [["order", "asc"]] }, withId<Category>, NONE);
}

export function useDebts(): Live<Debt[]> {
  return useQuery("debts", { collection: "debts", orderBy: [["date", "asc"]] }, (d) => d.map(toDebt), NONE);
}

export function useConfig(): Live<AppConfig | null> {
  return useDoc<AppConfig | null>("config/app", null);
}

export function useMonthStats(month: string): Live<MonthStats | null> {
  return useDoc<MonthStats | null>(`stats/${month}`, null);
}

/** Giao dịch chưa xóa trong khoảng ngày, mới nhất trước. */
export function useTransactions(range: DateRange): Live<Transaction[]> {
  return useQuery(
    `tx:${range.start}:${range.end}`,
    {
      collection: "transactions",
      where: [["date", ">=", range.start], ["date", "<=", range.end]],
      orderBy: [["date", "desc"]],
    },
    liveTxs,
    NONE,
  );
}

/** `n` giao dịch vừa nhập gần nhất (theo thời điểm nhập). */
export function useRecentTransactions(n: number): Live<Transaction[]> {
  return useQuery(
    `recent:${n}`,
    { collection: "transactions", orderBy: [["createdAt", "desc"]], limit: n * 3 },
    (d) => d.map(toTransaction).filter((t) => !t.deletedAt).slice(0, n),
    NONE,
  );
}

export function useTrash(): Live<Transaction[]> {
  return useQuery(
    "trash",
    { collection: "transactions", where: [["deletedAt", "!=", null]], orderBy: [["deletedAt", "desc"]] },
    (d) => d.map(toTransaction),
    NONE,
  );
}

/** Giao dịch chưa xóa từ ngày `start` đến nay (dùng cho báo cáo). */
export function useTransactionsFrom(start: string): Live<Transaction[]> {
  return useQuery(
    `txFrom:${start}`,
    { collection: "transactions", where: [["date", ">=", start]], orderBy: [["date", "desc"]] },
    liveTxs,
    NONE,
  );
}

/** Mọi lần trả nợ (collect/repay) chưa xóa. */
export function useDebtPayments(): Live<Transaction[]> {
  return useQuery(
    "debtPayments",
    { collection: "transactions", where: [["type", "in", ["collect", "repay"]]] },
    liveTxs,
    NONE,
  );
}
