"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase/client";
import { toDebt, toTransaction } from "./convert";
import type { DateRange } from "@/domain/dates";
import type { AppConfig, Category, Debt, MonthStats, Source, Transaction } from "@/domain/types";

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

const byNewest = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt.getTime() - a.createdAt.getTime();

export function useSources(): Live<Source[]> {
  return useSnapshot<Source[]>(
    "sources",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "sources"), orderBy("order")),
        (s) => next(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Source)),
        fail,
      ),
    NONE,
  );
}

export function useCategories(): Live<Category[]> {
  return useSnapshot<Category[]>(
    "categories",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "categories"), orderBy("order")),
        (s) => next(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Category)),
        fail,
      ),
    NONE,
  );
}

export function useDebts(): Live<Debt[]> {
  return useSnapshot<Debt[]>(
    "debts",
    (next, fail) =>
      onSnapshot(query(collection(firestore(), "debts"), orderBy("date")), (s) => next(s.docs.map(toDebt)), fail),
    NONE,
  );
}

export function useConfig(): Live<AppConfig | null> {
  return useSnapshot<AppConfig | null>(
    "config",
    (next, fail) => onSnapshot(doc(firestore(), "config/app"), (s) => next((s.data() as AppConfig) ?? null), fail),
    null,
  );
}

export function useMonthStats(month: string): Live<MonthStats | null> {
  return useSnapshot<MonthStats | null>(
    `stats/${month}`,
    (next, fail) =>
      onSnapshot(doc(firestore(), "stats", month), (s) => next((s.data() as MonthStats) ?? null), fail),
    null,
  );
}

/** Giao dịch chưa xóa trong khoảng ngày, mới nhất trước. */
export function useTransactions(range: DateRange): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    `tx:${range.start}:${range.end}`,
    (next, fail) =>
      onSnapshot(
        query(
          collection(firestore(), "transactions"),
          where("date", ">=", range.start),
          where("date", "<=", range.end),
          orderBy("date", "desc"),
        ),
        (s) => next(s.docs.map(toTransaction).filter((t) => !t.deletedAt).sort(byNewest)),
        fail,
      ),
    NONE,
  );
}

/** `n` giao dịch vừa nhập gần nhất (theo thời điểm nhập). */
export function useRecentTransactions(n: number): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    `recent:${n}`,
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "transactions"), orderBy("createdAt", "desc"), limit(n * 3)),
        (s) => next(s.docs.map(toTransaction).filter((t) => !t.deletedAt).slice(0, n)),
        fail,
      ),
    NONE,
  );
}

export function useTrash(): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    "trash",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "transactions"), where("deletedAt", "!=", null), orderBy("deletedAt", "desc")),
        (s) => next(s.docs.map(toTransaction)),
        fail,
      ),
    NONE,
  );
}

/** Giao dịch chưa xóa từ ngày `start` đến nay (dùng cho báo cáo). */
export function useTransactionsFrom(start: string): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    `txFrom:${start}`,
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "transactions"), where("date", ">=", start), orderBy("date", "desc")),
        (s) => next(s.docs.map(toTransaction).filter((t) => !t.deletedAt).sort(byNewest)),
        fail,
      ),
    NONE,
  );
}

/** Mọi lần trả nợ (collect/repay) chưa xóa. */
export function useDebtPayments(): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    "debtPayments",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "transactions"), where("type", "in", ["collect", "repay"])),
        (s) => next(s.docs.map(toTransaction).filter((t) => !t.deletedAt).sort(byNewest)),
        fail,
      ),
    NONE,
  );
}
