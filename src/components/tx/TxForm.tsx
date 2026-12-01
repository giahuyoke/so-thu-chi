"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { Field } from "@/components/kit/Field";
import { MoneyInput } from "@/components/kit/MoneyInput";
import { NativeSelect } from "@/components/kit/NativeSelect";
import { Segmented } from "@/components/kit/Segmented";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { todayVN } from "@/domain/dates";
import { openDebts } from "@/domain/debts";
import { computeEffects, mergeEffects, negateEffects } from "@/domain/effects";
import {
  emptyForm, formToInput, hasFee, needsCategory, needsDebt, needsFrom, needsTo, opensDebt, tabOf, txToForm,
  validateForm, type EntryTab, type TxFormState,
} from "@/domain/form";
import { formatVnd, formatVndInput } from "@/domain/money";
import { previewBalances } from "@/domain/preview";
import { debtRemaining, type Transaction, type TxData, type TxType } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { createTx, savedMessage, updateTx } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export type FormTarget =
  | { kind: "new"; type: TxType; prefill?: Partial<TxFormState> }
  | { kind: "edit"; tx: Transaction };

const TABS: { value: EntryTab; label: string }[] = [
  { value: "expense", label: "Chi" },
  { value: "income", label: "Thu" },
  { value: "debt", label: "Nợ" },
  { value: "transfer", label: "Chuyển" },
];

const DEBT_TYPES: { value: TxType; label: string }[] = [
  { value: "lend", label: "Cho mượn" },
  { value: "borrow", label: "Đi vay" },
  { value: "collect", label: "Nhận trả" },
  { value: "repay", label: "Trả nợ" },
];

const FROM_LABEL: Partial<Record<TxType, string>> = {
  expense: "Chi từ nguồn", transfer: "Chuyển từ", lend: "Cho mượn từ", repay: "Trả từ nguồn",
};
const TO_LABEL: Partial<Record<TxType, string>> = {
  income: "Nhận vào", transfer: "Chuyển đến", borrow: "Nhận tiền vào", collect: "Nhận vào",
};

export function TxForm({ target, onDone }: { target: FormTarget; onDone: () => void }) {
  const { sources, categories, debts, debtMap } = useData();
  const editing = target.kind === "edit" ? target.tx : null;
  const [s, setS] = useState<TxFormState>(() =>
    target.kind === "edit"
      ? txToForm(target.tx, target.tx.debtId ? debtMap[target.tx.debtId] : undefined)
      : { ...emptyForm(target.type, todayVN()), ...target.prefill },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<TxFormState>) => {
    setS((prev) => ({ ...prev, ...patch }));
    // Bỏ lỗi của các field vừa được sửa.
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch)) delete next[key];
      return next;
    });
  };

  const keepSource = (id: string) => editing && (id === editing.fromSourceId || id === editing.toSourceId);
  const sourceOptions = sources.filter((x) => !x.archived || keepSource(x.id));
  const categoryOptions = categories.filter(
    (c) => c.kind === (s.type === "income" ? "income" : "expense") && (!c.hidden || c.id === editing?.categoryId),
  );
  const debtOptions = needsDebt(s.type)
    ? openDebts(debts, s.type === "collect" ? "lend" : "borrow", editing?.debtId)
    : [];
  const selectedDebt = s.debtId ? debtMap[s.debtId] : undefined;

  const preview = useMemo(() => {
    try {
      const input = formToInput(s) as unknown as TxData;
      if (!(input.amount > 0)) return [];
      let eff = computeEffects(input);
      if (editing) eff = mergeEffects(negateEffects(computeEffects(editing)), eff);
      return previewBalances(sources, eff);
    } catch {
      return [];
    }
  }, [s, editing, sources]);

  function changeTab(tab: EntryTab) {
    setErrors({});
    set({ type: tab === "debt" ? "lend" : tab, categoryId: "", debtId: "" });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = validateForm(s, { debts: debtMap, previous: editing ?? undefined });
    if (!r.ok) {
      setErrors(r.errors);
      return;
    }
    setSaving(true);
    try {
      const debtInfo = opensDebt(s.type) ? { person: s.person.trim(), dueDate: s.dueDate || null } : undefined;
      const status = editing ? await updateTx(editing, r.data, debtInfo) : await createTx(r.data, debtInfo);
      toast.success(savedMessage(status, "Đã lưu giao dịch"));
      onDone();
    } catch (err) {
      toast.error(`Lưu không thành công: ${(err as Error).message}`);
      setSaving(false);
    }
  }

  const sourceSelect = (field: "fromSourceId" | "toSourceId", label: string) => (
    <Field label={label} htmlFor={field} error={errors[field]}>
      <NativeSelect
        id={field}
        value={s[field]}
        aria-invalid={!!errors[field]}
        onChange={(e) =>
          set(field === "fromSourceId" ? { fromSourceId: e.target.value } : { toSourceId: e.target.value })
        }
      >
        <option value="">Chọn nguồn tiền</option>
        {sourceOptions.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} ({formatVnd(x.balance)})
          </option>
        ))}
      </NativeSelect>
    </Field>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <Segmented options={TABS} value={tabOf(s.type)} onChange={changeTab} disabled={!!editing} />
      {tabOf(s.type) === "debt" && (
        <Segmented
          options={DEBT_TYPES}
          value={s.type}
          onChange={(type) => set({ type, debtId: "" })}
          disabled={!!editing}
        />
      )}

      <Field label="Số tiền" htmlFor="amount" error={errors.amount}>
        <MoneyInput
          id="amount"
          autoFocus
          value={s.amount}
          aria-invalid={!!errors.amount}
          onChange={(amount) => set({ amount })}
          className="h-11 text-lg font-semibold"
        />
      </Field>

      {needsCategory(s.type) && (
        <Field label="Hạng mục" error={errors.categoryId}>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {categoryOptions.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => set({ categoryId: c.id })}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border p-2 text-center text-xs transition-colors",
                  s.categoryId === c.id ? "border-foreground bg-muted" : "border-transparent hover:bg-muted",
                )}
              >
                <span
                  className="flex size-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${c.color}1f`, color: c.color }}
                >
                  <DynamicIcon name={c.icon} className="size-5" />
                </span>
                <span className="line-clamp-2 leading-tight">{c.name}</span>
              </button>
            ))}
          </div>
        </Field>
      )}

      {opensDebt(s.type) && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={s.type === "lend" ? "Người mượn" : "Vay của ai"} htmlFor="person" error={errors.person}>
            <Input id="person" value={s.person} aria-invalid={!!errors.person} onChange={(e) => set({ person: e.target.value })} />
          </Field>
          <Field label="Hạn trả (không bắt buộc)" htmlFor="dueDate">
            <Input id="dueDate" type="date" value={s.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
          </Field>
        </div>
      )}

      {needsDebt(s.type) && (
        <Field label="Khoản nợ" htmlFor="debtId" error={errors.debtId}>
          <NativeSelect id="debtId" value={s.debtId} aria-invalid={!!errors.debtId} onChange={(e) => set({ debtId: e.target.value })}>
            <option value="">{debtOptions.length ? "Chọn khoản nợ" : "Không có khoản nợ đang mở"}</option>
            {debtOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.person}: còn {formatVnd(debtRemaining(d))}
              </option>
            ))}
          </NativeSelect>
          {selectedDebt && debtRemaining(selectedDebt) > 0 && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto px-0 text-amber-700 dark:text-amber-400"
              onClick={() => set({ amount: formatVndInput(String(debtRemaining(selectedDebt))) })}
            >
              Trả hết {formatVnd(debtRemaining(selectedDebt))}
            </Button>
          )}
        </Field>
      )}

      {needsFrom(s.type) && sourceSelect("fromSourceId", FROM_LABEL[s.type] ?? "Từ nguồn")}
      {needsTo(s.type) && sourceSelect("toSourceId", TO_LABEL[s.type] ?? "Đến nguồn")}

      <div className="grid grid-cols-2 gap-3">
        {hasFee(s.type) && (
          <Field label="Phí (không bắt buộc)" htmlFor="fee" error={errors.fee}>
            <MoneyInput id="fee" value={s.fee} onChange={(fee) => set({ fee })} />
          </Field>
        )}
        <Field label="Ngày" htmlFor="date" error={errors.date} className={hasFee(s.type) ? "" : "col-span-2"}>
          <Input id="date" type="date" value={s.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
      </div>

      <Field label="Ghi chú" htmlFor="note" error={errors.note}>
        <Input id="note" value={s.note} onChange={(e) => set({ note: e.target.value })} />
      </Field>

      {preview.length > 0 && (
        <div className="rounded-lg bg-muted/60 p-3 text-sm">
          <p className="mb-1.5 font-medium">Số dư sau giao dịch</p>
          {preview.map((p) => (
            <div key={p.id} className="flex justify-between tabular-nums">
              <span>{p.name}</span>
              <span>
                <span className="text-muted-foreground">{formatVnd(p.before)} → </span>
                <span className={cn("font-medium", p.after < 0 && "text-rose-600")}>{formatVnd(p.after)}</span>
              </span>
            </div>
          ))}
          {preview.some((p) => p.after < 0) && (
            <p className="mt-1.5 text-xs text-rose-600">Nguồn tiền sẽ bị âm. Bạn vẫn có thể lưu.</p>
          )}
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={saving}>
        {saving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Lưu giao dịch"}
      </Button>
    </form>
  );
}
