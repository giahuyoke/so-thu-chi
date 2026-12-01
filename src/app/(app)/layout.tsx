"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSources } from "@/lib/data/hooks";

function FullScreenMessage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center p-4 text-muted-foreground">{children}</div>;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "signed-out" || status === "denied") router.replace("/login");
  }, [status, router]);

  if (status !== "allowed") return <FullScreenMessage>Đang tải…</FullScreenMessage>;
  return <SetupGate>{children}</SetupGate>;
}

function SetupGate({ children }: { children: ReactNode }) {
  const sources = useSources();
  const router = useRouter();
  const needsSetup = !sources.loading && !sources.error && sources.data.length === 0;

  useEffect(() => {
    if (needsSetup) router.replace("/setup");
  }, [needsSetup, router]);

  if (sources.error) return <FullScreenMessage>Không tải được dữ liệu: {sources.error.message}</FullScreenMessage>;
  if (sources.loading || needsSetup) return <FullScreenMessage>Đang tải…</FullScreenMessage>;
  return <>{children}</>;
}
