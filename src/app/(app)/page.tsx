"use client";

import Link from "next/link";
import { ArrowLeftRight, HandCoins, Minus, Plus } from "lucide-react";
import { TxRow } from "@/components/tx/TxRow";
import { useTxEntry } from "@/components/tx/TxEntryProvider";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMonthVN, monthKey, todayVN } from "@/domain/dates";
import { formatVnd } from "@/domain/money";
import { cashOnHand, debtTotals } from "@/domain/overview";
import type { TxType } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useMonthStats, useRecentTransactions } from "@/lib/data/hooks";
import { cn } from "@/lib/utils";

const QUICK: { type: TxType; label: string; icon: typeof Plus; className: string }[] = [
  { type: "expense", label: "Chi", icon: Minus, className: "text-rose-600" },
  { type: "income", label: "Thu", icon: Plus, className: "text-emerald-600" },
  { type: "lend", label: "Nợ", icon: HandCoins, className: "text-amber-600" },
  { type: "transfer", label: "Chuyển", icon: ArrowLeftRight, className: "text-sky-600" },
];

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("font-semibold tabular-nums", className)}>{formatVnd(value)}</p>
    </div>
  );
}

export default function OverviewPage() {
  const { sources, debts } = useData();
  const { openNew, openDetail } = useTxEntry();
  const month = monthKey(todayVN());
  const stats = useMonthStats(month);
  const recent = useRecentTransactions(10);

  const { lent, borrowed } = debtTotals(debts);
  const cash = cashOnHand(sources);
  const income = stats.data?.income ?? 0;
  const expense = stats.data?.expense ?? 0;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Tổng quan</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">Tổng tài sản</CardTitle>
            <p className="text-3xl font-bold tabular-nums">{formatVnd(cash + lent - borrowed)}</p>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-2">
            <Stat label="Tiền hiện có" value={cash} />
            <Stat label="Đang cho mượn" value={lent} className="text-amber-600" />
            <Stat label="Đang đi vay" value={borrowed} className="text-rose-600" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">Thu chi {formatMonthVN(month)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Stat label="Thu nhập" value={income} className="text-emerald-600" />
            <Stat label="Chi tiêu" value={expense} className="text-rose-600" />
            <Stat label="Chênh lệch" value={income - expense} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {QUICK.map((q) => (
          <button
            key={q.type}
            type="button"
            onClick={() => openNew(q.type)}
            className="flex flex-col items-center gap-1 rounded-xl border bg-background py-3 text-sm hover:bg-muted"
          >
            <q.icon className={cn("size-5", q.className)} />
            {q.label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">Nguồn tiền</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {sources
            .filter((s) => !s.archived)
            .map((s) => (
              <div key={s.id} className="rounded-lg border p-3">
                <p className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </p>
                <p className={cn("mt-1 text-lg font-semibold tabular-nums", s.balance < 0 && "text-rose-600")}>
                  {formatVnd(s.balance)}
                </p>
              </div>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">Giao dịch gần đây</CardTitle>
          <CardAction>
            <Link href="/giao-dich" className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
              Xem tất cả
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent className="px-2">
          {recent.data.length === 0 && !recent.loading && (
            <p className="py-6 text-center text-sm text-muted-foreground">Chưa có giao dịch. Bấm + để nhập.</p>
          )}
          {recent.data.map((t) => (
            <TxRow key={t.id} tx={t} onClick={() => openDetail(t)} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
