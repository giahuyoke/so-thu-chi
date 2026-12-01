# Sổ thu chi — Chế độ dùng thử (demo) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans.

**Goal:** Trang đăng nhập có 2 lựa chọn: "Đăng nhập bằng Google" (sổ thật của Linh và Huy, Firestore) và "Dùng thử" (không cần đăng nhập, dữ liệu lưu localStorage của trình duyệt, tách hẳn khỏi sổ thật). Gỡ tài khoản test khỏi sổ thật.

**Architecture:** Thêm lớp `Backend` (`src/lib/data/backend.ts`) với 2 cài đặt cùng interface:
- `listenQuery(spec)`, `listenDoc(path)`, `getQuery(spec)`, `commit(writes)`, `newId(col)`, `email()`.
- `QuerySpec = { collection, where?: [field, op, value][], orderBy?: [field, dir][], limit? }`, op ∈ `== != >= <= in`.
- Firestore backend dựng query thật từ spec; demo backend chạy spec trên state trong bộ nhớ, lưu localStorage, báo cho listener sau mỗi lần ghi.
- Hooks và `repo.ts` chỉ dùng `getBackend()`; Firestore chỉ còn trong `src/lib/firebase/` và `backend.ts`.

**Tasks**
1. `src/lib/data/localStore.ts` (TDD): `applyLocalWrites` (set / merge sâu / increment theo field path / delete), `runQuery` (where, orderBy, limit, bỏ doc thiếu field khi orderBy như Firestore), `serialize`/`deserialize` giữ được `Date`.
2. `backend.ts`: `cloudBackend`, `createDemoBackend()` (seed `config/app` với 1 thành viên "Bạn"), `setBackend`/`getBackend`.
3. `convert.ts` nhận `(id, data)`; `hooks.ts` và `repo.ts` chuyển sang backend; thêm `setupBook()` và `resetDemo()`.
4. `AuthProvider`: `mode: "cloud" | "demo"`, `startDemo()`, `exitDemo()`; nhớ demo qua localStorage; `user` thành `{ email, displayName }`.
5. Login: nút "Dùng thử (không cần đăng nhập)"; AppShell: dải báo "Bản dùng thử" + nút Thoát; Cài đặt: "Xóa dữ liệu dùng thử" khi ở demo.
6. Kiểm tra: demo đi hết luồng thiết lập → nhập → báo cáo → tính lại số dư; tải lại trang vẫn còn dữ liệu; sổ thật vẫn chạy; Firestore không có ghi gì từ demo.
7. Gỡ `huy.luugiah@gmail.com` khỏi `config/app`.
