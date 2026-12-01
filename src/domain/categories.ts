import type { Category } from "./types";
import type { Write } from "./writes";

export interface NewCategoryInput {
  name: string;
  kind: Category["kind"];
  color: string;
  icon: string;
}

export type CategoryPatch = Partial<Pick<Category, "name" | "color" | "icon" | "hidden">>;

export function planAddCategory(id: string, input: NewCategoryInput, order: number): Write[] {
  return [{ kind: "set", path: `categories/${id}`, data: { ...input, order, hidden: false, system: false } }];
}

export function planUpdateCategory(id: string, patch: CategoryPatch): Write[] {
  return [{ kind: "merge", path: `categories/${id}`, data: { ...patch } }];
}

/** Đổi chỗ với hạng mục liền kề cùng loại. `dir` = -1 (lên) hoặc 1 (xuống). */
export function planMoveCategory(list: Category[], id: string, dir: -1 | 1): Write[] {
  const me = list.find((c) => c.id === id);
  if (!me) return [];
  const same = list.filter((c) => c.kind === me.kind).sort((a, b) => a.order - b.order);
  const i = same.findIndex((c) => c.id === id);
  const other = same[i + dir];
  if (!other) return [];
  return [
    { kind: "merge", path: `categories/${me.id}`, data: { order: other.order } },
    { kind: "merge", path: `categories/${other.id}`, data: { order: me.order } },
  ];
}
