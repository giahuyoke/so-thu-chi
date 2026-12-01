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
