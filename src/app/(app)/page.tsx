"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatVnd } from "@/domain/money";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSources } from "@/lib/data/hooks";

export default function HomePage() {
  const { user, signOut } = useAuth();
  const { data: sources } = useSources();
  const active = sources.filter((s) => !s.archived);
  const total = active.reduce((sum, s) => sum + s.balance, 0);

  return (
    <main className="mx-auto w-full max-w-md space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Sổ thu chi</h1>
        <Button variant="ghost" size="sm" onClick={signOut}>
          Đăng xuất
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">Xin chào {user?.displayName ?? user?.email}</p>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">Tổng số dư</CardTitle>
          <p className="text-3xl font-bold">{formatVnd(total)}</p>
        </CardHeader>
        <CardContent className="space-y-2">
          {active.map((s) => (
            <div key={s.id} className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}
              </span>
              <span className="font-medium tabular-nums">{formatVnd(s.balance)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
