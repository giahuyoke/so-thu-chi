type Tree = Record<string, unknown>;

function descend(obj: Tree, parts: string[]): Tree {
  let cur = obj;
  for (const p of parts) {
    if (typeof cur[p] !== "object" || cur[p] === null) cur[p] = {};
    cur = cur[p] as Tree;
  }
  return cur;
}

export function nest(fields: Record<string, number>, leaf: (n: number) => unknown): Tree {
  const out: Tree = {};
  for (const [path, n] of Object.entries(fields)) {
    const parts = path.split(".");
    const last = parts.pop()!;
    descend(out, parts)[last] = leaf(n);
  }
  return out;
}

export function addAtPath(obj: Tree, path: string, n: number): void {
  const parts = path.split(".");
  const last = parts.pop()!;
  const parent = descend(obj, parts);
  parent[last] = ((parent[last] as number | undefined) ?? 0) + n;
}
