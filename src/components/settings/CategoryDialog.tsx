"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { CATEGORY_ICONS, DynamicIcon } from "@/components/kit/DynamicIcon";
import { Field } from "@/components/kit/Field";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/domain/types";
import { addCategory, savedMessage, updateCategory } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export const PALETTE = [
  "#f97316", "#84cc16", "#0ea5e9", "#a16207", "#eab308", "#ec4899", "#8b5cf6", "#ef4444",
  "#14b8a6", "#d946ef", "#22c55e", "#3b82f6", "#64748b", "#06b6d4", "#f43f5e", "#a855f7",
];

export function CategoryDialog({
  category, kind, nextOrder, onClose,
}: { category: Category | null; kind: Category["kind"]; nextOrder: number; onClose: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? PALETTE[0]);
  const [icon, setIcon] = useState(category?.icon ?? "Gift");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nhập tên hạng mục");
      return;
    }
    setSaving(true);
    try {
      const status = category
        ? await updateCategory(category.id, { name: name.trim(), color, icon })
        : await addCategory({ name: name.trim(), kind, color, icon }, nextOrder);
      toast.success(savedMessage(status));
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
      title={category ? "Sửa hạng mục" : `Thêm hạng mục ${kind === "income" ? "thu" : "chi"}`}
    >
      <form onSubmit={save} className="space-y-4">
        <div className="flex items-end gap-3">
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: `${color}1f`, color }}
          >
            <DynamicIcon name={icon} className="size-5" />
          </span>
          <Field label="Tên" htmlFor="cat-name" error={error ?? undefined} className="flex-1">
            <Input id="cat-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
        </div>
        <Field label="Màu">
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => setColor(c)}
                className={cn("size-7 rounded-full ring-offset-2 ring-offset-background", color === c && "ring-2 ring-foreground")}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </Field>
        <Field label="Icon">
          <div className="grid grid-cols-8 gap-1.5">
            {CATEGORY_ICONS.map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n}
                onClick={() => setIcon(n)}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-lg border",
                  icon === n ? "border-foreground bg-muted" : "border-transparent hover:bg-muted",
                )}
              >
                <DynamicIcon name={n} className="size-4" />
              </button>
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
