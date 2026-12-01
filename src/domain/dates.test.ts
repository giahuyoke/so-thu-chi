import { describe, expect, it } from "vitest";
import { addDays, dayKey, monthKey, monthRange, todayVN, weekRange } from "./dates";

describe("todayVN", () => {
  it("dùng múi giờ Asia/Ho_Chi_Minh (UTC+7)", () => {
    expect(todayVN(new Date("2026-12-01T16:59:00Z"))).toBe("2026-12-01");
    expect(todayVN(new Date("2026-12-01T17:00:00Z"))).toBe("2026-12-02");
  });
});

describe("monthKey / dayKey", () => {
  it("cắt chuỗi ngày", () => {
    expect(monthKey("2026-12-05")).toBe("2026-12");
    expect(dayKey("2026-12-05")).toBe("05");
  });
});

describe("addDays", () => {
  it("cộng qua ranh giới tháng và năm", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("weekRange", () => {
  it("tuần từ thứ Hai đến Chủ nhật", () => {
    expect(weekRange("2026-12-03")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(weekRange("2026-11-30")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
    expect(weekRange("2026-12-06")).toEqual({ start: "2026-11-30", end: "2026-12-06" });
  });
});

describe("monthRange", () => {
  it("trả về ngày đầu và cuối tháng", () => {
    expect(monthRange("2026-02")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
    expect(monthRange("2028-02")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
  });
});
