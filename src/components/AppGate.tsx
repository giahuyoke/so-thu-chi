"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { TxEntryProvider } from "@/components/tx/TxEntryProvider";
import { useAuth } from "@/lib/auth/AuthProvider";
import { DataProvider, useData } from "@/lib/data/DataProvider";
import { purgeExpired } from "@/lib/data/repo";

function FullScreenMessage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center p-4 text-muted-foreground">{children}</div>;
}

export function AppGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-out" || status === "denied") router.replace("/login");
  }, [status, router]);

  if (status !== "allowed") return <FullScreenMessage>Đang tải…</FullScreenMessage>;
  return (
    <DataProvider>
      <SetupGate>{children}</SetupGate>
    </DataProvider>
  );
}

function SetupGate({ children }: { children: ReactNode }) {
  const { sources, loading, error } = useData();
  const router = useRouter();
  const needsSetup = !loading && !error && sources.length === 0;
  const ready = !loading && !error && !needsSetup;

  useEffect(() => {
    if (needsSetup) router.replace("/setup");
  }, [needsSetup, router]);

  useEffect(() => {
    if (ready) purgeExpired().catch(() => {});
  }, [ready]);

  if (error) return <FullScreenMessage>Không tải được dữ liệu: {error.message}</FullScreenMessage>;
  if (!ready) return <FullScreenMessage>Đang tải…</FullScreenMessage>;
  return (
    <TxEntryProvider>
      <AppShell>{children}</AppShell>
    </TxEntryProvider>
  );
}
