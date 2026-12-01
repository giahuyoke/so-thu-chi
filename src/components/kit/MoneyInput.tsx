"use client";

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { formatVndInput } from "@/domain/money";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
};

export function MoneyInput({ value, onChange, className, ...props }: Props) {
  return (
    <div className="relative">
      <Input
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(formatVndInput(e.target.value))}
        className={cn("pr-8 text-right tabular-nums", className)}
        {...props}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
        đ
      </span>
    </div>
  );
}
