import type { Source, TxData } from "./types";

export function buildAdjust(
  source: Pick<Source, "id" | "balance">,
  actualBalance: number,
  date: string,
  note = "",
): TxData | null {
  const diff = actualBalance - source.balance;
  if (diff === 0) return null;
  return { type: "adjust", amount: diff, fee: 0, toSourceId: source.id, date, note };
}
