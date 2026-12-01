# Sổ thu chi — Giai đoạn 1: Nền tảng — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng project Next.js + Firebase với toàn bộ lõi nghiệp vụ (tính ảnh hưởng giao dịch, kế hoạch ghi Firestore, tính lại số dư, validate), Security Rules có test, đăng nhập Google giới hạn email, và màn hình thiết lập lần đầu.

**Architecture:** Lõi nghiệp vụ là các hàm thuần trong `src/domain/` (không import Firebase), được test kỹ bằng Vitest. Mỗi thao tác giao dịch sinh ra danh sách `Write[]` thuần; lớp mỏng `src/lib/firebase/apply.ts` chuyển `Write[]` thành một `writeBatch` Firestore. Truy cập bị giới hạn bằng Security Rules dựa trên `config/app.allowedEmails`.

**Tech Stack:** Next.js 16 (App Router, TypeScript), Tailwind CSS 4, shadcn/ui, Firebase JS SDK 13 (Auth + Firestore), Zod 4, Vitest 5, firebase-tools 15, @firebase/rules-unit-testing 6.

**Spec:** `docs/superpowers/specs/2026-12-01-so-thu-chi-design.md`

**Lộ trình các giai đoạn:**
- **Giai đoạn 1 (plan này):** nền tảng, lõi nghiệp vụ, rules, đăng nhập, thiết lập lần đầu, trang chủ tối giản hiển thị số dư.
- **Giai đoạn 2 (plan riêng):** khung app responsive, form nhập liệu 4 tab, Tổng quan, Giao dịch (lọc/sửa/xóa), Nguồn tiền + điều chỉnh số dư, Thùng rác.
- **Giai đoạn 3 (plan riêng):** Lịch, Báo cáo, Khoản nợ, Cài đặt (màu, hạng mục, tính lại số dư), PWA, deploy Vercel.

**Firebase project:** `so-thu-chi-3afc5` (tài khoản Google cá nhân của Huy, gói Spark). Đã bật Google sign-in, đã tạo Firestore `(default)` ở `asia-southeast1` chế độ production, đã đăng ký web app `so-thu-chi-web`.

---

## Cấu trúc file

```
.env.local.example            # mẫu biến môi trường Firebase (commit)
.env.local                    # giá trị thật (KHÔNG commit)
firebase.json                 # cấu hình rules + emulator
.firebaserc                   # project mặc định
firestore.rules               # Security Rules
vitest.config.ts
src/domain/                   # lõi nghiệp vụ, hàm thuần, không import Firebase
  types.ts                    # kiểu dữ liệu chung + hằng số
  money.ts (+ .test.ts)       # định dạng/parse VNĐ
  dates.ts (+ .test.ts)       # ngày theo giờ VN, tuần, tháng
  paths.ts (+ .test.ts)       # thao tác field path "a.b.c"
  effects.ts (+ .test.ts)     # giao dịch → thay đổi số dư/stats/nợ
  writes.ts (+ .test.ts)      # thao tác → danh sách Write
  recompute.ts (+ .test.ts)   # tính lại toàn bộ từ giao dịch
  schemas.ts (+ .test.ts)     # Zod validate dữ liệu nhập
  defaults.ts                 # nguồn tiền, hạng mục mặc định
  setup.ts (+ .test.ts)       # Write[] cho thiết lập lần đầu
src/lib/firebase/
  client.ts                   # khởi tạo app/auth/firestore (lazy, chỉ client)
  apply.ts                    # Write[] → writeBatch
src/lib/auth/AuthProvider.tsx # context đăng nhập + kiểm tra quyền
src/lib/data/hooks.ts         # hook realtime: config, sources, categories
src/app/layout.tsx            # (sửa) lang="vi", AuthProvider, font
src/app/login/page.tsx
src/app/setup/page.tsx
src/app/(app)/layout.tsx      # chặn truy cập, chuyển hướng login/setup
src/app/(app)/page.tsx        # trang chủ tối giản: danh sách số dư
tests/rules/firestore.rules.test.ts
```

---

### Task 1: Scaffold Next.js và công cụ test

**Files:**
- Create: toàn bộ scaffold Next.js, `vitest.config.ts`
- Modify: `package.json` (scripts), `.gitignore`

- [ ] **Step 1: Tạo scaffold ở thư mục tạm rồi chép vào repo** (create-next-app từ chối thư mục có README)

```bash
cd /Users/giahuy/Github
npx create-next-app@latest so-thu-chi-tmp --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes --skip-install
rsync -a --exclude .git --exclude README.md so-thu-chi-tmp/ so-thu-chi/
rm -rf so-thu-chi-tmp
cd so-thu-chi
```

- [ ] **Step 2: Cài dependency**

```bash
npm install
npm install firebase@13 zod@4 lucide-react
npm install -D vitest@5 firebase-tools@15 @firebase/rules-unit-testing@6
```

- [ ] **Step 3: Khởi tạo shadcn/ui**

```bash
npx shadcn@latest init -d
npx shadcn@latest add button card input label sonner
```

- [ ] **Step 4: Tạo `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
  },
});
```

- [ ] **Step 5: Thêm scripts vào `package.json`** (giữ các script sẵn có `dev`, `build`, `start`, `lint`)

```json
"test": "vitest run src",
"test:watch": "vitest src",
"test:rules": "firebase emulators:exec --only firestore --project demo-so-thu-chi \"vitest run tests/rules\""
```

- [ ] **Step 6: Đảm bảo `.gitignore` có các dòng sau** (thêm nếu thiếu)

```
.env*.local
firebase-debug.log
firestore-debug.log
```

- [ ] **Step 7: Kiểm tra build**

Run: `npm run build`
Expected: build thành công, không lỗi.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Tailwind, shadcn/ui, Vitest"
```

---

### Task 2: Kiểu dữ liệu chung

**Files:**
- Create: `src/domain/types.ts`

- [ ] **Step 1: Tạo `src/domain/types.ts`**

```ts
export type TxType =
  | "expense"
  | "income"
  | "transfer"
  | "lend"
  | "borrow"
  | "collect"
  | "repay"
  | "adjust";

export const TX_TYPES: TxType[] = [
  "expense",
  "income",
  "transfer",
  "lend",
  "borrow",
  "collect",
  "repay",
  "adjust",
];

/** Dữ liệu người dùng nhập cho một giao dịch. */
export interface TxData {
  type: TxType;
  /** Số nguyên VNĐ. `adjust` có thể âm; các loại khác > 0. */
  amount: number;
  /** Phí, số nguyên ≥ 0. Chỉ khác 0 ở transfer/collect/repay. */
  fee: number;
  fromSourceId?: string;
  toSourceId?: string;
  categoryId?: string;
  debtId?: string;
  /** YYYY-MM-DD theo giờ Việt Nam. */
  date: string;
  note: string;
}

export interface Transaction extends TxData {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: string | null;
}

export interface Source {
  id: string;
  name: string;
  type: "bank" | "cash";
  openingBalance: number;
  balance: number;
  color: string;
  icon: string;
  order: number;
  archived: boolean;
}

export interface Category {
  id: string;
  name: string;
  kind: "income" | "expense";
  color: string;
  icon: string;
  order: number;
  hidden: boolean;
  system: boolean;
}

export interface Debt {
  id: string;
  direction: "lend" | "borrow";
  person: string;
  principal: number;
  paid: number;
  date: string;
  dueDate: string | null;
  note: string;
  deleted: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface DayStats {
  income: number;
  expense: number;
}

export interface MonthStats {
  income: number;
  expense: number;
  byCategory: Record<string, number>;
  byDay: Record<string, DayStats>;
}

export interface Member {
  email: string;
  name: string;
  color: string;
}

export interface AppConfig {
  allowedEmails: string[];
  members: Member[];
}

/** Id cố định của hạng mục hệ thống "Phí ngân hàng". */
export const FEE_CATEGORY_ID = "phi-ngan-hang";

export function debtRemaining(d: Pick<Debt, "principal" | "paid">): number {
  return d.principal - d.paid;
}

export function debtStatus(d: Pick<Debt, "principal" | "paid">): "open" | "settled" {
  return debtRemaining(d) > 0 ? "open" : "settled";
}
```

- [ ] **Step 2: Kiểm tra type**

Run: `npx tsc --noEmit`
Expected: không lỗi.

- [ ] **Step 3: Commit**

```bash
git add src/domain/types.ts
git commit -m "feat(domain): add shared types"
```

---

### Task 3: Định dạng tiền VNĐ

**Files:**
- Create: `src/domain/money.ts`
- Test: `src/domain/money.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { formatVnd, formatVndInput, parseVndInput } from "./money";

describe("formatVnd", () => {
  it("dùng dấu chấm phân cách hàng nghìn và hậu tố đ", () => {
    expect(formatVnd(1500000)).toBe("1.500.000 đ");
    expect(formatVnd(0)).toBe("0 đ");
  });
  it("hiển thị số âm", () => {
    expect(formatVnd(-60000)).toBe("-60.000 đ");
  });
});

describe("parseVndInput", () => {
  it("bỏ mọi ký tự không phải số", () => {
    expect(parseVndInput("1.500.000")).toBe(1500000);
    expect(parseVndInput("2,000 đ")).toBe(2000);
  });
  it("chuỗi rỗng trả về 0", () => {
    expect(parseVndInput("")).toBe(0);
  });
});

describe("formatVndInput", () => {
  it("định dạng lại chuỗi đang gõ", () => {
    expect(formatVndInput("1500000")).toBe("1.500.000");
    expect(formatVndInput("")).toBe("");
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/money.test.ts`
Expected: FAIL, không tìm thấy module `./money`.

- [ ] **Step 3: Viết `src/domain/money.ts`**

```ts
const numberFormat = new Intl.NumberFormat("vi-VN");

export function formatVnd(n: number): string {
  return `${numberFormat.format(n)} đ`;
}

export function parseVndInput(s: string): number {
  const digits = s.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function formatVndInput(s: string): string {
  const n = parseVndInput(s);
  return n ? numberFormat.format(n) : "";
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/money.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/money.ts src/domain/money.test.ts
git commit -m "feat(domain): add VND formatting helpers"
```

---

### Task 4: Tiện ích ngày tháng

**Files:**
- Create: `src/domain/dates.ts`
- Test: `src/domain/dates.test.ts`

Ghi chú: 2026-12-01 là thứ Ba. Tuần bắt đầu thứ Hai.

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { addDays, dayKey, monthKey, monthRange, todayVN, weekRange } from "./dates";

describe("todayVN", () => {
  it("dùng múi giờ Asia/Ho_Chi_Minh (UTC+7)", () => {
    expect(todayVN(new Date("2026-12-01T16:59:00Z"))).toBe("2026-12-01");
    expect(todayVN(new Date("2026-12-01T17:00:00Z"))).toBe("2026-12-02");
  });
});

describe("monthKey / dayKey", () => {
  it("cắt chuỗi ngày", () => {
    expect(monthKey("2026-12-05")).toBe("2026-12");
    expect(dayKey("2026-12-05")).toBe("05");
  });
});

describe("addDays", () => {
  it("cộng qua ranh giới tháng và năm", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("weekRange", () => {
  it("tuần từ thứ Hai đến Chủ nhật", () => {
    expect(weekRange("2026-12-03")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(weekRange("2026-11-30")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(weekRange("2026-12-06")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
  });
});

describe("monthRange", () => {
  it("trả về ngày đầu và cuối tháng", () => {
    expect(monthRange("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(monthRange("2028-02")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/dates.test.ts`
Expected: FAIL, không tìm thấy module `./dates`.

- [ ] **Step 3: Viết `src/domain/dates.ts`**

```ts
const pad = (n: number) => String(n).padStart(2, "0");

export function toDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function parseDateKey(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function dayKey(date: string): string {
  return date.slice(8, 10);
}

export function addDays(date: string, n: number): string {
  const d = parseDateKey(date);
  d.setUTCDate(d.getUTCDate() + n);
  return toDateKey(d);
}

export function todayVN(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export interface DateRange {
  start: string;
  end: string;
}

export function weekRange(date: string): DateRange {
  const dow = (parseDateKey(date).getUTCDay() + 6) % 7; // thứ Hai = 0
  const start = addDays(date, -dow);
  return { start, end: addDays(start, 6) };
}

export function monthRange(month: string): DateRange {
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${pad(lastDay)}` };
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/dates.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/dates.ts src/domain/dates.test.ts
git commit -m "feat(domain): add Vietnam-timezone date helpers"
```

---

### Task 5: Tiện ích field path

**Files:**
- Create: `src/domain/paths.ts`
- Test: `src/domain/paths.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { addAtPath, nest } from "./paths";

describe("nest", () => {
  it("biến field path phẳng thành object lồng, bọc giá trị lá", () => {
    const out = nest({ income: 5, "byCategory.an-uong": 3, "byDay.01.expense": 2 }, (n) => n * 10);
    expect(out).toEqual({
      income: 50,
      byCategory: { "an-uong": 30 },
      byDay: { "01": { expense: 20 } },
    });
  });
});

describe("addAtPath", () => {
  it("cộng dồn vào object lồng, tạo nhánh khi chưa có", () => {
    const obj: Record<string, unknown> = { byDay: { "01": { income: 1 } } };
    addAtPath(obj, "byDay.01.income", 4);
    addAtPath(obj, "byDay.02.expense", 7);
    addAtPath(obj, "income", 2);
    expect(obj).toEqual({
      income: 2,
      byDay: { "01": { income: 5 }, "02": { expense: 7 } },
    });
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/paths.test.ts`
Expected: FAIL, không tìm thấy module `./paths`.

- [ ] **Step 3: Viết `src/domain/paths.ts`**

```ts
type Tree = Record<string, unknown>;

function descend(obj: Tree, parts: string[]): Tree {
  let cur = obj;
  for (const p of parts) {
    if (typeof cur[p] !== "object" || cur[p] === null) cur[p] = {};
    cur = cur[p] as Tree;
  }
  return cur;
}

export function nest(fields: Record<string, number>, leaf: (n: number) => unknown): Tree {
  const out: Tree = {};
  for (const [path, n] of Object.entries(fields)) {
    const parts = path.split(".");
    const last = parts.pop()!;
    descend(out, parts)[last] = leaf(n);
  }
  return out;
}

export function addAtPath(obj: Tree, path: string, n: number): void {
  const parts = path.split(".");
  const last = parts.pop()!;
  const parent = descend(obj, parts);
  parent[last] = ((parent[last] as number | undefined) ?? 0) + n;
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/paths.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/paths.ts src/domain/paths.test.ts
git commit -m "feat(domain): add field-path helpers"
```

---

### Task 6: Tính ảnh hưởng giao dịch (`computeEffects`)

**Files:**
- Create: `src/domain/effects.ts`
- Test: `src/domain/effects.test.ts`

`Effects` là map `đường dẫn document → (field path → số cần cộng)`, ví dụ:
`{ "sources/vietinbank": { balance: -100 }, "stats/2026-12": { expense: 100, "byCategory.an-uong": 100, "byDay.01.expense": 100 } }`.

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { computeEffects, mergeEffects, negateEffects } from "./effects";
import { FEE_CATEGORY_ID, type TxData } from "./types";

const base = { fee: 0, date: "2026-12-01", note: "" };

describe("computeEffects", () => {
  it("expense: trừ nguồn, cộng chi theo hạng mục và ngày", () => {
    const tx: TxData = { ...base, type: "expense", amount: 60000, fromSourceId: "tien-mat", categoryId: "an-uong" };
    expect(computeEffects(tx)).toEqual({
      "sources/tien-mat": { balance: -60000 },
      "stats/2026-12": { expense: 60000, "byCategory.an-uong": 60000, "byDay.01.expense": 60000 },
    });
  });

  it("income: cộng nguồn, cộng thu", () => {
    const tx: TxData = { ...base, type: "income", amount: 15000000, toSourceId: "vietinbank", categoryId: "luong" };
    expect(computeEffects(tx)).toEqual({
      "sources/vietinbank": { balance: 15000000 },
      "stats/2026-12": { income: 15000000, "byCategory.luong": 15000000, "byDay.01.income": 15000000 },
    });
  });

  it("transfer không phí: chỉ chuyển số dư, không vào báo cáo", () => {
    const tx: TxData = { ...base, type: "transfer", amount: 2000000, fromSourceId: "vietinbank", toSourceId: "tien-mat" };
    expect(computeEffects(tx)).toEqual({
      "sources/vietinbank": { balance: -2000000 },
      "sources/tien-mat": { balance: 2000000 },
    });
  });

  it("transfer có phí: nguồn gửi trừ cả phí, phí tính là chi", () => {
    const tx: TxData = { ...base, type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vietinbank", toSourceId: "tien-mat" };
    expect(computeEffects(tx)).toEqual({
      "sources/vietinbank": { balance: -2001100 },
      "sources/tien-mat": { balance: 2000000 },
      "stats/2026-12": { expense: 1100, [`byCategory.${FEE_CATEGORY_ID}`]: 1100, "byDay.01.expense": 1100 },
    });
  });

  it("lend: trừ nguồn, không vào báo cáo", () => {
    const tx: TxData = { ...base, type: "lend", amount: 1000000, fromSourceId: "vietinbank", debtId: "d1" };
    expect(computeEffects(tx)).toEqual({ "sources/vietinbank": { balance: -1000000 } });
  });

  it("borrow: cộng nguồn, không vào báo cáo", () => {
    const tx: TxData = { ...base, type: "borrow", amount: 3000000, toSourceId: "lpbank", debtId: "d2" };
    expect(computeEffects(tx)).toEqual({ "sources/lpbank": { balance: 3000000 } });
  });

  it("collect có phí: nguồn nhận cộng (amount - fee), nợ ghi nhận đủ amount", () => {
    const tx: TxData = { ...base, type: "collect", amount: 500000, fee: 3300, toSourceId: "lpbank", debtId: "d1" };
    expect(computeEffects(tx)).toEqual({
      "sources/lpbank": { balance: 496700 },
      "debts/d1": { paid: 500000 },
      "stats/2026-12": { expense: 3300, [`byCategory.${FEE_CATEGORY_ID}`]: 3300, "byDay.01.expense": 3300 },
    });
  });

  it("repay: nguồn trả trừ (amount + fee), nợ ghi nhận amount", () => {
    const tx: TxData = { ...base, type: "repay", amount: 1000000, fee: 0, fromSourceId: "tien-mat", debtId: "d2" };
    expect(computeEffects(tx)).toEqual({
      "sources/tien-mat": { balance: -1000000 },
      "debts/d2": { paid: 1000000 },
    });
  });

  it("adjust: cộng chênh lệch (có thể âm) vào nguồn, không vào báo cáo", () => {
    const tx: TxData = { ...base, type: "adjust", amount: -25000, toSourceId: "tien-mat" };
    expect(computeEffects(tx)).toEqual({ "sources/tien-mat": { balance: -25000 } });
  });

  it("thiếu nguồn bắt buộc thì ném lỗi", () => {
    const tx: TxData = { ...base, type: "expense", amount: 1, categoryId: "an-uong" };
    expect(() => computeEffects(tx)).toThrow("fromSourceId");
  });
});

describe("negateEffects / mergeEffects", () => {
  const a = { "sources/x": { balance: 100 }, "stats/2026-12": { expense: 100, "byDay.01.expense": 100 } };
  const b = { "sources/x": { balance: -100 }, "sources/y": { balance: 50 } };

  it("negate đảo dấu mọi giá trị", () => {
    expect(negateEffects(a)).toEqual({
      "sources/x": { balance: -100 },
      "stats/2026-12": { expense: -100, "byDay.01.expense": -100 },
    });
  });

  it("merge cộng dồn và bỏ giá trị 0, bỏ document rỗng", () => {
    expect(mergeEffects(a, b)).toEqual({
      "sources/y": { balance: 50 },
      "stats/2026-12": { expense: 100, "byDay.01.expense": 100 },
    });
  });

  it("merge(x, negate(x)) rỗng", () => {
    expect(mergeEffects(a, negateEffects(a))).toEqual({});
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/effects.test.ts`
Expected: FAIL, không tìm thấy module `./effects`.

- [ ] **Step 3: Viết `src/domain/effects.ts`**

```ts
import { dayKey, monthKey } from "./dates";
import { FEE_CATEGORY_ID, type TxData } from "./types";

/** đường dẫn document → (field path → giá trị cộng thêm) */
export type Effects = Record<string, Record<string, number>>;

function add(e: Effects, doc: string, field: string, n: number): void {
  if (n === 0) return;
  e[doc] ??= {};
  e[doc][field] = (e[doc][field] ?? 0) + n;
}

function addStat(e: Effects, date: string, kind: "income" | "expense", categoryId: string, n: number): void {
  const doc = `stats/${monthKey(date)}`;
  add(e, doc, kind, n);
  add(e, doc, `byCategory.${categoryId}`, n);
  add(e, doc, `byDay.${dayKey(date)}.${kind}`, n);
}

function need(value: string | undefined, name: string): string {
  if (!value) throw new Error(`Giao dịch thiếu ${name}`);
  return value;
}

export function computeEffects(tx: TxData): Effects {
  const e: Effects = {};
  const { amount } = tx;
  const fee = tx.fee ?? 0;
  const source = (id: string | undefined, name: string, n: number) =>
    add(e, `sources/${need(id, name)}`, "balance", n);
  const debt = (n: number) => add(e, `debts/${need(tx.debtId, "debtId")}`, "paid", n);

  switch (tx.type) {
    case "expense":
      source(tx.fromSourceId, "fromSourceId", -amount);
      addStat(e, tx.date, "expense", need(tx.categoryId, "categoryId"), amount);
      break;
    case "income":
      source(tx.toSourceId, "toSourceId", amount);
      addStat(e, tx.date, "income", need(tx.categoryId, "categoryId"), amount);
      break;
    case "transfer":
      source(tx.fromSourceId, "fromSourceId", -(amount + fee));
      source(tx.toSourceId, "toSourceId", amount);
      break;
    case "lend":
      source(tx.fromSourceId, "fromSourceId", -amount);
      break;
    case "borrow":
      source(tx.toSourceId, "toSourceId", amount);
      break;
    case "collect":
      source(tx.toSourceId, "toSourceId", amount - fee);
      debt(amount);
      break;
    case "repay":
      source(tx.fromSourceId, "fromSourceId", -(amount + fee));
      debt(amount);
      break;
    case "adjust":
      source(tx.toSourceId, "toSourceId", amount);
      break;
  }

  if (fee > 0) addStat(e, tx.date, "expense", FEE_CATEGORY_ID, fee);
  return e;
}

export function negateEffects(e: Effects): Effects {
  const out: Effects = {};
  for (const [doc, fields] of Object.entries(e)) {
    for (const [field, n] of Object.entries(fields)) add(out, doc, field, -n);
  }
  return out;
}

export function mergeEffects(...list: Effects[]): Effects {
  const sum: Effects = {};
  for (const e of list) {
    for (const [doc, fields] of Object.entries(e)) {
      for (const [field, n] of Object.entries(fields)) {
        sum[doc] ??= {};
        sum[doc][field] = (sum[doc][field] ?? 0) + n;
      }
    }
  }
  const out: Effects = {};
  for (const [doc, fields] of Object.entries(sum)) {
    for (const [field, n] of Object.entries(fields)) add(out, doc, field, n);
  }
  return out;
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/effects.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/effects.ts src/domain/effects.test.ts
git commit -m "feat(domain): compute balance/stats/debt effects per transaction"
```

---

### Task 7: Kế hoạch ghi Firestore (`writes.ts`)

**Files:**
- Create: `src/domain/writes.ts`
- Test: `src/domain/writes.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { planCreate, planDelete, planPurge, planRestore, planUpdate, type Meta, type Write } from "./writes";
import type { Transaction, TxData } from "./types";

const meta: Meta = { email: "linh@example.com", now: new Date("2026-12-01T03:00:00Z") };
const later: Meta = { email: "huy@example.com", now: new Date("2026-12-02T03:00:00Z") };

const expense: TxData = {
  type: "expense", amount: 60000, fee: 0, fromSourceId: "tien-mat", categoryId: "an-uong", date: "2026-12-01", note: "Phở",
};

function stored(data: TxData, id = "t1"): Transaction {
  return {
    ...data, id,
    createdBy: meta.email, createdAt: meta.now, updatedBy: meta.email, updatedAt: meta.now,
    deletedAt: null, deletedBy: null,
  };
}

const incs = (ws: Write[]) =>
  Object.fromEntries(ws.filter((w) => w.kind === "increment").map((w) => [w.path, (w as { fields: object }).fields]));

describe("planCreate", () => {
  it("ghi giao dịch kèm người tạo và các increment", () => {
    const ws = planCreate("t1", expense, meta);
    expect(ws[0]).toEqual({
      kind: "set",
      path: "transactions/t1",
      data: {
        ...expense,
        createdBy: meta.email, createdAt: meta.now, updatedBy: meta.email, updatedAt: meta.now,
        deletedAt: null, deletedBy: null,
      },
    });
    expect(incs(ws)).toEqual({
      "sources/tien-mat": { balance: -60000 },
      "stats/2026-12": { expense: 60000, "byCategory.an-uong": 60000, "byDay.01.expense": 60000 },
    });
  });

  it("bỏ các field undefined", () => {
    const ws = planCreate("t1", { ...expense, toSourceId: undefined }, meta);
    expect(Object.keys((ws[0] as { data: object }).data)).not.toContain("toSourceId");
  });

  it("lend tạo luôn khoản nợ và gán debtId", () => {
    const lend: TxData = { type: "lend", amount: 1000000, fee: 0, fromSourceId: "vietinbank", date: "2026-12-01", note: "" };
    const ws = planCreate("t2", lend, meta, { id: "d1", person: "Bạn A", dueDate: null });
    expect(ws).toContainEqual({
      kind: "set",
      path: "debts/d1",
      data: {
        direction: "lend", person: "Bạn A", principal: 1000000, paid: 0, date: "2026-12-01",
        dueDate: null, note: "", deleted: false, createdBy: meta.email, createdAt: meta.now,
      },
    });
    const txWrite = ws.find((w) => w.path === "transactions/t2") as { data: TxData };
    expect(txWrite.data.debtId).toBe("d1");
  });

  it("lend thiếu thông tin nợ thì ném lỗi", () => {
    const lend: TxData = { type: "lend", amount: 1, fee: 0, fromSourceId: "v", date: "2026-12-01", note: "" };
    expect(() => planCreate("t2", lend, meta)).toThrow();
  });
});

describe("planUpdate", () => {
  it("hoàn tác cũ, áp mới, chỉ ghi phần chênh lệch", () => {
    const old = stored(expense);
    const next: TxData = { ...expense, amount: 80000, fromSourceId: "vietinbank" };
    const ws = planUpdate(old, next, later);
    expect(ws[0]).toEqual({
      kind: "merge",
      path: "transactions/t1",
      data: { ...next, updatedBy: later.email, updatedAt: later.now },
    });
    expect(incs(ws)).toEqual({
      "sources/tien-mat": { balance: 60000 },
      "sources/vietinbank": { balance: -80000 },
      "stats/2026-12": { expense: 20000, "byCategory.an-uong": 20000, "byDay.01.expense": 20000 },
    });
  });

  it("đổi ngày sang tháng khác thì chuyển stats giữa hai tháng", () => {
    const old = stored(expense);
    const ws = planUpdate(old, { ...expense, date: "2026-11-30" }, later);
    expect(incs(ws)).toEqual({
      "stats/2026-12": { expense: -60000, "byCategory.an-uong": -60000, "byDay.01.expense": -60000 },
      "stats/2026-11": { expense: 60000, "byCategory.an-uong": 60000, "byDay.30.expense": 60000 },
    });
  });

  it("sửa lend cập nhật luôn số tiền gốc của khoản nợ", () => {
    const old = stored({ type: "lend", amount: 1000000, fee: 0, fromSourceId: "v", debtId: "d1", date: "2026-12-01", note: "" });
    const ws = planUpdate(old, { type: "lend", amount: 1200000, fee: 0, fromSourceId: "v", date: "2026-12-01", note: "x" }, later);
    expect(ws).toContainEqual({ kind: "merge", path: "debts/d1", data: { principal: 1200000, date: "2026-12-01", note: "x" } });
    const txWrite = ws.find((w) => w.path === "transactions/t1") as { data: TxData };
    expect(txWrite.data.debtId).toBe("d1");
  });

  it("không cho đổi loại giao dịch", () => {
    expect(() => planUpdate(stored(expense), { ...expense, type: "income", toSourceId: "v" }, later)).toThrow();
  });

  it("không cho sửa giao dịch trong thùng rác", () => {
    expect(() => planUpdate({ ...stored(expense), deletedAt: meta.now }, expense, later)).toThrow();
  });
});

describe("planDelete / planRestore / planPurge", () => {
  it("xóa mềm: đánh dấu và hoàn tác ảnh hưởng", () => {
    const ws = planDelete(stored(expense), later);
    expect(ws[0]).toEqual({
      kind: "merge",
      path: "transactions/t1",
      data: { deletedAt: later.now, deletedBy: later.email, updatedBy: later.email, updatedAt: later.now },
    });
    expect(incs(ws)).toEqual({
      "sources/tien-mat": { balance: 60000 },
      "stats/2026-12": { expense: -60000, "byCategory.an-uong": -60000, "byDay.01.expense": -60000 },
    });
  });

  it("xóa lend thì ẩn khoản nợ", () => {
    const old = stored({ type: "lend", amount: 1, fee: 0, fromSourceId: "v", debtId: "d1", date: "2026-12-01", note: "" });
    expect(planDelete(old, later)).toContainEqual({ kind: "merge", path: "debts/d1", data: { deleted: true } });
  });

  it("khôi phục: bỏ đánh dấu và áp lại ảnh hưởng", () => {
    const deleted = { ...stored(expense), deletedAt: later.now, deletedBy: later.email };
    const ws = planRestore(deleted, meta);
    expect(ws[0]).toEqual({
      kind: "merge", path: "transactions/t1",
      data: { deletedAt: null, deletedBy: null, updatedBy: meta.email, updatedAt: meta.now },
    });
    expect(incs(ws)["sources/tien-mat"]).toEqual({ balance: -60000 });
  });

  it("xóa vĩnh viễn chỉ áp dụng cho giao dịch trong thùng rác", () => {
    expect(() => planPurge(stored(expense))).toThrow();
    const deleted = { ...stored({ type: "borrow", amount: 1, fee: 0, toSourceId: "v", debtId: "d2", date: "2026-12-01", note: "" }), deletedAt: later.now };
    expect(planPurge(deleted)).toEqual([
      { kind: "delete", path: "transactions/t1" },
      { kind: "delete", path: "debts/d2" },
    ]);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/writes.test.ts`
Expected: FAIL, không tìm thấy module `./writes`.

- [ ] **Step 3: Viết `src/domain/writes.ts`**

```ts
import { computeEffects, mergeEffects, negateEffects, type Effects } from "./effects";
import type { Transaction, TxData, TxType } from "./types";

export type Write =
  | { kind: "set"; path: string; data: Record<string, unknown> }
  | { kind: "merge"; path: string; data: Record<string, unknown> }
  | { kind: "increment"; path: string; fields: Record<string, number> }
  | { kind: "delete"; path: string };

export interface Meta {
  email: string;
  now: Date;
}

export interface NewDebtInfo {
  id: string;
  person: string;
  dueDate: string | null;
}

const opensDebt = (t: TxType) => t === "lend" || t === "borrow";

function clean<T extends object>(obj: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function txFields(data: TxData): Record<string, unknown> {
  const { type, amount, fee, fromSourceId, toSourceId, categoryId, debtId, date, note } = data;
  return clean({ type, amount, fee, fromSourceId, toSourceId, categoryId, debtId, date, note });
}

function increments(e: Effects): Write[] {
  return Object.entries(e).map(([path, fields]) => ({ kind: "increment" as const, path, fields }));
}

export function planCreate(id: string, data: TxData, meta: Meta, debt?: NewDebtInfo): Write[] {
  const tx: TxData = { ...data };
  const writes: Write[] = [];
  if (opensDebt(data.type)) {
    if (!debt) throw new Error("Thiếu thông tin khoản nợ");
    tx.debtId = debt.id;
    writes.push({
      kind: "set",
      path: `debts/${debt.id}`,
      data: {
        direction: data.type, person: debt.person, principal: data.amount, paid: 0, date: data.date,
        dueDate: debt.dueDate, note: data.note, deleted: false, createdBy: meta.email, createdAt: meta.now,
      },
    });
  }
  writes.unshift({
    kind: "set",
    path: `transactions/${id}`,
    data: {
      ...txFields(tx),
      createdBy: meta.email, createdAt: meta.now, updatedBy: meta.email, updatedAt: meta.now,
      deletedAt: null, deletedBy: null,
    },
  });
  writes.push(...increments(computeEffects(tx)));
  return writes;
}

export function planUpdate(old: Transaction, next: TxData, meta: Meta): Write[] {
  if (old.deletedAt) throw new Error("Không thể sửa giao dịch trong thùng rác");
  if (old.type !== next.type) throw new Error("Không thể đổi loại giao dịch");
  const tx: TxData = opensDebt(old.type) ? { ...next, debtId: old.debtId } : next;
  const writes: Write[] = [
    { kind: "merge", path: `transactions/${old.id}`, data: { ...txFields(tx), updatedBy: meta.email, updatedAt: meta.now } },
  ];
  if (opensDebt(old.type)) {
    writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { principal: tx.amount, date: tx.date, note: tx.note } });
  }
  writes.push(...increments(mergeEffects(negateEffects(computeEffects(old)), computeEffects(tx))));
  return writes;
}

export function planDelete(old: Transaction, meta: Meta): Write[] {
  if (old.deletedAt) throw new Error("Giao dịch đã ở trong thùng rác");
  const writes: Write[] = [
    {
      kind: "merge",
      path: `transactions/${old.id}`,
      // updatedBy bắt buộc: Security Rules yêu cầu updatedBy == người ghi ở mọi lần update
      data: { deletedAt: meta.now, deletedBy: meta.email, updatedBy: meta.email, updatedAt: meta.now },
    },
  ];
  if (opensDebt(old.type)) writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { deleted: true } });
  writes.push(...increments(negateEffects(computeEffects(old))));
  return writes;
}

export function planRestore(old: Transaction, meta: Meta): Write[] {
  if (!old.deletedAt) throw new Error("Giao dịch không ở trong thùng rác");
  const writes: Write[] = [
    {
      kind: "merge",
      path: `transactions/${old.id}`,
      data: { deletedAt: null, deletedBy: null, updatedBy: meta.email, updatedAt: meta.now },
    },
  ];
  if (opensDebt(old.type)) writes.push({ kind: "merge", path: `debts/${old.debtId}`, data: { deleted: false } });
  writes.push(...increments(computeEffects(old)));
  return writes;
}

export function planPurge(old: Transaction): Write[] {
  if (!old.deletedAt) throw new Error("Chỉ xóa vĩnh viễn giao dịch trong thùng rác");
  const writes: Write[] = [{ kind: "delete", path: `transactions/${old.id}` }];
  if (opensDebt(old.type)) writes.push({ kind: "delete", path: `debts/${old.debtId}` });
  return writes;
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/writes.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/writes.ts src/domain/writes.test.ts
git commit -m "feat(domain): plan Firestore writes for create/update/delete/restore/purge"
```

---

### Task 8: Tính lại toàn bộ (`recompute`)

**Files:**
- Create: `src/domain/recompute.ts`
- Test: `src/domain/recompute.test.ts`

- [ ] **Step 1: Viết test** (gồm kịch bản 5 giao dịch trong spec)

```ts
import { describe, expect, it } from "vitest";
import { recompute } from "./recompute";
import { computeEffects, mergeEffects } from "./effects";
import { FEE_CATEGORY_ID, type TxData } from "./types";

const sources = [
  { id: "vietinbank", openingBalance: 10000000 },
  { id: "lpbank", openingBalance: 5000000 },
  { id: "tien-mat", openingBalance: 3000000 },
];
const d = { fee: 0, date: "2026-12-01", note: "" };
const txs: (TxData & { deletedAt: Date | null })[] = [
  { ...d, deletedAt: null, type: "income", amount: 15000000, toSourceId: "vietinbank", categoryId: "luong" },
  { ...d, deletedAt: null, type: "expense", amount: 60000, fromSourceId: "tien-mat", categoryId: "an-uong" },
  { ...d, deletedAt: null, type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vietinbank", toSourceId: "tien-mat" },
  { ...d, deletedAt: null, type: "lend", amount: 1000000, fromSourceId: "vietinbank", debtId: "d1" },
  { ...d, deletedAt: null, type: "collect", amount: 500000, toSourceId: "lpbank", debtId: "d1", date: "2026-12-02" },
  { ...d, deletedAt: new Date(), type: "expense", amount: 999, fromSourceId: "lpbank", categoryId: "an-uong" },
];

describe("recompute", () => {
  const r = recompute(sources, [{ id: "d1" }, { id: "d9" }], txs);

  it("số dư = số dư ban đầu + mọi giao dịch chưa xóa", () => {
    expect(r.balances).toEqual({
      vietinbank: 10000000 + 15000000 - 2001100 - 1000000,
      lpbank: 5000000 + 500000,
      "tien-mat": 3000000 - 60000 + 2000000,
    });
  });

  it("stats theo tháng, hạng mục, ngày", () => {
    expect(r.stats).toEqual({
      "2026-12": {
        income: 15000000,
        expense: 61100,
        byCategory: { luong: 15000000, "an-uong": 60000, [FEE_CATEGORY_ID]: 1100 },
        byDay: { "01": { income: 15000000, expense: 61100 } },
      },
    });
  });

  it("đã trả của từng khoản nợ, kể cả khoản chưa trả lần nào", () => {
    expect(r.debtsPaid).toEqual({ d1: 500000, d9: 0 });
  });

  it("khớp với cộng dồn từng giao dịch", () => {
    const live = txs.filter((t) => !t.deletedAt);
    const sum = mergeEffects(...live.map(computeEffects));
    expect(r.balances.vietinbank - 10000000).toBe(sum["sources/vietinbank"].balance);
    expect(r.stats["2026-12"].expense).toBe(sum["stats/2026-12"].expense);
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/recompute.test.ts`
Expected: FAIL, không tìm thấy module `./recompute`.

- [ ] **Step 3: Viết `src/domain/recompute.ts`**

```ts
import { computeEffects } from "./effects";
import { addAtPath } from "./paths";
import type { MonthStats, TxData } from "./types";

export interface RecomputeResult {
  balances: Record<string, number>;
  stats: Record<string, MonthStats>;
  debtsPaid: Record<string, number>;
}

export function emptyMonthStats(): MonthStats {
  return { income: 0, expense: 0, byCategory: {}, byDay: {} };
}

export function recompute(
  sources: { id: string; openingBalance: number }[],
  debts: { id: string }[],
  txs: (TxData & { deletedAt?: Date | null })[],
): RecomputeResult {
  const balances: Record<string, number> = Object.fromEntries(sources.map((s) => [s.id, s.openingBalance]));
  const debtsPaid: Record<string, number> = Object.fromEntries(debts.map((d) => [d.id, 0]));
  const stats: Record<string, MonthStats> = {};

  for (const tx of txs) {
    if (tx.deletedAt) continue;
    for (const [doc, fields] of Object.entries(computeEffects(tx))) {
      const [collection, id] = doc.split("/");
      if (collection === "sources") {
        balances[id] = (balances[id] ?? 0) + fields.balance;
      } else if (collection === "debts") {
        debtsPaid[id] = (debtsPaid[id] ?? 0) + fields.paid;
      } else if (collection === "stats") {
        stats[id] ??= emptyMonthStats();
        for (const [path, n] of Object.entries(fields)) {
          addAtPath(stats[id] as unknown as Record<string, unknown>, path, n);
        }
      }
    }
  }
  return { balances, stats, debtsPaid };
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/recompute.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/recompute.ts src/domain/recompute.test.ts
git commit -m "feat(domain): recompute balances, stats and debt payments from scratch"
```

---

### Task 9: Validate dữ liệu nhập (Zod)

**Files:**
- Create: `src/domain/schemas.ts`
- Test: `src/domain/schemas.test.ts`

- [ ] **Step 1: Viết test**

```ts
import { describe, expect, it } from "vitest";
import { checkDebtPayment, txDataSchema } from "./schemas";

const ok = (v: unknown) => txDataSchema.safeParse(v).success;
const base = { date: "2026-12-01", note: "" };

describe("txDataSchema", () => {
  it("nhận expense hợp lệ, fee mặc định 0", () => {
    const r = txDataSchema.parse({ ...base, type: "expense", amount: 60000, fromSourceId: "a", categoryId: "c" });
    expect(r.fee).toBe(0);
  });

  it("từ chối số tiền không nguyên hoặc ≤ 0", () => {
    expect(ok({ ...base, type: "expense", amount: 0, fromSourceId: "a", categoryId: "c" })).toBe(false);
    expect(ok({ ...base, type: "expense", amount: 1.5, fromSourceId: "a", categoryId: "c" })).toBe(false);
  });

  it("từ chối thiếu hạng mục", () => {
    expect(ok({ ...base, type: "income", amount: 1, toSourceId: "a" })).toBe(false);
  });

  it("transfer: nguồn gửi phải khác nguồn nhận", () => {
    expect(ok({ ...base, type: "transfer", amount: 1, fromSourceId: "a", toSourceId: "a" })).toBe(false);
    expect(ok({ ...base, type: "transfer", amount: 1, fee: 1100, fromSourceId: "a", toSourceId: "b" })).toBe(true);
  });

  it("phí âm bị từ chối; expense không được có phí", () => {
    expect(ok({ ...base, type: "transfer", amount: 1, fee: -1, fromSourceId: "a", toSourceId: "b" })).toBe(false);
    expect(ok({ ...base, type: "expense", amount: 1, fee: 5, fromSourceId: "a", categoryId: "c" })).toBe(false);
  });

  it("adjust cho phép âm nhưng không cho 0", () => {
    expect(ok({ ...base, type: "adjust", amount: -5000, toSourceId: "a" })).toBe(true);
    expect(ok({ ...base, type: "adjust", amount: 0, toSourceId: "a" })).toBe(false);
  });

  it("collect/repay cần debtId", () => {
    expect(ok({ ...base, type: "collect", amount: 1, toSourceId: "a" })).toBe(false);
    expect(ok({ ...base, type: "repay", amount: 1, fromSourceId: "a", debtId: "d" })).toBe(true);
  });

  it("từ chối ngày sai định dạng hoặc quá 1 năm trong tương lai", () => {
    expect(ok({ ...base, date: "01/12/2026", type: "lend", amount: 1, fromSourceId: "a" })).toBe(false);
    expect(ok({ ...base, date: "2099-01-01", type: "lend", amount: 1, fromSourceId: "a" })).toBe(false);
  });
});

describe("checkDebtPayment", () => {
  it("không cho trả vượt số còn nợ", () => {
    expect(checkDebtPayment(600000, { principal: 1000000, paid: 500000 })).toBe("Số tiền vượt quá số còn nợ (500.000 đ)");
    expect(checkDebtPayment(500000, { principal: 1000000, paid: 500000 })).toBeNull();
  });

  it("khi sửa một lần trả, cộng lại số tiền cũ của chính lần đó", () => {
    expect(checkDebtPayment(700000, { principal: 1000000, paid: 500000 }, 200000)).toBeNull();
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/schemas.test.ts`
Expected: FAIL, không tìm thấy module `./schemas`.

- [ ] **Step 3: Viết `src/domain/schemas.ts`**

```ts
import { z } from "zod";
import { addDays, todayVN } from "./dates";
import { formatVnd } from "./money";
import { debtRemaining, type Debt } from "./types";

const id = z.string().min(1, "Vui lòng chọn");
const positive = z.number().int("Số tiền phải là số nguyên").positive("Số tiền phải lớn hơn 0");
const fee = z.number().int("Phí phải là số nguyên").min(0, "Phí không được âm").default(0);
const noFee = z.literal(0).default(0);
const common = {
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ"),
  note: z.string().max(500, "Ghi chú tối đa 500 ký tự").default(""),
};

export const txDataSchema = z
  .discriminatedUnion("type", [
    z.object({ type: z.literal("expense"), amount: positive, fee: noFee, fromSourceId: id, categoryId: id, ...common }),
    z.object({ type: z.literal("income"), amount: positive, fee: noFee, toSourceId: id, categoryId: id, ...common }),
    z.object({ type: z.literal("transfer"), amount: positive, fee, fromSourceId: id, toSourceId: id, ...common }),
    z.object({ type: z.literal("lend"), amount: positive, fee: noFee, fromSourceId: id, ...common }),
    z.object({ type: z.literal("borrow"), amount: positive, fee: noFee, toSourceId: id, ...common }),
    z.object({ type: z.literal("collect"), amount: positive, fee, toSourceId: id, debtId: id, ...common }),
    z.object({ type: z.literal("repay"), amount: positive, fee, fromSourceId: id, debtId: id, ...common }),
    z.object({
      type: z.literal("adjust"),
      amount: z.number().int("Số tiền phải là số nguyên").refine((n) => n !== 0, "Chênh lệch phải khác 0"),
      fee: noFee,
      toSourceId: id,
      ...common,
    }),
  ])
  .superRefine((tx, ctx) => {
    if (tx.type === "transfer" && tx.fromSourceId === tx.toSourceId) {
      ctx.addIssue({ code: "custom", path: ["toSourceId"], message: "Nguồn nhận phải khác nguồn gửi" });
    }
    if (tx.date > addDays(todayVN(), 365)) {
      ctx.addIssue({ code: "custom", path: ["date"], message: "Ngày quá xa trong tương lai" });
    }
  });

export type ValidTxData = z.infer<typeof txDataSchema>;

/**
 * Kiểm tra số tiền trả nợ. `previousAmount` là số tiền cũ khi đang sửa chính lần trả này.
 * Trả về thông báo lỗi hoặc null.
 */
export function checkDebtPayment(
  amount: number,
  debt: Pick<Debt, "principal" | "paid">,
  previousAmount = 0,
): string | null {
  const remaining = debtRemaining(debt) + previousAmount;
  return amount > remaining ? `Số tiền vượt quá số còn nợ (${formatVnd(remaining)})` : null;
}
```

- [ ] **Step 4: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/schemas.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/schemas.ts src/domain/schemas.test.ts
git commit -m "feat(domain): validate transaction input with Zod"
```

---

### Task 10: Dữ liệu mặc định và thiết lập lần đầu

**Files:**
- Create: `src/domain/defaults.ts`, `src/domain/setup.ts`
- Test: `src/domain/setup.test.ts`

- [ ] **Step 1: Tạo `src/domain/defaults.ts`** (icon là tên icon của lucide-react)

```ts
import { FEE_CATEGORY_ID, type Category, type Source } from "./types";

export const DEFAULT_SOURCES: Omit<Source, "openingBalance" | "balance">[] = [
  { id: "vietinbank", name: "VietinBank", type: "bank", color: "#1d4ed8", icon: "Landmark", order: 0, archived: false },
  { id: "lpbank", name: "LPBank", type: "bank", color: "#ea580c", icon: "Landmark", order: 1, archived: false },
  { id: "tien-mat", name: "Tiền mặt", type: "cash", color: "#16a34a", icon: "Wallet", order: 2, archived: false },
];

type CategorySeed = Pick<Category, "id" | "name" | "color" | "icon"> & { system?: boolean };

const EXPENSE: CategorySeed[] = [
  { id: "an-uong", name: "Ăn uống", color: "#f97316", icon: "UtensilsCrossed" },
  { id: "di-cho", name: "Đi chợ", color: "#84cc16", icon: "ShoppingBasket" },
  { id: "di-chuyen", name: "Di chuyển/xăng", color: "#0ea5e9", icon: "Fuel" },
  { id: "nha-cua", name: "Nhà cửa", color: "#a16207", icon: "House" },
  { id: "hoa-don", name: "Hóa đơn (điện, nước, mạng)", color: "#eab308", icon: "Receipt" },
  { id: "mua-sam", name: "Mua sắm", color: "#ec4899", icon: "ShoppingBag" },
  { id: "giai-tri", name: "Giải trí", color: "#8b5cf6", icon: "Clapperboard" },
  { id: "suc-khoe", name: "Sức khỏe", color: "#ef4444", icon: "HeartPulse" },
  { id: "lam-dep", name: "Làm đẹp", color: "#f472b6", icon: "Sparkles" },
  { id: "qua-tang", name: "Quà tặng/hiếu hỷ", color: "#d946ef", icon: "Gift" },
  { id: "giao-duc", name: "Giáo dục", color: "#14b8a6", icon: "GraduationCap" },
  { id: FEE_CATEGORY_ID, name: "Phí ngân hàng", color: "#64748b", icon: "BadgePercent", system: true },
  { id: "chi-khac", name: "Khác", color: "#94a3b8", icon: "Ellipsis" },
];

const INCOME: CategorySeed[] = [
  { id: "luong", name: "Lương", color: "#22c55e", icon: "Banknote" },
  { id: "thuong", name: "Thưởng", color: "#10b981", icon: "Trophy" },
  { id: "kinh-doanh", name: "Kinh doanh/làm thêm", color: "#06b6d4", icon: "Briefcase" },
  { id: "duoc-tang", name: "Được tặng", color: "#a855f7", icon: "Gift" },
  { id: "lai", name: "Lãi", color: "#3b82f6", icon: "TrendingUp" },
  { id: "thu-khac", name: "Khác", color: "#94a3b8", icon: "Ellipsis" },
];

const toCategory = (kind: Category["kind"]) => (c: CategorySeed, order: number): Category => ({
  ...c,
  kind,
  order,
  hidden: false,
  system: c.system ?? false,
});

export const DEFAULT_CATEGORIES: Category[] = [
  ...EXPENSE.map(toCategory("expense")),
  ...INCOME.map(toCategory("income")),
];

export const DEFAULT_MEMBER_COLORS = ["#ec4899", "#3b82f6"];
```

- [ ] **Step 2: Viết test `src/domain/setup.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { planSetup } from "./setup";
import { DEFAULT_CATEGORIES } from "./defaults";

describe("planSetup", () => {
  const ws = planSetup(
    [
      { id: "vietinbank", name: "VietinBank", type: "bank", openingBalance: 10000000 },
      { id: "momo", name: "MoMo", type: "bank", openingBalance: 200000 },
    ],
  );

  it("tạo nguồn với balance = openingBalance", () => {
    expect(ws).toContainEqual({
      kind: "set",
      path: "sources/vietinbank",
      data: {
        name: "VietinBank", type: "bank", openingBalance: 10000000, balance: 10000000,
        color: "#1d4ed8", icon: "Landmark", order: 0, archived: false,
      },
    });
  });

  it("nguồn mới không có trong mặc định thì dùng màu/icon dự phòng", () => {
    const momo = ws.find((w) => w.path === "sources/momo") as { data: Record<string, unknown> };
    expect(momo.data).toMatchObject({ name: "MoMo", openingBalance: 200000, balance: 200000, order: 1, icon: "Landmark" });
  });

  it("tạo đủ hạng mục mặc định", () => {
    const cats = ws.filter((w) => w.path.startsWith("categories/"));
    expect(cats).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(cats[0]).toEqual({
      kind: "set",
      path: "categories/an-uong",
      data: { name: "Ăn uống", kind: "expense", color: "#f97316", icon: "UtensilsCrossed", order: 0, hidden: false, system: false },
    });
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận FAIL**

Run: `npx vitest run src/domain/setup.test.ts`
Expected: FAIL, không tìm thấy module `./setup`.

- [ ] **Step 4: Viết `src/domain/setup.ts`**

```ts
import { DEFAULT_CATEGORIES, DEFAULT_SOURCES } from "./defaults";
import type { Source } from "./types";
import type { Write } from "./writes";

export interface SetupSourceInput {
  id: string;
  name: string;
  type: Source["type"];
  openingBalance: number;
}

const FALLBACK_COLORS = ["#7c3aed", "#0891b2", "#be123c", "#4d7c0f"];

export function planSetup(sources: SetupSourceInput[]): Write[] {
  const sourceWrites: Write[] = sources.map((s, order) => {
    const preset = DEFAULT_SOURCES.find((d) => d.id === s.id);
    return {
      kind: "set",
      path: `sources/${s.id}`,
      data: {
        name: s.name,
        type: s.type,
        openingBalance: s.openingBalance,
        balance: s.openingBalance,
        color: preset?.color ?? FALLBACK_COLORS[order % FALLBACK_COLORS.length],
        icon: preset?.icon ?? (s.type === "cash" ? "Wallet" : "Landmark"),
        order,
        archived: false,
      },
    };
  });
  const categoryWrites: Write[] = DEFAULT_CATEGORIES.map(({ id, ...data }) => ({
    kind: "set",
    path: `categories/${id}`,
    data,
  }));
  return [...sourceWrites, ...categoryWrites];
}
```

- [ ] **Step 5: Chạy test, xác nhận PASS**

Run: `npx vitest run src/domain/setup.test.ts`
Expected: PASS.

- [ ] **Step 6: Chạy toàn bộ test domain**

Run: `npm test`
Expected: PASS toàn bộ.

- [ ] **Step 7: Commit**

```bash
git add src/domain/defaults.ts src/domain/setup.ts src/domain/setup.test.ts
git commit -m "feat(domain): default sources/categories and first-run setup writes"
```

---

### Task 11: Firestore Security Rules và test bằng emulator

**Files:**
- Create: `firestore.rules`, `firebase.json`, `.firebaserc`
- Test: `tests/rules/firestore.rules.test.ts`

**Yêu cầu máy:** Firebase Emulator cần Java 21. Máy hiện chưa có Java; người dùng tự cài:

```bash
brew install openjdk@21
```

Sau đó làm theo hướng dẫn `brew` in ra để thêm Java vào PATH, rồi kiểm tra bằng `java -version`.

- [ ] **Step 1: Tạo `firebase.json`**

```json
{
  "firestore": {
    "rules": "firestore.rules"
  },
  "emulators": {
    "firestore": { "port": 8080 },
    "ui": { "enabled": false },
    "singleProjectMode": true
  }
}
```

- [ ] **Step 2: Tạo `.firebaserc`**

```json
{
  "projects": {
    "default": "so-thu-chi-3afc5"
  }
}
```

- [ ] **Step 3: Viết test `tests/rules/firestore.rules.test.ts`** (dùng API compat mà `context.firestore()` trả về)

```ts
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

let env: RulesTestEnvironment;
const LINH = "linh@example.com";
const STRANGER = "stranger@example.com";

const config = {
  allowedEmails: [LINH, "huy@example.com"],
  members: [
    { email: LINH, name: "Linh", color: "#ec4899" },
    { email: "huy@example.com", name: "Huy", color: "#3b82f6" },
  ],
};

const tx = (by: string) => ({
  type: "expense", amount: 60000, fee: 0, fromSourceId: "tien-mat", categoryId: "an-uong",
  date: "2026-12-01", note: "", createdBy: by, createdAt: new Date(), updatedBy: by, updatedAt: new Date(),
  deletedAt: null, deletedBy: null,
});

function db(email: string, verified = true) {
  return env.authenticatedContext(email, { email, email_verified: verified }).firestore();
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-so-thu-chi",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc("config/app").set(config);
    await ctx.firestore().doc("sources/tien-mat").set({ name: "Tiền mặt", balance: 0 });
  });
});

afterAll(async () => {
  await env.cleanup();
});

describe("quyền truy cập", () => {
  it("người chưa đăng nhập bị chặn", async () => {
    await assertFails(env.unauthenticatedContext().firestore().doc("sources/tien-mat").get());
  });

  it("email ngoài danh sách bị chặn", async () => {
    await assertFails(db(STRANGER).doc("sources/tien-mat").get());
    await assertFails(db(STRANGER).doc("config/app").get());
  });

  it("email chưa xác minh bị chặn", async () => {
    await assertFails(db(LINH, false).doc("sources/tien-mat").get());
  });

  it("email trong danh sách đọc/ghi được", async () => {
    await assertSucceeds(db(LINH).doc("sources/tien-mat").get());
    await assertSucceeds(db(LINH).doc("sources/tien-mat").set({ name: "Tiền mặt", balance: 5 }));
    await assertSucceeds(db(LINH).doc("stats/2026-12").set({ expense: 1 }, { merge: true }));
  });
});

describe("config/app", () => {
  it("không ai sửa được allowedEmails từ app", async () => {
    await assertFails(db(LINH).doc("config/app").update({ allowedEmails: [LINH, STRANGER] }));
  });

  it("được sửa members", async () => {
    await assertSucceeds(
      db(LINH).doc("config/app").update({ members: [{ email: LINH, name: "Linh", color: "#000000" }, config.members[1]] }),
    );
  });

  it("không tạo/xóa được config", async () => {
    await assertFails(db(LINH).doc("config/app").delete());
  });
});

describe("transactions", () => {
  it("tạo hợp lệ", async () => {
    await assertSucceeds(db(LINH).doc("transactions/t1").set(tx(LINH)));
  });

  it("createdBy phải là chính mình", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set(tx("huy@example.com")));
  });

  it("phí âm bị từ chối", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set({ ...tx(LINH), fee: -1 }));
  });

  it("số tiền không nguyên bị từ chối", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set({ ...tx(LINH), amount: 1.5 }));
  });

  it("loại không hợp lệ bị từ chối", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set({ ...tx(LINH), type: "hack" }));
  });

  it("người kia sửa được nhưng updatedBy phải là chính họ, createdBy không đổi", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("transactions/t1").set(tx(LINH));
    });
    const huy = db("huy@example.com");
    await assertSucceeds(huy.doc("transactions/t1").set({ amount: 70000, updatedBy: "huy@example.com" }, { merge: true }));
    await assertFails(huy.doc("transactions/t1").set({ amount: 1, updatedBy: LINH }, { merge: true }));
    await assertFails(huy.doc("transactions/t1").set({ createdBy: "huy@example.com", updatedBy: "huy@example.com" }, { merge: true }));
  });

  it("xóa vĩnh viễn được", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("transactions/t1").set(tx(LINH));
    });
    await assertSucceeds(db(LINH).doc("transactions/t1").delete());
  });
});

describe("collection lạ", () => {
  it("bị chặn hoàn toàn", async () => {
    await assertFails(db(LINH).doc("secrets/x").set({ a: 1 }));
  });
});
```

- [ ] **Step 4: Chạy test, xác nhận FAIL** (chưa có `firestore.rules`)

Run: `npm run test:rules`
Expected: FAIL, không đọc được `firestore.rules`.

- [ ] **Step 5: Viết `firestore.rules`**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAllowed() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email in
           get(/databases/$(database)/documents/config/app).data.allowedEmails;
    }

    function me() {
      return request.auth.token.email;
    }

    function validTx(d) {
      return d.type in ['expense', 'income', 'transfer', 'lend', 'borrow', 'collect', 'repay', 'adjust']
        && d.amount is int
        && d.fee is int
        && d.fee >= 0
        && d.date is string
        && d.updatedBy == me();
    }

    match /config/app {
      allow read: if isAllowed();
      allow update: if isAllowed()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['members']);
    }

    match /transactions/{id} {
      allow read, delete: if isAllowed();
      allow create: if isAllowed()
        && validTx(request.resource.data)
        && request.resource.data.createdBy == me();
      allow update: if isAllowed()
        && validTx(request.resource.data)
        && request.resource.data.createdBy == resource.data.createdBy;
    }

    match /sources/{id} {
      allow read, write: if isAllowed();
    }

    match /categories/{id} {
      allow read, write: if isAllowed();
    }

    match /debts/{id} {
      allow read, write: if isAllowed();
    }

    match /stats/{id} {
      allow read, write: if isAllowed();
    }
  }
}
```

Lưu ý: rule `update` của transactions yêu cầu `updatedBy == me()` trên dữ liệu sau khi ghi. Mọi plan update (`planUpdate`, `planDelete`, `planRestore`) đều đã ghi kèm `updatedBy`/`updatedAt` (Task 7).

- [ ] **Step 6: Chạy cả hai bộ test, xác nhận PASS**

Run: `npm test && npm run test:rules`
Expected: PASS toàn bộ.

- [ ] **Step 7: Commit**

```bash
git add firestore.rules firebase.json .firebaserc tests/rules
git commit -m "feat(security): Firestore rules restricted to allowed emails, with emulator tests"
```

---

### Task 12: Kết nối Firebase phía client

**Files:**
- Create: `.env.local.example`, `src/lib/firebase/client.ts`, `src/lib/firebase/apply.ts`

- [ ] **Step 1: Tạo `.env.local.example`**

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=so-thu-chi-3afc5.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=so-thu-chi-3afc5
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=202955020563
NEXT_PUBLIC_FIREBASE_APP_ID=
```

- [ ] **Step 2: Người dùng tạo `.env.local`**: copy `.env.local.example` thành `.env.local`, điền giá trị từ Firebase Console → Project settings → General → Your apps → `so-thu-chi-web` → SDK setup and configuration → Config. File này không được commit (đã có trong `.gitignore`).

- [ ] **Step 3: Tạo `src/lib/firebase/client.ts`** (khởi tạo lazy để không chạy khi render phía server)

```ts
"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, type Auth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let db: Firestore | undefined;

export function firebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(config);
}

export function firebaseAuth(): Auth {
  return getAuth(firebaseApp());
}

export function firestore(): Firestore {
  if (db) return db;
  try {
    db = initializeFirestore(firebaseApp(), {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    });
  } catch {
    db = getFirestore(firebaseApp());
  }
  return db;
}

export const googleProvider = new GoogleAuthProvider();
```

- [ ] **Step 4: Tạo `src/lib/firebase/apply.ts`**

```ts
import { doc, increment, writeBatch, type Firestore } from "firebase/firestore";
import { nest } from "@/domain/paths";
import type { Write } from "@/domain/writes";

/** Ghi toàn bộ `writes` trong một batch nguyên khối. */
export function applyWrites(db: Firestore, writes: Write[]): Promise<void> {
  const batch = writeBatch(db);
  for (const w of writes) {
    const ref = doc(db, w.path);
    switch (w.kind) {
      case "set":
        batch.set(ref, w.data);
        break;
      case "merge":
        batch.set(ref, w.data, { merge: true });
        break;
      case "increment":
        batch.set(ref, nest(w.fields, (n) => increment(n)), { merge: true });
        break;
      case "delete":
        batch.delete(ref);
        break;
    }
  }
  return batch.commit();
}
```

- [ ] **Step 5: Kiểm tra type**

Run: `npx tsc --noEmit`
Expected: không lỗi.

- [ ] **Step 6: Commit**

```bash
git add .env.local.example src/lib/firebase
git commit -m "feat(firebase): lazy client init and batch write applier"
```

---

### Task 13: Đăng nhập Google và kiểm tra quyền

**Files:**
- Create: `src/lib/auth/AuthProvider.tsx`, `src/app/login/page.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Tạo `src/lib/auth/AuthProvider.tsx`**

Quyền được xác định bằng cách thử đọc `config/app`: Rules chỉ cho email trong danh sách đọc được.

```tsx
"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from "firebase/auth";
import { doc, getDoc, type FirestoreError } from "firebase/firestore";
import { firebaseAuth, firestore, googleProvider } from "@/lib/firebase/client";

type Status = "loading" | "signed-out" | "denied" | "allowed";

interface AuthState {
  status: Status;
  user: User | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth(), async (u) => {
      setUser(u);
      if (!u) {
        setStatus("signed-out");
        return;
      }
      setStatus("loading");
      try {
        await getDoc(doc(firestore(), "config/app"));
        setStatus("allowed");
      } catch (e) {
        // Chỉ coi là bị từ chối khi Rules trả permission-denied.
        // Lỗi khác (ví dụ đang offline) vẫn cho vào app; Rules vẫn bảo vệ dữ liệu.
        if ((e as FirestoreError).code !== "permission-denied") {
          setStatus("allowed");
          return;
        }
        setStatus("denied");
        await fbSignOut(firebaseAuth());
      }
    });
  }, []);

  const value: AuthState = {
    status,
    user,
    signIn: async () => {
      await signInWithPopup(firebaseAuth(), googleProvider);
    },
    signOut: () => fbSignOut(firebaseAuth()),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải dùng bên trong AuthProvider");
  return ctx;
}
```

Lưu ý: khi trạng thái là `denied`, `signOut` làm `onAuthStateChanged` bắn lại với `null` → `signed-out`. Để trang đăng nhập vẫn hiện thông báo từ chối, Step 2 lưu cờ vào `sessionStorage`.

- [ ] **Step 2: Sửa `AuthProvider` để nhớ lần bị từ chối** — trong nhánh `catch`, ngay trước `setStatus("denied")`, thêm:

```tsx
        try {
          sessionStorage.setItem("so-thu-chi:denied", u.email ?? "");
        } catch {}
```

- [ ] **Step 3: Tạo `src/app/login/page.tsx`**

```tsx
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
```

- [ ] **Step 4: Sửa `src/app/layout.tsx`** — đặt `lang="vi"`, metadata tiếng Việt, bọc `AuthProvider` và `Toaster`. Giữ nguyên phần khai báo font mà scaffold đã tạo; chỉ thay khối `metadata` và `RootLayout`:

```tsx
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Sổ thu chi",
  description: "Sổ thu chi của Linh và Huy",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AuthProvider>{children}</AuthProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
```

(Nếu scaffold đặt tên biến font khác `geistSans`/`geistMono`, dùng đúng tên trong file.)

- [ ] **Step 5: Kiểm tra build**

Run: `npm run build`
Expected: build thành công.

- [ ] **Step 6: Commit**

```bash
git add src/lib/auth src/app/login src/app/layout.tsx
git commit -m "feat(auth): Google sign-in with allow-list check"
```

---

### Task 14: Hook dữ liệu realtime

**Files:**
- Create: `src/lib/data/hooks.ts`

- [ ] **Step 1: Tạo `src/lib/data/hooks.ts`**

```ts
"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { firestore } from "@/lib/firebase/client";
import type { AppConfig, Category, Source } from "@/domain/types";

export interface Live<T> {
  data: T;
  loading: boolean;
  error: Error | null;
}

function useOrderedCollection<T extends { id: string }>(name: string): Live<T[]> {
  const [state, setState] = useState<Live<T[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    const q = query(collection(firestore(), name), orderBy("order"));
    return onSnapshot(
      q,
      (snap) => setState({ data: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T), loading: false, error: null }),
      (error) => setState({ data: [], loading: false, error }),
    );
  }, [name]);
  return state;
}

export function useSources(): Live<Source[]> {
  return useOrderedCollection<Source>("sources");
}

export function useCategories(): Live<Category[]> {
  return useOrderedCollection<Category>("categories");
}

export function useConfig(): Live<AppConfig | null> {
  const [state, setState] = useState<Live<AppConfig | null>>({ data: null, loading: true, error: null });
  useEffect(() => {
    return onSnapshot(
      doc(firestore(), "config/app"),
      (snap) => setState({ data: (snap.data() as AppConfig) ?? null, loading: false, error: null }),
      (error) => setState({ data: null, loading: false, error }),
    );
  }, []);
  return state;
}
```

- [ ] **Step 2: Kiểm tra type**

Run: `npx tsc --noEmit`
Expected: không lỗi.

- [ ] **Step 3: Commit**

```bash
git add src/lib/data/hooks.ts
git commit -m "feat(data): realtime hooks for config, sources, categories"
```

---

### Task 15: Chặn truy cập, thiết lập lần đầu, trang chủ tối giản

**Files:**
- Create: `src/app/(app)/layout.tsx`, `src/app/(app)/page.tsx`, `src/app/setup/page.tsx`
- Delete: `src/app/page.tsx` (trang mẫu của scaffold, thay bằng `src/app/(app)/page.tsx`)

- [ ] **Step 1: Xóa trang mẫu**

```bash
git rm src/app/page.tsx
```

- [ ] **Step 2: Tạo `src/app/(app)/layout.tsx`**

```tsx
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
```

- [ ] **Step 3: Tạo `src/app/setup/page.tsx`**

```tsx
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
import { planSetup, type SetupSourceInput } from "@/domain/setup";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSources } from "@/lib/data/hooks";
import { applyWrites } from "@/lib/firebase/apply";
import { firestore } from "@/lib/firebase/client";

interface Row {
  id: string;
  name: string;
  type: SetupSourceInput["type"];
  balance: string;
}

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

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
      const writes = planSetup(
        named.map((r, i) => ({ id: ids[i], name: r.name.trim(), type: r.type, openingBalance: parseVndInput(r.balance) })),
      );
      await applyWrites(firestore(), writes);
      router.replace("/");
    } catch (e) {
      toast.error(`Lưu không thành công: ${(e as Error).message}`);
      setSaving(false);
    }
  }

  if (status !== "allowed") return null;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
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
```

- [ ] **Step 4: Tạo `src/app/(app)/page.tsx`** (trang chủ tối giản; giai đoạn 2 thay bằng Tổng quan đầy đủ)

```tsx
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
    <main className="mx-auto max-w-md space-y-4 p-4">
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
```

- [ ] **Step 5: Kiểm tra build và test**

Run: `npm run build && npm test`
Expected: build thành công, test PASS.

- [ ] **Step 6: Commit**

```bash
git add -A src/app
git commit -m "feat: access gate, first-run setup and minimal balances home"
```

---

### Task 16: Deploy rules, tạo `config/app`, kiểm tra thực tế

Các bước dưới cần người dùng thao tác (đăng nhập CLI, nhập email thật).

- [ ] **Step 1: Đăng nhập Firebase CLI** (người dùng chạy, chọn tài khoản Google sở hữu project `so-thu-chi-3afc5`)

```bash
npx firebase login
```

- [ ] **Step 2: Deploy Security Rules**

Run: `npx firebase deploy --only firestore:rules`
Expected: `Deploy complete!`

- [ ] **Step 3: Tạo document `config/app` trên Firebase Console** → Firestore → Start collection `config`, document ID `app`, các field:
  - `allowedEmails` (array): 2 email Google của Linh và Huy
  - `members` (array) gồm 2 map: `{ email: <email Linh>, name: "Linh", color: "#ec4899" }` và `{ email: <email Huy>, name: "Huy", color: "#3b82f6" }`

- [ ] **Step 4: Chạy app và kiểm tra thủ công**

Run: `npm run dev`, mở `http://localhost:3000`.

Kiểm tra:
1. Chưa đăng nhập → chuyển tới `/login`.
2. Đăng nhập bằng một email **không** có trong danh sách → bị đăng xuất, hiện "Tài khoản … không có quyền truy cập".
3. Đăng nhập bằng email của Huy → chuyển tới `/setup`.
4. Nhập VietinBank 10.000.000, LPBank 5.000.000, Tiền mặt 3.000.000 → "Bắt đầu sử dụng" → trang chủ hiện tổng 18.000.000 đ và 3 nguồn.
5. Firestore Console có đủ `sources` (3) và `categories` (19).
6. Thử trên màn hình điện thoại (DevTools, 375px): không cuộn ngang.

- [ ] **Step 5: Ghi lại kết quả kiểm tra** vào mô tả PR (hoặc commit message của merge).
