import { FEE_CATEGORY_ID, type Category, type Source } from "./types";

export const DEFAULT_SOURCES: Omit<Source, "openingBalance" | "balance">[] = [
  { id: "vietinbank", name: "VietinBank", type: "bank", color: "#1d4ed8", icon: "Landmark", order: 0, archived: false },
  { id: "lpbank", name: "LPBank", type: "bank", color: "#ea580c", icon: "Landmark", order: 1, archived: false },
  { id: "tien-mat", name: "Tiền mặt", type: "cash", color: "#16a34a", icon: "Wallet", order: 2, archived: false },
];

type CategorySeed = Pick<Category, "id" | "name" | "color" | "icon"> & { system?: boolean };

const EXPENSE: CategorySeed[] = [
  { id: "an-uong", name: "Ăn uống", color: "#f97316", icon: "UtensilsCrossed" },
  { id: "di-cho", name: "Đi chợ", color: "#84cc16", icon: "ShoppingBasket" },
  { id: "di-chuyen", name: "Di chuyển/xăng", color: "#0ea5e9", icon: "Fuel" },
  { id: "nha-cua", name: "Nhà cửa", color: "#a16207", icon: "House" },
  { id: "hoa-don", name: "Hóa đơn (điện, nước, mạng)", color: "#eab308", icon: "Receipt" },
  { id: "mua-sam", name: "Mua sắm", color: "#ec4899", icon: "ShoppingBag" },
  { id: "giai-tri", name: "Giải trí", color: "#8b5cf6", icon: "Clapperboard" },
  { id: "suc-khoe", name: "Sức khỏe", color: "#ef4444", icon: "HeartPulse" },
  { id: "lam-dep", name: "Làm đẹp", color: "#f472b6", icon: "Sparkles" },
  { id: "qua-tang", name: "Quà tặng/hiếu hỷ", color: "#d946ef", icon: "Gift" },
  { id: "giao-duc", name: "Giáo dục", color: "#14b8a6", icon: "GraduationCap" },
  { id: FEE_CATEGORY_ID, name: "Phí ngân hàng", color: "#64748b", icon: "BadgePercent", system: true },
  { id: "chi-khac", name: "Khác", color: "#94a3b8", icon: "Ellipsis" },
];

const INCOME: CategorySeed[] = [
  { id: "luong", name: "Lương", color: "#22c55e", icon: "Banknote" },
  { id: "thuong", name: "Thưởng", color: "#10b981", icon: "Trophy" },
  { id: "kinh-doanh", name: "Kinh doanh/làm thêm", color: "#06b6d4", icon: "Briefcase" },
  { id: "duoc-tang", name: "Được tặng", color: "#a855f7", icon: "Gift" },
  { id: "lai", name: "Lãi", color: "#3b82f6", icon: "TrendingUp" },
  { id: "thu-khac", name: "Khác", color: "#94a3b8", icon: "Ellipsis" },
];

const toCategory = (kind: Category["kind"]) => (c: CategorySeed, order: number): Category => ({
  ...c,
  kind,
  order,
  hidden: false,
  system: c.system ?? false,
});

export const DEFAULT_CATEGORIES: Category[] = [
  ...EXPENSE.map(toCategory("expense")),
  ...INCOME.map(toCategory("income")),
];

export const DEFAULT_MEMBER_COLORS = ["#ec4899", "#3b82f6"];
