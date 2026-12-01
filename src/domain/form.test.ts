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
