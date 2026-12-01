export type TxType =
  | "expense"
  | "income"
  | "transfer"
  | "lend"
  | "borrow"
  | "collect"
  | "repay"
  | "adjust";

export const TX_TYPES: TxType[] = [
  "expense",
  "income",
  "transfer",
  "lend",
  "borrow",
  "collect",
  "repay",
  "adjust",
];

/** Dữ liệu người dùng nhập cho một giao dịch. */
export interface TxData {
  type: TxType;
  /** Số nguyên VNĐ. `adjust` có thể âm; các loại khác > 0. */
  amount: number;
  /** Phí, số nguyên ≥ 0. Chỉ khác 0 ở transfer/collect/repay. */
  fee: number;
  fromSourceId?: string;
  toSourceId?: string;
  categoryId?: string;
  debtId?: string;
  /** YYYY-MM-DD theo giờ Việt Nam. */
  date: string;
  note: string;
}

export interface Transaction extends TxData {
  id: string;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: string | null;
}

export interface Source {
  id: string;
  name: string;
  type: "bank" | "cash";
  openingBalance: number;
  balance: number;
  color: string;
  icon: string;
  order: number;
  archived: boolean;
}

export interface Category {
  id: string;
  name: string;
  kind: "income" | "expense";
  color: string;
  icon: string;
  order: number;
  hidden: boolean;
  system: boolean;
}

export interface Debt {
  id: string;
  direction: "lend" | "borrow";
  person: string;
  principal: number;
  paid: number;
  date: string;
  dueDate: string | null;
  note: string;
  deleted: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface DayStats {
  income: number;
  expense: number;
}

export interface MonthStats {
  income: number;
  expense: number;
  byCategory: Record<string, number>;
  byDay: Record<string, DayStats>;
}

export interface Member {
  email: string;
  name: string;
  color: string;
}

export interface AppConfig {
  allowedEmails: string[];
  members: Member[];
}

/** Id cố định của hạng mục hệ thống "Phí ngân hàng". */
export const FEE_CATEGORY_ID = "phi-ngan-hang";

export function debtRemaining(d: Pick<Debt, "principal" | "paid">): number {
  return d.principal - d.paid;
}

export function debtStatus(d: Pick<Debt, "principal" | "paid">): "open" | "settled" {
  return debtRemaining(d) > 0 ? "open" : "settled";
}
