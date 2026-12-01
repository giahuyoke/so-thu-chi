"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/Field";
import { MoneyInput } from "@/components/kit/MoneyInput";
import { Segmented } from "@/components/kit/Segmented";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseVndInput } from "@/domain/money";
import type { Source } from "@/domain/types";
import { addSource, savedMessage, updateSource } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

const COLORS = ["#1d4ed8", "#ea580c", "#16a34a", "#7c3aed", "#0891b2", "#be123c", "#ca8a04", "#475569"];

export function SourceDialog({
  source, nextOrder, onClose,
}: { source: Source | null; nextOrder: number; onClose: () => void }) {
  const [name, setName] = useState(source?.name ?? "");
  const [type, setType] = useState<Source["type"]>(source?.type ?? "bank");
  const [opening, setOpening] = useState("");
  const [color, setColor] = useState(source?.color ?? COLORS[3]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nhập tên nguồn tiền");
      return;
    }
    setSaving(true);
    try {
      const status = source
        ? await updateSource(source.id, { name: name.trim(), color })
        : await addSource({ name: name.trim(), type, openingBalance: parseVndInput(opening), color }, nextOrder);
      toast.success(savedMessage(status));
      onClose();
    } catch (err) {
      toast.error(`Lưu không thành công: ${(err as Error).message}`);
      setSaving(false);
    }
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={source ? "Sửa nguồn tiền" : "Thêm nguồn tiền"}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Tên" htmlFor="src-name" error={error ?? undefined}>
          <Input id="src-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        {!source && (
          <>
            <Segmented
              options={[
                { value: "bank", label: "Tài khoản ngân hàng" },
                { value: "cash", label: "Tiền mặt / ví" },
              ]}
              value={type}
              onChange={setType}
            />
            <Field label="Số dư hiện tại" htmlFor="src-opening">
              <MoneyInput id="src-opening" value={opening} onChange={setOpening} />
            </Field>
          </>
        )}
        <Field label="Màu">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => setColor(c)}
                className={cn("size-8 rounded-full ring-offset-2 ring-offset-background", color === c && "ring-2 ring-foreground")}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </Field>
        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? "Đang lưu…" : "Lưu"}
        </Button>
      </form>
    </Sheet>
  );
}
