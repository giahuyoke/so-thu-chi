import { describe, expect, it } from "vitest";
import { planAddCategory, planMoveCategory, planUpdateCategory } from "./categories";
import type { Category } from "./types";

const cat = (id: string, kind: Category["kind"], order: number): Category => ({
  id, name: id, kind, order, color: "#000", icon: "Gift", hidden: false, system: false,
});
const list = [cat("a", "expense", 0), cat("b", "expense", 1), cat("x", "income", 0), cat("c", "expense", 2)];

describe("categories", () => {
  it("thêm hạng mục mới, không phải hệ thống, không ẩn", () => {
    expect(planAddCategory("new", { name: "Thú cưng", kind: "expense", color: "#f00", icon: "Gift" }, 13)).toEqual([
      {
        kind: "set", path: "categories/new",
        data: { name: "Thú cưng", kind: "expense", color: "#f00", icon: "Gift", order: 13, hidden: false, system: false },
      },
    ]);
  });
  it("sửa chỉ ghi field thay đổi", () => {
    expect(planUpdateCategory("a", { hidden: true })).toEqual([{ kind: "merge", path: "categories/a", data: { hidden: true } }]);
  });
  it("di chuyển đổi order với hạng mục liền kề cùng loại", () => {
    expect(planMoveCategory(list, "b", 1)).toEqual([
      { kind: "merge", path: "categories/b", data: { order: 2 } },
      { kind: "merge", path: "categories/c", data: { order: 1 } },
    ]);
    expect(planMoveCategory(list, "a", -1)).toEqual([]);
    expect(planMoveCategory(list, "x", 1)).toEqual([]);
  });
});
