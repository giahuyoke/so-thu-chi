"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/kit/ConfirmDialog";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { Segmented } from "@/components/kit/Segmented";
import { CategoryDialog, PALETTE } from "@/components/settings/CategoryDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Category, Member } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { moveCategory, runRecompute, savedMessage, updateCategory, updateMembers } from "@/lib/data/repo";
import { useAuth } from "@/lib/auth/AuthProvider";
import { clearDemoData } from "@/lib/data/backend";
import { useTheme, type ThemeChoice } from "@/lib/theme";
import { cn } from "@/lib/utils";

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "light", label: "Sáng" },
  { value: "dark", label: "Tối" },
  { value: "system", label: "Theo máy" },
];

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Cài đặt</h1>
      <MembersCard />
      <CategoriesCard />
      <AppearanceCard />
      <RecomputeCard />
      <DemoCard />
    </div>
  );
}

function MembersCard() {
  const { members } = useData();
  const [draft, setDraft] = useState<Member[] | null>(null);
  const list = draft ?? Object.values(members);
  const [saving, setSaving] = useState(false);

  const update = (email: string, patch: Partial<Member>) =>
    setDraft(list.map((m) => (m.email === email ? { ...m, ...patch } : m)));

  async function save() {
    if (list.some((m) => !m.name.trim())) {
      toast.error("Tên không được để trống");
      return;
    }
    setSaving(true);
    try {
      toast.success(savedMessage(await updateMembers(list.map((m) => ({ ...m, name: m.name.trim() })))));
      setDraft(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thành viên</CardTitle>
        <CardDescription>Màu của mỗi người hiện thành chấm nhỏ trên giao dịch họ nhập.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {list.map((m) => (
          <div key={m.email} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: m.color }} />
              <Input
                aria-label={`Tên của ${m.email}`}
                value={m.name}
                onChange={(e) => update(m.email, { name: e.target.value })}
                className="max-w-56"
              />
              <span className="truncate text-xs text-muted-foreground">{m.email}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pl-5">
              {PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Màu ${c} cho ${m.name}`}
                  onClick={() => update(m.email, { color: c })}
                  className={cn("size-6 rounded-full ring-offset-2 ring-offset-background", m.color === c && "ring-2 ring-foreground")}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        ))}
        {draft && (
          <div className="flex gap-2">
            <Button onClick={save} disabled={saving}>
              {saving ? "Đang lưu…" : "Lưu thành viên"}
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Hủy
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CategoriesCard() {
  const { categories } = useData();
  const [kind, setKind] = useState<Category["kind"]>("expense");
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const list = categories.filter((c) => c.kind === kind).sort((a, b) => a.order - b.order);

  async function run(p: Promise<unknown> | null) {
    if (!p) return;
    try {
      await p;
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hạng mục</CardTitle>
        <CardDescription>Hạng mục đã ẩn không hiện khi nhập giao dịch mới, nhưng giao dịch cũ vẫn giữ.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Segmented
            options={[
              { value: "expense", label: "Chi" },
              { value: "income", label: "Thu" },
            ]}
            value={kind}
            onChange={setKind}
            className="w-40"
          />
          <Button size="sm" onClick={() => setEditing("new")}>
            Thêm hạng mục
          </Button>
        </div>
        <div className="divide-y rounded-lg border">
          {list.map((c, i) => (
            <div key={c.id} className={cn("flex items-center gap-2 px-2 py-1.5", c.hidden && "opacity-50")}>
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: `${c.color}1f`, color: c.color }}
              >
                <DynamicIcon name={c.icon} className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                {c.name}
                {c.hidden && <span className="text-xs text-muted-foreground"> · đã ẩn</span>}
              </span>
              <Button variant="ghost" size="icon-sm" aria-label="Lên" disabled={i === 0} onClick={() => run(moveCategory(categories, c.id, -1))}>
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Xuống"
                disabled={i === list.length - 1}
                onClick={() => run(moveCategory(categories, c.id, 1))}
              >
                <ArrowDown />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Sửa" onClick={() => setEditing(c)}>
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={c.hidden ? "Hiện" : "Ẩn"}
                disabled={c.system}
                title={c.system ? "Hạng mục hệ thống không ẩn được" : undefined}
                onClick={() => run(updateCategory(c.id, { hidden: !c.hidden }))}
              >
                {c.hidden ? <Eye /> : <EyeOff />}
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
      {editing && (
        <CategoryDialog
          category={editing === "new" ? null : editing}
          kind={kind}
          nextOrder={list.length ? Math.max(...list.map((c) => c.order)) + 1 : 0}
          onClose={() => setEditing(null)}
        />
      )}
    </Card>
  );
}

function AppearanceCard() {
  const [theme, setTheme] = useTheme();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Giao diện</CardTitle>
      </CardHeader>
      <CardContent>
        <Segmented options={THEMES} value={theme} onChange={setTheme} className="max-w-xs" />
      </CardContent>
    </Card>
  );
}

function RecomputeCard() {
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<string[] | null>(null);

  async function run() {
    try {
      const changes = await runRecompute();
      setResult(changes);
      toast.success(changes.length ? `Đã sửa ${changes.length} chỗ lệch` : "Số liệu đã khớp, không có gì cần sửa");
    } catch (e) {
      toast.error(`Tính lại không thành công: ${(e as Error).message}`);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tính lại số dư</CardTitle>
        <CardDescription>
          Tính lại số dư các nguồn tiền, thống kê và số đã trả của khoản nợ từ toàn bộ giao dịch. Dùng khi nghi số liệu bị lệch.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button variant="outline" onClick={() => setConfirming(true)}>
          Tính lại số dư
        </Button>
        {result && (
          <div className="rounded-lg bg-muted/60 p-3 text-sm">
            {result.length === 0 ? (
              <p>Mọi số liệu đều khớp.</p>
            ) : (
              <ul className="list-disc space-y-0.5 pl-5">
                {result.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Tính lại số dư?"
        description="App sẽ đọc toàn bộ giao dịch và sửa các số liệu bị lệch. Việc này an toàn và không xóa giao dịch nào."
        confirmLabel="Tính lại"
        onConfirm={run}
      />
    </Card>
  );
}

function DemoCard() {
  const { mode } = useAuth();
  const [confirming, setConfirming] = useState(false);
  if (mode !== "demo") return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dữ liệu dùng thử</CardTitle>
        <CardDescription>Xóa toàn bộ dữ liệu của bản dùng thử trên trình duyệt này để bắt đầu lại từ đầu.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" onClick={() => setConfirming(true)}>
          Xóa dữ liệu dùng thử
        </Button>
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Xóa dữ liệu dùng thử?"
        description="Mọi nguồn tiền, giao dịch và khoản nợ của bản dùng thử sẽ bị xóa. Sổ thật không bị ảnh hưởng."
        confirmLabel="Xóa"
        destructive
        onConfirm={() => {
          clearDemoData();
          window.location.reload();
        }}
      />
    </Card>
  );
}
