# Sổ thu chi — Thiết kế (v1)

Ngày: 2026-12-01
Trạng thái: Đã duyệt thiết kế, chờ review spec

## 1. Mục tiêu

Website sổ thu chi dùng chung cho 2 người (Linh và Huy), quản lý thu, chi, nợ và **số dư thực tế của từng nguồn tiền**. Mỗi giao dịch chỉ nhập một lần; số dư các nguồn, báo cáo và khoản nợ tự động đồng bộ.

Ngoài phạm vi v1: kết nối ngân hàng tự động, ngân sách, xuất Excel/CSV, hạng mục con, nhiều sổ.

## 2. Người dùng và đăng nhập

- Đăng nhập bằng Google (Firebase Auth).
- Chỉ email có trong `config/app.allowedEmails` (2 email của Linh và Huy) được dùng. Email khác thấy thông báo "Tài khoản không có quyền truy cập" và bị đăng xuất.
- Danh sách email chỉ sửa qua Firebase Console, không sửa được từ app.
- Mỗi người có tên và màu riêng (mặc định Linh: hồng, Huy: xanh dương; đổi được trong Cài đặt). Mỗi giao dịch hiển thị **chấm màu** của người nhập.
- Cả hai người có quyền như nhau: xem, thêm, sửa, xóa mọi dữ liệu.

## 3. Công nghệ

- Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts, Zod.
- Firebase: Auth (Google) + Firestore (bật offline persistence). Gói miễn phí Spark — **không dùng Cloud Functions**.
- Client gọi Firestore trực tiếp; deploy Next.js lên Vercel.
- PWA: cài được lên màn hình chính điện thoại.
- Chế độ sáng/tối.
- Quy ước: tiền là **số nguyên VNĐ**; múi giờ Asia/Ho_Chi_Minh; tuần bắt đầu thứ Hai; ngày giao dịch lưu dạng chuỗi `YYYY-MM-DD`.

## 4. Nghiệp vụ

### 4.1 Nguồn tiền

- Mặc định: VietinBank (ngân hàng), LPBank (ngân hàng), Tiền mặt (tiền mặt). Thêm, sửa, ẩn được nguồn khác.
- Lần đầu sử dụng: nhập số dư ban đầu (`openingBalance`) cho từng nguồn.
- Số dư được phép âm; khi giao dịch làm nguồn âm thì hiện cảnh báo nhưng vẫn cho lưu.
- Nguồn đã có giao dịch chỉ được ẩn, không xóa.

### 4.2 Hạng mục

- Một cấp, dùng chung, mỗi hạng mục có tên, loại (thu/chi), màu, icon, thứ tự.
- Mặc định:
  - Chi: Ăn uống, Đi chợ, Di chuyển/xăng, Nhà cửa, Hóa đơn (điện, nước, mạng), Mua sắm, Giải trí, Sức khỏe, Làm đẹp, Quà tặng/hiếu hỷ, Giáo dục, Phí ngân hàng, Khác.
  - Thu: Lương, Thưởng, Kinh doanh/làm thêm, Được tặng, Lãi, Khác.
- Hạng mục hệ thống (`system: true`, không xóa/ẩn được): "Phí ngân hàng" (chi). Giao dịch điều chỉnh số dư không dùng hạng mục.
- Hạng mục đã có giao dịch chỉ được ẩn, không xóa.
- Màu hạng mục độc lập với màu người dùng.

### 4.3 Loại giao dịch và ảnh hưởng

| `type` | Ý nghĩa | Nguồn gửi (`from`) | Nguồn nhận (`to`) | Báo cáo thu chi | Khoản nợ |
|---|---|---|---|---|---|
| `expense` | Chi tiêu | − amount | — | Chi (theo hạng mục) | — |
| `income` | Thu nhập | — | + amount | Thu (theo hạng mục) | — |
| `transfer` | Chuyển tiền, rút ATM, nộp tiền | − (amount + fee) | + amount | Chỉ `fee` tính là chi ("Phí ngân hàng") | — |
| `lend` | Cho người khác mượn | − amount | — | Không | Tạo khoản nợ hướng `lend` |
| `borrow` | Mình đi vay | — | + amount | Không | Tạo khoản nợ hướng `borrow` |
| `collect` | Người khác trả nợ mình | — | + (amount − fee) | Chỉ `fee` tính là chi | `paid` += amount |
| `repay` | Mình trả nợ | − (amount + fee) | — | Chỉ `fee` tính là chi | `paid` += amount |
| `adjust` | Điều chỉnh số dư | — | ± chênh lệch (`to` là nguồn được điều chỉnh) | Không | — |

- `fee` (phí, mặc định 0) chỉ có ở `transfer`, `collect`, `repay`. Với `transfer`/`repay` phí trừ vào nguồn gửi; với `collect` (không có nguồn gửi) phí trừ vào nguồn nhận. Khoản nợ luôn ghi nhận đủ `amount`, không trừ phí.
- `adjust`: người dùng nhập số dư thực tế; hệ thống lưu `amount` = số dư thực tế − số dư hiện tại (có thể âm).
- Nguồn trả nợ không cần trùng nguồn đã cho mượn hoặc vay.

### 4.4 Khoản nợ

- Hai hướng: `lend` (người khác nợ mình) và `borrow` (mình nợ người khác).
- Trường: tên người, số tiền gốc, `paid`, ngày, hạn trả (không bắt buộc), ghi chú, trạng thái.
- Còn lại = gốc − `paid`. Trạng thái `open` khi còn lại > 0, `settled` khi bằng 0.
- Trả dần nhiều lần; mỗi lần trả là một giao dịch `collect`/`repay` liên kết bằng `debtId`. Số tiền trả không được vượt số còn lại.
- Khoản nợ được tạo cùng lúc với giao dịch `lend`/`borrow`. Sửa số tiền của giao dịch đó thì cập nhật luôn số tiền gốc. Giao dịch `lend`/`borrow` chỉ xóa được khi khoản nợ không còn giao dịch trả nợ nào chưa bị xóa; khi xóa thì khoản nợ cũng bị ẩn theo (khôi phục giao dịch thì khoản nợ hiện lại). Sửa số tiền gốc không được nhỏ hơn `paid`.

### 4.5 Sửa, xóa, thùng rác

- Ai cũng sửa, xóa được mọi giao dịch. Lưu `updatedBy`, `updatedAt`; chi tiết hiển thị "Sửa lần cuối bởi … lúc …".
- Sửa: hoàn tác ảnh hưởng cũ rồi áp ảnh hưởng mới, trong cùng một batch.
- Xóa mềm: đặt `deletedAt`, `deletedBy`, hoàn tác ảnh hưởng. Giao dịch chuyển vào Thùng rác.
- Khôi phục: xóa `deletedAt`, áp lại ảnh hưởng.
- Sau 30 ngày giao dịch trong thùng rác bị xóa vĩnh viễn; việc dọn chạy phía client mỗi khi app mở. Có nút xóa vĩnh viễn thủ công.

## 5. Dữ liệu (Firestore)

Một sổ duy nhất, collection ở cấp gốc.

### `config/app`
```
allowedEmails: string[]
members: { email: string, name: string, color: string }[]   // mảng, tránh dấu chấm của email trong field path
```

### `sources/{id}`
```
name, type: "bank" | "cash", openingBalance: number, balance: number,
color, icon, order: number, archived: boolean
```

### `categories/{id}`
```
name, kind: "income" | "expense", color, icon, order: number,
hidden: boolean, system: boolean
```

### `transactions/{id}`
```
type: "expense" | "income" | "transfer" | "lend" | "borrow" | "collect" | "repay" | "adjust"
amount: number, fee: number
fromSourceId?: string, toSourceId?: string
categoryId?: string, debtId?: string
date: "YYYY-MM-DD", note: string
createdBy: email, createdAt, updatedBy: email, updatedAt
deletedAt?: timestamp, deletedBy?: email
```

### `debts/{id}`
```
direction: "lend" | "borrow", person: string, principal: number, paid: number,
date: "YYYY-MM-DD", dueDate?: "YYYY-MM-DD", note: string,
deleted: boolean, createdBy, createdAt
```
Trạng thái (`open`/`settled`) không lưu mà tính khi đọc: còn lại = `principal − paid`.

### `stats/{YYYY-MM}`
```
income: number, expense: number,
byCategory: { [categoryId]: number },
byDay: { [DD]: { income: number, expense: number } }
```

### Đồng bộ

- Mọi thao tác thêm/sửa/xóa/khôi phục giao dịch là **một batch write nguyên khối** gồm: giao dịch, số dư các nguồn liên quan, `stats` của tháng (cả tháng cũ và mới nếu đổi ngày), `debts` nếu liên quan.
- Cập nhật số dư và tổng bằng `increment()` để hai người ghi đồng thời không đè nhau.
- Logic "giao dịch → danh sách thay đổi" là **hàm thuần** (`computeEffects(tx) → deltas`), độc lập Firebase; hoàn tác = áp deltas đảo dấu.
- Hai người cùng sửa một giao dịch: ai lưu sau thắng.
- "Tính lại số dư": tính lại `sources.balance` (= `openingBalance` + tổng deltas), toàn bộ `stats`, `debts.paid` từ các giao dịch chưa xóa, ghi đè và báo phần chênh lệch đã sửa.

### Security Rules

- Mọi đọc/ghi yêu cầu: đã đăng nhập, `email_verified == true`, email nằm trong `get(config/app).allowedEmails`.
- `config/app`: chỉ đọc từ app (ghi bị chặn); ngoại lệ: người dùng hợp lệ được sửa `members` (tên, màu) nhưng không được sửa `allowedEmails`.
- Kiểm tra cơ bản trên `transactions`: `amount` là số nguyên, `fee >= 0`, `type` hợp lệ, `createdBy`/`updatedBy` bằng email người gọi.

## 6. Màn hình

### Khung chung
- Điện thoại: menu dưới đáy — Tổng quan, Lịch, nút **+** nổi, Báo cáo, Thêm (Giao dịch, Khoản nợ, Nguồn tiền, Cài đặt, Thùng rác).
- Máy tính: sidebar trái đủ các mục; nút "+ Giao dịch" ở góc trên; phím tắt `N`.
- Mỗi dòng giao dịch: chấm màu người nhập, icon và màu hạng mục, số tiền (thu xanh, chi đỏ, chuyển/nợ/điều chỉnh trung tính).
- Báo "Đang offline" khi mất mạng.

### Danh sách màn hình
1. **Đăng nhập** — nút "Đăng nhập bằng Google".
2. **Thiết lập lần đầu** — khi chưa có nguồn tiền: nhập số dư ban đầu 3 nguồn mặc định, thêm nguồn khác; tự tạo hạng mục mặc định.
3. **Tổng quan** — tổng tài sản (tiền hiện có + đang cho mượn − đang đi vay); thẻ từng nguồn; thu/chi/chênh lệch tháng này; tổng đang cho mượn, đang đi vay; thao tác nhanh Chi/Thu/Nợ/Chuyển; 10 giao dịch gần nhất.
4. **Nhập liệu** — bottom sheet (điện thoại) / dialog (máy tính), 4 tab:
   - Chi / Thu: số tiền (bàn phím số, tự phân cách hàng nghìn), lưới hạng mục, nguồn, ngày (mặc định hôm nay), ghi chú.
   - Nợ: chọn Cho mượn / Đi vay (tên người, số tiền, nguồn, ngày, hạn trả, ghi chú) hoặc Nhận trả / Trả nợ (chọn khoản nợ đang mở, số tiền với gợi ý "Trả hết", nguồn, phí, ngày, ghi chú).
   - Chuyển tiền: từ nguồn, đến nguồn, số tiền, phí, ngày, ghi chú.
   - Khung "Số dư sau giao dịch" xem trước cho các nguồn bị ảnh hưởng.
5. **Lịch** — lịch tháng, mỗi ngày hiện tổng thu (xanh) và chi (đỏ); bấm ngày để xem giao dịch.
6. **Giao dịch** — danh sách đầy đủ; lọc khoảng ngày, loại, hạng mục, nguồn, người nhập; tìm theo ghi chú; bấm để xem chi tiết, sửa, xóa.
7. **Báo cáo** — chọn Tuần/Tháng/Năm, nút ‹ › chuyển kỳ:
   - Tổng thu, chi, chênh lệch, so với kỳ trước.
   - Cột thu/chi theo ngày (tuần, tháng) hoặc theo tháng (năm).
   - Tròn chi theo hạng mục; bấm hạng mục xem giao dịch.
   - Theo nguồn tiền: tiền vào, tiền ra, số dư cuối kỳ.
   - Nguồn dữ liệu: `stats` (tháng/năm), `byDay` (tuần, lịch), truy vấn `transactions` theo khoảng ngày (chi tiết, báo cáo theo nguồn).
8. **Khoản nợ** — tab "Người khác nợ mình" / "Mình nợ người khác"; thanh tiến độ đã trả; hạn trả (quá hạn màu đỏ); lịch sử trả; nút "Ghi nhận trả nợ".
9. **Nguồn tiền** — danh sách số dư; thêm/sửa/ẩn; lịch sử giao dịch của nguồn; nút "Điều chỉnh số dư".
10. **Cài đặt** — tên và màu Linh/Huy; quản lý hạng mục (thêm, sửa, màu, icon, sắp xếp, ẩn); chế độ sáng/tối; "Tính lại số dư".
11. **Thùng rác** — giao dịch đã xóa, người xóa, số ngày còn lại; Khôi phục; Xóa vĩnh viễn.

## 7. Kiểm tra dữ liệu và lỗi

- Zod trên form:
  - `amount` nguyên > 0 (trừ `adjust` được ≠ 0); `fee` nguyên ≥ 0.
  - `transfer`: nguồn gửi ≠ nguồn nhận.
  - `collect`/`repay`: amount ≤ số còn nợ.
  - Ngày không quá 1 năm trong tương lai.
  - Nguồn/hạng mục đã ẩn không chọn được cho giao dịch mới; giao dịch cũ vẫn hiển thị.
- Batch lỗi (mất mạng lâu, Rules từ chối): không ghi gì; thông báo lỗi tiếng Việt; form giữ dữ liệu để thử lại.
- Offline: Firestore persistence cho phép xem và nhập khi mất mạng, tự đồng bộ khi có mạng.

## 8. Kiểm thử

- **Vitest — `computeEffects`**: đủ 8 loại giao dịch, có/không phí; sửa (hoàn tác + áp lại, kể cả đổi tháng, đổi nguồn); xóa; khôi phục; nợ chuyển trạng thái `open`/`settled`.
- **Vitest — Tính lại**: kết quả tính lại từ đầu khớp với cộng dồn từng giao dịch.
- **Firebase Emulator — Security Rules**: email lạ bị chặn; email hợp lệ đọc/ghi được; không ai sửa được `allowedEmails`.
- **Thủ công**: trên điện thoại và máy tính, chạy kịch bản: số dư ban đầu VietinBank 10.000.000, LPBank 5.000.000, Tiền mặt 3.000.000 → nhận lương, mua đồ ăn bằng tiền mặt, rút ATM có phí, cho mượn từ VietinBank, nhận trả một phần vào LPBank → kiểm tra số dư, tổng quan, báo cáo, khoản nợ khớp.
