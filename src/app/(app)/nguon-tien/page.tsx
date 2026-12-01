"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AdjustDialog } from "@/components/sources/AdjustDialog";
import { SourceDialog } from "@/components/sources/SourceDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatVnd } from "@/domain/money";
import { cashOnHand } from "@/domain/overview";
import type { Source } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { savedMessage, updateSource } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export default function SourcesPage() {
  const { sources } = useData();
  const [editing, setEditing] = useState<Source | "new" | null>(null);
  const [adjusting, setAdjusting] = useState<Source | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const active = sources.filter((s) => !s.archived);
  const archived = sources.filter((s) => s.archived);

  async function toggleArchived(s: Source) {
    try {
      toast.success(savedMessage(await updateSource(s.id, { archived: !s.archived }), s.archived ? "Đã hiện lại" : "Đã ẩn"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const row = (s: Source) => (
    <Card key={s.id} className={cn("gap-3 p-4", s.archived && "opacity-60")}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="truncate">{s.name}</span>
          </p>
          <p className="text-xs text-muted-foreground">{s.type === "cash" ? "Tiền mặt" : "Tài khoản ngân hàng"}</p>
        </div>
        <p className={cn("text-lg font-semibold tabular-nums", s.balance < 0 && "text-rose-600")}>{formatVnd(s.balance)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/giao-dich?nguon=${s.id}`} />}>
          Lịch sử
        </Button>
        {!s.archived && (
          <Button variant="outline" size="sm" onClick={() => setAdjusting(s)}>
            Điều chỉnh số dư
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setEditing(s)}>
          Sửa
        </Button>
        <Button variant="ghost" size="sm" onClick={() => toggleArchived(s)}>
          {s.archived ? "Hiện lại" : "Ẩn"}
        </Button>
      </div>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Nguồn tiền</h1>
          <p className="text-sm text-muted-foreground">Tổng: {formatVnd(cashOnHand(sources))}</p>
        </div>
        <Button onClick={() => setEditing("new")}>Thêm nguồn tiền</Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">{active.map(row)}</div>

      {archived.length > 0 && (
        <div className="space-y-3">
          <Button variant="link" className="px-0 text-amber-700 dark:text-amber-400" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Ẩn" : "Xem"} {archived.length} nguồn đã ẩn
          </Button>
          {showArchived && <div className="grid gap-3 md:grid-cols-2">{archived.map(row)}</div>}
        </div>
      )}

      {editing && (
        <SourceDialog
          source={editing === "new" ? null : editing}
          nextOrder={sources.length}
          onClose={() => setEditing(null)}
        />
      )}
      {adjusting && <AdjustDialog source={adjusting} onClose={() => setAdjusting(null)} />}
    </div>
  );
}
