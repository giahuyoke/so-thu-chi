import { describe, expect, it } from "vitest";
import { previewBalances } from "./preview";
import { computeEffects } from "./effects";

const sources = [
  { id: "vietinbank", name: "VietinBank", balance: 10000000 },
  { id: "lpbank", name: "LPBank", balance: 5000000 },
  { id: "tien-mat", name: "Tiền mặt", balance: 3000000 },
];

describe("previewBalances", () => {
  it("chỉ liệt kê nguồn bị ảnh hưởng, theo thứ tự nguồn", () => {
    const eff = computeEffects({
      type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vietinbank", toSourceId: "tien-mat",
      date: "2026-12-01", note: "",
    });
    expect(previewBalances(sources, eff)).toEqual([
      { id: "vietinbank", name: "VietinBank", before: 10000000, after: 7998900 },
      { id: "tien-mat", name: "Tiền mặt", before: 3000000, after: 5000000 },
    ]);
  });
  it("không có ảnh hưởng thì trả về rỗng", () => {
    expect(previewBalances(sources, {})).toEqual([]);
  });
});
