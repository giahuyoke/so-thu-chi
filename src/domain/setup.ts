import { DEFAULT_CATEGORIES, DEFAULT_SOURCES } from "./defaults";
import type { Source } from "./types";
import type { Write } from "./writes";

export interface SetupSourceInput {
  id: string;
  name: string;
  type: Source["type"];
  openingBalance: number;
}

const FALLBACK_COLORS = ["#7c3aed", "#0891b2", "#be123c", "#4d7c0f"];

export function planSetup(sources: SetupSourceInput[]): Write[] {
  const sourceWrites: Write[] = sources.map((s, order) => {
    const preset = DEFAULT_SOURCES.find((d) => d.id === s.id);
    return {
      kind: "set",
      path: `sources/${s.id}`,
      data: {
        name: s.name,
        type: s.type,
        openingBalance: s.openingBalance,
        balance: s.openingBalance,
        color: preset?.color ?? FALLBACK_COLORS[order % FALLBACK_COLORS.length],
        icon: preset?.icon ?? (s.type === "cash" ? "Wallet" : "Landmark"),
        order,
        archived: false,
      },
    };
  });
  const categoryWrites: Write[] = DEFAULT_CATEGORIES.map(({ id, ...data }) => ({
    kind: "set",
    path: `categories/${id}`,
    data,
  }));
  return [...sourceWrites, ...categoryWrites];
}
