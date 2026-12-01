import { describe, expect, it } from "vitest";
import {
  addDays,
  dayKey,
  formatDateTimeVN,
  formatDateVN,
  formatMonthVN,
  greetingVN,
  monthKey,
  monthRange,
  shiftMonth,
  todayVN,
  weekdayVN,
  weekRange,
} from "./dates";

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

describe("định dạng hiển thị", () => {
  it("thứ trong tuần", () => {
    expect(weekdayVN("2026-12-01")).toBe("Thứ Ba");
    expect(weekdayVN("2026-12-06")).toBe("Chủ nhật");
  });
  it("ngày dd/MM/yyyy", () => {
    expect(formatDateVN("2026-12-01")).toBe("01/12/2026");
  });
  it("giờ phút theo giờ Việt Nam", () => {
    expect(formatDateTimeVN(new Date("2026-12-01T07:30:00Z"))).toBe("14:30 01/12/2026");
    expect(formatDateTimeVN(new Date("2026-12-01T17:05:00Z"))).toBe("00:05 02/12/2026");
  });
  it("tên tháng", () => {
    expect(formatMonthVN("2026-03")).toBe("Tháng 3/2026");
  });
});

describe("shiftMonth", () => {
  it("lùi/tiến qua ranh giới năm", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-05", 0)).toBe("2026-05");
  });
});

describe("greetingVN", () => {
  it("chào theo giờ Việt Nam", () => {
    expect(greetingVN(new Date("2026-12-01T01:00:00Z"))).toBe("Chào buổi sáng"); // 08:00
    expect(greetingVN(new Date("2026-12-01T05:30:00Z"))).toBe("Chào buổi trưa"); // 12:30
    expect(greetingVN(new Date("2026-12-01T09:00:00Z"))).toBe("Chào buổi chiều"); // 16:00
    expect(greetingVN(new Date("2026-12-01T13:00:00Z"))).toBe("Chào buổi tối"); // 20:00
    expect(greetingVN(new Date("2026-12-01T19:00:00Z"))).toBe("Chào buổi tối"); // 02:00
  });
});
