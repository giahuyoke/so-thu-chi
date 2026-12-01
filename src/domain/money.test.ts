import { describe, expect, it } from "vitest";
import { formatCompactVnd, formatVnd, formatVndInput, parseVndInput } from "./money";

describe("formatVnd", () => {
  it("dùng dấu chấm phân cách hàng nghìn và hậu tố đ", () => {
    expect(formatVnd(1500000)).toBe("1.500.000 đ");
    expect(formatVnd(0)).toBe("0 đ");
  });
  it("hiển thị số âm", () => {
    expect(formatVnd(-60000)).toBe("-60.000 đ");
  });
});

describe("parseVndInput", () => {
  it("bỏ mọi ký tự không phải số", () => {
    expect(parseVndInput("1.500.000")).toBe(1500000);
    expect(parseVndInput("2,000 đ")).toBe(2000);
  });
  it("chuỗi rỗng trả về 0", () => {
    expect(parseVndInput("")).toBe(0);
  });
});

describe("formatVndInput", () => {
  it("định dạng lại chuỗi đang gõ", () => {
    expect(formatVndInput("1500000")).toBe("1.500.000");
    expect(formatVndInput("")).toBe("");
  });
});

describe("formatCompactVnd", () => {
  it("viết gọn cho ô lịch", () => {
    expect(formatCompactVnd(15000000)).toBe("15tr");
    expect(formatCompactVnd(1500000)).toBe("1,5tr");
    expect(formatCompactVnd(60000)).toBe("60k");
    expect(formatCompactVnd(1100)).toBe("1,1k");
    expect(formatCompactVnd(500)).toBe("500");
    expect(formatCompactVnd(1234567890)).toBe("1,2 tỷ");
  });
});
