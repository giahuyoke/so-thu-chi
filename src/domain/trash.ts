export const TRASH_DAYS = 30;
const DAY = 86400000;

export function daysLeft(deletedAt: Date, now: Date = new Date()): number {
  const elapsedDays = Math.floor((now.getTime() - deletedAt.getTime()) / DAY);
  return Math.max(0, TRASH_DAYS - elapsedDays);
}

export function isExpired(deletedAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - deletedAt.getTime() >= TRASH_DAYS * DAY;
}
