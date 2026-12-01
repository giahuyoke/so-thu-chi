"use client";

import type { ReactNode } from "react";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { MemberDot } from "@/components/kit/MemberDot";
import { describeTx } from "@/domain/describe";
import { formatVnd } from "@/domain/money";
import type { Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { cn } from "@/lib/utils";

export function TxRow({ tx, onClick, footer }: { tx: Transaction; onClick?: () => void; footer?: ReactNode }) {
  const { lookups } = useData();
  const v = describeTx(tx, lookups);
  const amountText =
    tx.type === "transfer" ? formatVnd(v.signedAmount) : `${v.signedAmount > 0 ? "+" : ""}${formatVnd(v.signedAmount)}`;
  const body = (
    <>
      <span
        className="relative flex size-10 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${v.color}1f`, color: v.color }}
      >
        <DynamicIcon name={v.icon} className="size-5" />
        <MemberDot email={tx.createdBy} className="absolute -right-0.5 -bottom-0.5 ring-2 ring-background" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{v.title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {v.subtitle}
          {tx.note ? ` · ${tx.note}` : ""}
        </span>
        {footer}
      </span>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            "block font-semibold tabular-nums",
            v.direction === "in" && "text-emerald-600",
            v.direction === "out" && "text-rose-600",
          )}
        >
          {amountText}
        </span>
        {v.fee > 0 && <span className="block text-xs text-muted-foreground">phí {formatVnd(v.fee)}</span>}
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, "hover:bg-muted")}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
