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
