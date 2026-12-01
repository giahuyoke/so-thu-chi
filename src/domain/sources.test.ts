import { describe, expect, it } from "vitest";
import { planAddSource, planUpdateSource } from "./sources";

describe("planAddSource", () => {
  it("tạo nguồn với balance = openingBalance và icon theo loại", () => {
    expect(planAddSource("momo", { name: "MoMo", type: "bank", openingBalance: 200000, color: "#a50064" }, 3)).toEqual([
      {
        kind: "set",
        path: "sources/momo",
        data: {
          name: "MoMo", type: "bank", openingBalance: 200000, balance: 200000,
          color: "#a50064", icon: "Landmark", order: 3, archived: false,
        },
      },
    ]);
  });
  it("tiền mặt dùng icon Wallet", () => {
    const [w] = planAddSource("vi", { name: "Ví", type: "cash", openingBalance: 0, color: "#000" }, 0);
    expect((w as unknown as { data: { icon: string } }).data.icon).toBe("Wallet");
  });
});

describe("planUpdateSource", () => {
  it("chỉ ghi các field được sửa", () => {
    expect(planUpdateSource("momo", { name: "Ví MoMo", archived: true })).toEqual([
      { kind: "merge", path: "sources/momo", data: { name: "Ví MoMo", archived: true } },
    ]);
  });
});
