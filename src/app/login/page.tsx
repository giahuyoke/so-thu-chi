"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/AuthProvider";

export default function LoginPage() {
  const { status, signIn } = useAuth();
  const router = useRouter();
  const [denied, setDenied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setDenied(sessionStorage.getItem("so-thu-chi:denied"));
    } catch {}
  }, [status]);

  useEffect(() => {
    if (status === "allowed") router.replace("/");
  }, [status, router]);

  async function handleSignIn() {
    setError(null);
    try {
      sessionStorage.removeItem("so-thu-chi:denied");
    } catch {}
    setDenied(null);
    try {
      await signIn();
    } catch {
      setError("Đăng nhập không thành công, vui lòng thử lại.");
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-center text-2xl">Sổ thu chi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {denied !== null && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              Tài khoản {denied} không có quyền truy cập.
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" size="lg" onClick={handleSignIn} disabled={status === "loading"}>
            Đăng nhập bằng Google
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
