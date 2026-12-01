"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays, ChartColumn, HandCoins, LayoutDashboard, ListOrdered, LogOut, Menu, Plus, Settings, Trash2, Wallet, WifiOff,
  type LucideIcon,
} from "lucide-react";
import { Sheet } from "@/components/kit/Sheet";
import { useTxEntry } from "@/components/tx/TxEntryProvider";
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

/** Vòng tròn chữ cái đầu tên, nền màu của thành viên. */
export function Avatar({ name, color, className }: { name: string; color?: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white",
        className,
      )}
      style={{ backgroundColor: color ?? "#a8a29e" }}
      aria-hidden="true"
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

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
  const me = members[email];
  const myName = me?.name ?? user?.displayName ?? "Bạn";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const moreActive = MORE.some((m) => isActive(m.href));

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 border-r bg-sidebar px-4 py-5 md:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2">
          <Image src="/icons/icon-192.png" alt="" width={36} height={36} className="rounded-xl" />
          <span className="text-lg font-semibold tracking-tight">Sổ thu chi</span>
        </Link>

        <button
          type="button"
          onClick={() => openNew()}
          className="flex h-11 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98]"
        >
          <Plus className="size-4" /> Giao dịch mới
          <kbd className="ml-auto rounded-md bg-primary-foreground/10 px-1.5 text-[10px] font-medium">N</kbd>
        </button>

        <nav className="space-y-1">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                  active
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <item.icon className="size-[18px]" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          {!online && (
            <p className="flex items-center gap-2 rounded-xl bg-amber-100 px-3 py-2 text-xs text-amber-900">
              <WifiOff className="size-3.5" /> Đang offline
            </p>
          )}
          <div className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-border">
            <Avatar name={myName} color={me?.color} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{myName}</p>
              <p className="truncate text-xs text-muted-foreground">{demo ? "Bản dùng thử" : email}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              aria-label={signOutLabel}
              title={signOutLabel}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="md:pl-64">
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
        <main className="mx-auto w-full max-w-5xl px-4 pt-5 pb-32 md:px-8 md:pt-8 md:pb-12">{children}</main>
      </div>

      <nav
        aria-label="Menu chính"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-around rounded-full bg-stone-900 px-2 py-2 shadow-lg shadow-stone-900/20 md:hidden dark:bg-stone-800"
      >
        {MOBILE_LEFT.map((item) => (
          <MobileLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
        <button
          type="button"
          aria-label="Thêm giao dịch"
          onClick={() => openNew()}
          className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform active:scale-95"
        >
          <Plus className="size-6" strokeWidth={2.5} />
        </button>
        <MobileLink item={MOBILE_RIGHT} active={isActive(MOBILE_RIGHT.href)} />
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-label="Thêm mục"
          className={cn(
            "flex size-11 flex-col items-center justify-center rounded-full",
            moreActive ? "text-primary" : "text-stone-400",
          )}
        >
          <Menu className="size-5" />
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="Thêm">
        <div className="grid grid-cols-3 gap-2">
          {MORE.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMoreOpen(false)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-2xl p-3 text-xs transition-colors",
                isActive(item.href) ? "bg-primary font-semibold text-primary-foreground" : "bg-muted hover:bg-accent",
              )}
            >
              <item.icon className="size-5" /> {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="flex flex-col items-center gap-2 rounded-2xl bg-muted p-3 text-xs hover:bg-accent"
          >
            <LogOut className="size-5" /> {signOutLabel}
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
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex size-11 items-center justify-center rounded-full transition-colors",
        active ? "bg-white/10 text-primary" : "text-stone-400 hover:text-stone-200",
      )}
    >
      <item.icon className="size-5" />
    </Link>
  );
}
