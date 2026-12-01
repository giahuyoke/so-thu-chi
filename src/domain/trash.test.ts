import { describe, expect, it } from "vitest";
import { daysLeft, isExpired, TRASH_DAYS } from "./trash";

const DAY = 86400000;
const deletedAt = new Date("2026-12-01T00:00:00Z");

describe("trash", () => {
  it("vừa xóa còn đủ 30 ngày", () => {
    expect(TRASH_DAYS).toBe(30);
    expect(daysLeft(deletedAt, deletedAt)).toBe(30);
    expect(isExpired(deletedAt, deletedAt)).toBe(false);
  });
  it("sau 29,5 ngày còn 1 ngày", () => {
    const now = new Date(deletedAt.getTime() + 29.5 * DAY);
    expect(daysLeft(deletedAt, now)).toBe(1);
    expect(isExpired(deletedAt, now)).toBe(false);
  });
  it("đủ 30 ngày thì hết hạn", () => {
    const now = new Date(deletedAt.getTime() + 30 * DAY);
    expect(daysLeft(deletedAt, now)).toBe(0);
    expect(isExpired(deletedAt, now)).toBe(true);
  });
});
