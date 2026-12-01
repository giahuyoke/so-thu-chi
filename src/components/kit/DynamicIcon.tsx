import { createElement } from "react";
import {
  ArrowLeftRight, BadgePercent, Banknote, Briefcase, CircleHelp, Clapperboard, Ellipsis, Fuel, Gift,
  GraduationCap, HandCoins, HeartPulse, House, Landmark, Receipt, Scale, ShoppingBag, ShoppingBasket,
  Sparkles, TrendingUp, Trophy, UtensilsCrossed, Wallet, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  ArrowLeftRight, BadgePercent, Banknote, Briefcase, CircleHelp, Clapperboard, Ellipsis, Fuel, Gift,
  GraduationCap, HandCoins, HeartPulse, House, Landmark, Receipt, Scale, ShoppingBag, ShoppingBasket,
  Sparkles, TrendingUp, Trophy, UtensilsCrossed, Wallet,
};

export function DynamicIcon({ name, className }: { name: string; className?: string }) {
  return createElement(ICONS[name] ?? CircleHelp, { className });
}
