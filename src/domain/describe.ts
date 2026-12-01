import type { Category, Debt, Source, TxData, TxType } from "./types";

export type Direction = "in" | "out" | "neutral";

export interface TxView {
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  direction: Direction;
  signedAmount: number;
  fee: number;
}

export interface Lookups {
  sources: Record<string, Pick<Source, "name">>;
  categories: Record<string, Pick<Category, "name" | "icon" | "color">>;
  debts: Record<string, Pick<Debt, "person">>;
}

export const TX_LABEL: Record<TxType, string> = {
  expense: "Chi",
  income: "Thu",
  transfer: "Chuyển tiền",
  lend: "Cho mượn",
  borrow: "Đi vay",
  collect: "Nhận trả nợ",
  repay: "Trả nợ",
  adjust: "Điều chỉnh số dư",
};

const NEUTRAL = "#64748b";

export function describeTx(tx: TxData, l: Lookups): TxView {
  const src = (id?: string) => (id && l.sources[id]?.name) || "?";
  const person = (tx.debtId && l.debts[tx.debtId]?.person) || "?";
  const category = tx.categoryId ? l.categories[tx.categoryId] : undefined;
  const base = { fee: tx.fee ?? 0, color: NEUTRAL, direction: "neutral" as Direction };

  switch (tx.type) {
    case "expense":
      return {
        ...base, title: category?.name ?? "?", subtitle: src(tx.fromSourceId), icon: category?.icon ?? "CircleHelp",
        color: category?.color ?? NEUTRAL, direction: "out", signedAmount: -tx.amount,
      };
    case "income":
      return {
        ...base, title: category?.name ?? "?", subtitle: src(tx.toSourceId), icon: category?.icon ?? "CircleHelp",
        color: category?.color ?? NEUTRAL, direction: "in", signedAmount: tx.amount,
      };
    case "transfer":
      return {
        ...base, title: "Chuyển tiền", subtitle: `${src(tx.fromSourceId)} → ${src(tx.toSourceId)}`,
        icon: "ArrowLeftRight", signedAmount: tx.amount,
      };
    case "lend":
      return { ...base, title: `Cho ${person} mượn`, subtitle: `${src(tx.fromSourceId)} → ${person}`, icon: "HandCoins", signedAmount: -tx.amount };
    case "borrow":
      return { ...base, title: `Vay ${person}`, subtitle: `${person} → ${src(tx.toSourceId)}`, icon: "HandCoins", signedAmount: tx.amount };
    case "collect":
      return { ...base, title: `${person} trả nợ`, subtitle: `${person} → ${src(tx.toSourceId)}`, icon: "HandCoins", signedAmount: tx.amount };
    case "repay":
      return { ...base, title: `Trả nợ ${person}`, subtitle: `${src(tx.fromSourceId)} → ${person}`, icon: "HandCoins", signedAmount: -tx.amount };
    case "adjust":
      return { ...base, title: "Điều chỉnh số dư", subtitle: src(tx.toSourceId), icon: "Scale", signedAmount: tx.amount };
  }
}
