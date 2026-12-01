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
