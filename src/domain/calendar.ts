import { addDays, monthRange, parseDateKey } from "./dates";

/** Lưới lịch của tháng: mỗi tuần 7 ô (thứ Hai → Chủ nhật), ô ngoài tháng là null. */
export function monthGrid(month: string): (string | null)[][] {
  const { start, end } = monthRange(month);
  const lead = (parseDateKey(start).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = start; d <= end; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
