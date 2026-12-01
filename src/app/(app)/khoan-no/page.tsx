"use client";

import { useMemo, useState } from "react";
import { Segmented } from "@/components/kit/Segmented";
import { TxRow } from "@/components/tx/TxRow";
import { useTxEntry } from "@/components/tx/TxEntryProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateVN, todayVN } from "@/domain/dates";
import { isOverdue } from "@/domain/debts";
import { formatVnd } from "@/domain/money";
import { debtRemaining, type Debt, type Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useDebtPayments } from "@/lib/data/hooks";
import { cn } from "@/lib/utils";

type Direction = Debt["direction"];

const TABS: { value: Direction; label: string }[] = [
  { value: "lend", label: "Người khác nợ mình" },
  { value: "borrow", label: "Mình nợ người khác" },
];

export default function DebtsPage() {
  const { debts } = useData();
  const payments = useDebtPayments();
  const [dir, setDir] = useState<Direction>("lend");
  const [showSettled, setShowSettled] = useState(false);
  const today = todayVN();

  const byDebt = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const p of payments.data) {
      if (!p.debtId) continue;
      map.set(p.debtId, [...(map.get(p.debtId) ?? []), p]);
    }
    return map;
  }, [payments.data]);

  const list = debts.filter((d) => !d.deleted && d.direction === dir);
  const open = list.filter((d) => debtRemaining(d) > 0);
  const settled = list.filter((d) => debtRemaining(d) <= 0);
  const total = open.reduce((s, d) => s + debtRemaining(d), 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Khoản nợ</h1>
      <Segmented options={TABS} value={dir} onChange={setDir} />
      <p className="px-1 text-sm">
        {dir === "lend" ? "Tổng người khác còn nợ" : "Tổng mình còn nợ"}:{" "}
        <b className={cn("tabular-nums", dir === "lend" ? "text-amber-600" : "text-rose-600")}>{formatVnd(total)}</b>
      </p>

      {open.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">Không có khoản nợ đang mở</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {open.map((d) => (
          <DebtCard key={d.id} debt={d} payments={byDebt.get(d.id) ?? []} overdue={isOverdue(d, today)} />
        ))}
      </div>

      {settled.length > 0 && (
        <div className="space-y-3">
          <Button
            variant="link"
            className="px-0 text-amber-700 dark:text-amber-400"
            onClick={() => setShowSettled((v) => !v)}
          >
            {showSettled ? "Ẩn" : "Xem"} {settled.length} khoản đã trả xong
          </Button>
          {showSettled && (
            <div className="grid gap-3 md:grid-cols-2">
              {settled.map((d) => (
                <DebtCard key={d.id} debt={d} payments={byDebt.get(d.id) ?? []} overdue={false} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DebtCard({ debt, payments, overdue }: { debt: Debt; payments: Transaction[]; overdue: boolean }) {
  const { openNew, openDetail } = useTxEntry();
  const [showHistory, setShowHistory] = useState(false);
  const remaining = debtRemaining(debt);
  const percent = debt.principal > 0 ? Math.min(100, Math.round((debt.paid / debt.principal) * 100)) : 0;

  return (
    <Card className={cn("gap-3 p-4", remaining <= 0 && "opacity-70")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{debt.person}</p>
          <p className="text-xs text-muted-foreground">
            Từ {formatDateVN(debt.date)}
            {debt.dueDate && <> · hạn {formatDateVN(debt.dueDate)}</>}
          </p>
        </div>
        {overdue && <Badge variant="destructive">Quá hạn</Badge>}
        {remaining <= 0 && <Badge variant="secondary">Đã trả xong</Badge>}
      </div>

      <div className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <p className="text-xs text-muted-foreground">Gốc</p>
          <p className="font-medium tabular-nums">{formatVnd(debt.principal)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Đã trả</p>
          <p className="font-medium tabular-nums text-emerald-600">{formatVnd(debt.paid)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Còn lại</p>
          <p className="font-semibold tabular-nums">{formatVnd(Math.max(0, remaining))}</p>
        </div>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-muted" aria-label={`Đã trả ${percent}%`}>
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>

      {debt.note && <p className="text-sm text-muted-foreground">{debt.note}</p>}

      <div className="flex flex-wrap gap-2">
        {remaining > 0 && (
          <Button
            size="sm"
            onClick={() => openNew(debt.direction === "lend" ? "collect" : "repay", { debtId: debt.id })}
          >
            Ghi nhận trả nợ
          </Button>
        )}
        {payments.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setShowHistory((v) => !v)}>
            {showHistory ? "Ẩn" : "Xem"} lịch sử trả ({payments.length})
          </Button>
        )}
      </div>

      {showHistory && (
        <div className="-mx-2 border-t pt-1">
          {payments.map((p) => (
            <TxRow key={p.id} tx={p} onClick={() => openDetail(p)} />
          ))}
        </div>
      )}
    </Card>
  );
}
