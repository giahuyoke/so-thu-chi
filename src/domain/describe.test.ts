import { describe, expect, it } from "vitest";
import { describeTx, TX_LABEL, type Lookups } from "./describe";

const lookups: Lookups = {
  sources: { vtb: { name: "VietinBank" }, tm: { name: "Tiền mặt" } },
  categories: { "an-uong": { name: "Ăn uống", icon: "UtensilsCrossed", color: "#f97316" } },
  debts: { d1: { person: "Bạn A" } },
};
const base = { fee: 0, date: "2026-12-01", note: "" };

describe("describeTx", () => {
  it("chi tiêu: tên hạng mục, nguồn, chiều ra, số âm", () => {
    expect(describeTx({ ...base, type: "expense", amount: 60000, fromSourceId: "tm", categoryId: "an-uong" }, lookups)).toEqual({
      title: "Ăn uống", subtitle: "Tiền mặt", icon: "UtensilsCrossed", color: "#f97316",
      direction: "out", signedAmount: -60000, fee: 0,
    });
  });

  it("chuyển tiền: hai nguồn, trung tính, giữ phí", () => {
    const v = describeTx({ ...base, type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vtb", toSourceId: "tm" }, lookups);
    expect(v).toMatchObject({
      title: "Chuyển tiền", subtitle: "VietinBank → Tiền mặt", icon: "ArrowLeftRight",
      direction: "neutral", signedAmount: 2000000, fee: 1100,
    });
  });

  it("nhận trả nợ: tên người và nguồn nhận", () => {
    const v = describeTx({ ...base, type: "collect", amount: 500000, toSourceId: "vtb", debtId: "d1" }, lookups);
    expect(v).toMatchObject({ title: "Bạn A trả nợ", subtitle: "Bạn A → VietinBank", icon: "HandCoins", signedAmount: 500000 });
  });

  it("cho mượn: số âm, hướng tới người mượn", () => {
    const v = describeTx({ ...base, type: "lend", amount: 1000000, fromSourceId: "vtb", debtId: "d1" }, lookups);
    expect(v).toMatchObject({ title: "Cho Bạn A mượn", subtitle: "VietinBank → Bạn A", signedAmount: -1000000 });
  });

  it("điều chỉnh số dư giữ dấu chênh lệch", () => {
    const v = describeTx({ ...base, type: "adjust", amount: -50000, toSourceId: "tm" }, lookups);
    expect(v).toMatchObject({ title: "Điều chỉnh số dư", subtitle: "Tiền mặt", icon: "Scale", signedAmount: -50000 });
  });

  it("tham chiếu không tồn tại hiện dấu ?", () => {
    const v = describeTx({ ...base, type: "expense", amount: 1, fromSourceId: "zz", categoryId: "zz" }, lookups);
    expect(v).toMatchObject({ title: "?", subtitle: "?", icon: "CircleHelp" });
  });

  it("có nhãn tiếng Việt cho mọi loại", () => {
    expect(Object.keys(TX_LABEL)).toHaveLength(8);
  });
});
