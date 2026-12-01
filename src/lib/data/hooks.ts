"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { firestore } from "@/lib/firebase/client";
import type { AppConfig, Category, Source } from "@/domain/types";

export interface Live<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

function useOrderedCollection<T extends { id: string }>(name: string): Live<T[]> {
  const [state, setState] = useState<Live<T[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    const q = query(collection(firestore(), name), orderBy("order"));
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T), loading: false, error: null }),
      (error) => setState({ data: [], loading: false, error }),
    );
  }, [name]);
  return state;
}

export function useSources(): Live<Source[]> {
  return useOrderedCollection<Source>("sources");
}

export function useCategories(): Live<Category[]> {
  return useOrderedCollection<Category>("categories");
}

export function useConfig(): Live<AppConfig | null> {
  const [state, setState] = useState<Live<AppConfig | null>>({ data: null, loading: true, error: null });
  useEffect(() => {
    return onSnapshot(
      doc(firestore(), "config/app"),
      (snap) => setState({ data: (snap.data() as AppConfig) ?? null, loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error }),
    );
  }, []);
  return state;
}
