"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays, ChartColumn, HandCoins, LayoutDashboard, ListOrdered, LogOut, Menu, Plus, Settings, Trash2, Wallet, WifiOff,
  type LucideIcon,
} from "lucide-react";
import { MemberDot } from "@/components/kit/MemberDot";
import { Sheet } from "@/components/kit/Sheet";
import { useTxEntry } from "@/components/tx/TxEntryProvider";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useData } from "@/lib/data/DataProvider";
import { useOnline } from "@/lib/useOnline";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/lich", label: "Lịch", icon: CalendarDays },
  { href: "/bao-cao", label: "Báo cáo", icon: ChartColumn },
  { href: "/giao-dich", label: "Giao dịch", icon: ListOrdered },
  { href: "/khoan-no", label: "Khoản nợ", icon: HandCoins },
  { href: "/nguon-tien", label: "Nguồn tiền", icon: Wallet },
  { href: "/thung-rac", label: "Thùng rác", icon: Trash2 },
  { href: "/cai-dat", label: "Cài đặt", icon: Settings },
];

const byHref = (href: string) => NAV.find((n) => n.href === href)!;
/** Menu dưới đáy điện thoại: Tổng quan, Lịch, [+], Báo cáo, Thêm. */
const MOBILE_LEFT = [byHref("/"), byHref("/lich")];
const MOBILE_RIGHT = byHref("/bao-cao");
const MORE = ["/giao-dich", "/khoan-no", "/nguon-tien", "/thung-rac", "/cai-dat"].map(byHref);

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { openNew } = useTxEntry();
  const { user, mode, signOut } = useAuth();
  const demo = mode === "demo";
  const signOutLabel = demo ? "Thoát dùng thử" : "Đăng xuất";
  const { members } = useData();
  const online = useOnline();
  const [moreOpen, setMoreOpen] = useState(false);
  const email = user?.email ?? "";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="min-h-dvh bg-muted/30">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-background p-4 md:flex">
        <div className="mb-6 px-2 text-lg font-semibold">Sổ thu chi</div>
        <Button className="mb-4" onClick={() => openNew()}>
          <Plus /> Giao dịch
          <kbd className="ml-auto rounded border border-primary-foreground/30 px-1 text-[10px] opacity-70">N</kbd>
        </Button>
        <nav className="space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive(item.href)
                  ? "bg-primary/20 font-medium text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-2">
          {!online && (
            <p className="flex items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900">
              <WifiOff className="size-3.5" /> Đang offline
            </p>
          )}
          <div className="flex items-center gap-2 px-3 text-sm">
            <MemberDot email={email} />
            <span className="truncate">{members[email]?.name ?? user?.displayName}</span>
          </div>
          <Button variant="ghost" className="w-full justify-start" onClick={signOut}>
            <LogOut /> {signOutLabel}
          </Button>
        </div>
      </aside>

      <div className="md:pl-60">
        {demo && (
          <div className="sticky top-0 z-30 flex items-center justify-center gap-3 bg-primary px-4 py-1.5 text-xs text-primary-foreground">
            <span>Bản dùng thử: dữ liệu chỉ lưu trên trình duyệt này.</span>
            <button type="button" onClick={signOut} className="font-semibold underline underline-offset-2">
              Thoát
            </button>
          </div>
        )}
        {!online && (
          <div className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-amber-100 px-4 py-1.5 text-xs text-amber-900 md:hidden">
            <WifiOff className="size-3.5" /> Đang offline, dữ liệu sẽ đồng bộ khi có mạng
          </div>
        )}
        <main className="mx-auto w-full max-w-5xl px-4 pt-4 pb-28 md:px-8 md:pt-8 md:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        {MOBILE_LEFT.map((item) => (
          <MobileLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label="Thêm giao dịch"
            onClick={() => openNew()}
            className="-mt-6 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg"
          >
            <Plus className="size-6" />
          </button>
        </div>
        <MobileLink item={MOBILE_RIGHT} active={isActive(MOBILE_RIGHT.href)} />
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground"
        >
          <Menu className="size-5" /> Thêm
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="Thêm">
        <div className="space-y-1">
          {MORE.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted",
                isActive(item.href) && "bg-primary/20 font-medium",
              )}
            >
              <item.icon className="size-4" /> {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted"
          >
            <LogOut className="size-4" /> {signOutLabel}
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function MobileLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        "flex flex-col items-center gap-0.5 py-2 text-[11px]",
        active ? "font-medium text-amber-700 dark:text-amber-400" : "text-muted-foreground",
      )}
    >
      <item.icon className="size-5" />
      {item.label}
    </Link>
  );
}
