# Sổ thu chi — Giai đoạn 2: Nhập liệu & màn hình chính — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến nền tảng giai đoạn 1 thành app dùng được hằng ngày: khung app responsive, form nhập liệu 4 tab (Chi / Thu / Nợ / Chuyển), Tổng quan, danh sách Giao dịch (lọc, xem, sửa, xóa), Nguồn tiền (thêm, sửa, ẩn, điều chỉnh số dư), Thùng rác (khôi phục, xóa vĩnh viễn, tự dọn sau 30 ngày).

**Architecture:** Giữ nguyên nguyên tắc giai đoạn 1: logic là hàm thuần trong `src/domain/` có test; Firestore chỉ được chạm qua `src/lib/data/` (hooks realtime + `repo.ts` ghi batch). Một `DataProvider` duy nhất nghe `sources`, `categories`, `debts`, `config` và cấp cho mọi màn hình. Một `TxEntryProvider` giữ form nhập liệu và hộp chi tiết giao dịch để mọi màn hình mở được bằng `openNew()` / `openDetail()`.

**Tech Stack:** Next.js 16 (App Router), shadcn/ui bản `base-nova` (Base UI, không phải Radix: dùng prop `render` thay `asChild`), Tailwind 4, Firebase 13, Zod 4, Vitest 5, lucide-react.

**Spec:** `docs/superpowers/specs/2026-12-01-so-thu-chi-design.md` (mục 4, 6, 7).
**Nền:** nhánh `feat/p1-foundation` (plan `2026-12-01-so-thu-chi-p1-foundation.md`). Plan này làm trên nhánh `feat/p2-core` tách từ đó.

**Ngoài phạm vi (giai đoạn 3):** Lịch, Báo cáo (kể cả báo cáo theo nguồn tiền), màn hình Khoản nợ, Cài đặt (màu thành viên, quản lý hạng mục, tính lại số dư), PWA, deploy. Bộ lọc khoảng ngày tùy ý trên màn hình Giao dịch cũng để giai đoạn 3; giai đoạn này lọc theo tháng (nút ‹ ›).

**Quy ước UI:**
- Điện thoại (< 768px): menu dưới đáy gồm Tổng quan, Giao dịch, nút **+** nổi, Nguồn tiền, Thêm (Thùng rác, Đăng xuất). Form và chi tiết mở dạng bottom sheet.
- Máy tính: sidebar trái 240px, nút "+ Giao dịch" (phím tắt `N`), form và chi tiết mở dạng hộp thoại giữa màn hình.
- Thu màu `emerald-600`, chi màu `rose-600`, chuyển tiền / nợ / điều chỉnh màu chữ thường.
- Mỗi giao dịch có icon hạng mục trong vòng tròn màu và chấm màu người nhập ở góc.

---

## Cấu trúc file

```
src/domain/
  dates.ts (sửa, + test)     # thêm weekdayVN, formatDateVN, formatDateTimeVN, shiftMonth, formatMonthVN
  overview.ts (+ test)       # tổng nợ, tiền hiện có, tổng tài sản
  preview.ts (+ test)        # số dư trước/sau giao dịch
  adjust.ts (+ test)         # dựng giao dịch điều chỉnh số dư
  describe.ts (+ test)       # tiêu đề/phụ đề/icon/màu hiển thị một giao dịch
  filters.ts (+ test)        # lọc + nhóm theo ngày
  trash.ts (+ test)          # số ngày còn lại, hết hạn
  debts.ts (+ test)          # khoản nợ đang mở, chặn xóa/khôi phục
  sources.ts (+ test)        # Write[] thêm/sửa nguồn tiền
  form.ts (+ test)           # state form ↔ TxData, validate form
src/lib/data/
  convert.ts                 # Firestore doc → Transaction / Debt
  hooks.ts (viết lại)        # useSnapshot + các hook realtime
  DataProvider.tsx           # context dữ liệu dùng chung
  repo.ts                    # thao tác ghi (tạo/sửa/xóa/khôi phục/dọn rác, nguồn tiền)
src/lib/useOnline.ts
src/components/ui/           # shadcn: dialog, alert-dialog, badge (thêm)
src/components/kit/
  DynamicIcon.tsx  MemberDot.tsx  MoneyInput.tsx  Field.tsx
  NativeSelect.tsx  Segmented.tsx  Sheet.tsx  ConfirmDialog.tsx
src/components/shell/AppShell.tsx
src/components/AppGate.tsx (sửa)
src/components/tx/
  TxEntryProvider.tsx  TxForm.tsx  TxRow.tsx  TxDayList.tsx  TxDetail.tsx
src/components/sources/
  SourceDialog.tsx  AdjustDialog.tsx
src/app/(app)/page.tsx (viết lại: Tổng quan)
src/app/(app)/giao-dich/page.tsx
src/app/(app)/nguon-tien/page.tsx
src/app/(app)/thung-rac/page.tsx
```

---

### Task 1: Thêm component shadcn

**Files:**
- Create: `src/components/ui/dialog.tsx`, `src/components/ui/alert-dialog.tsx`, `src/components/ui/badge.tsx`

- [ ] **Step 1: Cài component**

```bash
npx shadcn@latest add -y dialog alert-dialog badge
```

- [ ] **Step 2: Kiểm tra API đã sinh ra**

Run: `grep -oE '^function \w+' src/components/ui/dialog.tsx src/components/ui/alert-dialog.tsx | tr '\n' ' '`
Expected: có `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`, `AlertDialog`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogFooter`, `AlertDialogAction`, `AlertDialogCancel`.

- [ ] **Step 3: Kiểm tra build**

Run: `npx tsc --noEmit`
Expected: không lỗi.

- [ ] **Step 4: Commit**

```bash
git add src/components/ui package.json package-lock.json
git commit -m "chore(ui): add dialog, alert-dialog, badge components"
```

---

### Task 2: Tiện ích ngày hiển thị

**Files:**
- Modify: `src/domain/dates.ts`
- Test: `src/domain/dates.test.ts`

- [ ] **Step 1: Thêm test vào cuối `src/domain/dates.test.ts`** (và thêm các tên mới vào dòng import đầu file: `formatDateTimeVN, formatDateVN, formatMonthVN, shiftMonth, weekdayVN`)

```ts
describe("định dạng hiển thị", () => {
  it("thứ trong tuần", () => {
    expect(weekdayVN("2026-12-01")).toBe("Thứ Ba");
    expect(weekdayVN("2026-12-06")).toBe("Chủ nhật");
  });
  it("ngày dd/MM/yyyy", () => {
    expect(formatDateVN("2026-12-01")).toBe("01/12/2026");
  });
  it("giờ phút theo giờ Việt Nam", () => {
    expect(formatDateTimeVN(new Date("2026-12-01T07:30:00Z"))).toBe("14:30 01/12/2026");
    expect(formatDateTimeVN(new Date("2026-12-01T17:05:00Z"))).toBe("00:05 02/12/2026");
  });
  it("tên tháng", () => {
    expect(formatMonthVN("2026-03")).toBe("Tháng 3/2026");
  });
});

describe("shiftMonth", () => {
  it("lùi/tiến qua ranh giới năm", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-05", 0)).toBe("2026-05");
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/dates.test.ts`
Expected: FAIL, các hàm mới chưa được export.

- [ ] **Step 3: Thêm vào cuối `src/domain/dates.ts`**

```ts
const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export function weekdayVN(date: string): string {
  return WEEKDAYS[parseDateKey(date).getUTCDay()];
}

export function formatDateVN(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTimeVN(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("hour")}:${get("minute")} ${get("day")}/${get("month")}/${get("year")}`;
}

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  return toDateKey(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7);
}

export function formatMonthVN(month: string): string {
  const [y, m] = month.split("-");
  return `Tháng ${Number(m)}/${y}`;
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/dates.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/dates.ts src/domain/dates.test.ts
git commit -m "feat(domain): Vietnamese display formats for dates and months"
```

---

### Task 3: Tổng quan tài sản và xem trước số dư

**Files:**
- Create: `src/domain/overview.ts`, `src/domain/preview.ts`, `src/domain/adjust.ts`
- Test: `src/domain/overview.test.ts`, `src/domain/preview.test.ts`, `src/domain/adjust.test.ts`

- [ ] **Step 1: Viết `src/domain/overview.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { cashOnHand, debtTotals, totalAssets } from "./overview";
import type { Debt } from "./types";

const debt = (p: Partial<Debt>): Debt => ({
  id: "d", direction: "lend", person: "A", principal: 0, paid: 0, date: "2026-12-01",
  dueDate: null, note: "", deleted: false, createdBy: "x", createdAt: new Date(0), ...p,
});

const debts = [
  debt({ id: "a", direction: "lend", principal: 1000000, paid: 500000 }),
  debt({ id: "b", direction: "borrow", principal: 3000000, paid: 0 }),
  debt({ id: "c", direction: "lend", principal: 9000000, deleted: true }),
  debt({ id: "d", direction: "lend", principal: 200000, paid: 200000 }),
];
const sources = [{ balance: 10000000 }, { balance: 5000000 }, { balance: 3000000 }];

describe("overview", () => {
  it("tổng số còn lại của khoản cho mượn / đi vay, bỏ khoản đã xóa", () => {
    expect(debtTotals(debts)).toEqual({ lent: 500000, borrowed: 3000000 });
  });
  it("tiền hiện có = tổng số dư mọi nguồn", () => {
    expect(cashOnHand(sources)).toBe(18000000);
  });
  it("tổng tài sản = tiền hiện có + đang cho mượn − đang đi vay", () => {
    expect(totalAssets(sources, debts)).toBe(18000000 + 500000 - 3000000);
  });
});
```

- [ ] **Step 2: Viết `src/domain/preview.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { previewBalances } from "./preview";
import { computeEffects } from "./effects";

const sources = [
  { id: "vietinbank", name: "VietinBank", balance: 10000000 },
  { id: "lpbank", name: "LPBank", balance: 5000000 },
  { id: "tien-mat", name: "Tiền mặt", balance: 3000000 },
];

describe("previewBalances", () => {
  it("chỉ liệt kê nguồn bị ảnh hưởng, theo thứ tự nguồn", () => {
    const eff = computeEffects({
      type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vietinbank", toSourceId: "tien-mat",
      date: "2026-12-01", note: "",
    });
    expect(previewBalances(sources, eff)).toEqual([
      { id: "vietinbank", name: "VietinBank", before: 10000000, after: 7998900 },
      { id: "tien-mat", name: "Tiền mặt", before: 3000000, after: 5000000 },
    ]);
  });
  it("không có ảnh hưởng thì trả về rỗng", () => {
    expect(previewBalances(sources, {})).toEqual([]);
  });
});
```

- [ ] **Step 3: Viết `src/domain/adjust.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { buildAdjust } from "./adjust";

describe("buildAdjust", () => {
  it("tạo giao dịch adjust bằng chênh lệch", () => {
    expect(buildAdjust({ id: "tien-mat", balance: 3000000 }, 2950000, "2026-12-01", "Kiểm két")).toEqual({
      type: "adjust", amount: -50000, fee: 0, toSourceId: "tien-mat", date: "2026-12-01", note: "Kiểm két",
    });
  });
  it("không chênh lệch thì trả về null", () => {
    expect(buildAdjust({ id: "x", balance: 100 }, 100, "2026-12-01")).toBeNull();
  });
});
```

- [ ] **Step 4: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/overview.test.ts src/domain/preview.test.ts src/domain/adjust.test.ts`
Expected: FAIL, thiếu module.

- [ ] **Step 5: Viết `src/domain/overview.ts`**

```ts
import { debtRemaining, type Debt, type Source } from "./types";

export interface DebtTotals {
  lent: number;
  borrowed: number;
}

export function debtTotals(debts: Debt[]): DebtTotals {
  let lent = 0;
  let borrowed = 0;
  for (const d of debts) {
    if (d.deleted) continue;
    const remaining = Math.max(0, debtRemaining(d));
    if (d.direction === "lend") lent += remaining;
    else borrowed += remaining;
  }
  return { lent, borrowed };
}

export function cashOnHand(sources: Pick<Source, "balance">[]): number {
  return sources.reduce((sum, s) => sum + s.balance, 0);
}

export function totalAssets(sources: Pick<Source, "balance">[], debts: Debt[]): number {
  const { lent, borrowed } = debtTotals(debts);
  return cashOnHand(sources) + lent - borrowed;
}
```

- [ ] **Step 6: Viết `src/domain/preview.ts`**

```ts
import type { Effects } from "./effects";
import type { Source } from "./types";

export interface BalancePreview {
  id: string;
  name: string;
  before: number;
  after: number;
}

export function previewBalances(
  sources: Pick<Source, "id" | "name" | "balance">[],
  effects: Effects,
): BalancePreview[] {
  return sources
    .filter((s) => effects[`sources/${s.id}`]?.balance)
    .map((s) => ({
      id: s.id,
      name: s.name,
      before: s.balance,
      after: s.balance + effects[`sources/${s.id}`].balance,
    }));
}
```

- [ ] **Step 7: Viết `src/domain/adjust.ts`**

```ts
import type { Source, TxData } from "./types";

export function buildAdjust(
  source: Pick<Source, "id" | "balance">,
  actualBalance: number,
  date: string,
  note = "",
): TxData | null {
  const diff = actualBalance - source.balance;
  if (diff === 0) return null;
  return { type: "adjust", amount: diff, fee: 0, toSourceId: source.id, date, note };
}
```

- [ ] **Step 8: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/overview.test.ts src/domain/preview.test.ts src/domain/adjust.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/domain/overview.* src/domain/preview.* src/domain/adjust.*
git commit -m "feat(domain): asset totals, balance preview, balance adjustment"
```

---

### Task 4: Mô tả giao dịch để hiển thị

**Files:**
- Create: `src/domain/describe.ts`
- Test: `src/domain/describe.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { describeTx, TX_LABEL, type Lookups } from "./describe";

const lookups: Lookups = {
  sources: { vtb: { name: "VietinBank" }, tm: { name: "Tiền mặt" } },
  categories: { "an-uong": { name: "Ăn uống", icon: "UtensilsCrossed", color: "#f97316" } },
  debts: { d1: { person: "Bạn A" } },
};
const base = { fee: 0, date: "2026-12-01", note: "" };

describe("describeTx", () => {
  it("chi tiêu: tên hạng mục, nguồn, chiều ra, số âm", () => {
    expect(describeTx({ ...base, type: "expense", amount: 60000, fromSourceId: "tm", categoryId: "an-uong" }, lookups)).toEqual({
      title: "Ăn uống", subtitle: "Tiền mặt", icon: "UtensilsCrossed", color: "#f97316",
      direction: "out", signedAmount: -60000, fee: 0,
    });
  });

  it("chuyển tiền: hai nguồn, trung tính, giữ phí", () => {
    const v = describeTx({ ...base, type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vtb", toSourceId: "tm" }, lookups);
    expect(v).toMatchObject({
      title: "Chuyển tiền", subtitle: "VietinBank → Tiền mặt", icon: "ArrowLeftRight",
      direction: "neutral", signedAmount: 2000000, fee: 1100,
    });
  });

  it("nhận trả nợ: tên người và nguồn nhận", () => {
    const v = describeTx({ ...base, type: "collect", amount: 500000, toSourceId: "vtb", debtId: "d1" }, lookups);
    expect(v).toMatchObject({ title: "Bạn A trả nợ", subtitle: "Bạn A → VietinBank", icon: "HandCoins", signedAmount: 500000 });
  });

  it("cho mượn: số âm, hướng tới người mượn", () => {
    const v = describeTx({ ...base, type: "lend", amount: 1000000, fromSourceId: "vtb", debtId: "d1" }, lookups);
    expect(v).toMatchObject({ title: "Cho Bạn A mượn", subtitle: "VietinBank → Bạn A", signedAmount: -1000000 });
  });

  it("điều chỉnh số dư giữ dấu chênh lệch", () => {
    const v = describeTx({ ...base, type: "adjust", amount: -50000, toSourceId: "tm" }, lookups);
    expect(v).toMatchObject({ title: "Điều chỉnh số dư", subtitle: "Tiền mặt", icon: "Scale", signedAmount: -50000 });
  });

  it("tham chiếu không tồn tại hiện dấu ?", () => {
    const v = describeTx({ ...base, type: "expense", amount: 1, fromSourceId: "zz", categoryId: "zz" }, lookups);
    expect(v).toMatchObject({ title: "?", subtitle: "?", icon: "CircleHelp" });
  });

  it("có nhãn tiếng Việt cho mọi loại", () => {
    expect(Object.keys(TX_LABEL)).toHaveLength(8);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/describe.test.ts`
Expected: FAIL, thiếu module.

- [ ] **Step 3: Viết `src/domain/describe.ts`**

```ts
import type { Category, Debt, Source, TxData, TxType } from "./types";

export type Direction = "in" | "out" | "neutral";

export interface TxView {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  direction: Direction;
  signedAmount: number;
  fee: number;
}

export interface Lookups {
  sources: Record<string, Pick<Source, "name">>;
  categories: Record<string, Pick<Category, "name" | "icon" | "color">>;
  debts: Record<string, Pick<Debt, "person">>;
}

export const TX_LABEL: Record<TxType, string> = {
  expense: "Chi",
  income: "Thu",
  transfer: "Chuyển tiền",
  lend: "Cho mượn",
  borrow: "Đi vay",
  collect: "Nhận trả nợ",
  repay: "Trả nợ",
  adjust: "Điều chỉnh số dư",
};

const NEUTRAL = "#64748b";

export function describeTx(tx: TxData, l: Lookups): TxView {
  const src = (id?: string) => (id && l.sources[id]?.name) || "?";
  const person = (tx.debtId && l.debts[tx.debtId]?.person) || "?";
  const category = tx.categoryId ? l.categories[tx.categoryId] : undefined;
  const base = { fee: tx.fee ?? 0, color: NEUTRAL, direction: "neutral" as Direction };

  switch (tx.type) {
    case "expense":
      return {
        ...base, title: category?.name ?? "?", subtitle: src(tx.fromSourceId), icon: category?.icon ?? "CircleHelp",
        color: category?.color ?? NEUTRAL, direction: "out", signedAmount: -tx.amount,
      };
    case "income":
      return {
        ...base, title: category?.name ?? "?", subtitle: src(tx.toSourceId), icon: category?.icon ?? "CircleHelp",
        color: category?.color ?? NEUTRAL, direction: "in", signedAmount: tx.amount,
      };
    case "transfer":
      return {
        ...base, title: "Chuyển tiền", subtitle: `${src(tx.fromSourceId)} → ${src(tx.toSourceId)}`,
        icon: "ArrowLeftRight", signedAmount: tx.amount,
      };
    case "lend":
      return { ...base, title: `Cho ${person} mượn`, subtitle: `${src(tx.fromSourceId)} → ${person}`, icon: "HandCoins", signedAmount: -tx.amount };
    case "borrow":
      return { ...base, title: `Vay ${person}`, subtitle: `${person} → ${src(tx.toSourceId)}`, icon: "HandCoins", signedAmount: tx.amount };
    case "collect":
      return { ...base, title: `${person} trả nợ`, subtitle: `${person} → ${src(tx.toSourceId)}`, icon: "HandCoins", signedAmount: tx.amount };
    case "repay":
      return { ...base, title: `Trả nợ ${person}`, subtitle: `${src(tx.fromSourceId)} → ${person}`, icon: "HandCoins", signedAmount: -tx.amount };
    case "adjust":
      return { ...base, title: "Điều chỉnh số dư", subtitle: src(tx.toSourceId), icon: "Scale", signedAmount: tx.amount };
  }
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/describe.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/describe.*
git commit -m "feat(domain): describe transactions for display"
```

---

### Task 5: Lọc và nhóm giao dịch theo ngày

**Files:**
- Create: `src/domain/filters.ts`
- Test: `src/domain/filters.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { filterTxs, groupByDate } from "./filters";
import type { Transaction, TxData } from "./types";

let n = 0;
const tx = (p: Partial<TxData> & Pick<TxData, "type">, by = "linh@x.com"): Transaction => ({
  amount: 1000, fee: 0, date: "2026-12-01", note: "", ...p,
  id: `t${++n}`, createdBy: by, createdAt: new Date(0), updatedBy: by, updatedAt: new Date(0),
  deletedAt: null, deletedBy: null,
});

const list = [
  tx({ type: "expense", amount: 60000, fromSourceId: "tm", categoryId: "an-uong", note: "Phở bò" }),
  tx({ type: "income", amount: 15000000, toSourceId: "vtb", categoryId: "luong" }, "huy@x.com"),
  tx({ type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vtb", toSourceId: "tm", date: "2026-12-02" }),
  tx({ type: "lend", amount: 500000, fromSourceId: "vtb", debtId: "d1", date: "2026-12-02" }),
];

describe("filterTxs", () => {
  it("không lọc gì thì giữ nguyên", () => {
    expect(filterTxs(list, {})).toHaveLength(4);
  });
  it("lọc theo nhóm loại", () => {
    expect(filterTxs(list, { types: ["lend", "borrow", "collect", "repay"] }).map((t) => t.type)).toEqual(["lend"]);
  });
  it("lọc theo nguồn: khớp cả nguồn gửi và nguồn nhận", () => {
    expect(filterTxs(list, { sourceId: "tm" }).map((t) => t.type)).toEqual(["expense", "transfer"]);
  });
  it("lọc theo hạng mục, người nhập, ghi chú (không phân biệt hoa thường)", () => {
    expect(filterTxs(list, { categoryId: "luong" })).toHaveLength(1);
    expect(filterTxs(list, { member: "huy@x.com" }).map((t) => t.type)).toEqual(["income"]);
    expect(filterTxs(list, { q: "phở" })).toHaveLength(1);
  });
});

describe("groupByDate", () => {
  it("nhóm theo ngày giảm dần, tính tổng thu và chi (gồm phí) mỗi ngày", () => {
    const groups = groupByDate(list);
    expect(groups.map((g) => g.date)).toEqual(["2026-12-02", "2026-12-01"]);
    expect(groups[0]).toMatchObject({ income: 0, expense: 1100 });
    expect(groups[1]).toMatchObject({ income: 15000000, expense: 60000 });
    expect(groups[1].items).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/filters.test.ts`
Expected: FAIL, thiếu module.

- [ ] **Step 3: Viết `src/domain/filters.ts`**

```ts
import type { Transaction, TxData, TxType } from "./types";

export interface TxFilter {
  types?: TxType[];
  categoryId?: string;
  sourceId?: string;
  member?: string;
  q?: string;
}

export function filterTxs<T extends Transaction>(txs: T[], f: TxFilter): T[] {
  const q = f.q?.trim().toLowerCase();
  return txs.filter(
    (t) =>
      (!f.types?.length || f.types.includes(t.type)) &&
      (!f.categoryId || t.categoryId === f.categoryId) &&
      (!f.sourceId || t.fromSourceId === f.sourceId || t.toSourceId === f.sourceId) &&
      (!f.member || t.createdBy === f.member) &&
      (!q || t.note.toLowerCase().includes(q)),
  );
}

export interface DayGroup<T> {
  date: string;
  items: T[];
  income: number;
  expense: number;
}

export function groupByDate<T extends TxData>(txs: T[]): DayGroup<T>[] {
  const map = new Map<string, DayGroup<T>>();
  for (const t of txs) {
    let g = map.get(t.date);
    if (!g) {
      g = { date: t.date, items: [], income: 0, expense: 0 };
      map.set(t.date, g);
    }
    g.items.push(t);
    if (t.type === "income") g.income += t.amount;
    if (t.type === "expense") g.expense += t.amount;
    g.expense += t.fee ?? 0;
  }
  return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/filters.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/filters.*
git commit -m "feat(domain): filter transactions and group by day"
```

---

### Task 6: Thùng rác và ràng buộc khoản nợ

**Files:**
- Create: `src/domain/trash.ts`, `src/domain/debts.ts`
- Test: `src/domain/trash.test.ts`, `src/domain/debts.test.ts`

- [ ] **Step 1: Viết `src/domain/trash.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { daysLeft, isExpired, TRASH_DAYS } from "./trash";

const DAY = 86400000;
const deletedAt = new Date("2026-12-01T00:00:00Z");

describe("trash", () => {
  it("vừa xóa còn đủ 30 ngày", () => {
    expect(TRASH_DAYS).toBe(30);
    expect(daysLeft(deletedAt, deletedAt)).toBe(30);
    expect(isExpired(deletedAt, deletedAt)).toBe(false);
  });
  it("sau 29,5 ngày còn 1 ngày", () => {
    const now = new Date(deletedAt.getTime() + 29.5 * DAY);
    expect(daysLeft(deletedAt, now)).toBe(1);
    expect(isExpired(deletedAt, now)).toBe(false);
  });
  it("đủ 30 ngày thì hết hạn", () => {
    const now = new Date(deletedAt.getTime() + 30 * DAY);
    expect(daysLeft(deletedAt, now)).toBe(0);
    expect(isExpired(deletedAt, now)).toBe(true);
  });
});
```

- [ ] **Step 2: Viết `src/domain/debts.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { deleteBlockReason, openDebts, restoreBlockReason } from "./debts";
import type { Debt } from "./types";

const debt = (p: Partial<Debt>): Debt => ({
  id: "d", direction: "lend", person: "A", principal: 100, paid: 0, date: "2026-12-01",
  dueDate: null, note: "", deleted: false, createdBy: "x", createdAt: new Date(0), ...p,
});

describe("openDebts", () => {
  it("chỉ khoản đúng chiều, chưa xóa, còn nợ; sắp theo ngày", () => {
    const list = [
      debt({ id: "b", date: "2026-12-05" }),
      debt({ id: "a", date: "2026-11-01" }),
      debt({ id: "settled", paid: 100 }),
      debt({ id: "gone", deleted: true }),
      debt({ id: "other", direction: "borrow" }),
    ];
    expect(openDebts(list, "lend").map((d) => d.id)).toEqual(["a", "b"]);
  });
  it("giữ lại khoản đang được sửa dù đã trả hết", () => {
    expect(openDebts([debt({ id: "settled", paid: 100 })], "lend", "settled").map((d) => d.id)).toEqual(["settled"]);
  });
});

describe("deleteBlockReason", () => {
  it("chặn xóa khoản cho mượn khi còn lần trả chưa xóa", () => {
    expect(deleteBlockReason({ type: "lend" }, [{ deletedAt: null }])).toMatch(/lần trả/);
    expect(deleteBlockReason({ type: "lend" }, [{ deletedAt: new Date() }])).toBeNull();
  });
  it("không áp dụng cho loại khác", () => {
    expect(deleteBlockReason({ type: "expense" }, [{ deletedAt: null }])).toBeNull();
  });
});

describe("restoreBlockReason", () => {
  it("chặn khôi phục lần trả khi khoản nợ gốc đang trong thùng rác", () => {
    expect(restoreBlockReason({ type: "collect" }, debt({ deleted: true }))).toMatch(/khoản nợ/);
    expect(restoreBlockReason({ type: "repay" }, undefined)).toMatch(/khoản nợ/);
    expect(restoreBlockReason({ type: "collect" }, debt({}))).toBeNull();
    expect(restoreBlockReason({ type: "expense" }, undefined)).toBeNull();
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/trash.test.ts src/domain/debts.test.ts`
Expected: FAIL, thiếu module.

- [ ] **Step 4: Viết `src/domain/trash.ts`**

```ts
export const TRASH_DAYS = 30;
const DAY = 86400000;

export function daysLeft(deletedAt: Date, now: Date = new Date()): number {
  const elapsedDays = Math.floor((now.getTime() - deletedAt.getTime()) / DAY);
  return Math.max(0, TRASH_DAYS - elapsedDays);
}

export function isExpired(deletedAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - deletedAt.getTime() >= TRASH_DAYS * DAY;
}
```

- [ ] **Step 5: Viết `src/domain/debts.ts`**

```ts
import { debtRemaining, type Debt, type Transaction } from "./types";

export function openDebts(debts: Debt[], direction: Debt["direction"], keepId?: string): Debt[] {
  return debts
    .filter((d) => !d.deleted && d.direction === direction && (debtRemaining(d) > 0 || d.id === keepId))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function deleteBlockReason(
  tx: Pick<Transaction, "type">,
  payments: Pick<Transaction, "deletedAt">[],
): string | null {
  if (tx.type !== "lend" && tx.type !== "borrow") return null;
  return payments.some((p) => !p.deletedAt)
    ? "Khoản nợ này đã có lần trả. Hãy xóa các lần trả trước."
    : null;
}

export function restoreBlockReason(
  tx: Pick<Transaction, "type">,
  debt: Pick<Debt, "deleted"> | undefined,
): string | null {
  if (tx.type !== "collect" && tx.type !== "repay") return null;
  return !debt || debt.deleted ? "Khoản nợ gốc đang ở thùng rác. Hãy khôi phục khoản nợ trước." : null;
}
```

- [ ] **Step 6: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/trash.test.ts src/domain/debts.test.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/domain/trash.* src/domain/debts.*
git commit -m "feat(domain): trash expiry and debt delete/restore guards"
```

---

### Task 7: Thêm và sửa nguồn tiền

**Files:**
- Create: `src/domain/sources.ts`
- Test: `src/domain/sources.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { planAddSource, planUpdateSource } from "./sources";

describe("planAddSource", () => {
  it("tạo nguồn với balance = openingBalance và icon theo loại", () => {
    expect(planAddSource("momo", { name: "MoMo", type: "bank", openingBalance: 200000, color: "#a50064" }, 3)).toEqual([
      {
        kind: "set",
        path: "sources/momo",
        data: {
          name: "MoMo", type: "bank", openingBalance: 200000, balance: 200000,
          color: "#a50064", icon: "Landmark", order: 3, archived: false,
        },
      },
    ]);
  });
  it("tiền mặt dùng icon Wallet", () => {
    const [w] = planAddSource("vi", { name: "Ví", type: "cash", openingBalance: 0, color: "#000" }, 0);
    expect((w as { data: { icon: string } }).data.icon).toBe("Wallet");
  });
});

describe("planUpdateSource", () => {
  it("chỉ ghi các field được sửa", () => {
    expect(planUpdateSource("momo", { name: "Ví MoMo", archived: true })).toEqual([
      { kind: "merge", path: "sources/momo", data: { name: "Ví MoMo", archived: true } },
    ]);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/sources.test.ts`
Expected: FAIL, thiếu module.

- [ ] **Step 3: Viết `src/domain/sources.ts`**

```ts
import type { Source } from "./types";
import type { Write } from "./writes";

export interface NewSourceInput {
  name: string;
  type: Source["type"];
  openingBalance: number;
  color: string;
}

export type SourcePatch = Partial<Pick<Source, "name" | "color" | "archived">>;

export function planAddSource(id: string, input: NewSourceInput, order: number): Write[] {
  return [
    {
      kind: "set",
      path: `sources/${id}`,
      data: {
        name: input.name,
        type: input.type,
        openingBalance: input.openingBalance,
        balance: input.openingBalance,
        color: input.color,
        icon: input.type === "cash" ? "Wallet" : "Landmark",
        order,
        archived: false,
      },
    },
  ];
}

export function planUpdateSource(id: string, patch: SourcePatch): Write[] {
  return [{ kind: "merge", path: `sources/${id}`, data: { ...patch } }];
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/sources.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/sources.*
git commit -m "feat(domain): plan writes for adding and editing money sources"
```

---

### Task 8: Logic form nhập liệu

**Files:**
- Create: `src/domain/form.ts`
- Test: `src/domain/form.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { emptyForm, formToInput, tabOf, txToForm, validateForm, type TxFormState } from "./form";
import type { TxData } from "./types";

const form = (p: Partial<TxFormState>): TxFormState => ({ ...emptyForm("expense", "2026-12-01"), ...p });

describe("formToInput", () => {
  it("expense: chỉ giữ field liên quan, parse số tiền, phí = 0", () => {
    expect(formToInput(form({ amount: "60.000", fee: "999", fromSourceId: "tm", toSourceId: "vtb", categoryId: "an-uong", note: " Phở " }))).toEqual({
      type: "expense", amount: 60000, fee: 0, date: "2026-12-01", note: "Phở", fromSourceId: "tm", categoryId: "an-uong",
    });
  });
  it("transfer giữ phí và hai nguồn", () => {
    expect(formToInput(form({ type: "transfer", amount: "2.000.000", fee: "1.100", fromSourceId: "vtb", toSourceId: "tm" }))).toEqual({
      type: "transfer", amount: 2000000, fee: 1100, date: "2026-12-01", note: "", fromSourceId: "vtb", toSourceId: "tm",
    });
  });
  it("collect cần debtId", () => {
    expect(formToInput(form({ type: "collect", amount: "1", toSourceId: "vtb", debtId: "d1" }))).toMatchObject({ debtId: "d1" });
  });
});

describe("txToForm", () => {
  it("đổi ngược về form, kèm thông tin khoản nợ", () => {
    const tx: TxData = { type: "lend", amount: 1000000, fee: 0, fromSourceId: "vtb", debtId: "d1", date: "2026-12-01", note: "x" };
    expect(txToForm(tx, { person: "Bạn A", dueDate: "2027-01-01" })).toEqual({
      type: "lend", amount: "1.000.000", fee: "", fromSourceId: "vtb", toSourceId: "", categoryId: "", debtId: "d1",
      date: "2026-12-01", note: "x", person: "Bạn A", dueDate: "2027-01-01",
    });
  });
});

describe("tabOf", () => {
  it("4 loại nợ thuộc tab Nợ", () => {
    expect(tabOf("collect")).toBe("debt");
    expect(tabOf("income")).toBe("income");
  });
});

describe("validateForm", () => {
  const debts = { d1: { principal: 1000000, paid: 500000 } };

  it("báo lỗi tiếng Việt theo từng field", () => {
    const r = validateForm(form({}), { debts });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.amount).toBe("Số tiền phải lớn hơn 0");
      expect(r.errors.fromSourceId).toBe("Vui lòng chọn");
      expect(r.errors.categoryId).toBe("Vui lòng chọn");
    }
  });

  it("cho mượn bắt buộc tên người", () => {
    const r = validateForm(form({ type: "lend", amount: "100", fromSourceId: "vtb" }), { debts });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.person).toBe("Nhập tên người");
  });

  it("nhận trả vượt số còn nợ bị chặn; khi sửa thì cộng lại số tiền cũ", () => {
    const s = form({ type: "collect", amount: "600.000", toSourceId: "vtb", debtId: "d1" });
    const r1 = validateForm(s, { debts });
    expect(r1.ok).toBe(false);
    if (!r1.ok) expect(r1.errors.amount).toMatch(/vượt quá/);
    const r2 = validateForm(s, { debts, previous: { type: "collect", debtId: "d1", amount: 200000 } });
    expect(r2.ok).toBe(true);
  });

  it("sửa khoản cho mượn không được nhỏ hơn số đã trả", () => {
    const r = validateForm(form({ type: "lend", amount: "400.000", fromSourceId: "vtb", person: "A", debtId: "d1" }), { debts });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.amount).toMatch(/không được nhỏ hơn/);
  });

  it("hợp lệ thì trả dữ liệu đã parse", () => {
    const r = validateForm(form({ amount: "60.000", fromSourceId: "tm", categoryId: "an-uong" }), { debts });
    expect(r).toEqual({
      ok: true,
      data: { type: "expense", amount: 60000, fee: 0, date: "2026-12-01", note: "", fromSourceId: "tm", categoryId: "an-uong" },
    });
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/form.test.ts`
Expected: FAIL, thiếu module.

- [ ] **Step 3: Viết `src/domain/form.ts`**

```ts
import { formatVnd, formatVndInput, parseVndInput } from "./money";
import { checkDebtPayment, txDataSchema, type ValidTxData } from "./schemas";
import type { Debt, TxData, TxType } from "./types";

export type EntryTab = "expense" | "income" | "debt" | "transfer";

export interface TxFormState {
  type: TxType;
  amount: string;
  fee: string;
  fromSourceId: string;
  toSourceId: string;
  categoryId: string;
  debtId: string;
  date: string;
  note: string;
  person: string;
  dueDate: string;
}

const has = (types: TxType[]) => (t: TxType) => types.includes(t);
export const needsFrom = has(["expense", "transfer", "lend", "repay"]);
export const needsTo = has(["income", "transfer", "borrow", "collect"]);
export const needsCategory = has(["expense", "income"]);
export const needsDebt = has(["collect", "repay"]);
export const hasFee = has(["transfer", "collect", "repay"]);
export const opensDebt = has(["lend", "borrow"]);

export function emptyForm(type: TxType, date: string): TxFormState {
  return {
    type, amount: "", fee: "", fromSourceId: "", toSourceId: "", categoryId: "", debtId: "",
    date, note: "", person: "", dueDate: "",
  };
}

export function tabOf(type: TxType): EntryTab {
  if (type === "expense" || type === "income" || type === "transfer") return type;
  return "debt";
}

export function formToInput(s: TxFormState): Record<string, unknown> {
  const input: Record<string, unknown> = {
    type: s.type,
    amount: parseVndInput(s.amount),
    fee: hasFee(s.type) ? parseVndInput(s.fee) : 0,
    date: s.date,
    note: s.note.trim(),
  };
  if (needsFrom(s.type)) input.fromSourceId = s.fromSourceId;
  if (needsTo(s.type)) input.toSourceId = s.toSourceId;
  if (needsCategory(s.type)) input.categoryId = s.categoryId;
  if (needsDebt(s.type)) input.debtId = s.debtId;
  return input;
}

export function txToForm(tx: TxData, debt?: Pick<Debt, "person" | "dueDate">): TxFormState {
  return {
    type: tx.type,
    amount: tx.amount ? formatVndInput(String(tx.amount)) : "",
    fee: tx.fee ? formatVndInput(String(tx.fee)) : "",
    fromSourceId: tx.fromSourceId ?? "",
    toSourceId: tx.toSourceId ?? "",
    categoryId: tx.categoryId ?? "",
    debtId: tx.debtId ?? "",
    date: tx.date,
    note: tx.note,
    person: debt?.person ?? "",
    dueDate: debt?.dueDate ?? "",
  };
}

export type FormResult = { ok: true; data: ValidTxData } | { ok: false; errors: Record<string, string> };

export interface FormContext {
  debts: Record<string, Pick<Debt, "principal" | "paid">>;
  /** Giao dịch cũ khi đang sửa. */
  previous?: Pick<TxData, "type" | "debtId" | "amount">;
}

export function validateForm(s: TxFormState, ctx: FormContext): FormResult {
  const errors: Record<string, string> = {};
  const parsed = txDataSchema.safeParse(formToInput(s));
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      errors[key] ??= issue.message;
    }
  }

  if (opensDebt(s.type) && !s.person.trim()) errors.person = "Nhập tên người";

  const amount = parseVndInput(s.amount);
  const debt = s.debtId ? ctx.debts[s.debtId] : undefined;
  if (debt && !errors.amount && needsDebt(s.type)) {
    const prev = ctx.previous && ctx.previous.debtId === s.debtId && needsDebt(ctx.previous.type) ? ctx.previous.amount : 0;
    const msg = checkDebtPayment(amount, debt, prev);
    if (msg) errors.amount = msg;
  }
  if (debt && !errors.amount && opensDebt(s.type) && amount < debt.paid) {
    errors.amount = `Số tiền gốc không được nhỏ hơn số đã trả (${formatVnd(debt.paid)})`;
  }

  if (!parsed.success || Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: parsed.data };
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/form.test.ts`
Expected: PASS.

- [ ] **Step 5: Chạy toàn bộ test domain và typecheck**

Run: `npm test && npx tsc --noEmit`
Expected: PASS, không lỗi type.

- [ ] **Step 6: Commit**

```bash
git add src/domain/form.*
git commit -m "feat(domain): transaction form state, mapping and validation"
```

---

### Task 9: Lớp dữ liệu realtime

**Files:**
- Create: `src/lib/data/convert.ts`, `src/lib/data/DataProvider.tsx`, `src/lib/useOnline.ts`
- Modify: `src/lib/data/hooks.ts` (viết lại toàn bộ)

- [ ] **Step 1: Tạo `src/lib/data/convert.ts`**

```ts
import type { DocumentData, QueryDocumentSnapshot, Timestamp } from "firebase/firestore";
import type { Debt, Transaction, TxData } from "@/domain/types";

function toDate(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (v && typeof (v as Timestamp).toDate === "function") return (v as Timestamp).toDate();
  return null;
}

export function toTransaction(d: QueryDocumentSnapshot<DocumentData>): Transaction {
  const x = d.data();
  return {
    ...(x as TxData),
    id: d.id,
    createdBy: x.createdBy,
    createdAt: toDate(x.createdAt) ?? new Date(0),
    updatedBy: x.updatedBy,
    updatedAt: toDate(x.updatedAt) ?? new Date(0),
    deletedAt: toDate(x.deletedAt),
    deletedBy: x.deletedBy ?? null,
  };
}

export function toDebt(d: QueryDocumentSnapshot<DocumentData>): Debt {
  const x = d.data();
  return {
    id: d.id,
    direction: x.direction,
    person: x.person,
    principal: x.principal,
    paid: x.paid ?? 0,
    date: x.date,
    dueDate: x.dueDate ?? null,
    note: x.note ?? "",
    deleted: !!x.deleted,
    createdBy: x.createdBy,
    createdAt: toDate(x.createdAt) ?? new Date(0),
  };
}
```

- [ ] **Step 2: Viết lại `src/lib/data/hooks.ts`**

`useSnapshot` giữ `key` cùng dữ liệu, nên khi `key` đổi thì `loading` tự thành `true` mà không cần gọi `setState` đồng bộ trong effect (luật lint `react-hooks/set-state-in-effect`).

```ts
"use client";

import { useEffect, useState } from "react";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { firestore } from "@/lib/firebase/client";
import { toDebt, toTransaction } from "./convert";
import type { DateRange } from "@/domain/dates";
import type { AppConfig, Category, Debt, MonthStats, Source, Transaction } from "@/domain/types";

export interface Live<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

type Listen<T> = (next: (v: T) => void, fail: (e: Error) => void) => Unsubscribe;

const NONE: never[] = [];

/** Nghe một nguồn dữ liệu realtime xác định hoàn toàn bởi `key`. `key = null` thì không nghe. */
export function useSnapshot<T>(key: string | null, listen: Listen<T>, initial: T): Live<T> {
  const [state, setState] = useState<{ key: string | null; data: T; error: Error | null }>({
    key: null,
    data: initial,
    error: null,
  });
  useEffect(() => {
    if (key === null) return;
    return listen(
      (data) => setState({ key, data, error: null }),
      (error) => setState({ key, data: initial, error }),
    );
    // listen và initial được xác định hoàn toàn bởi key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const fresh = state.key === key;
  return {
    data: fresh ? state.data : initial,
    loading: key !== null && !fresh,
    error: fresh ? state.error : null,
  };
}

const byNewest = (a: Transaction, b: Transaction) =>
  b.date.localeCompare(a.date) || b.createdAt.getTime() - a.createdAt.getTime();

export function useSources(): Live<Source[]> {
  return useSnapshot<Source[]>(
    "sources",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "sources"), orderBy("order")),
        (s) => next(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Source)),
        fail,
      ),
    NONE,
  );
}

export function useCategories(): Live<Category[]> {
  return useSnapshot<Category[]>(
    "categories",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "categories"), orderBy("order")),
        (s) => next(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Category)),
        fail,
      ),
    NONE,
  );
}

export function useDebts(): Live<Debt[]> {
  return useSnapshot<Debt[]>(
    "debts",
    (next, fail) =>
      onSnapshot(query(collection(firestore(), "debts"), orderBy("date")), (s) => next(s.docs.map(toDebt)), fail),
    NONE,
  );
}

export function useConfig(): Live<AppConfig | null> {
  return useSnapshot<AppConfig | null>(
    "config",
    (next, fail) => onSnapshot(doc(firestore(), "config/app"), (s) => next((s.data() as AppConfig) ?? null), fail),
    null,
  );
}

export function useMonthStats(month: string): Live<MonthStats | null> {
  return useSnapshot<MonthStats | null>(
    `stats/${month}`,
    (next, fail) =>
      onSnapshot(doc(firestore(), "stats", month), (s) => next((s.data() as MonthStats) ?? null), fail),
    null,
  );
}

/** Giao dịch chưa xóa trong khoảng ngày, mới nhất trước. */
export function useTransactions(range: DateRange): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    `tx:${range.start}:${range.end}`,
    (next, fail) =>
      onSnapshot(
        query(
          collection(firestore(), "transactions"),
          where("date", ">=", range.start),
          where("date", "<=", range.end),
          orderBy("date", "desc"),
        ),
        (s) => next(s.docs.map(toTransaction).filter((t) => !t.deletedAt).sort(byNewest)),
        fail,
      ),
    NONE,
  );
}

/** `n` giao dịch vừa nhập gần nhất (theo thời điểm nhập). */
export function useRecentTransactions(n: number): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    `recent:${n}`,
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "transactions"), orderBy("createdAt", "desc"), limit(n * 3)),
        (s) => next(s.docs.map(toTransaction).filter((t) => !t.deletedAt).slice(0, n)),
        fail,
      ),
    NONE,
  );
}

export function useTrash(): Live<Transaction[]> {
  return useSnapshot<Transaction[]>(
    "trash",
    (next, fail) =>
      onSnapshot(
        query(collection(firestore(), "transactions"), where("deletedAt", "!=", null), orderBy("deletedAt", "desc")),
        (s) => next(s.docs.map(toTransaction)),
        fail,
      ),
    NONE,
  );
}
```

- [ ] **Step 3: Tạo `src/lib/data/DataProvider.tsx`**

```tsx
"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Lookups } from "@/domain/describe";
import type { Category, Debt, Member, Source } from "@/domain/types";
import { useCategories, useConfig, useDebts, useSources } from "./hooks";

export interface DataState {
  sources: Source[];
  categories: Category[];
  debts: Debt[];
  members: Record<string, Member>;
  debtMap: Record<string, Debt>;
  lookups: Lookups;
  loading: boolean;
  error: Error | null;
}

const DataContext = createContext<DataState | null>(null);

const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x]));

export function DataProvider({ children }: { children: ReactNode }) {
  const sources = useSources();
  const categories = useCategories();
  const debts = useDebts();
  const config = useConfig();

  const value = useMemo<DataState>(() => {
    const debtMap = byId(debts.data);
    return {
      sources: sources.data,
      categories: categories.data,
      debts: debts.data,
      members: Object.fromEntries((config.data?.members ?? []).map((m) => [m.email, m])),
      debtMap,
      lookups: { sources: byId(sources.data), categories: byId(categories.data), debts: debtMap },
      loading: sources.loading || categories.loading || debts.loading || config.loading,
      error: sources.error ?? categories.error ?? debts.error ?? config.error,
    };
  }, [sources, categories, debts, config]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataState {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData phải dùng bên trong DataProvider");
  return ctx;
}
```

- [ ] **Step 4: Tạo `src/lib/useOnline.ts`**

```ts
"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}
```

- [ ] **Step 5: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi. (`useSources` vẫn giữ chữ ký cũ nên `src/app/setup/page.tsx` không phải sửa.)

- [ ] **Step 6: Commit**

```bash
git add src/lib/data src/lib/useOnline.ts
git commit -m "feat(data): realtime hooks, shared DataProvider, online status"
```

---

### Task 10: Thao tác ghi (`repo.ts`)

**Files:**
- Create: `src/lib/data/repo.ts`

Ghi chú: khi offline, `batch.commit()` chỉ resolve khi server xác nhận. Để người dùng vẫn nhập được lúc mất mạng, `commit()` không chờ khi `navigator.onLine === false`, trả về `"queued"`; Firestore tự gửi khi có mạng.

- [ ] **Step 1: Tạo `src/lib/data/repo.ts`**

```ts
"use client";

import { collection, doc, getDocs, query, where } from "firebase/firestore";
import { toast } from "sonner";
import { buildAdjust } from "@/domain/adjust";
import { deleteBlockReason, restoreBlockReason } from "@/domain/debts";
import { planAddSource, planUpdateSource, type NewSourceInput, type SourcePatch } from "@/domain/sources";
import { isExpired } from "@/domain/trash";
import type { Debt, Source, Transaction, TxData } from "@/domain/types";
import { planCreate, planDelete, planPurge, planRestore, planUpdate, type Meta, type Write } from "@/domain/writes";
import { applyWrites } from "@/lib/firebase/apply";
import { firebaseAuth, firestore } from "@/lib/firebase/client";
import { toTransaction } from "./convert";

export type CommitStatus = "synced" | "queued";

export interface DebtInfo {
  person: string;
  dueDate: string | null;
}

function meta(): Meta {
  const email = firebaseAuth().currentUser?.email;
  if (!email) throw new Error("Chưa đăng nhập");
  return { email, now: new Date() };
}

const newId = (col: string) => doc(collection(firestore(), col)).id;
const opensDebt = (t: TxData["type"]) => t === "lend" || t === "borrow";

export async function commit(writes: Write[]): Promise<CommitStatus> {
  const pending = applyWrites(firestore(), writes);
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    pending.catch((e: Error) => toast.error(`Đồng bộ thất bại: ${e.message}`));
    return "queued";
  }
  await pending;
  return "synced";
}

export function createTx(data: TxData, debt?: DebtInfo): Promise<CommitStatus> {
  const debtInfo = opensDebt(data.type)
    ? { id: newId("debts"), person: debt?.person ?? "", dueDate: debt?.dueDate ?? null }
    : undefined;
  return commit(planCreate(newId("transactions"), data, meta(), debtInfo));
}

export function updateTx(old: Transaction, next: TxData, debt?: DebtInfo): Promise<CommitStatus> {
  const writes = planUpdate(old, next, meta());
  if (debt && old.debtId && opensDebt(old.type)) {
    writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { person: debt.person, dueDate: debt.dueDate } });
  }
  return commit(writes);
}

async function paymentsOf(debtId: string): Promise<Transaction[]> {
  const snap = await getDocs(query(collection(firestore(), "transactions"), where("debtId", "==", debtId)));
  return snap.docs.map(toTransaction).filter((t) => t.type === "collect" || t.type === "repay");
}

export async function deleteTx(tx: Transaction): Promise<CommitStatus> {
  if (opensDebt(tx.type) && tx.debtId) {
    const reason = deleteBlockReason(tx, await paymentsOf(tx.debtId));
    if (reason) throw new Error(reason);
  }
  return commit(planDelete(tx, meta()));
}

export function restoreTx(tx: Transaction, debts: Record<string, Debt>): Promise<CommitStatus> {
  const reason = restoreBlockReason(tx, tx.debtId ? debts[tx.debtId] : undefined);
  if (reason) return Promise.reject(new Error(reason));
  return commit(planRestore(tx, meta()));
}

export function purgeTx(tx: Transaction): Promise<CommitStatus> {
  return commit(planPurge(tx));
}

/** Xóa vĩnh viễn giao dịch đã ở thùng rác quá 30 ngày. Trả về số giao dịch đã xóa. */
export async function purgeExpired(now: Date = new Date()): Promise<number> {
  const snap = await getDocs(query(collection(firestore(), "transactions"), where("deletedAt", "!=", null)));
  const expired = snap.docs.map(toTransaction).filter((t) => t.deletedAt && isExpired(t.deletedAt, now));
  if (expired.length) await commit(expired.flatMap(planPurge));
  return expired.length;
}

export function addSource(input: NewSourceInput, order: number): Promise<CommitStatus> {
  return commit(planAddSource(newId("sources"), input, order));
}

export function updateSource(id: string, patch: SourcePatch): Promise<CommitStatus> {
  return commit(planUpdateSource(id, patch));
}

/** Trả về null nếu số dư thực tế bằng số dư hiện tại (không cần điều chỉnh). */
export function adjustSource(
  source: Pick<Source, "id" | "balance">,
  actualBalance: number,
  date: string,
  note: string,
): Promise<CommitStatus> | null {
  const tx = buildAdjust(source, actualBalance, date, note);
  return tx ? createTx(tx) : null;
}

export function savedMessage(status: CommitStatus, done = "Đã lưu"): string {
  return status === "queued" ? "Đã lưu, sẽ đồng bộ khi có mạng" : done;
}
```

- [ ] **Step 2: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi.

- [ ] **Step 3: Commit**

```bash
git add src/lib/data/repo.ts
git commit -m "feat(data): write operations for transactions, trash and sources"
```

---

### Task 11: Bộ component dùng chung

**Files:**
- Create: `src/components/kit/DynamicIcon.tsx`, `MemberDot.tsx`, `MoneyInput.tsx`, `Field.tsx`, `NativeSelect.tsx`, `Segmented.tsx`, `Sheet.tsx`, `ConfirmDialog.tsx`

- [ ] **Step 1: `src/components/kit/DynamicIcon.tsx`** (map tường minh để không kéo toàn bộ lucide vào bundle)

```tsx
import { createElement } from "react";
import {
  ArrowLeftRight, BadgePercent, Banknote, Briefcase, CircleHelp, Clapperboard, Ellipsis, Fuel, Gift,
  GraduationCap, HandCoins, HeartPulse, House, Landmark, Receipt, Scale, ShoppingBag, ShoppingBasket,
  Sparkles, TrendingUp, Trophy, UtensilsCrossed, Wallet, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  ArrowLeftRight, BadgePercent, Banknote, Briefcase, CircleHelp, Clapperboard, Ellipsis, Fuel, Gift,
  GraduationCap, HandCoins, HeartPulse, House, Landmark, Receipt, Scale, ShoppingBag, ShoppingBasket,
  Sparkles, TrendingUp, Trophy, UtensilsCrossed, Wallet,
};

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  return createElement(ICONS[name] ?? CircleHelp, { className });
}
```

- [ ] **Step 2: `src/components/kit/MemberDot.tsx`**

```tsx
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
```

- [ ] **Step 3: `src/components/kit/MoneyInput.tsx`**

```tsx
"use client";

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { formatVndInput } from "@/domain/money";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
};

export function MoneyInput({ value, onChange, className, ...props }: Props) {
  return (
    <div className="relative">
      <Input
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(formatVndInput(e.target.value))}
        className={cn("pr-8 text-right tabular-nums", className)}
        {...props}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
        đ
      </span>
    </div>
  );
}
```

- [ ] **Step 4: `src/components/kit/Field.tsx`**

```tsx
import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function Field({
  label, htmlFor, error, children, className,
}: { label: string; htmlFor?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
```

- [ ] **Step 5: `src/components/kit/NativeSelect.tsx`** (select gốc của trình duyệt: dùng tốt trên điện thoại)

```tsx
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none",
        "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50",
        "aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}
```

- [ ] **Step 6: `src/components/kit/Segmented.tsx`**

```tsx
import { cn } from "@/lib/utils";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export function Segmented<T extends string>({
  options, value, onChange, disabled, className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn("grid gap-1 rounded-lg bg-muted p-1", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          disabled={disabled && value !== o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-md px-2 py-1.5 text-sm font-medium transition-colors disabled:opacity-40",
            value === o.value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 7: `src/components/kit/Sheet.tsx`** (hộp thoại giữa màn hình trên máy tính, bottom sheet trên điện thoại)

```tsx
"use client";

import type { ReactNode } from "react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";

export function Sheet({
  open, onOpenChange, title, description, children, footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <DialogContent
        className={
          "max-h-[92dvh] overflow-y-auto sm:max-w-lg " +
          "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full " +
          "max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]"
        }
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 8: `src/components/kit/ConfirmDialog.tsx`**

```tsx
"use client";

import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ConfirmDialog({
  open, onOpenChange, title, description, confirmLabel, destructive, onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Hủy</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} disabled={busy} onClick={confirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

- [ ] **Step 9: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi.

- [ ] **Step 10: Commit**

```bash
git add src/components/kit
git commit -m "feat(ui): shared kit components (icons, member dot, money input, sheet, confirm)"
```

---

### Task 12: Hiển thị giao dịch (dòng, danh sách theo ngày, chi tiết)

**Files:**
- Create: `src/components/tx/TxRow.tsx`, `src/components/tx/TxDayList.tsx`, `src/components/tx/TxDetail.tsx`

- [ ] **Step 1: `src/components/tx/TxRow.tsx`**

```tsx
"use client";

import type { ReactNode } from "react";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { MemberDot } from "@/components/kit/MemberDot";
import { describeTx } from "@/domain/describe";
import { formatVnd } from "@/domain/money";
import type { Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { cn } from "@/lib/utils";

export function TxRow({ tx, onClick, footer }: { tx: Transaction; onClick?: () => void; footer?: ReactNode }) {
  const { lookups } = useData();
  const v = describeTx(tx, lookups);
  const amountText =
    tx.type === "transfer" ? formatVnd(v.signedAmount) : `${v.signedAmount > 0 ? "+" : ""}${formatVnd(v.signedAmount)}`;
  const body = (
    <>
      <span
        className="relative flex size-10 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: `${v.color}1f`, color: v.color }}
      >
        <DynamicIcon name={v.icon} className="size-5" />
        <MemberDot email={tx.createdBy} className="absolute -right-0.5 -bottom-0.5 ring-2 ring-background" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{v.title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {v.subtitle}
          {tx.note ? ` · ${tx.note}` : ""}
        </span>
        {footer}
      </span>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            "block font-semibold tabular-nums",
            v.direction === "in" && "text-emerald-600",
            v.direction === "out" && "text-rose-600",
          )}
        >
          {amountText}
        </span>
        {v.fee > 0 && <span className="block text-xs text-muted-foreground">phí {formatVnd(v.fee)}</span>}
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left";
  return onClick ? (
    <button type="button" onClick={onClick} className={cn(cls, "hover:bg-muted")}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
```

- [ ] **Step 2: `src/components/tx/TxDayList.tsx`** (dùng `useTxEntry` tạo ở Task 13; file này chỉ biên dịch được sau Task 13, nên commit chung ở Task 13)

```tsx
"use client";

import { Card } from "@/components/ui/card";
import { formatDateVN, weekdayVN } from "@/domain/dates";
import { groupByDate } from "@/domain/filters";
import { formatVnd } from "@/domain/money";
import type { Transaction } from "@/domain/types";
import { TxRow } from "./TxRow";
import { useTxEntry } from "./TxEntryProvider";

export function TxDayList({ txs, emptyText = "Chưa có giao dịch" }: { txs: Transaction[]; emptyText?: string }) {
  const { openDetail } = useTxEntry();
  const groups = groupByDate(txs);
  if (!groups.length) return <p className="py-10 text-center text-sm text-muted-foreground">{emptyText}</p>;
  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <section key={g.date}>
          <div className="flex items-center justify-between px-2 pb-1 text-xs font-medium text-muted-foreground">
            <span>
              {weekdayVN(g.date)}, {formatDateVN(g.date)}
            </span>
            <span className="space-x-2 tabular-nums">
              {g.income > 0 && <span className="text-emerald-600">+{formatVnd(g.income)}</span>}
              {g.expense > 0 && <span className="text-rose-600">-{formatVnd(g.expense)}</span>}
            </span>
          </div>
          <Card className="gap-0 px-2 py-1">
            {g.items.map((t) => (
              <TxRow key={t.id} tx={t} onClick={() => openDetail(t)} />
            ))}
          </Card>
        </section>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: `src/components/tx/TxDetail.tsx`**

```tsx
"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/kit/ConfirmDialog";
import { MemberDot } from "@/components/kit/MemberDot";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { formatDateTimeVN, formatDateVN } from "@/domain/dates";
import { describeTx, TX_LABEL } from "@/domain/describe";
import { formatVnd } from "@/domain/money";
import type { Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { deleteTx, savedMessage } from "@/lib/data/repo";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

export function TxDetail({
  tx, onClose, onEdit,
}: { tx: Transaction | null; onClose: () => void; onEdit: (tx: Transaction) => void }) {
  const { lookups, members } = useData();
  const [confirming, setConfirming] = useState(false);
  if (!tx) return null;
  const v = describeTx(tx, lookups);
  const who = (email: string) => (
    <span className="inline-flex items-center gap-1.5">
      <MemberDot email={email} />
      {members[email]?.name ?? email}
    </span>
  );

  async function remove() {
    try {
      toast.success(savedMessage(await deleteTx(tx!), "Đã chuyển vào thùng rác"));
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <Sheet
        open
        onOpenChange={(o) => !o && onClose()}
        title={v.title}
        description={v.subtitle}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirming(true)}>
              Xóa
            </Button>
            {tx.type !== "adjust" && <Button onClick={() => onEdit(tx)}>Sửa</Button>}
          </>
        }
      >
        <div className="divide-y">
          <Row label="Loại">{TX_LABEL[tx.type]}</Row>
          <Row label="Số tiền">{formatVnd(Math.abs(v.signedAmount))}</Row>
          {v.fee > 0 && <Row label="Phí">{formatVnd(v.fee)}</Row>}
          <Row label="Ngày">{formatDateVN(tx.date)}</Row>
          {tx.note && <Row label="Ghi chú">{tx.note}</Row>}
          <Row label="Người nhập">{who(tx.createdBy)}</Row>
          <Row label="Sửa lần cuối">
            {who(tx.updatedBy)}
            <span className="block text-xs text-muted-foreground">{formatDateTimeVN(tx.updatedAt)}</span>
          </Row>
        </div>
      </Sheet>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Xóa giao dịch?"
        description="Giao dịch sẽ vào thùng rác 30 ngày, số dư được hoàn lại ngay."
        confirmLabel="Xóa"
        destructive
        onConfirm={remove}
      />
    </>
  );
}
```

- [ ] **Step 4: Không commit riêng** — chuyển ngay sang Task 13 (TxDayList cần `TxEntryProvider`).

---

### Task 13: Form nhập liệu và `TxEntryProvider`

**Files:**
- Create: `src/components/tx/TxForm.tsx`, `src/components/tx/TxEntryProvider.tsx`

- [ ] **Step 1: `src/components/tx/TxForm.tsx`**

```tsx
"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DynamicIcon } from "@/components/kit/DynamicIcon";
import { Field } from "@/components/kit/Field";
import { MoneyInput } from "@/components/kit/MoneyInput";
import { NativeSelect } from "@/components/kit/NativeSelect";
import { Segmented } from "@/components/kit/Segmented";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { todayVN } from "@/domain/dates";
import { openDebts } from "@/domain/debts";
import { computeEffects, mergeEffects, negateEffects } from "@/domain/effects";
import {
  emptyForm, formToInput, hasFee, needsCategory, needsDebt, needsFrom, needsTo, opensDebt, tabOf, txToForm,
  validateForm, type EntryTab, type TxFormState,
} from "@/domain/form";
import { formatVnd, formatVndInput } from "@/domain/money";
import { previewBalances } from "@/domain/preview";
import { debtRemaining, type Transaction, type TxData, type TxType } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { createTx, savedMessage, updateTx } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export type FormTarget = { kind: "new"; type: TxType } | { kind: "edit"; tx: Transaction };

const TABS: { value: EntryTab; label: string }[] = [
  { value: "expense", label: "Chi" },
  { value: "income", label: "Thu" },
  { value: "debt", label: "Nợ" },
  { value: "transfer", label: "Chuyển" },
];

const DEBT_TYPES: { value: TxType; label: string }[] = [
  { value: "lend", label: "Cho mượn" },
  { value: "borrow", label: "Đi vay" },
  { value: "collect", label: "Nhận trả" },
  { value: "repay", label: "Trả nợ" },
];

const FROM_LABEL: Partial<Record<TxType, string>> = {
  expense: "Chi từ nguồn", transfer: "Chuyển từ", lend: "Cho mượn từ", repay: "Trả từ nguồn",
};
const TO_LABEL: Partial<Record<TxType, string>> = {
  income: "Nhận vào", transfer: "Chuyển đến", borrow: "Nhận tiền vào", collect: "Nhận vào",
};

export function TxForm({ target, onDone }: { target: FormTarget; onDone: () => void }) {
  const { sources, categories, debts, debtMap } = useData();
  const editing = target.kind === "edit" ? target.tx : null;
  const [s, setS] = useState<TxFormState>(() =>
    editing
      ? txToForm(editing, editing.debtId ? debtMap[editing.debtId] : undefined)
      : emptyForm(target.kind === "new" ? target.type : "expense", todayVN()),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<TxFormState>) => setS((prev) => ({ ...prev, ...patch }));

  const keepSource = (id: string) => editing && (id === editing.fromSourceId || id === editing.toSourceId);
  const sourceOptions = sources.filter((x) => !x.archived || keepSource(x.id));
  const categoryOptions = categories.filter(
    (c) => c.kind === (s.type === "income" ? "income" : "expense") && (!c.hidden || c.id === editing?.categoryId),
  );
  const debtOptions = needsDebt(s.type)
    ? openDebts(debts, s.type === "collect" ? "lend" : "borrow", editing?.debtId)
    : [];
  const selectedDebt = s.debtId ? debtMap[s.debtId] : undefined;

  const preview = useMemo(() => {
    try {
      const input = formToInput(s) as unknown as TxData;
      if (!(input.amount > 0)) return [];
      let eff = computeEffects(input);
      if (editing) eff = mergeEffects(negateEffects(computeEffects(editing)), eff);
      return previewBalances(sources, eff);
    } catch {
      return [];
    }
  }, [s, editing, sources]);

  function changeTab(tab: EntryTab) {
    setErrors({});
    set({ type: tab === "debt" ? "lend" : tab, categoryId: "", debtId: "" });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const r = validateForm(s, { debts: debtMap, previous: editing ?? undefined });
    if (!r.ok) {
      setErrors(r.errors);
      return;
    }
    setSaving(true);
    try {
      const debtInfo = opensDebt(s.type) ? { person: s.person.trim(), dueDate: s.dueDate || null } : undefined;
      const status = editing ? await updateTx(editing, r.data, debtInfo) : await createTx(r.data, debtInfo);
      toast.success(savedMessage(status, "Đã lưu giao dịch"));
      onDone();
    } catch (err) {
      toast.error(`Lưu không thành công: ${(err as Error).message}`);
      setSaving(false);
    }
  }

  const sourceSelect = (field: "fromSourceId" | "toSourceId", label: string) => (
    <Field label={label} htmlFor={field} error={errors[field]}>
      <NativeSelect
        id={field}
        value={s[field]}
        aria-invalid={!!errors[field]}
        onChange={(e) =>
          set(field === "fromSourceId" ? { fromSourceId: e.target.value } : { toSourceId: e.target.value })
        }
      >
        <option value="">Chọn nguồn tiền</option>
        {sourceOptions.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} ({formatVnd(x.balance)})
          </option>
        ))}
      </NativeSelect>
    </Field>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <Segmented options={TABS} value={tabOf(s.type)} onChange={changeTab} disabled={!!editing} />
      {tabOf(s.type) === "debt" && (
        <Segmented
          options={DEBT_TYPES}
          value={s.type}
          onChange={(type) => set({ type, debtId: "" })}
          disabled={!!editing}
        />
      )}

      <Field label="Số tiền" htmlFor="amount" error={errors.amount}>
        <MoneyInput
          id="amount"
          autoFocus
          value={s.amount}
          aria-invalid={!!errors.amount}
          onChange={(amount) => set({ amount })}
          className="h-11 text-lg font-semibold"
        />
      </Field>

      {needsCategory(s.type) && (
        <Field label="Hạng mục" error={errors.categoryId}>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {categoryOptions.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => set({ categoryId: c.id })}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border p-2 text-center text-xs transition-colors",
                  s.categoryId === c.id ? "border-foreground bg-muted" : "border-transparent hover:bg-muted",
                )}
              >
                <span
                  className="flex size-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${c.color}1f`, color: c.color }}
                >
                  <DynamicIcon name={c.icon} className="size-5" />
                </span>
                <span className="line-clamp-2 leading-tight">{c.name}</span>
              </button>
            ))}
          </div>
        </Field>
      )}

      {opensDebt(s.type) && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={s.type === "lend" ? "Người mượn" : "Vay của ai"} htmlFor="person" error={errors.person}>
            <Input id="person" value={s.person} aria-invalid={!!errors.person} onChange={(e) => set({ person: e.target.value })} />
          </Field>
          <Field label="Hạn trả (không bắt buộc)" htmlFor="dueDate">
            <Input id="dueDate" type="date" value={s.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
          </Field>
        </div>
      )}

      {needsDebt(s.type) && (
        <Field label="Khoản nợ" htmlFor="debtId" error={errors.debtId}>
          <NativeSelect id="debtId" value={s.debtId} aria-invalid={!!errors.debtId} onChange={(e) => set({ debtId: e.target.value })}>
            <option value="">{debtOptions.length ? "Chọn khoản nợ" : "Không có khoản nợ đang mở"}</option>
            {debtOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.person}: còn {formatVnd(debtRemaining(d))}
              </option>
            ))}
          </NativeSelect>
          {selectedDebt && debtRemaining(selectedDebt) > 0 && (
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto px-0"
              onClick={() => set({ amount: formatVndInput(String(debtRemaining(selectedDebt))) })}
            >
              Trả hết {formatVnd(debtRemaining(selectedDebt))}
            </Button>
          )}
        </Field>
      )}

      {needsFrom(s.type) && sourceSelect("fromSourceId", FROM_LABEL[s.type] ?? "Từ nguồn")}
      {needsTo(s.type) && sourceSelect("toSourceId", TO_LABEL[s.type] ?? "Đến nguồn")}

      <div className="grid grid-cols-2 gap-3">
        {hasFee(s.type) && (
          <Field label="Phí (không bắt buộc)" htmlFor="fee" error={errors.fee}>
            <MoneyInput id="fee" value={s.fee} onChange={(fee) => set({ fee })} />
          </Field>
        )}
        <Field label="Ngày" htmlFor="date" error={errors.date} className={hasFee(s.type) ? "" : "col-span-2"}>
          <Input id="date" type="date" value={s.date} onChange={(e) => set({ date: e.target.value })} />
        </Field>
      </div>

      <Field label="Ghi chú" htmlFor="note" error={errors.note}>
        <Input id="note" value={s.note} onChange={(e) => set({ note: e.target.value })} />
      </Field>

      {preview.length > 0 && (
        <div className="rounded-lg bg-muted/60 p-3 text-sm">
          <p className="mb-1.5 font-medium">Số dư sau giao dịch</p>
          {preview.map((p) => (
            <div key={p.id} className="flex justify-between tabular-nums">
              <span>{p.name}</span>
              <span>
                <span className="text-muted-foreground">{formatVnd(p.before)} → </span>
                <span className={cn("font-medium", p.after < 0 && "text-rose-600")}>{formatVnd(p.after)}</span>
              </span>
            </div>
          ))}
          {preview.some((p) => p.after < 0) && (
            <p className="mt-1.5 text-xs text-rose-600">Nguồn tiền sẽ bị âm. Bạn vẫn có thể lưu.</p>
          )}
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={saving}>
        {saving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Lưu giao dịch"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 2: `src/components/tx/TxEntryProvider.tsx`**

```tsx
"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Sheet } from "@/components/kit/Sheet";
import type { Transaction, TxType } from "@/domain/types";
import { TxDetail } from "./TxDetail";
import { TxForm, type FormTarget } from "./TxForm";

interface TxEntryApi {
  openNew: (type?: TxType) => void;
  openEdit: (tx: Transaction) => void;
  openDetail: (tx: Transaction) => void;
}

const TxEntryContext = createContext<TxEntryApi | null>(null);

export function TxEntryProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<FormTarget | null>(null);
  const [detail, setDetail] = useState<Transaction | null>(null);

  const api = useMemo<TxEntryApi>(
    () => ({
      openNew: (type = "expense") => {
        setDetail(null);
        setForm({ kind: "new", type });
      },
      openEdit: (tx) => {
        setDetail(null);
        setForm({ kind: "edit", tx });
      },
      openDetail: (tx) => setDetail(tx),
    }),
    [],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (document.querySelector("[role='dialog'], [role='alertdialog']")) return;
      e.preventDefault();
      api.openNew();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [api]);

  const formKey = form ? (form.kind === "edit" ? `edit-${form.tx.id}` : `new-${form.type}`) : "none";

  return (
    <TxEntryContext.Provider value={api}>
      {children}
      <Sheet
        open={!!form}
        onOpenChange={(o) => !o && setForm(null)}
        title={form?.kind === "edit" ? "Sửa giao dịch" : "Nhập giao dịch"}
      >
        {form && <TxForm key={formKey} target={form} onDone={() => setForm(null)} />}
      </Sheet>
      <TxDetail tx={detail} onClose={() => setDetail(null)} onEdit={api.openEdit} />
    </TxEntryContext.Provider>
  );
}

export function useTxEntry(): TxEntryApi {
  const ctx = useContext(TxEntryContext);
  if (!ctx) throw new Error("useTxEntry phải dùng bên trong TxEntryProvider");
  return ctx;
}
```

- [ ] **Step 3: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi.

- [ ] **Step 4: Commit**

```bash
git add src/components/tx
git commit -m "feat(tx): entry form with 4 tabs, balance preview, detail and day list"
```

---

### Task 14: Khung app và gắn provider

**Files:**
- Create: `src/components/shell/AppShell.tsx`
- Modify: `src/components/AppGate.tsx`

- [ ] **Step 1: `src/components/shell/AppShell.tsx`**

```tsx
"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ListOrdered, LogOut, Menu, Plus, Trash2, Wallet, WifiOff, type LucideIcon } from "lucide-react";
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
  { href: "/giao-dich", label: "Giao dịch", icon: ListOrdered },
  { href: "/nguon-tien", label: "Nguồn tiền", icon: Wallet },
  { href: "/thung-rac", label: "Thùng rác", icon: Trash2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { openNew } = useTxEntry();
  const { user, signOut } = useAuth();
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
                isActive(item.href) ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground",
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
            <LogOut /> Đăng xuất
          </Button>
        </div>
      </aside>

      <div className="md:pl-60">
        {!online && (
          <div className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-amber-100 px-4 py-1.5 text-xs text-amber-900 md:hidden">
            <WifiOff className="size-3.5" /> Đang offline, dữ liệu sẽ đồng bộ khi có mạng
          </div>
        )}
        <main className="mx-auto w-full max-w-5xl px-4 pt-4 pb-28 md:px-8 md:pt-8 md:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        {[NAV[0], NAV[1]].map((item) => (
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
        <MobileLink item={NAV[2]} active={isActive(NAV[2].href)} />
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
          <Link
            href="/thung-rac"
            onClick={() => setMoreOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-muted"
          >
            <Trash2 className="size-4" /> Thùng rác
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted"
          >
            <LogOut className="size-4" /> Đăng xuất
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
        active ? "font-medium text-foreground" : "text-muted-foreground",
      )}
    >
      <item.icon className="size-5" />
      {item.label}
    </Link>
  );
}
```

- [ ] **Step 2: Viết lại `src/components/AppGate.tsx`**

```tsx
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
```

- [ ] **Step 3: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi.

- [ ] **Step 4: Commit**

```bash
git add src/components/shell src/components/AppGate.tsx
git commit -m "feat(shell): responsive app shell with sidebar, bottom nav and quick add"
```

---

### Task 15: Màn hình Tổng quan

**Files:**
- Modify: `src/app/(app)/page.tsx` (viết lại)

- [ ] **Step 1: Viết lại `src/app/(app)/page.tsx`**

```tsx
"use client";

import Link from "next/link";
import { ArrowLeftRight, HandCoins, Minus, Plus } from "lucide-react";
import { TxRow } from "@/components/tx/TxRow";
import { useTxEntry } from "@/components/tx/TxEntryProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMonthVN, monthKey, todayVN } from "@/domain/dates";
import { formatVnd } from "@/domain/money";
import { cashOnHand, debtTotals } from "@/domain/overview";
import type { TxType } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useMonthStats, useRecentTransactions } from "@/lib/data/hooks";
import { cn } from "@/lib/utils";

const QUICK: { type: TxType; label: string; icon: typeof Plus; className: string }[] = [
  { type: "expense", label: "Chi", icon: Minus, className: "text-rose-600" },
  { type: "income", label: "Thu", icon: Plus, className: "text-emerald-600" },
  { type: "lend", label: "Nợ", icon: HandCoins, className: "text-amber-600" },
  { type: "transfer", label: "Chuyển", icon: ArrowLeftRight, className: "text-sky-600" },
];

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("font-semibold tabular-nums", className)}>{formatVnd(value)}</p>
    </div>
  );
}

export default function OverviewPage() {
  const { sources, debts } = useData();
  const { openNew, openDetail } = useTxEntry();
  const month = monthKey(todayVN());
  const stats = useMonthStats(month);
  const recent = useRecentTransactions(10);

  const { lent, borrowed } = debtTotals(debts);
  const cash = cashOnHand(sources);
  const income = stats.data?.income ?? 0;
  const expense = stats.data?.expense ?? 0;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Tổng quan</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">Tổng tài sản</CardTitle>
            <p className="text-3xl font-bold tabular-nums">{formatVnd(cash + lent - borrowed)}</p>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-2">
            <Stat label="Tiền hiện có" value={cash} />
            <Stat label="Đang cho mượn" value={lent} className="text-amber-600" />
            <Stat label="Đang đi vay" value={borrowed} className="text-rose-600" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">Thu chi {formatMonthVN(month)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Stat label="Thu nhập" value={income} className="text-emerald-600" />
            <Stat label="Chi tiêu" value={expense} className="text-rose-600" />
            <Stat label="Chênh lệch" value={income - expense} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {QUICK.map((q) => (
          <button
            key={q.type}
            type="button"
            onClick={() => openNew(q.type)}
            className="flex flex-col items-center gap-1 rounded-xl border bg-background py-3 text-sm hover:bg-muted"
          >
            <q.icon className={cn("size-5", q.className)} />
            {q.label}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-normal text-muted-foreground">Nguồn tiền</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {sources
            .filter((s) => !s.archived)
            .map((s) => (
              <div key={s.id} className="rounded-lg border p-3">
                <p className="flex items-center gap-2 text-sm">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </p>
                <p className={cn("mt-1 text-lg font-semibold tabular-nums", s.balance < 0 && "text-rose-600")}>
                  {formatVnd(s.balance)}
                </p>
              </div>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-sm font-normal text-muted-foreground">Giao dịch gần đây</CardTitle>
          <Link href="/giao-dich" className="text-sm text-primary hover:underline">
            Xem tất cả
          </Link>
        </CardHeader>
        <CardContent className="px-2">
          {recent.data.length === 0 && !recent.loading && (
            <p className="py-6 text-center text-sm text-muted-foreground">Chưa có giao dịch. Bấm + để nhập.</p>
          )}
          {recent.data.map((t) => (
            <TxRow key={t.id} tx={t} onClick={() => openDetail(t)} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(app)/page.tsx"
git commit -m "feat: overview dashboard"
```

---

### Task 16: Màn hình Giao dịch

**Files:**
- Create: `src/app/(app)/giao-dich/page.tsx`

- [ ] **Step 1: Tạo `src/app/(app)/giao-dich/page.tsx`**

`useSearchParams()` cần bọc `<Suspense>` (Next 16).

```tsx
"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { NativeSelect } from "@/components/kit/NativeSelect";
import { TxDayList } from "@/components/tx/TxDayList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMonthVN, monthKey, monthRange, shiftMonth, todayVN } from "@/domain/dates";
import { filterTxs } from "@/domain/filters";
import { formatVnd } from "@/domain/money";
import type { TxType } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useTransactions } from "@/lib/data/hooks";

const TYPE_GROUPS: Record<string, { label: string; types: TxType[] }> = {
  all: { label: "Tất cả loại", types: [] },
  expense: { label: "Chi", types: ["expense"] },
  income: { label: "Thu", types: ["income"] },
  transfer: { label: "Chuyển tiền", types: ["transfer"] },
  debt: { label: "Nợ", types: ["lend", "borrow", "collect", "repay"] },
  adjust: { label: "Điều chỉnh", types: ["adjust"] },
};

export default function TransactionsPage() {
  return (
    <Suspense fallback={null}>
      <TransactionsView />
    </Suspense>
  );
}

function TransactionsView() {
  const params = useSearchParams();
  const { sources, categories, members } = useData();
  const [month, setMonth] = useState(() => monthKey(todayVN()));
  const [group, setGroup] = useState("all");
  const [categoryId, setCategoryId] = useState("");
  const [sourceId, setSourceId] = useState(() => params.get("nguon") ?? "");
  const [member, setMember] = useState("");
  const [q, setQ] = useState("");

  const range = useMemo(() => monthRange(month), [month]);
  const { data, loading } = useTransactions(range);
  const list = filterTxs(data, { types: TYPE_GROUPS[group].types, categoryId, sourceId, member, q });
  const income = list.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = list.reduce((s, t) => s + (t.type === "expense" ? t.amount : 0) + (t.fee ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Giao dịch</h1>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Tháng trước" onClick={() => setMonth((m) => shiftMonth(m, -1))}>
            <ChevronLeft />
          </Button>
          <span className="min-w-28 text-center text-sm font-medium">{formatMonthVN(month)}</span>
          <Button variant="ghost" size="icon" aria-label="Tháng sau" onClick={() => setMonth((m) => shiftMonth(m, 1))}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm ghi chú" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8" />
        </div>
        <NativeSelect value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Loại">
          {Object.entries(TYPE_GROUPS).map(([k, g]) => (
            <option key={k} value={k}>{g.label}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Hạng mục">
          <option value="">Tất cả hạng mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.kind === "income" ? "Thu" : "Chi"}: {c.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect value={sourceId} onChange={(e) => setSourceId(e.target.value)} aria-label="Nguồn tiền">
          <option value="">Tất cả nguồn</option>
          {sources.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </NativeSelect>
        <NativeSelect value={member} onChange={(e) => setMember(e.target.value)} aria-label="Người nhập">
          <option value="">Mọi người</option>
          {Object.values(members).map((m) => (
            <option key={m.email} value={m.email}>{m.name}</option>
          ))}
        </NativeSelect>
      </div>

      <div className="flex gap-4 px-2 text-sm tabular-nums">
        <span>Thu: <b className="text-emerald-600">{formatVnd(income)}</b></span>
        <span>Chi: <b className="text-rose-600">{formatVnd(expense)}</b></span>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Đang tải…</p>
      ) : (
        <TxDayList txs={list} emptyText="Không có giao dịch phù hợp" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(app)/giao-dich"
git commit -m "feat: transactions list with month navigation and filters"
```

---

### Task 17: Màn hình Nguồn tiền

**Files:**
- Create: `src/components/sources/SourceDialog.tsx`, `src/components/sources/AdjustDialog.tsx`, `src/app/(app)/nguon-tien/page.tsx`

- [ ] **Step 1: `src/components/sources/SourceDialog.tsx`**

```tsx
"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/Field";
import { MoneyInput } from "@/components/kit/MoneyInput";
import { Segmented } from "@/components/kit/Segmented";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseVndInput } from "@/domain/money";
import type { Source } from "@/domain/types";
import { addSource, savedMessage, updateSource } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

const COLORS = ["#1d4ed8", "#ea580c", "#16a34a", "#7c3aed", "#0891b2", "#be123c", "#ca8a04", "#475569"];

export function SourceDialog({
  source, nextOrder, onClose,
}: { source: Source | null; nextOrder: number; onClose: () => void }) {
  const [name, setName] = useState(source?.name ?? "");
  const [type, setType] = useState<Source["type"]>(source?.type ?? "bank");
  const [opening, setOpening] = useState("");
  const [color, setColor] = useState(source?.color ?? COLORS[3]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nhập tên nguồn tiền");
      return;
    }
    setSaving(true);
    try {
      const status = source
        ? await updateSource(source.id, { name: name.trim(), color })
        : await addSource({ name: name.trim(), type, openingBalance: parseVndInput(opening), color }, nextOrder);
      toast.success(savedMessage(status));
      onClose();
    } catch (err) {
      toast.error(`Lưu không thành công: ${(err as Error).message}`);
      setSaving(false);
    }
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={source ? "Sửa nguồn tiền" : "Thêm nguồn tiền"}>
      <form onSubmit={save} className="space-y-4">
        <Field label="Tên" htmlFor="src-name" error={error ?? undefined}>
          <Input id="src-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        {!source && (
          <>
            <Segmented
              options={[
                { value: "bank", label: "Tài khoản ngân hàng" },
                { value: "cash", label: "Tiền mặt / ví" },
              ]}
              value={type}
              onChange={setType}
            />
            <Field label="Số dư hiện tại" htmlFor="src-opening">
              <MoneyInput id="src-opening" value={opening} onChange={setOpening} />
            </Field>
          </>
        )}
        <Field label="Màu">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                onClick={() => setColor(c)}
                className={cn("size-8 rounded-full ring-offset-2 ring-offset-background", color === c && "ring-2 ring-foreground")}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </Field>
        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? "Đang lưu…" : "Lưu"}
        </Button>
      </form>
    </Sheet>
  );
}
```

- [ ] **Step 2: `src/components/sources/AdjustDialog.tsx`**

```tsx
"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/Field";
import { MoneyInput } from "@/components/kit/MoneyInput";
import { Sheet } from "@/components/kit/Sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { todayVN } from "@/domain/dates";
import { formatVnd, formatVndInput, parseVndInput } from "@/domain/money";
import type { Source } from "@/domain/types";
import { adjustSource, savedMessage } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export function AdjustDialog({ source, onClose }: { source: Source; onClose: () => void }) {
  const [actual, setActual] = useState(() => formatVndInput(String(Math.max(0, source.balance))));
  const [date, setDate] = useState(() => todayVN());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const diff = parseVndInput(actual) - source.balance;

  async function save(e: FormEvent) {
    e.preventDefault();
    const pending = adjustSource(source, parseVndInput(actual), date, note.trim());
    if (!pending) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      toast.success(savedMessage(await pending, "Đã điều chỉnh số dư"));
      onClose();
    } catch (err) {
      toast.error(`Lưu không thành công: ${(err as Error).message}`);
      setSaving(false);
    }
  }

  return (
    <Sheet
      open
      onOpenChange={(o) => !o && onClose()}
      title={`Điều chỉnh số dư ${source.name}`}
      description={`Số dư trên sổ: ${formatVnd(source.balance)}`}
    >
      <form onSubmit={save} className="space-y-4">
        <Field label="Số dư thực tế" htmlFor="adj-actual">
          <MoneyInput id="adj-actual" autoFocus value={actual} onChange={setActual} />
        </Field>
        <p className="text-sm">
          Chênh lệch:{" "}
          <b className={cn("tabular-nums", diff > 0 && "text-emerald-600", diff < 0 && "text-rose-600")}>
            {diff > 0 ? "+" : ""}
            {formatVnd(diff)}
          </b>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ngày" htmlFor="adj-date">
            <Input id="adj-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Ghi chú" htmlFor="adj-note">
            <Input id="adj-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <Button type="submit" className="w-full" disabled={saving}>
          {diff === 0 ? "Không có chênh lệch" : saving ? "Đang lưu…" : "Lưu điều chỉnh"}
        </Button>
      </form>
    </Sheet>
  );
}
```

- [ ] **Step 3: `src/app/(app)/nguon-tien/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AdjustDialog } from "@/components/sources/AdjustDialog";
import { SourceDialog } from "@/components/sources/SourceDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatVnd } from "@/domain/money";
import { cashOnHand } from "@/domain/overview";
import type { Source } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { savedMessage, updateSource } from "@/lib/data/repo";
import { cn } from "@/lib/utils";

export default function SourcesPage() {
  const { sources } = useData();
  const [editing, setEditing] = useState<Source | "new" | null>(null);
  const [adjusting, setAdjusting] = useState<Source | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const active = sources.filter((s) => !s.archived);
  const archived = sources.filter((s) => s.archived);

  async function toggleArchived(s: Source) {
    try {
      toast.success(savedMessage(await updateSource(s.id, { archived: !s.archived }), s.archived ? "Đã hiện lại" : "Đã ẩn"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const row = (s: Source) => (
    <Card key={s.id} className={cn("gap-3 p-4", s.archived && "opacity-60")}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="truncate">{s.name}</span>
          </p>
          <p className="text-xs text-muted-foreground">{s.type === "cash" ? "Tiền mặt" : "Tài khoản ngân hàng"}</p>
        </div>
        <p className={cn("text-lg font-semibold tabular-nums", s.balance < 0 && "text-rose-600")}>{formatVnd(s.balance)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/giao-dich?nguon=${s.id}`} />}>
          Lịch sử
        </Button>
        {!s.archived && (
          <Button variant="outline" size="sm" onClick={() => setAdjusting(s)}>
            Điều chỉnh số dư
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setEditing(s)}>
          Sửa
        </Button>
        <Button variant="ghost" size="sm" onClick={() => toggleArchived(s)}>
          {s.archived ? "Hiện lại" : "Ẩn"}
        </Button>
      </div>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Nguồn tiền</h1>
          <p className="text-sm text-muted-foreground">Tổng: {formatVnd(cashOnHand(sources))}</p>
        </div>
        <Button onClick={() => setEditing("new")}>Thêm nguồn tiền</Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">{active.map(row)}</div>

      {archived.length > 0 && (
        <div className="space-y-3">
          <Button variant="link" className="px-0" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Ẩn" : "Xem"} {archived.length} nguồn đã ẩn
          </Button>
          {showArchived && <div className="grid gap-3 md:grid-cols-2">{archived.map(row)}</div>}
        </div>
      )}

      {editing && (
        <SourceDialog
          source={editing === "new" ? null : editing}
          nextOrder={sources.length}
          onClose={() => setEditing(null)}
        />
      )}
      {adjusting && <AdjustDialog source={adjusting} onClose={() => setAdjusting(null)} />}
    </div>
  );
}
```

Ghi chú: `Button` của base-nova nhận prop `render` để hiển thị thành `Link` (thay cho `asChild` của Radix); `nativeButton={false}` báo cho Base UI biết phần tử thật không phải `<button>`.

- [ ] **Step 4: Kiểm tra**

Run: `npx tsc --noEmit && npm run lint`
Expected: không lỗi. Nếu `Button` không nhận `render`, kiểm tra `src/components/ui/button.tsx` (phải nhận `ButtonPrimitive.Props`) và thay bằng `<Link className={buttonVariants({ variant: "outline", size: "sm" })}>`.

- [ ] **Step 5: Commit**

```bash
git add src/components/sources "src/app/(app)/nguon-tien"
git commit -m "feat: money sources screen with add, edit, hide and balance adjustment"
```

---

### Task 18: Màn hình Thùng rác

**Files:**
- Create: `src/app/(app)/thung-rac/page.tsx`

- [ ] **Step 1: Tạo `src/app/(app)/thung-rac/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/kit/ConfirmDialog";
import { MemberDot } from "@/components/kit/MemberDot";
import { TxRow } from "@/components/tx/TxRow";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateVN } from "@/domain/dates";
import { daysLeft, TRASH_DAYS } from "@/domain/trash";
import type { Transaction } from "@/domain/types";
import { useData } from "@/lib/data/DataProvider";
import { useTrash } from "@/lib/data/hooks";
import { purgeTx, restoreTx, savedMessage } from "@/lib/data/repo";

export default function TrashPage() {
  const { data, loading } = useTrash();
  const { members, debtMap } = useData();
  const [purging, setPurging] = useState<Transaction | null>(null);

  async function restore(tx: Transaction) {
    try {
      toast.success(savedMessage(await restoreTx(tx, debtMap), "Đã khôi phục"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function purge() {
    if (!purging) return;
    try {
      toast.success(savedMessage(await purgeTx(purging), "Đã xóa vĩnh viễn"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Thùng rác</h1>
        <p className="text-sm text-muted-foreground">Giao dịch đã xóa được giữ {TRASH_DAYS} ngày rồi tự xóa vĩnh viễn.</p>
      </div>

      {loading && <p className="py-10 text-center text-sm text-muted-foreground">Đang tải…</p>}
      {!loading && data.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">Thùng rác trống</p>
      )}

      <div className="space-y-2">
        {data.map((tx) => (
          <Card key={tx.id} className="gap-2 px-2 py-2">
            <TxRow
              tx={tx}
              footer={
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  {formatDateVN(tx.date)} · xóa bởi <MemberDot email={tx.deletedBy ?? ""} />
                  {members[tx.deletedBy ?? ""]?.name ?? tx.deletedBy} · còn {daysLeft(tx.deletedAt!)} ngày
                </span>
              }
            />
            <div className="flex justify-end gap-2 px-2 pb-1">
              <Button variant="ghost" size="sm" onClick={() => setPurging(tx)}>
                Xóa vĩnh viễn
              </Button>
              <Button variant="outline" size="sm" onClick={() => restore(tx)}>
                Khôi phục
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={!!purging}
        onOpenChange={(o) => !o && setPurging(null)}
        title="Xóa vĩnh viễn?"
        description="Giao dịch sẽ bị xóa hẳn và không thể khôi phục."
        confirmLabel="Xóa vĩnh viễn"
        destructive
        onConfirm={purge}
      />
    </div>
  );
}
```

- [ ] **Step 2: Kiểm tra toàn bộ**

Run: `npm test && npx tsc --noEmit && npm run lint && npm run build`
Expected: test PASS, không lỗi type/lint, build thành công với các route `/`, `/giao-dich`, `/nguon-tien`, `/thung-rac`, `/login`, `/setup`.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(app)/thung-rac"
git commit -m "feat: trash screen with restore and permanent delete"
```

---

### Task 19: Kiểm tra trên app thật

Chạy `npm run dev`, đăng nhập bằng tài khoản test (`huy.luugiah@gmail.com`, màu hồng) hoặc tài khoản chính. Dữ liệu ban đầu: VietinBank 10.000.000, LPBank 5.000.000, Tiền mặt 3.000.000.

- [ ] **Step 1: Kịch bản 5 giao dịch (spec mục 8)**, nhập từ form và đối chiếu sau mỗi bước:
  1. Thu: Lương 15.000.000 vào VietinBank → VietinBank 25.000.000; Tổng quan Thu nhập 15.000.000.
  2. Chi: Ăn uống 60.000 từ Tiền mặt → Tiền mặt 2.940.000; Chi tiêu 60.000.
  3. Chuyển: VietinBank → Tiền mặt 2.000.000, phí 1.100 → VietinBank 22.998.900, Tiền mặt 4.940.000; Chi tiêu 61.100; xem trước số dư trong form khớp.
  4. Nợ → Cho mượn: "Bạn A" 1.000.000 từ VietinBank → VietinBank 21.998.900; Đang cho mượn 1.000.000; Tổng tài sản không đổi.
  5. Nợ → Nhận trả: chọn "Bạn A: còn 1.000.000 đ", 500.000 vào LPBank → LPBank 5.500.000; Đang cho mượn 500.000.
- [ ] **Step 2: Sửa và xóa**
  - Sửa giao dịch Ăn uống thành 80.000 → Tiền mặt giảm thêm 20.000; chi tiết hiện "Sửa lần cuối" đúng người.
  - Xóa khoản cho mượn "Bạn A" → bị chặn với thông báo "đã có lần trả".
  - Xóa giao dịch Ăn uống → số dư hoàn lại; Thùng rác có giao dịch, "còn 30 ngày"; Khôi phục → số dư trừ lại.
  - Xóa lần nhận trả, rồi xóa khoản cho mượn → cả hai vào thùng rác; khôi phục lần nhận trả trước → bị chặn "khoản nợ gốc đang ở thùng rác".
- [ ] **Step 3: Nguồn tiền**: thêm "MoMo" 200.000 → Tổng tăng; điều chỉnh Tiền mặt về số thực tế (ví dụ bớt 50.000) → có giao dịch "Điều chỉnh số dư" -50.000, không làm đổi Chi tiêu tháng; Ẩn MoMo → không còn trong danh sách chọn nguồn của form; "Lịch sử" mở `/giao-dich?nguon=…` đã lọc sẵn.
- [ ] **Step 4: Hai người dùng**: đăng nhập tài khoản thứ hai ở cửa sổ khác → thấy giao dịch realtime, chấm màu khác nhau theo người nhập.
- [ ] **Step 5: Giao diện**: khổ 375px không cuộn ngang, menu dưới đáy và nút + hoạt động, form mở dạng bottom sheet; khổ desktop có sidebar, phím `N` mở form.
- [ ] **Step 6: Offline**: DevTools → Network → Offline, nhập một khoản chi → toast "Đã lưu, sẽ đồng bộ khi có mạng", có dải "Đang offline"; bật mạng lại → dữ liệu lên Firestore.
- [ ] **Step 7: Đối chiếu bằng "Tính lại"** (thủ công, vì nút Tính lại thuộc giai đoạn 3): so số dư trên app với số dư ban đầu cộng các giao dịch đã nhập ở Step 1–3.
- [ ] **Step 8: Ghi kết quả** vào mô tả PR.
