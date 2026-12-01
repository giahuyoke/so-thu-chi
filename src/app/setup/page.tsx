"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_SOURCES } from "@/domain/defaults";
import { formatVndInput, parseVndInput } from "@/domain/money";
import type { SetupSourceInput } from "@/domain/setup";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSources } from "@/lib/data/hooks";
import { setupBook } from "@/lib/data/repo";

interface Row {
  id: string;
  name: string;
  type: SetupSourceInput["type"];
  balance: string;
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export default function SetupPage() {
  const { status } = useAuth();
  const sources = useSources();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(
    DEFAULT_SOURCES.map((s) => ({ id: s.id, name: s.name, type: s.type, balance: "" })),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (status === "signed-out" || status === "denied") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (!sources.loading && sources.data.length > 0) router.replace("/");
  }, [sources.loading, sources.data.length, router]);

  const update = (i: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function save() {
    const named = rows.filter((r) => r.name.trim());
    const ids = named.map((r) => r.id || slug(r.name));
    if (new Set(ids).size !== ids.length || ids.some((id) => !id)) {
      toast.error("Tên nguồn tiền bị trùng hoặc không hợp lệ");
      return;
    }
    setSaving(true);
    try {
      await setupBook(
        named.map((r, i) => ({ id: ids[i], name: r.name.trim(), type: r.type, openingBalance: parseVndInput(r.balance) })),
      );
      router.replace("/");
    } catch (e) {
      toast.error(`Lưu không thành công: ${(e as Error).message}`);
      setSaving(false);
    }
  }

  if (status !== "allowed") return null;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background p-5">
      <span className="pointer-events-none absolute -top-32 -left-24 size-80 rounded-full bg-primary/30" aria-hidden="true" />
      <Card className="relative w-full max-w-md rounded-[28px] shadow-none ring-1 ring-border">
        <CardHeader>
          <CardTitle>Thiết lập lần đầu</CardTitle>
          <p className="text-sm text-muted-foreground">Nhập số dư hiện tại của từng nguồn tiền.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_9rem] items-end gap-2">
              <div className="space-y-1">
                <Label htmlFor={`name-${i}`}>Tên nguồn</Label>
                <Input id={`name-${i}`} value={r.name} disabled={!!r.id} onChange={(e) => update(i, { name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`bal-${i}`}>Số dư (đ)</Label>
                <Input
                  id={`bal-${i}`}
                  inputMode="numeric"
                  placeholder="0"
                  value={r.balance}
                  onChange={(e) => update(i, { balance: formatVndInput(e.target.value) })}
                />
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setRows((rs) => [...rs, { id: "", name: "", type: "bank", balance: "" }])}
          >
            + Thêm nguồn tiền
          </Button>
          <Button className="w-full" size="lg" onClick={save} disabled={saving}>
            {saving ? "Đang lưu…" : "Bắt đầu sử dụng"}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
