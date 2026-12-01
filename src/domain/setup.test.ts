import { describe, expect, it } from "vitest";
import { planSetup } from "./setup";
import { DEFAULT_CATEGORIES } from "./defaults";

describe("planSetup", () => {
  const ws = planSetup(
    [
      { id: "vietinbank", name: "VietinBank", type: "bank", openingBalance: 10000000 },
      { id: "momo", name: "MoMo", type: "bank", openingBalance: 200000 },
    ],
  );

  it("tạo nguồn với balance = openingBalance", () => {
    expect(ws).toContainEqual({
      kind: "set",
      path: "sources/vietinbank",
      data: {
        name: "VietinBank", type: "bank", openingBalance: 10000000, balance: 10000000,
        color: "#1d4ed8", icon: "Landmark", order: 0, archived: false,
      },
    });
  });

  it("nguồn mới không có trong mặc định thì dùng màu/icon dự phòng", () => {
    const momo = ws.find((w) => w.path === "sources/momo") as { data: Record<string, unknown> };
    expect(momo.data).toMatchObject({ name: "MoMo", openingBalance: 200000, balance: 200000, order: 1, icon: "Landmark" });
  });

  it("tạo đủ hạng mục mặc định", () => {
    const cats = ws.filter((w) => w.path.startsWith("categories/"));
    expect(cats).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(cats[0]).toEqual({
      kind: "set",
      path: "categories/an-uong",
      data: { name: "Ăn uống", kind: "expense", color: "#f97316", icon: "UtensilsCrossed", order: 0, hidden: false, system: false },
    });
  });
});
