"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/Field";
import { MoneyInput } from "@/components/kit/MoneyInput";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { todayVN } from "@/domain/dates";
import { formatVnd, formatVndInput, parseVndInput } from "@/domain/money";
import type { Source } from "@/domain/types";
import { adjustSource, savedMessage } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export function AdjustDialog({ source, onClose }: { source: Source; onClose: () => void }) {
  const [actual, setActual] = useState(() => formatVndInput(String(Math.max(0, source.balance))));
  const [date, setDate] = useState(() => todayVN());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const diff = parseVndInput(actual) - source.balance;

  async function save(e: FormEvent) {
    e.preventDefault();
    const pending = adjustSource(source, parseVndInput(actual), date, note.trim());
    if (!pending) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      toast.success(savedMessage(await pending, "Đã điều chỉnh số dư"));
      onClose();
    } catch (err) {
      toast.error(`Lưu không thành công: ${(err as Error).message}`);
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Điều chỉnh số dư ${source.name}`}
      description={`Số dư trên sổ: ${formatVnd(source.balance)}`}
    >
      <form onSubmit={save} className="space-y-4">
        <Field label="Số dư thực tế" htmlFor="adj-actual">
          <MoneyInput id="adj-actual" autoFocus value={actual} onChange={setActual} />
        </Field>
        <p className="text-sm">
          Chênh lệch:{" "}
          <b className={cn("tabular-nums", diff > 0 && "text-emerald-600", diff < 0 && "text-rose-600")}>
            {diff > 0 ? "+" : ""}
            {formatVnd(diff)}
          </b>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ngày" htmlFor="adj-date">
            <Input id="adj-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Ghi chú" htmlFor="adj-note">
            <Input id="adj-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <Button type="submit" className="w-full" disabled={saving}>
          {diff === 0 ? "Không có chênh lệch" : saving ? "Đang lưu…" : "Lưu điều chỉnh"}
        </Button>
      </form>
    </Sheet>
  );
}
