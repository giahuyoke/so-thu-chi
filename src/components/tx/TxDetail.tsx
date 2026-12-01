"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/kit/ConfirmDialog";
import { MemberDot } from "@/components/kit/MemberDot";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { formatDateTimeVN, formatDateVN } from "@/domain/dates";
import { describeTx, TX_LABEL } from "@/domain/describe";
import { formatVnd } from "@/domain/money";
import type { Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { deleteTx, savedMessage } from "@/lib/data/repo";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

export function TxDetail({
  tx, onClose, onEdit,
}: { tx: Transaction | null; onClose: () => void; onEdit: (tx: Transaction) => void }) {
  const { lookups, members } = useData();
  const [confirming, setConfirming] = useState(false);
  if (!tx) return null;
  const v = describeTx(tx, lookups);
  const who = (email: string) => (
    <span className="inline-flex items-center gap-1.5">
      <MemberDot email={email} />
      {members[email]?.name ?? email}
    </span>
  );

  async function remove() {
    try {
      toast.success(savedMessage(await deleteTx(tx!), "Đã chuyển vào thùng rác"));
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <Sheet
        open
        onOpenChange={(o) => !o && onClose()}
        title={v.title}
        description={v.subtitle}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(true)}>
              Xóa
            </Button>
            {tx.type !== "adjust" && <Button onClick={() => onEdit(tx)}>Sửa</Button>}
          </>
        }
      >
        <div className="divide-y">
          <Row label="Loại">{TX_LABEL[tx.type]}</Row>
          <Row label="Số tiền">{formatVnd(Math.abs(v.signedAmount))}</Row>
          {v.fee > 0 && <Row label="Phí">{formatVnd(v.fee)}</Row>}
          <Row label="Ngày">{formatDateVN(tx.date)}</Row>
          {tx.note && <Row label="Ghi chú">{tx.note}</Row>}
          <Row label="Người nhập">{who(tx.createdBy)}</Row>
          <Row label="Sửa lần cuối">
            {who(tx.updatedBy)}
            <span className="block text-xs text-muted-foreground">{formatDateTimeVN(tx.updatedAt)}</span>
          </Row>
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Xóa giao dịch?"
        description="Giao dịch sẽ vào thùng rác 30 ngày, số dư được hoàn lại ngay."
        confirmLabel="Xóa"
        destructive
        onConfirm={remove}
      />
    </>
  );
}
