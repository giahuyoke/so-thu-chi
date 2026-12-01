"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Sheet } from "@/components/kit/Sheet";
import type { TxFormState } from "@/domain/form";
import type { Transaction, TxType } from "@/domain/types";
import { TxDetail } from "./TxDetail";
import { TxForm, type FormTarget } from "./TxForm";

interface TxEntryApi {
  openNew: (type?: TxType, prefill?: Partial<TxFormState>) => void;
  openEdit: (tx: Transaction) => void;
  openDetail: (tx: Transaction) => void;
}

const TxEntryContext = createContext<TxEntryApi | null>(null);

export function TxEntryProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<FormTarget | null>(null);
  const [detail, setDetail] = useState<Transaction | null>(null);

  const api = useMemo<TxEntryApi>(
    () => ({
      openNew: (type = "expense", prefill) => {
        setDetail(null);
        setForm({ kind: "new", type, prefill });
      },
      openEdit: (tx) => {
        setDetail(null);
        setForm({ kind: "edit", tx });
      },
      openDetail: (tx) => setDetail(tx),
    }),
    [],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return;
      e.preventDefault();
      api.openNew("expense");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [api]);

  const formKey = form ? (form.kind === "edit" ? `edit-${form.tx.id}` : `new-${form.type}`) : "none";

  return (
    <TxEntryContext.Provider value={api}>
      {children}
      <Sheet
        open={!!form}
        onOpenChange={(o) => !o && setForm(null)}
        title={form?.kind === "edit" ? "Sửa giao dịch" : "Nhập giao dịch"}
      >
        {form && <TxForm key={formKey} target={form} onDone={() => setForm(null)} />}
      </Sheet>
      <TxDetail tx={detail} onClose={() => setDetail(null)} onEdit={api.openEdit} />
    </TxEntryContext.Provider>
  );
}

export function useTxEntry(): TxEntryApi {
  const ctx = useContext(TxEntryContext);
  if (!ctx) throw new Error("useTxEntry phải dùng bên trong TxEntryProvider");
  return ctx;
}
