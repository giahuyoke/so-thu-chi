import { addAtPath } from "@/domain/paths";
import type { Write } from "@/domain/writes";

/** Dữ liệu một document. */
export type Doc = Record<string, unknown>;
/** collection → id → document */
export type DbState = Record<string, Record<string, Doc>>;

export type WhereOp = "==" | "!=" | ">=" | "<=" | "in";
export type Where = [field: string, op: WhereOp, value: unknown];

export interface QuerySpec {
  collection: string;
  where?: Where[];
  orderBy?: [field: string, dir: "asc" | "desc"][];
  limit?: number;
}

export interface DocResult {
  id: string;
  data: Doc;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  Object.prototype.toString.call(v) === "[object Object]";

function clone<T>(v: T): T {
  if (v instanceof Date) return new Date(v.getTime()) as T;
  if (Array.isArray(v)) return v.map(clone) as T;
  if (isPlainObject(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)])) as T;
  return v;
}

/** Trộn sâu như `set(..., { merge: true })` của Firestore: map trộn đệ quy, giá trị khác ghi đè. */
function deepMerge(target: Doc, patch: Doc): Doc {
  for (const [k, v] of Object.entries(patch)) {
    if (isPlainObject(v) && isPlainObject(target[k])) deepMerge(target[k] as Doc, v);
    else target[k] = clone(v);
  }
  return target;
}

function split(path: string): [string, string] {
  const i = path.indexOf("/");
  return [path.slice(0, i), path.slice(i + 1)];
}

/** Áp danh sách Write lên state, trả về state mới (không sửa state cũ). */
export function applyLocalWrites(state: DbState, writes: Write[]): DbState {
  const next = clone(state);
  for (const w of writes) {
    const [col, id] = split(w.path);
    const docs = (next[col] ??= {});
    switch (w.kind) {
      case "set":
        docs[id] = clone(w.data);
        break;
      case "merge":
        docs[id] = deepMerge(docs[id] ?? {}, w.data);
        break;
      case "increment": {
        const d = (docs[id] ??= {});
        for (const [path, n] of Object.entries(w.fields)) addAtPath(d, path, n);
        break;
      }
      case "delete":
        delete docs[id];
        break;
    }
  }
  return next;
}

function comparable(v: unknown): number | string | null {
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number" || typeof v === "string") return v;
  return null;
}

function compare(a: unknown, b: unknown): number {
  const x = comparable(a);
  const y = comparable(b);
  if (x === null || y === null) return 0;
  return x < y ? -1 : x > y ? 1 : 0;
}

function matches(doc: Doc, [field, op, value]: Where): boolean {
  const v = doc[field];
  switch (op) {
    case "==":
      return v === value;
    case "!=":
      return v !== undefined && v !== null && v !== value;
    case ">=":
      return v !== undefined && v !== null && compare(v, value) >= 0;
    case "<=":
      return v !== undefined && v !== null && compare(v, value) <= 0;
    case "in":
      return Array.isArray(value) && value.includes(v);
  }
}

/** Chạy truy vấn giống Firestore trên state trong bộ nhớ. */
export function runQuery(state: DbState, spec: QuerySpec): DocResult[] {
  let list = Object.entries(state[spec.collection] ?? {})
    .filter(([, d]) => (spec.where ?? []).every((w) => matches(d, w)))
    .map(([id, data]) => ({ id, data: clone(data) }));
  if (spec.orderBy?.length) {
    // Firestore bỏ qua document thiếu field dùng để sắp xếp.
    list = list.filter((r) => spec.orderBy!.every(([f]) => r.data[f] !== undefined && r.data[f] !== null));
    list.sort((a, b) => {
      for (const [f, dir] of spec.orderBy!) {
        const c = compare(a.data[f], b.data[f]);
        if (c) return dir === "desc" ? -c : c;
      }
      return 0;
    });
  }
  return spec.limit ? list.slice(0, spec.limit) : list;
}

export function serialize(state: DbState): string {
  return JSON.stringify(state, function (key, value) {
    const raw = (this as Record<string, unknown>)[key];
    return raw instanceof Date ? { __date: raw.toISOString() } : value;
  });
}

export function deserialize(text: string | null): DbState {
  if (!text) return {};
  try {
    return JSON.parse(text, (_k, v) => (isPlainObject(v) && typeof v.__date === "string" ? new Date(v.__date) : v));
  } catch {
    return {};
  }
}
