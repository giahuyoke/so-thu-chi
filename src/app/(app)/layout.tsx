import { AppGate } from "@/components/AppGate";

// Toàn bộ khu vực (app) chỉ render phía client sau khi đăng nhập,
// nên không có phần nào để Next kiểm tra instant navigation.
export const instant = false;

export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppGate>{children}</AppGate>;
}
