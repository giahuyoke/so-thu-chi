"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { NativeSelect } from "@/components/kit/NativeSelect";
import { Segmented } from "@/components/kit/Segmented";
import { TxDayList } from "@/components/tx/TxDayList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMonthVN, monthKey, monthRange, shiftMonth, todayVN } from "@/domain/dates";
import { filterTxs } from "@/domain/filters";
import { formatVnd } from "@/domain/money";
import type { TxType } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useTransactions } from "@/lib/data/hooks";

const TYPE_GROUPS: Record<string, { label: string; types: TxType[] }> = {
  all: { label: "Tất cả loại", types: [] },
  expense: { label: "Chi", types: ["expense"] },
  income: { label: "Thu", types: ["income"] },
  transfer: { label: "Chuyển tiền", types: ["transfer"] },
  debt: { label: "Nợ", types: ["lend", "borrow", "collect", "repay"] },
  adjust: { label: "Điều chỉnh", types: ["adjust"] },
};

export default function TransactionsPage() {
  return (
    <Suspense fallback={null}>
      <TransactionsView />
    </Suspense>
  );
}

function TransactionsView() {
  const params = useSearchParams();
  const { sources, categories, members } = useData();
  const [month, setMonth] = useState(() => monthKey(todayVN()));
  const [mode, setMode] = useState<"month" | "range">("month");
  const [from, setFrom] = useState(() => monthRange(monthKey(todayVN())).start);
  const [to, setTo] = useState(() => todayVN());
  const [group, setGroup] = useState("all");
  const [categoryId, setCategoryId] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  // Bộ lọc nguồn lấy trực tiếp từ URL (?nguon=...) để luôn khớp khi chuyển trang, bấm Back hoặc chia sẻ link.
  const sourceId = params.get("nguon") ?? "";
  function setSourceId(id: string) {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("nguon", id);
    else next.delete("nguon");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }
  const [member, setMember] = useState("");
  const [q, setQ] = useState("");

  const range = useMemo(() => {
    if (mode === "month") return monthRange(month);
    return from <= to ? { start: from, end: to } : { start: to, end: from };
  }, [mode, month, from, to]);
  const { data, loading } = useTransactions(range);
  const list = filterTxs(data, { types: TYPE_GROUPS[group].types, categoryId, sourceId, member, q });
  const income = list.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = list.reduce((s, t) => s + (t.type === "expense" ? t.amount : 0) + (t.fee ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Giao dịch</h1>
        <Segmented
          options={[
            { value: "month", label: "Theo tháng" },
            { value: "range", label: "Khoảng ngày" },
          ]}
          value={mode}
          onChange={setMode}
          className="w-56"
        />
      </div>

      {mode === "month" ? (
        <div className="flex items-center justify-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Tháng trước" onClick={() => setMonth((m) => shiftMonth(m, -1))}>
            <ChevronLeft />
          </Button>
          <span className="min-w-28 text-center text-sm font-medium">{formatMonthVN(month)}</span>
          <Button variant="ghost" size="icon" aria-label="Tháng sau" onClick={() => setMonth((m) => shiftMonth(m, 1))}>
            <ChevronRight />
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
          <Input type="date" aria-label="Từ ngày" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className="w-40" />
          <span className="text-muted-foreground">đến</span>
          <Input type="date" aria-label="Đến ngày" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} className="w-40" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm ghi chú" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8" />
        </div>
        <NativeSelect value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Loại">
          {Object.entries(TYPE_GROUPS).map(([k, g]) => (
            <option key={k} value={k}>{g.label}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Hạng mục">
          <option value="">Tất cả hạng mục</option>
          {(["expense", "income"] as const).map((kind) => (
            <optgroup key={kind} label={kind === "expense" ? "Chi" : "Thu"}>
              {categories
                .filter((c) => c.kind === kind)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </NativeSelect>
        <NativeSelect value={sourceId} onChange={(e) => setSourceId(e.target.value)} aria-label="Nguồn tiền">
          <option value="">Tất cả nguồn</option>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={member} onChange={(e) => setMember(e.target.value)} aria-label="Người nhập">
          <option value="">Mọi người</option>
          {Object.values(members).map((m) => (
            <option key={m.email} value={m.email}>{m.name}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex gap-4 px-2 text-sm tabular-nums">
        <span>Thu: <b className="text-emerald-600">{formatVnd(income)}</b></span>
        <span>Chi: <b className="text-rose-600">{formatVnd(expense)}</b></span>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Đang tải…</p>
      ) : (
        <TxDayList txs={list} emptyText="Không có giao dịch phù hợp" />
      )}
    </div>
  );
}
