"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Lookups } from "@/domain/describe";
import type { Category, Debt, Member, Source } from "@/domain/types";
import { useCategories, useConfig, useDebts, useSources } from "./hooks";

export interface DataState {
  sources: Source[];
  categories: Category[];
  debts: Debt[];
  members: Record<string, Member>;
  debtMap: Record<string, Debt>;
  lookups: Lookups;
  loading: boolean;
  error: Error | null;
}

const DataContext = createContext<DataState | null>(null);

const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x]));

export function DataProvider({ children }: { children: ReactNode }) {
  const sources = useSources();
  const categories = useCategories();
  const debts = useDebts();
  const config = useConfig();

  const value = useMemo<DataState>(() => {
    const debtMap = byId(debts.data);
    return {
      sources: sources.data,
      categories: categories.data,
      debts: debts.data,
      members: Object.fromEntries((config.data?.members ?? []).map((m) => [m.email, m])),
      debtMap,
      lookups: { sources: byId(sources.data), categories: byId(categories.data), debts: debtMap },
      loading: sources.loading || categories.loading || debts.loading || config.loading,
      error: sources.error ?? categories.error ?? debts.error ?? config.error,
    };
  }, [sources, categories, debts, config]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData phải dùng bên trong DataProvider");
  return ctx;
}
