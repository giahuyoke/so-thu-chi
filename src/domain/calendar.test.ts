import { describe, expect, it } from "vitest";
import { monthGrid } from "./calendar";

describe("monthGrid", () => {
  it("tuần bắt đầu thứ Hai, ô trống ngoài tháng", () => {
    const g = monthGrid("2026-12");
    expect(g).toHaveLength(5);
    expect(g[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(g[4]).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
  });
  it("tháng bắt đầu đúng thứ Hai không có ô trống đầu", () => {
    expect(monthGrid("2026-06")[0][0]).toBe("2026-06-01");
  });
});
