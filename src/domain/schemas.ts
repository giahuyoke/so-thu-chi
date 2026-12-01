import { z } from "zod";
import { addDays, todayVN } from "./dates";
import { formatVnd } from "./money";
import { debtRemaining, type Debt } from "./types";

const id = z.string().min(1, "Vui lòng chọn");
const positive = z.number().int("Số tiền phải là số nguyên").positive("Số tiền phải lớn hơn 0");
const fee = z.number().int("Phí phải là số nguyên").min(0, "Phí không được âm").default(0);
const noFee = z.literal(0).default(0);
const common = {
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ"),
  note: z.string().max(500, "Ghi chú tối đa 500 ký tự").default(""),
};

export const txDataSchema = z
  .discriminatedUnion("type", [
    z.object({ type: z.literal("expense"), amount: positive, fee: noFee, fromSourceId: id, categoryId: id, ...common }),
    z.object({ type: z.literal("income"), amount: positive, fee: noFee, toSourceId: id, categoryId: id, ...common }),
    z.object({ type: z.literal("transfer"), amount: positive, fee, fromSourceId: id, toSourceId: id, ...common }),
    z.object({ type: z.literal("lend"), amount: positive, fee: noFee, fromSourceId: id, ...common }),
    z.object({ type: z.literal("borrow"), amount: positive, fee: noFee, toSourceId: id, ...common }),
    z.object({ type: z.literal("collect"), amount: positive, fee, toSourceId: id, debtId: id, ...common }),
    z.object({ type: z.literal("repay"), amount: positive, fee, fromSourceId: id, debtId: id, ...common }),
    z.object({
      type: z.literal("adjust"),
      amount: z.number().int("Số tiền phải là số nguyên").refine((n) => n !== 0, "Chênh lệch phải khác 0"),
      fee: noFee,
      toSourceId: id,
      ...common,
    }),
  ])
  .superRefine((tx, ctx) => {
    if (tx.type === "transfer" && tx.fromSourceId === tx.toSourceId) {
      ctx.addIssue({ code: "custom", path: ["toSourceId"], message: "Nguồn nhận phải khác nguồn gửi" });
    }
    if (tx.date > addDays(todayVN(), 365)) {
      ctx.addIssue({ code: "custom", path: ["date"], message: "Ngày quá xa trong tương lai" });
    }
  });

export type ValidTxData = z.infer<typeof txDataSchema>;

/**
 * Kiểm tra số tiền trả nợ. `previousAmount` là số tiền cũ khi đang sửa chính lần trả này.
 * Trả về thông báo lỗi hoặc null.
 */
export function checkDebtPayment(
  amount: number,
  debt: Pick<Debt, "principal" | "paid">,
  previousAmount = 0,
): string | null {
  const remaining = debtRemaining(debt) + previousAmount;
  return amount > remaining ? `Số tiền vượt quá số còn nợ (${formatVnd(remaining)})` : null;
}
