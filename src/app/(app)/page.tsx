"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronRight, HandCoins, Minus, Plus } from "lucide-react";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { Avatar } from "@/components/shell/AppShell";
import { TxRow } from "@/components/tx/TxRow";
import { useTxEntry } from "@/components/tx/TxEntryProvider";
import { formatMonthVN, greetingVN, monthKey, todayVN } from "@/domain/dates";
import { formatVnd } from "@/domain/money";
import { cashOnHand, debtTotals } from "@/domain/overview";
import type { TxType } from "@/domain/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useData } from "@/lib/data/DataProvider";
import { useMonthStats, useRecentTransactions } from "@/lib/data/hooks";
import { cn } from "@/lib/utils";

const QUICK: { type: TxType; label: string; icon: typeof Plus; tint: string }[] = [
  { type: "expense", label: "Chi", icon: Minus, tint: "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400" },
  { type: "income", label: "Thu", icon: Plus, tint: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300" },
  { type: "lend", label: "Nợ", icon: HandCoins, tint: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  { type: "transfer", label: "Chuyển", icon: ArrowLeftRight, tint: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
];

function SectionTitle({ children, href }: { children: React.ReactNode; href?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <h2 className="text-base font-semibold">{children}</h2>
      {href && (
        <Link href={href} className="flex items-center text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
          Xem tất cả <ChevronRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

export default function OverviewPage() {
  const { sources, debts, members } = useData();
  const { user } = useAuth();
  const { openNew, openDetail } = useTxEntry();
  const month = monthKey(todayVN());
  const stats = useMonthStats(month);
  const recent = useRecentTransactions(8);

  const me = members[user?.email ?? ""];
  const name = me?.name ?? user?.displayName ?? "Bạn";
  const { lent, borrowed } = debtTotals(debts);
  const cash = cashOnHand(sources);
  const income = stats.data?.income ?? 0;
  const expense = stats.data?.expense ?? 0;
  const active = sources.filter((s) => !s.archived);

  return (
    <div className="space-y-7">
      <header className="flex items-center gap-3">
        <Avatar name={name} color={me?.color} className="size-11 text-base" />
        <div>
          <p className="text-sm text-muted-foreground">{greetingVN()}</p>
          <h1 className="text-xl font-semibold tracking-tight">{name}</h1>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="relative overflow-hidden rounded-[28px] bg-primary p-6 text-primary-foreground">
          <span className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-white/25" aria-hidden="true" />
          <span className="pointer-events-none absolute -bottom-20 right-24 size-40 rounded-full bg-white/15" aria-hidden="true" />
          <p className="relative text-sm font-medium opacity-80">Tổng tài sản</p>
          <p className="relative mt-1 text-4xl font-bold tracking-tight tabular-nums sm:text-[42px]">
            {formatVnd(cash + lent - borrowed)}
          </p>
          <div className="relative mt-5 flex flex-wrap gap-2 text-xs font-medium">
            <span className="flex items-center gap-1 rounded-full bg-white/50 px-3 py-1.5">
              <ArrowDownLeft className="size-3.5" /> Thu {formatVnd(income)}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-white/50 px-3 py-1.5">
              <ArrowUpRight className="size-3.5" /> Chi {formatVnd(expense)}
            </span>
          </div>
          <p className="relative mt-3 text-xs opacity-70">{formatMonthVN(month)}</p>
        </div>

        <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
          <MiniStat label="Tiền hiện có" value={cash} />
          <MiniStat label="Đang cho mượn" value={lent} href="/khoan-no" />
          <MiniStat label="Đang đi vay" value={borrowed} href="/khoan-no" tone="danger" />
        </div>
      </section>

      <section className="grid grid-cols-4 gap-3">
        {QUICK.map((q) => (
          <button
            key={q.type}
            type="button"
            onClick={() => openNew(q.type)}
            className="flex flex-col items-center gap-2 rounded-3xl bg-card py-4 text-sm font-medium ring-1 ring-border transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <span className={cn("flex size-11 items-center justify-center rounded-full", q.tint)}>
              <q.icon className="size-5" strokeWidth={2.25} />
            </span>
            {q.label}
          </button>
        ))}
      </section>

      <section>
        <SectionTitle href="/nguon-tien">Nguồn tiền</SectionTitle>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {active.map((s) => (
            <div key={s.id} className="min-w-[160px] snap-start rounded-3xl bg-card p-4 ring-1 ring-border">
              <span
                className="flex size-10 items-center justify-center rounded-2xl"
                style={{ backgroundColor: `${s.color}1f`, color: s.color }}
              >
                <DynamicIcon name={s.icon} className="size-5" />
              </span>
              <p className="mt-3 truncate text-sm text-muted-foreground">{s.name}</p>
              <p className={cn("text-lg font-semibold tracking-tight tabular-nums", s.balance < 0 && "text-rose-600")}>
                {formatVnd(s.balance)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle href="/giao-dich">Giao dịch gần đây</SectionTitle>
        <div className="rounded-3xl bg-card p-2 ring-1 ring-border">
          {recent.data.length === 0 && !recent.loading && (
            <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
              <p className="font-medium">Ghi khoản đầu tiên</p>
              <p className="text-sm text-muted-foreground">Mọi khoản thu, chi, nợ và chuyển tiền sẽ hiện ở đây.</p>
              <button
                type="button"
                onClick={() => openNew()}
                className="mt-1 flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                <Plus className="size-4" /> Thêm giao dịch
              </button>
            </div>
          )}
          {recent.data.map((t) => (
            <TxRow key={t.id} tx={t} onClick={() => openDetail(t)} />
          ))}
        </div>
      </section>
    </div>
  );
}

function MiniStat({
  label, value, href, tone,
}: { label: string; value: number; href?: string; tone?: "danger" }) {
  const body = (
    <>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-sm font-semibold tabular-nums sm:text-base", tone === "danger" && value > 0 && "text-rose-600")}>
        {formatVnd(value)}
      </p>
    </>
  );
  const cls = "rounded-3xl bg-card p-4 ring-1 ring-border";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:bg-accent")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
