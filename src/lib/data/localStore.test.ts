import { describe, expect, it } from "vitest";
import { applyLocalWrites, deserialize, runQuery, serialize, type DbState } from "./localStore";

const at = new Date("2026-12-01T03:00:00Z");

describe("applyLocalWrites", () => {
  it("set ghi đè, merge trộn sâu, increment tạo nhánh, delete xóa", () => {
    let s: DbState = {};
    s = applyLocalWrites(s, [
      { kind: "set", path: "sources/tm", data: { name: "Tiền mặt", balance: 100, meta: { a: 1 } } },
      { kind: "merge", path: "sources/tm", data: { meta: { b: 2 }, archived: false } },
      { kind: "increment", path: "sources/tm", fields: { balance: -30 } },
      { kind: "increment", path: "stats/2026-12", fields: { expense: 30, "byDay.01.expense": 30 } },
      { kind: "set", path: "x/y", data: { z: 1 } },
      { kind: "delete", path: "x/y" },
    ]);
    expect(s).toEqual({
      sources: { tm: { name: "Tiền mặt", balance: 70, meta: { a: 1, b: 2 }, archived: false } },
      stats: { "2026-12": { expense: 30, byDay: { "01": { expense: 30 } } } },
      x: {},
    });
  });

  it("không sửa state cũ", () => {
    const s: DbState = { a: { b: { n: 1 } } };
    applyLocalWrites(s, [{ kind: "increment", path: "a/b", fields: { n: 1 } }]);
    expect(s.a.b.n).toBe(1);
  });

  it("merge giữ Date và gán null", () => {
    const s = applyLocalWrites({ t: { 1: { deletedAt: null } } }, [
      { kind: "merge", path: "t/1", data: { deletedAt: at, deletedBy: null } },
    ]);
    expect(s.t["1"]).toEqual({ deletedAt: at, deletedBy: null });
  });
});

describe("runQuery", () => {
  const state: DbState = {
    transactions: {
      a: { type: "expense", date: "2026-12-01", deletedAt: null, createdAt: new Date(1) },
      b: { type: "collect", date: "2026-12-05", deletedAt: at, createdAt: new Date(3) },
      c: { type: "repay", date: "2026-11-30", deletedAt: null, createdAt: new Date(2) },
      d: { type: "income", date: "2026-12-03", createdAt: new Date(4) },
    },
  };
  const ids = (r: { id: string }[]) => r.map((x) => x.id);

  it("lọc khoảng và sắp xếp", () => {
    expect(
      ids(runQuery(state, {
        collection: "transactions",
        where: [["date", ">=", "2026-12-01"], ["date", "<=", "2026-12-31"]],
        orderBy: [["date", "desc"]],
      })),
    ).toEqual(["b", "d", "a"]);
  });

  it("!= null bỏ cả doc thiếu field, in, ==", () => {
    expect(ids(runQuery(state, { collection: "transactions", where: [["deletedAt", "!=", null]] }))).toEqual(["b"]);
    expect(ids(runQuery(state, { collection: "transactions", where: [["type", "in", ["collect", "repay"]]] }))).toEqual(["b", "c"]);
    expect(ids(runQuery(state, { collection: "transactions", where: [["type", "==", "income"]] }))).toEqual(["d"]);
  });

  it("orderBy theo Date và limit", () => {
    expect(
      ids(runQuery(state, { collection: "transactions", orderBy: [["createdAt", "desc"]], limit: 2 })),
    ).toEqual(["d", "b"]);
  });

  it("collection chưa có thì rỗng", () => {
    expect(runQuery(state, { collection: "debts" })).toEqual([]);
  });
});

describe("serialize / deserialize", () => {
  it("giữ nguyên Date sau khi lưu và đọc lại", () => {
    const s: DbState = { t: { 1: { at, n: 2, nested: { when: at }, nothing: null } } };
    expect(deserialize(serialize(s))).toEqual(s);
  });
  it("chuỗi hỏng thì trả về state rỗng", () => {
    expect(deserialize("{oops")).toEqual({});
    expect(deserialize(null)).toEqual({});
  });
});
