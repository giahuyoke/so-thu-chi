const pad = (n: number) => String(n).padStart(2, "0");

export function toDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function parseDateKey(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function dayKey(date: string): string {
  return date.slice(8, 10);
}

export function addDays(date: string, n: number): string {
  const d = parseDateKey(date);
  d.setUTCDate(d.getUTCDate() + n);
  return toDateKey(d);
}

export function todayVN(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export interface DateRange {
  start: string;
  end: string;
}

export function weekRange(date: string): DateRange {
  const dow = (parseDateKey(date).getUTCDay() + 6) % 7; // thứ Hai = 0
  const start = addDays(date, -dow);
  return { start, end: addDays(start, 6) };
}

export function monthRange(month: string): DateRange {
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${month}-01`, end: `${month}-${pad(lastDay)}` };
}
