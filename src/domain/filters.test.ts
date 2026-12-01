import { describe, expect, it } from "vitest";
import { filterTxs, groupByDate } from "./filters";
import type { Transaction, TxData } from "./types";

let n = 0;
const tx = (p: Partial<TxData> & Pick<TxData, "type">, by = "linh@x.com"): Transaction => ({
  amount: 1000, fee: 0, date: "2026-12-01", note: "", ...p,
  id: `t${++n}`, createdBy: by, createdAt: new Date(0), updatedBy: by, updatedAt: new Date(0),
  deletedAt: null, deletedBy: null,
});

const list = [
  tx({ type: "expense", amount: 60000, fromSourceId: "tm", categoryId: "an-uong", note: "Phở bò" }),
  tx({ type: "income", amount: 15000000, toSourceId: "vtb", categoryId: "luong" }, "huy@x.com"),
  tx({ type: "transfer", amount: 2000000, fee: 1100, fromSourceId: "vtb", toSourceId: "tm", date: "2026-12-02" }),
  tx({ type: "lend", amount: 500000, fromSourceId: "vtb", debtId: "d1", date: "2026-12-02" }),
];

describe("filterTxs", () => {
  it("không lọc gì thì giữ nguyên", () => {
    expect(filterTxs(list, {})).toHaveLength(4);
  });
  it("lọc theo nhóm loại", () => {
    expect(filterTxs(list, { types: ["lend", "borrow", "collect", "repay"] }).map((t) => t.type)).toEqual(["lend"]);
  });
  it("lọc theo nguồn: khớp cả nguồn gửi và nguồn nhận", () => {
    expect(filterTxs(list, { sourceId: "tm" }).map((t) => t.type)).toEqual(["expense", "transfer"]);
  });
  it("lọc theo hạng mục, người nhập, ghi chú (không phân biệt hoa thường)", () => {
    expect(filterTxs(list, { categoryId: "luong" })).toHaveLength(1);
    expect(filterTxs(list, { member: "huy@x.com" }).map((t) => t.type)).toEqual(["income"]);
    expect(filterTxs(list, { q: "phở" })).toHaveLength(1);
  });
});

describe("groupByDate", () => {
  it("nhóm theo ngày giảm dần, tính tổng thu và chi (gồm phí) mỗi ngày", () => {
    const groups = groupByDate(list);
    expect(groups.map((g) => g.date)).toEqual(["2026-12-02", "2026-12-01"]);
    expect(groups[0]).toMatchObject({ income: 0, expense: 1100 });
    expect(groups[1]).toMatchObject({ income: 15000000, expense: 60000 });
    expect(groups[1].items).toHaveLength(2);
  });
});
