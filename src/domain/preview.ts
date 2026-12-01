import type { Effects } from "./effects";
import type { Source } from "./types";

export interface BalancePreview {
  id: string;
  name: string;
  before: number;
  after: number;
}

export function previewBalances(
  sources: Pick<Source, "id" | "name" | "balance">[],
  effects: Effects,
): BalancePreview[] {
  return sources
    .filter((s) => effects[`sources/${s.id}`]?.balance)
    .map((s) => ({
      id: s.id,
      name: s.name,
      before: s.balance,
      after: s.balance + effects[`sources/${s.id}`].balance,
    }));
}
