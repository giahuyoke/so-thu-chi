import { describe, expect, it } from "vitest";
import { planCreate, planDelete, planPurge, planRestore, planUpdate, type Meta, type Write } from "./writes";
import type { Transaction, TxData } from "./types";

const meta: Meta = { email: "linh@example.com", now: new Date("2026-12-01T03:00:00Z") };
const later: Meta = { email: "huy@example.com", now: new Date("2026-12-02T03:00:00Z") };

const expense: TxData = {
  type: "expense", amount: 60000, fee: 0, fromSourceId: "tien-mat", categoryId: "an-uong", date: "2026-12-01", note: "Phở",
};

function stored(data: TxData, id = "t1"): Transaction {
  return {
    ...data, id,
    createdBy: meta.email, createdAt: meta.now, updatedBy: meta.email, updatedAt: meta.now,
    deletedAt: null, deletedBy: null,
  };
}

const incs = (ws: Write[]) =>
  Object.fromEntries(ws.filter((w) => w.kind === "increment").map((w) => [w.path, (w as { fields: object }).fields]));

describe("planCreate", () => {
  it("ghi giao dịch kèm người tạo và các increment", () => {
    const ws = planCreate("t1", expense, meta);
    expect(ws[0]).toEqual({
      kind: "set",
      path: "transactions/t1",
      data: {
        ...expense,
        createdBy: meta.email, createdAt: meta.now, updatedBy: meta.email, updatedAt: meta.now,
        deletedAt: null, deletedBy: null,
      },
    });
    expect(incs(ws)).toEqual({
      "sources/tien-mat": { balance: -60000 },
      "stats/2026-12": { expense: 60000, "byCategory.an-uong": 60000, "byDay.01.expense": 60000 },
    });
  });

  it("bỏ các field undefined", () => {
    const ws = planCreate("t1", { ...expense, toSourceId: undefined }, meta);
    expect(Object.keys((ws[0] as { data: object }).data)).not.toContain("toSourceId");
  });

  it("lend tạo luôn khoản nợ và gán debtId", () => {
    const lend: TxData = { type: "lend", amount: 1000000, fee: 0, fromSourceId: "vietinbank", date: "2026-12-01", note: "" };
    const ws = planCreate("t2", lend, meta, { id: "d1", person: "Bạn A", dueDate: null });
    expect(ws).toContainEqual({
      kind: "set",
      path: "debts/d1",
      data: {
        direction: "lend", person: "Bạn A", principal: 1000000, paid: 0, date: "2026-12-01",
        dueDate: null, note: "", deleted: false, createdBy: meta.email, createdAt: meta.now,
      },
    });
    const txWrite = ws.find((w) => w.path === "transactions/t2") as unknown as { data: TxData };
    expect(txWrite.data.debtId).toBe("d1");
  });

  it("lend thiếu thông tin nợ thì ném lỗi", () => {
    const lend: TxData = { type: "lend", amount: 1, fee: 0, fromSourceId: "v", date: "2026-12-01", note: "" };
    expect(() => planCreate("t2", lend, meta)).toThrow();
  });
});

describe("planUpdate", () => {
  it("hoàn tác cũ, áp mới, chỉ ghi phần chênh lệch", () => {
    const old = stored(expense);
    const next: TxData = { ...expense, amount: 80000, fromSourceId: "vietinbank" };
    const ws = planUpdate(old, next, later);
    expect(ws[0]).toEqual({
      kind: "merge",
      path: "transactions/t1",
      data: { ...next, updatedBy: later.email, updatedAt: later.now },
    });
    expect(incs(ws)).toEqual({
      "sources/tien-mat": { balance: 60000 },
      "sources/vietinbank": { balance: -80000 },
      "stats/2026-12": { expense: 20000, "byCategory.an-uong": 20000, "byDay.01.expense": 20000 },
    });
  });

  it("đổi ngày sang tháng khác thì chuyển stats giữa hai tháng", () => {
    const old = stored(expense);
    const ws = planUpdate(old, { ...expense, date: "2026-11-30" }, later);
    expect(incs(ws)).toEqual({
      "stats/2026-12": { expense: -60000, "byCategory.an-uong": -60000, "byDay.01.expense": -60000 },
      "stats/2026-11": { expense: 60000, "byCategory.an-uong": 60000, "byDay.30.expense": 60000 },
    });
  });

  it("sửa lend cập nhật luôn số tiền gốc của khoản nợ", () => {
    const old = stored({ type: "lend", amount: 1000000, fee: 0, fromSourceId: "v", debtId: "d1", date: "2026-12-01", note: "" });
    const ws = planUpdate(old, { type: "lend", amount: 1200000, fee: 0, fromSourceId: "v", date: "2026-12-01", note: "x" }, later);
    expect(ws).toContainEqual({ kind: "merge", path: "debts/d1", data: { principal: 1200000, date: "2026-12-01", note: "x" } });
    const txWrite = ws.find((w) => w.path === "transactions/t1") as unknown as { data: TxData };
    expect(txWrite.data.debtId).toBe("d1");
  });

  it("không cho đổi loại giao dịch", () => {
    expect(() => planUpdate(stored(expense), { ...expense, type: "income", toSourceId: "v" }, later)).toThrow();
  });

  it("không cho sửa giao dịch trong thùng rác", () => {
    expect(() => planUpdate({ ...stored(expense), deletedAt: meta.now }, expense, later)).toThrow();
  });
});

describe("planDelete / planRestore / planPurge", () => {
  it("xóa mềm: đánh dấu và hoàn tác ảnh hưởng", () => {
    const ws = planDelete(stored(expense), later);
    expect(ws[0]).toEqual({
      kind: "merge",
      path: "transactions/t1",
      data: { deletedAt: later.now, deletedBy: later.email, updatedBy: later.email, updatedAt: later.now },
    });
    expect(incs(ws)).toEqual({
      "sources/tien-mat": { balance: 60000 },
      "stats/2026-12": { expense: -60000, "byCategory.an-uong": -60000, "byDay.01.expense": -60000 },
    });
  });

  it("xóa lend thì ẩn khoản nợ", () => {
    const old = stored({ type: "lend", amount: 1, fee: 0, fromSourceId: "v", debtId: "d1", date: "2026-12-01", note: "" });
    expect(planDelete(old, later)).toContainEqual({ kind: "merge", path: "debts/d1", data: { deleted: true } });
  });

  it("khôi phục: bỏ đánh dấu và áp lại ảnh hưởng", () => {
    const deleted = { ...stored(expense), deletedAt: later.now, deletedBy: later.email };
    const ws = planRestore(deleted, meta);
    expect(ws[0]).toEqual({
      kind: "merge", path: "transactions/t1",
      data: { deletedAt: null, deletedBy: null, updatedBy: meta.email, updatedAt: meta.now },
    });
    expect(incs(ws)["sources/tien-mat"]).toEqual({ balance: -60000 });
  });

  it("xóa vĩnh viễn chỉ áp dụng cho giao dịch trong thùng rác", () => {
    expect(() => planPurge(stored(expense))).toThrow();
    const deleted = { ...stored({ type: "borrow", amount: 1, fee: 0, toSourceId: "v", debtId: "d2", date: "2026-12-01", note: "" }), deletedAt: later.now };
    expect(planPurge(deleted)).toEqual([
      { kind: "delete", path: "transactions/t1" },
      { kind: "delete", path: "debts/d2" },
    ]);
  });
});
