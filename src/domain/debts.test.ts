import { describe, expect, it } from "vitest";
import { deleteBlockReason, isOverdue, openDebts, restoreBlockReason } from "./debts";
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

describe("isOverdue", () => {
  it("quá hạn khi còn nợ và hạn trả trước hôm nay", () => {
    expect(isOverdue(debt({ dueDate: "2026-11-30" }), "2026-12-01")).toBe(true);
    expect(isOverdue(debt({ dueDate: "2026-12-01" }), "2026-12-01")).toBe(false);
    expect(isOverdue(debt({ dueDate: "2026-11-30", paid: 100 }), "2026-12-01")).toBe(false);
    expect(isOverdue(debt({ dueDate: null }), "2026-12-01")).toBe(false);
  });
});
