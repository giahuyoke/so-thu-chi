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
