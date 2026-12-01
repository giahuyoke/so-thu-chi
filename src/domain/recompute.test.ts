import { describe, expect, it } from "vitest";
import { planRecompute, recompute } from "./recompute";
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

describe("planRecompute", () => {
  const base = {
    sources: [
      { id: "vtb", name: "VietinBank", openingBalance: 100, balance: 100 },
      { id: "tm", name: "Tiền mặt", openingBalance: 50, balance: 999 },
    ],
    debts: [{ id: "d1", person: "Bạn A", paid: 0 }],
    txs: [
      { fee: 0, note: "", date: "2026-12-01", type: "expense" as const, amount: 10, fromSourceId: "tm", categoryId: "an-uong", deletedAt: null },
    ],
  };
  const goodStats = {
    "2026-12": { income: 0, expense: 10, byCategory: { "an-uong": 10, luong: 0 }, byDay: { "01": { income: 0, expense: 10 }, "02": { income: 0, expense: 0 } } },
  };

  it("chỉ sửa nguồn bị lệch, kèm mô tả", () => {
    const r = planRecompute({ ...base, stats: goodStats });
    expect(r.writes).toEqual([{ kind: "merge", path: "sources/tm", data: { balance: 40 } }]);
    expect(r.changes).toEqual(["Số dư Tiền mặt: 999 đ → 40 đ"]);
  });

  it("stats chỉ khác ở giá trị 0 thì coi như khớp; tháng thừa thì xóa; tháng sai thì ghi lại", () => {
    const r = planRecompute({
      ...base,
      sources: [base.sources[0], { ...base.sources[1], balance: 40 }],
      stats: { "2026-11": { income: 5, expense: 0, byCategory: {}, byDay: {} } },
    });
    expect(r.writes).toEqual([
      { kind: "set", path: "stats/2026-12", data: { income: 0, expense: 10, byCategory: { "an-uong": 10 }, byDay: { "01": { expense: 10 } } } },
      { kind: "delete", path: "stats/2026-11" },
    ]);
    expect(r.changes).toEqual(["Thống kê tháng 2026-12", "Xóa thống kê tháng 2026-11"]);
  });

  it("dữ liệu khớp hết thì không ghi gì", () => {
    const r = planRecompute({ ...base, sources: [base.sources[0], { ...base.sources[1], balance: 40 }], stats: goodStats });
    expect(r).toEqual({ writes: [], changes: [] });
  });

  it("sửa số đã trả của khoản nợ", () => {
    const r = planRecompute({ ...base, sources: [base.sources[0], { ...base.sources[1], balance: 40 }], stats: goodStats, debts: [{ id: "d1", person: "Bạn A", paid: 7 }] });
    expect(r.writes).toEqual([{ kind: "merge", path: "debts/d1", data: { paid: 0 } }]);
    expect(r.changes).toEqual(["Đã trả của Bạn A: 7 đ → 0 đ"]);
  });
});
