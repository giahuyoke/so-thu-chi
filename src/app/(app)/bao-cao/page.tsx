"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { Segmented } from "@/components/kit/Segmented";
import { CashflowChart, EXPENSE_COLOR } from "@/components/reports/CashflowChart";
import { TxDayList } from "@/components/tx/TxDayList";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { todayVN } from "@/domain/dates";
import { formatVnd } from "@/domain/money";
import {
  percentChange, periodLabel, periodRange, shiftPeriod, sourceFlows, summarize, type Period,
} from "@/domain/reports";
import { FEE_CATEGORY_ID } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useTransactionsFrom } from "@/lib/data/hooks";
import { cn } from "@/lib/utils";

const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "Tuần" },
  { value: "month", label: "Tháng" },
  { value: "year", label: "Năm" },
];

const PREV_LABEL: Record<Period, string> = { week: "tuần trước", month: "tháng trước", year: "năm trước" };

function Change({ value, goodWhenUp, prevLabel }: { value: number | null; goodWhenUp: boolean; prevLabel: string }) {
  if (value === null) return <span className="text-xs text-muted-foreground">{prevLabel} chưa có số liệu</span>;
  const good = value === 0 ? null : value > 0 === goodWhenUp;
  return (
    <span className={cn("text-xs", good === true && "text-emerald-600", good === false && "text-rose-600")}>
      {value > 0 ? "▲" : value < 0 ? "▼" : "•"} {Math.abs(value)}%{" "}
      <span className="text-muted-foreground">so với {prevLabel}</span>
    </span>
  );
}

export default function ReportsPage() {
  const { sources, lookups } = useData();
  const [period, setPeriod] = useState<Period>("month");
  const [anchor, setAnchor] = useState(() => todayVN());
  const [category, setCategory] = useState<string | null>(null);

  const range = useMemo(() => periodRange(period, anchor), [period, anchor]);
  const prevRange = useMemo(() => periodRange(period, shiftPeriod(period, anchor, -1)), [period, anchor]);
  const { data, loading } = useTransactionsFrom(prevRange.start);

  const cur = useMemo(() => summarize(data, period, range), [data, period, range]);
  const prev = useMemo(() => summarize(data, period, prevRange), [data, period, prevRange]);
  const flows = useMemo(
    () => sourceFlows(data, sources, range).filter((f) => !sources.find((s) => s.id === f.id)?.archived || f.inflow || f.outflow),
    [data, sources, range],
  );
  const categories = Object.entries(cur.byCategory).sort((a, b) => b[1] - a[1]);
  const maxCat = categories[0]?.[1] ?? 0;
  const categoryTxs = category
    ? data.filter(
        (t) =>
          t.date >= range.start &&
          t.date <= range.end &&
          (category === FEE_CATEGORY_ID ? (t.fee ?? 0) > 0 || (t.type === "expense" && t.categoryId === category) : t.type === "expense" && t.categoryId === category),
      )
    : [];

  function move(n: number) {
    setAnchor((a) => shiftPeriod(period, a, n));
    setCategory(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Báo cáo</h1>
        <Segmented
          options={PERIODS}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setCategory(null);
          }}
          className="w-56"
        />
      </div>

      <div className="flex items-center justify-center gap-1">
        <Button variant="ghost" size="icon" aria-label="Kỳ trước" onClick={() => move(-1)}>
          <ChevronLeft />
        </Button>
        <span className="min-w-44 text-center text-sm font-medium">{periodLabel(period, anchor)}</span>
        <Button variant="ghost" size="icon" aria-label="Kỳ sau" onClick={() => move(1)}>
          <ChevronRight />
        </Button>
      </div>

      <div className={cn("grid gap-3 sm:grid-cols-3", loading && "opacity-60")}>
        <Card className="gap-1 p-4">
          <p className="text-xs text-muted-foreground">Tổng thu</p>
          <p className="text-xl font-semibold tabular-nums text-emerald-600">{formatVnd(cur.income)}</p>
          <p className="text-xs text-muted-foreground">
            <Change value={percentChange(cur.income, prev.income)} goodWhenUp prevLabel={PREV_LABEL[period]} />
          </p>
        </Card>
        <Card className="gap-1 p-4">
          <p className="text-xs text-muted-foreground">Tổng chi</p>
          <p className="text-xl font-semibold tabular-nums text-rose-600">{formatVnd(cur.expense)}</p>
          <p className="text-xs text-muted-foreground">
            <Change value={percentChange(cur.expense, prev.expense)} goodWhenUp={false} prevLabel={PREV_LABEL[period]} />
          </p>
        </Card>
        <Card className="gap-1 p-4">
          <p className="text-xs text-muted-foreground">Chênh lệch</p>
          <p className="text-xl font-semibold tabular-nums">{formatVnd(cur.income - cur.expense)}</p>
          <p className="text-xs text-muted-foreground">
            {PREV_LABEL[period][0].toUpperCase() + PREV_LABEL[period].slice(1)}: {formatVnd(prev.income - prev.expense)}
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">
            Thu chi theo {period === "year" ? "tháng" : "ngày"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CashflowChart series={cur.series} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">Chi theo hạng mục</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {categories.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">Chưa có khoản chi trong kỳ</p>
            )}
            {categories.map(([id, amount]) => {
              const c = lookups.categories[id];
              const pct = cur.expense ? Math.round((amount / cur.expense) * 100) : 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory((v) => (v === id ? null : id))}
                  className={cn(
                    "w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted",
                    category === id && "bg-muted",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span style={{ color: c?.color }}>
                        <DynamicIcon name={c?.icon ?? "CircleHelp"} className="size-4" />
                      </span>
                      <span className="truncate">{c?.name ?? "?"}</span>
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatVnd(amount)} <span className="text-xs text-muted-foreground">· {pct}%</span>
                    </span>
                  </span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${maxCat ? (amount / maxCat) * 100 : 0}%`, backgroundColor: EXPENSE_COLOR }}
                    />
                  </span>
                </button>
              );
            })}
            {category && (
              <div className="pt-3">
                <p className="px-2 pb-2 text-sm font-medium">
                  Giao dịch: {lookups.categories[category]?.name}
                </p>
                <TxDayList txs={categoryTxs} />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">Theo nguồn tiền</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {flows.map((f) => (
                <div key={f.id} className="py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: f.color }} />
                      <span className="truncate font-medium">{f.name}</span>
                    </span>
                    <span className={cn("shrink-0 font-semibold tabular-nums", f.endBalance < 0 && "text-rose-600")}>
                      {formatVnd(f.endBalance)}
                    </span>
                  </div>
                  <p className="mt-0.5 pl-4.5 text-xs text-muted-foreground tabular-nums">
                    Vào {formatVnd(f.inflow)} · Ra {formatVnd(f.outflow)} · Số dư cuối kỳ
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
