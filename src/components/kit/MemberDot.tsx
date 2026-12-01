"use client";

import { cn } from "@/lib/utils";
import { useData } from "@/lib/data/DataProvider";

export function MemberDot({ email, className }: { email: string; className?: string }) {
  const { members } = useData();
  const m = members[email];
  return (
    <span
      title={m?.name ?? email}
      className={cn("inline-block size-2.5 shrink-0 rounded-full", className)}
      style={{ backgroundColor: m?.color ?? "#94a3b8" }}
    />
  );
}
