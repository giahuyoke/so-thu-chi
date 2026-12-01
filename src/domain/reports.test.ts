import { describe, expect, it } from "vitest";
import { percentChange, periodLabel, periodRange, shiftPeriod, sourceFlows, summarize } from "./reports";
import { FEE_CATEGORY_ID, type TxData } from "./types";

const d = { fee: 0, note: "" };

describe("kỳ báo cáo", () => {
  it("periodRange theo tuần / tháng / năm", () => {
    expect(periodRange("week", "2026-12-03")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(periodRange("month", "2026-02-15")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(periodRange("year", "2026-07-09")).toEqual({ start: "2026-01-01", end: "2026-12-31" });
  });
  it("shiftPeriod lùi/tiến", () => {
    expect(shiftPeriod("week", "2026-12-03", -1)).toBe("2026-11-26");
    expect(shiftPeriod("month", "2026-12-15", 1)).toBe("2027-01-01");
    expect(shiftPeriod("year", "2026-12-15", -1)).toBe("2025-01-01");
  });
  it("periodLabel", () => {
    expect(periodLabel("week", "2026-12-03")).toBe("30/11 – 06/12/2026");
    expect(periodLabel("month", "2026-12-03")).toBe("Tháng 12/2026");
    expect(periodLabel("year", "2026-12-03")).toBe("Năm 2026");
  });
});

const txs: TxData[] = [
  { ...d, type: "income", amount: 15000000, toSourceId: "vtb", categoryId: "luong", date: "2026-12-01" },
  { ...d, type: "expense", amount: 60000, fromSourceId: "tm", categoryId: "an-uong", date: "2026-12-01" },
  { ...d, type: "expense", amount: 40000, fromSourceId: "tm", categoryId: "an-uong", date: "2026-12-03" },
  { ...d, type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vtb", toSourceId: "tm", date: "2026-12-03" },
  { ...d, type: "lend", amount: 1000000, fromSourceId: "vtb", debtId: "x", date: "2026-12-03" },
  { ...d, type: "expense", amount: 999, fromSourceId: "tm", categoryId: "an-uong", date: "2026-11-29" },
  { ...d, type: "expense", amount: 5000, fromSourceId: "vtb", categoryId: "an-uong", date: "2026-12-10" },
];

describe("summarize", () => {
  it("tuần: chỉ trong kỳ, phí tính vào chi và hạng mục phí, đủ 7 cột", () => {
    const s = summarize(txs, "week", periodRange("week", "2026-12-03"));
    expect(s.income).toBe(15000000);
    expect(s.expense).toBe(60000 + 40000 + 1100);
    expect(s.byCategory).toEqual({ "an-uong": 100000, [FEE_CATEGORY_ID]: 1100 });
    expect(s.series.map((p) => p.label)).toEqual(["T2", "T3", "T4", "T5", "T6", "T7", "CN"]);
    expect(s.series[1]).toEqual({ key: "2026-12-01", label: "T3", income: 15000000, expense: 60000 });
    expect(s.series[3]).toMatchObject({ key: "2026-12-03", expense: 41100 });
  });
  it("tháng: một cột mỗi ngày", () => {
    const s = summarize(txs, "month", periodRange("month", "2026-12-01"));
    expect(s.series).toHaveLength(31);
    expect(s.series[9]).toMatchObject({ label: "10", expense: 5000 });
  });
  it("năm: 12 cột theo tháng", () => {
    const s = summarize(txs, "year", periodRange("year", "2026-12-01"));
    expect(s.series).toHaveLength(12);
    expect(s.series[10]).toMatchObject({ key: "2026-11", label: "T11", expense: 999 });
    expect(s.series[11]).toMatchObject({ key: "2026-12", income: 15000000 });
  });
});

describe("sourceFlows", () => {
  const sources = [
    { id: "vtb", name: "VietinBank", color: "#1", balance: 21995000 },
    { id: "tm", name: "Tiền mặt", color: "#2", balance: 4900001 },
  ];
  it("tiền vào/ra trong kỳ và số dư cuối kỳ (trừ giao dịch sau kỳ)", () => {
    const flows = sourceFlows(txs, sources, periodRange("week", "2026-12-03"));
    expect(flows).toEqual([
      { id: "vtb", name: "VietinBank", color: "#1", inflow: 15000000, outflow: 2001100 + 1000000, endBalance: 21995000 + 5000 },
      { id: "tm", name: "Tiền mặt", color: "#2", inflow: 2000000, outflow: 100000, endBalance: 4900001 },
    ]);
  });
});

describe("percentChange", () => {
  it("tính % so với kỳ trước, null khi kỳ trước bằng 0", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(10, 0)).toBeNull();
  });
});
