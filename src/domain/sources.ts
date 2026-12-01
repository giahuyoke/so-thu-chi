import type { Source } from "./types";
import type { Write } from "./writes";

export interface NewSourceInput {
  name: string;
  type: Source["type"];
  openingBalance: number;
  color: string;
}

export type SourcePatch = Partial<Pick<Source, "name" | "color" | "archived">>;

export function planAddSource(id: string, input: NewSourceInput, order: number): Write[] {
  return [
    {
      kind: "set",
      path: `sources/${id}`,
      data: {
        name: input.name,
        type: input.type,
        openingBalance: input.openingBalance,
        balance: input.openingBalance,
        color: input.color,
        icon: input.type === "cash" ? "Wallet" : "Landmark",
        order,
        archived: false,
      },
    },
  ];
}

export function planUpdateSource(id: string, patch: SourcePatch): Write[] {
  return [{ kind: "merge", path: `sources/${id}`, data: { ...patch } }];
}
