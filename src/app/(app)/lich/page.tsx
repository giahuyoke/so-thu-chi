"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TxDayList } from "@/components/tx/TxDayList";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { monthGrid } from "@/domain/calendar";
import { formatDateVN, formatMonthVN, monthKey, monthRange, shiftMonth, todayVN, weekdayVN } from "@/domain/dates";
import { groupByDate } from "@/domain/filters";
import { formatCompactVnd, formatVnd } from "@/domain/money";
import { useTransactions } from "@/lib/data/hooks";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export default function CalendarPage() {
  const today = todayVN();
  const [month, setMonth] = useState(() => monthKey(today));
  const [selected, setSelected] = useState(today);
  const range = useMemo(() => monthRange(month), [month]);
  const { data, loading } = useTransactions(range);
  const days = useMemo(() => new Map(groupByDate(data).map((g) => [g.date, g])), [data]);
  const totals = useMemo(
    () => [...days.values()].reduce((t, g) => ({ income: t.income + g.income, expense: t.expense + g.expense }), { income: 0, expense: 0 }),
    [days],
  );

  function changeMonth(n: number) {
    const m = shiftMonth(month, n);
    setMonth(m);
    setSelected(m === monthKey(today) ? today : `${m}-01`);
  }

  const selectedDay = days.get(selected);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Lịch</h1>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Tháng trước" onClick={() => changeMonth(-1)}>
            <ChevronLeft />
          </Button>
          <span className="min-w-28 text-center text-sm font-medium">{formatMonthVN(month)}</span>
          <Button variant="ghost" size="icon" aria-label="Tháng sau" onClick={() => changeMonth(1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="flex gap-4 px-1 text-sm tabular-nums">
        <span>Thu: <b className="text-emerald-600">{formatVnd(totals.income)}</b></span>
        <span>Chi: <b className="text-rose-600">{formatVnd(totals.expense)}</b></span>
      </div>

      <Card className="gap-0 p-2 sm:p-3">
        <div className="grid grid-cols-7 pb-1 text-center text-xs font-medium text-muted-foreground">
          {WEEKDAYS.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>
        <div className={cn("grid grid-cols-7 gap-1", loading && "opacity-60")}>
          {monthGrid(month).flat().map((date, i) => {
            if (!date) return <div key={`empty-${i}`} />;
            const g = days.get(date);
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                className={cn(
                  "flex min-h-16 flex-col items-start rounded-lg border p-1 text-left text-xs transition-colors sm:min-h-20 sm:p-1.5",
                  date === selected ? "border-foreground bg-muted" : "border-transparent hover:bg-muted",
                  date === today && "ring-2 ring-primary",
                )}
              >
                <span className={cn("font-medium", date === today && "text-amber-700 dark:text-amber-400")}>
                  {Number(date.slice(8))}
                </span>
                {g && g.income > 0 && (
                  <span className="truncate text-[10px] text-emerald-600 sm:text-xs">+{formatCompactVnd(g.income)}</span>
                )}
                {g && g.expense > 0 && (
                  <span className="truncate text-[10px] text-rose-600 sm:text-xs">-{formatCompactVnd(g.expense)}</span>
                )}
              </button>
            );
          })}
        </div>
      </Card>

      <section className="space-y-2">
        <h2 className="px-1 text-sm font-medium">
          {weekdayVN(selected)}, {formatDateVN(selected)}
        </h2>
        <TxDayList txs={selectedDay?.items ?? []} emptyText="Không có giao dịch trong ngày này" />
      </section>
    </div>
  );
}
