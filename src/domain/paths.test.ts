import { describe, expect, it } from "vitest";
import { addAtPath, nest } from "./paths";

describe("nest", () => {
  it("biến field path phẳng thành object lồng, bọc giá trị lá", () => {
    const out = nest({ income: 5, "byCategory.an-uong": 3, "byDay.01.expense": 2 }, (n) => n * 10);
    expect(out).toEqual({
      income: 50,
      byCategory: { "an-uong": 30 },
      byDay: { "01": { expense: 20 } },
    });
  });
});

describe("addAtPath", () => {
  it("cộng dồn vào object lồng, tạo nhánh khi chưa có", () => {
    const obj: Record<string, unknown> = { byDay: { "01": { income: 1 } } };
    addAtPath(obj, "byDay.01.income", 4);
    addAtPath(obj, "byDay.02.expense", 7);
    addAtPath(obj, "income", 2);
    expect(obj).toEqual({
      income: 2,
      byDay: { "01": { income: 5 }, "02": { expense: 7 } },
    });
  });
});
