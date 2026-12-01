# Sổ thu chi — Giai đoạn 3: Lịch, Báo cáo, Khoản nợ, Cài đặt, PWA — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Hoàn thiện v1 theo spec: màn hình Lịch, Báo cáo (tuần/tháng/năm, so với kỳ trước, biểu đồ, theo hạng mục, theo nguồn tiền), Khoản nợ, Cài đặt (thành viên, hạng mục, giao diện sáng/tối, tính lại số dư), lọc khoảng ngày trên Giao dịch, PWA cài được lên màn hình chính, sẵn sàng deploy Vercel.

**Architecture:** Giữ nguyên nguyên tắc: logic thuần trong `src/domain/` có test (TDD); Firestore chỉ qua `src/lib/data/`. Báo cáo tính phía client từ giao dịch trong khoảng `[đầu kỳ trước, hôm nay]` (một truy vấn `date >= start`), nên luôn nhất quán với dữ liệu gốc, không phụ thuộc `stats`. Tính lại số dư đọc toàn bộ dữ liệu, dùng `recompute()` sẵn có, chỉ ghi phần khác biệt.

**Tech Stack:** như giai đoạn 2 + Recharts 3, next-themes (đã có), sharp (sinh icon PWA).

**Ghi chú về plan:** Plan này viết gọn: liệt kê file, hàm, test và tiêu chí đạt cho từng task; code đầy đủ nằm trong commit tương ứng. Phần domain vẫn theo TDD (test trước, xác nhận fail, code, xác nhận pass, commit).

---

## Task 1 — Domain báo cáo (`src/domain/reports.ts`, TDD)

- `Period = "week" | "month" | "year"`.
- `periodRange(period, anchor)`: tuần (thứ Hai–Chủ nhật), tháng, năm.
- `shiftPeriod(period, anchor, n)`: anchor mới (tuần ±7 ngày, tháng → ngày 01 của tháng mới, năm → 01/01).
- `periodLabel(period, anchor)`: "30/11 – 06/12/2026", "Tháng 12/2026", "Năm 2026".
- `summarize(txs, period, range)` → `{ income, expense, byCategory, series[] }`:
  - chỉ giao dịch trong range; thu = `income`; chi = `expense` + mọi phí (phí cộng vào hạng mục "Phí ngân hàng");
  - `series`: tuần 7 cột (T2…CN), tháng mỗi ngày một cột, năm 12 cột (T1…T12), mỗi cột `{ key, label, income, expense }`.
- `sourceFlows(txs, sources, range)` → mỗi nguồn `{ id, name, color, inflow, outflow, endBalance }`:
  - inflow/outflow từ `computeEffects` của giao dịch trong range (dương vào, âm ra);
  - `endBalance` = số dư hiện tại − tổng thay đổi của giao dịch sau `range.end`.
- `percentChange(current, previous)` → `number | null` (null khi kỳ trước = 0).
- Test: ranh giới tuần/tháng/năm, nhãn, phí vào chi + hạng mục phí, series đủ cột, inflow/outflow chuyển tiền, endBalance trừ giao dịch sau kỳ, percentChange.

## Task 2 — Domain lịch, hạng mục, tính lại, nợ (TDD)

- `src/domain/calendar.ts`: `monthGrid(month)` → các tuần, mỗi tuần 7 ô `string | null`, tuần bắt đầu thứ Hai.
- `src/domain/categories.ts`: `planAddCategory(id, input, order)`, `planUpdateCategory(id, patch)`, `planMoveCategory(list, id, dir)` (đổi `order` với hạng mục liền kề cùng loại).
- `src/domain/recompute.ts` thêm `planRecompute({ sources, debts, stats, txs })` → `{ writes, changes }`:
  - nguồn lệch `balance` → merge; khoản nợ lệch `paid` → merge;
  - stats: so sánh sau khi bỏ giá trị 0; khác → `set` cả doc; tháng không còn giao dịch → `delete`;
  - `changes` là mô tả tiếng Việt từng chỗ đã sửa.
- `src/domain/debts.ts` thêm `isOverdue(debt, today)`.

## Task 3 — Dữ liệu, theme, điều hướng

- Hooks: `useTransactionsFrom(start)` (date ≥ start), `useDebtPayments()` (type in collect/repay), `useAllForRecompute` → hàm `loadEverything()` trong repo (getDocs sources, debts, stats, transactions).
- Repo: `addCategory`, `updateCategory`, `moveCategory`, `updateMembers`, `runRecompute()` (ghi theo lô ≤ 400 write).
- `TxEntryProvider.openNew(type, prefill?)` để mở form với khoản nợ chọn sẵn.
- `ThemeProvider` (next-themes, `attribute="class"`), toaster theo theme.
- Điều hướng (spec mục 6): sidebar đủ mục; menu dưới đáy điện thoại: Tổng quan, Lịch, **+**, Báo cáo, Thêm (Giao dịch, Khoản nợ, Nguồn tiền, Thùng rác, Cài đặt, Đăng xuất).

## Task 4 — Lịch (`/lich`) và Khoản nợ (`/khoan-no`)

- Lịch: chuyển tháng, lưới tháng, mỗi ô tổng thu (xanh) / chi (đỏ), hôm nay có viền vàng; bấm ngày → danh sách giao dịch ngày đó.
- Khoản nợ: hai tab "Người khác nợ mình" / "Mình nợ người khác"; tổng còn lại; mỗi khoản: người, gốc, đã trả, còn lại, thanh tiến độ, hạn trả (quá hạn màu đỏ), lịch sử lần trả, nút "Ghi nhận trả nợ" (mở form với khoản nợ chọn sẵn); khoản đã trả xong gom riêng.

## Task 5 — Báo cáo (`/bao-cao`)

- Chọn Tuần / Tháng / Năm, nút ‹ ›.
- Thẻ tổng thu, tổng chi, chênh lệch, % so với kỳ trước.
- Biểu đồ cột thu/chi theo `series` (Recharts).
- Biểu đồ tròn chi theo hạng mục + bảng phần trăm; bấm một hạng mục → hiện giao dịch của hạng mục đó trong kỳ.
- Bảng theo nguồn tiền: tiền vào, tiền ra, số dư cuối kỳ.

## Task 6 — Cài đặt (`/cai-dat`) và lọc khoảng ngày

- Thành viên: sửa tên và màu (bảng màu có sẵn); không sửa được email.
- Hạng mục: tab Chi/Thu; thêm; sửa tên, màu, icon; lên/xuống; ẩn/hiện (hạng mục hệ thống không ẩn được).
- Giao diện: Sáng / Tối / Theo hệ thống.
- "Tính lại số dư": xác nhận → chạy → báo số chỗ đã sửa và danh sách chi tiết.
- Giao dịch: thêm chế độ "Khoảng ngày" (từ ngày – đến ngày) bên cạnh "Theo tháng".

## Task 7 — PWA

- `src/app/manifest.ts` (tên, `display: standalone`, `theme_color` vàng, icon 192/512/maskable).
- Icon sinh bằng sharp từ SVG: `public/icons/icon-192.png`, `icon-512.png`, `maskable-512.png`, `src/app/apple-icon.png`, `src/app/icon.svg`.
- `viewport.themeColor` trong layout; `appleWebApp` metadata.

## Task 8 — Kiểm tra

- `npm test`, `tsc`, lint, build sạch.
- App thật: lịch hiện đúng tổng theo ngày; báo cáo tháng 12/2026 khớp Tổng quan; tuần/năm chuyển kỳ được; khoản nợ "Bạn A" hiện còn 500.000, ghi nhận trả nợ mở form đúng khoản; cài đặt đổi màu thành viên/hạng mục, thêm hạng mục, tính lại số dư báo 0 chỗ lệch; manifest tải được; khổ 375px không cuộn ngang.

## Task 9 — Deploy Vercel (cần người dùng xác nhận)

- Cần: tài khoản Vercel của người dùng, biến môi trường `NEXT_PUBLIC_FIREBASE_*`, thêm domain Vercel vào Firebase Auth → Authorized domains.
