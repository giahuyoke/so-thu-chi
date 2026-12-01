"use client";

import { Card } from "@/components/ui/card";
import { formatDateVN, weekdayVN } from "@/domain/dates";
import { groupByDate } from "@/domain/filters";
import { formatVnd } from "@/domain/money";
import type { Transaction } from "@/domain/types";
import { TxRow } from "./TxRow";
import { useTxEntry } from "./TxEntryProvider";

export function TxDayList({ txs, emptyText = "Chưa có giao dịch" }: { txs: Transaction[]; emptyText?: string }) {
  const { openDetail } = useTxEntry();
  const groups = groupByDate(txs);
  if (!groups.length) return <p className="py-10 text-center text-sm text-muted-foreground">{emptyText}</p>;
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.date}>
          <div className="flex items-center justify-between px-2 pb-1 text-xs font-medium text-muted-foreground">
            <span>
              {weekdayVN(g.date)}, {formatDateVN(g.date)}
            </span>
            <span className="space-x-2 tabular-nums">
              {g.income > 0 && <span className="text-emerald-600">+{formatVnd(g.income)}</span>}
              {g.expense > 0 && <span className="text-rose-600">-{formatVnd(g.expense)}</span>}
            </span>
          </div>
          <Card className="gap-0 px-2 py-1">
            {g.items.map((t) => (
              <TxRow key={t.id} tx={t} onClick={() => openDetail(t)} />
            ))}
          </Card>
        </section>
      ))}
    </div>
  );
}
