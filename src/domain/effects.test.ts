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
