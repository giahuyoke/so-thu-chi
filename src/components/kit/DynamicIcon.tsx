import { createElement } from "react";
import {
  ArrowLeftRight, Baby, BadgePercent, Banknote, BookOpen, Briefcase, Bus, Cake, Car, CircleHelp, Clapperboard,
  Coffee, Coins, Droplets, Dumbbell, Ellipsis, Fuel, Gamepad2, Gift, GraduationCap, HandCoins, HeartPulse, House,
  Landmark, Music, PawPrint, PiggyBank, Pill, Plane, Receipt, Scale, Shirt, ShoppingBag, ShoppingBasket,
  Smartphone, Sparkles, Store, TrendingUp, Trophy, UtensilsCrossed, Wallet, Wifi, Zap, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  ArrowLeftRight, Baby, BadgePercent, Banknote, BookOpen, Briefcase, Bus, Cake, Car, CircleHelp, Clapperboard,
  Coffee, Coins, Droplets, Dumbbell, Ellipsis, Fuel, Gamepad2, Gift, GraduationCap, HandCoins, HeartPulse, House,
  Landmark, Music, PawPrint, PiggyBank, Pill, Plane, Receipt, Scale, Shirt, ShoppingBag, ShoppingBasket,
  Smartphone, Sparkles, Store, TrendingUp, Trophy, UtensilsCrossed, Wallet, Wifi, Zap,
};

/** Icon cho người dùng chọn khi tạo/sửa hạng mục (bỏ các icon dành riêng cho loại giao dịch). */
export const CATEGORY_ICONS = Object.keys(ICONS).filter(
  (n) => !["ArrowLeftRight", "HandCoins", "Scale", "CircleHelp", "Landmark", "Wallet"].includes(n),
);

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  return createElement(ICONS[name] ?? CircleHelp, { className });
}
