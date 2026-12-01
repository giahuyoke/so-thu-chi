"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/AuthProvider";

export default function LoginPage() {
  const { status, deniedEmail, signIn, startDemo } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "allowed") router.replace("/");
  }, [status, router]);

  async function handleSignIn() {
    setError(null);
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
          {deniedEmail !== null && (
            <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              Tài khoản {deniedEmail} không có quyền truy cập.
            </p>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" size="lg" onClick={handleSignIn} disabled={status === "loading"}>
            Đăng nhập bằng Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> hoặc <span className="h-px flex-1 bg-border" />
          </div>
          <Button className="w-full" size="lg" variant="outline" onClick={startDemo}>
            Dùng thử (không cần đăng nhập)
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Bản dùng thử lưu dữ liệu ngay trên trình duyệt này, tách riêng với sổ thật.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
