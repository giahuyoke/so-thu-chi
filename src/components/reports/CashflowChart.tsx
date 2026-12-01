"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompactVnd, formatVnd } from "@/domain/money";
import type { SeriesPoint } from "@/domain/reports";

/** Cặp màu đã kiểm tra bằng validator (CVD ΔE 10,2, đạt cả nền sáng và tối). */
export const INCOME_COLOR = "#0d9488";
export const EXPENSE_COLOR = "#e11d48";

function Legend() {
  return (
    <div className="flex gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm" style={{ backgroundColor: INCOME_COLOR }} /> Thu
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm" style={{ backgroundColor: EXPENSE_COLOR }} /> Chi
      </span>
    </div>
  );
}

interface TipProps {
  active?: boolean;
  label?: string | number;
  payload?: { payload: SeriesPoint }[];
}

function Tip({ active, payload }: TipProps) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 font-medium">{p.label}</p>
      <p className="flex items-center gap-1.5">
        <span className="size-2 rounded-sm" style={{ backgroundColor: INCOME_COLOR }} /> Thu:{" "}
        <b className="tabular-nums">{formatVnd(p.income)}</b>
      </p>
      <p className="flex items-center gap-1.5">
        <span className="size-2 rounded-sm" style={{ backgroundColor: EXPENSE_COLOR }} /> Chi:{" "}
        <b className="tabular-nums">{formatVnd(p.expense)}</b>
      </p>
    </div>
  );
}

export function CashflowChart({ series }: { series: SeriesPoint[] }) {
  const dense = series.length > 12;
  return (
    <div className="space-y-2">
      <Legend />
      <div className="h-56 w-full sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} barGap={2} barCategoryGap={dense ? "20%" : "30%"} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              interval={dense ? "preserveStartEnd" : 0}
              tick={{ fontSize: 11, fill: "currentColor", opacity: 0.6 }}
            />
            <YAxis
              width={44}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatCompactVnd(v)}
              tick={{ fontSize: 11, fill: "currentColor", opacity: 0.6 }}
            />
            <Tooltip content={<Tip />} cursor={{ fill: "currentColor", fillOpacity: 0.06 }} />
            <Bar dataKey="income" name="Thu" fill={INCOME_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="expense" name="Chi" fill={EXPENSE_COLOR} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-xs text-muted-foreground">Xem dạng bảng</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="w-full text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 text-left font-medium">Kỳ</th>
                <th className="py-1 text-right font-medium">Thu</th>
                <th className="py-1 text-right font-medium">Chi</th>
              </tr>
            </thead>
            <tbody>
              {series
                .filter((p) => p.income || p.expense)
                .map((p) => (
                  <tr key={p.key} className="border-t">
                    <td className="py-1">{p.label}</td>
                    <td className="py-1 text-right">{formatVnd(p.income)}</td>
                    <td className="py-1 text-right">{formatVnd(p.expense)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
