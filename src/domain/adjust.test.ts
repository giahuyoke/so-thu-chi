import { describe, expect, it } from "vitest";
import { buildAdjust } from "./adjust";

describe("buildAdjust", () => {
  it("tạo giao dịch adjust bằng chênh lệch", () => {
    expect(buildAdjust({ id: "tien-mat", balance: 3000000 }, 2950000, "2026-12-01", "Kiểm két")).toEqual({
      type: "adjust", amount: -50000, fee: 0, toSourceId: "tien-mat", date: "2026-12-01", note: "Kiểm két",
    });
  });
  it("không chênh lệch thì trả về null", () => {
    expect(buildAdjust({ id: "x", balance: 100 }, 100, "2026-12-01")).toBeNull();
  });
});
