const numberFormat = new Intl.NumberFormat("vi-VN");

export function formatVnd(n: number): string {
  return `${numberFormat.format(n)} đ`;
}

export function parseVndInput(s: string): number {
  const digits = s.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function formatVndInput(s: string): string {
  const n = parseVndInput(s);
  return n ? numberFormat.format(n) : "";
}

const compact = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

/** Viết gọn số tiền cho chỗ hẹp: 60k, 1,5tr, 1,2 tỷ. */
export function formatCompactVnd(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}${compact.format(abs / 1e9)} tỷ`;
  if (abs >= 1e6) return `${sign}${compact.format(abs / 1e6)}tr`;
  if (abs >= 1e3) return `${sign}${compact.format(abs / 1e3)}k`;
  return `${sign}${abs}`;
}
