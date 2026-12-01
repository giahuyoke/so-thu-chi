"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/kit/ConfirmDialog";
import { MemberDot } from "@/components/kit/MemberDot";
import { TxRow } from "@/components/tx/TxRow";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateVN } from "@/domain/dates";
import { daysLeft, TRASH_DAYS } from "@/domain/trash";
import type { Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useTrash } from "@/lib/data/hooks";
import { purgeTx, restoreTx, savedMessage } from "@/lib/data/repo";

export default function TrashPage() {
  const { data, loading } = useTrash();
  const { members, debtMap } = useData();
  const [purging, setPurging] = useState<Transaction | null>(null);

  async function restore(tx: Transaction) {
    try {
      toast.success(savedMessage(await restoreTx(tx, debtMap), "Đã khôi phục"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function purge() {
    if (!purging) return;
    try {
      toast.success(savedMessage(await purgeTx(purging), "Đã xóa vĩnh viễn"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Thùng rác</h1>
        <p className="text-sm text-muted-foreground">Giao dịch đã xóa được giữ {TRASH_DAYS} ngày rồi tự xóa vĩnh viễn.</p>
      </div>

      {loading && <p className="py-10 text-center text-sm text-muted-foreground">Đang tải…</p>}
      {!loading && data.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">Thùng rác trống</p>
      )}

      <div className="space-y-2">
        {data.map((tx) => (
          <Card key={tx.id} className="gap-2 px-2 py-2">
            <TxRow
              tx={tx}
              footer={
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  {formatDateVN(tx.date)} · xóa bởi <MemberDot email={tx.deletedBy ?? ""} />
                  {members[tx.deletedBy ?? ""]?.name ?? tx.deletedBy} · còn {daysLeft(tx.deletedAt!)} ngày
                </span>
              }
            />
            <div className="flex justify-end gap-2 px-2 pb-1">
              <Button variant="ghost" size="sm" onClick={() => setPurging(tx)}>
                Xóa vĩnh viễn
              </Button>
              <Button variant="outline" size="sm" onClick={() => restore(tx)}>
                Khôi phục
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={!!purging}
        onOpenChange={(o) => !o && setPurging(null)}
        title="Xóa vĩnh viễn?"
        description="Giao dịch sẽ bị xóa hẳn và không thể khôi phục."
        confirmLabel="Xóa vĩnh viễn"
        destructive
        onConfirm={purge}
      />
    </div>
  );
}
