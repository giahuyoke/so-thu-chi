"use client";

import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from "firebase/firestore";
import { toast } from "sonner";
import type { Write } from "@/domain/writes";
import { applyWrites } from "@/lib/firebase/apply";
import { firebaseAuth, firestore } from "@/lib/firebase/client";
import {
  applyLocalWrites,
  deserialize,
  runQuery,
  serialize,
  type DbState,
  type Doc,
  type DocResult,
  type QuerySpec,
} from "./localStore";

export type CommitStatus = "synced" | "queued";
export type Unsubscribe = () => void;

/** Nơi lưu dữ liệu: Firestore (sổ thật) hoặc localStorage (bản dùng thử). */
export interface Backend {
  mode: "cloud" | "demo";
  listenQuery(spec: QuerySpec, next: (docs: DocResult[]) => void, fail: (e: Error) => void): Unsubscribe;
  listenDoc(path: string, next: (data: Doc | null) => void, fail: (e: Error) => void): Unsubscribe;
  getQuery(spec: QuerySpec): Promise<DocResult[]>;
  commit(writes: Write[]): Promise<CommitStatus>;
  newId(collectionName: string): string;
  email(): string;
}

function toFirestoreQuery(spec: QuerySpec) {
  const constraints: QueryConstraint[] = [
    ...(spec.where ?? []).map(([f, op, v]) => where(f, op, v)),
    ...(spec.orderBy ?? []).map(([f, dir]) => orderBy(f, dir)),
    ...(spec.limit ? [limit(spec.limit)] : []),
  ];
  return query(collection(firestore(), spec.collection), ...constraints);
}

export const cloudBackend: Backend = {
  mode: "cloud",
  listenQuery: (spec, next, fail) =>
    onSnapshot(toFirestoreQuery(spec), (s) => next(s.docs.map((d) => ({ id: d.id, data: d.data() }))), fail),
  listenDoc: (path, next, fail) => onSnapshot(doc(firestore(), path), (s) => next(s.data() ?? null), fail),
  getQuery: async (spec) => (await getDocs(toFirestoreQuery(spec))).docs.map((d) => ({ id: d.id, data: d.data() })),
  async commit(writes) {
    const pending = applyWrites(firestore(), writes);
    // Offline: batch chỉ xong khi server xác nhận; không chờ để người dùng nhập tiếp được.
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      pending.catch((e: Error) => toast.error(`Đồng bộ thất bại: ${e.message}`));
      return "queued";
    }
    await pending;
    return "synced";
  },
  newId: (col) => doc(collection(firestore(), col)).id,
  email() {
    const email = firebaseAuth().currentUser?.email;
    if (!email) throw new Error("Chưa đăng nhập");
    return email;
  },
};

export const DEMO_EMAIL = "demo@so-thu-chi.local";
const DEMO_DB_KEY = "so-thu-chi:demo-db";

const DEMO_CONFIG: Write = {
  kind: "set",
  path: "config/app",
  data: { allowedEmails: [DEMO_EMAIL], members: [{ email: DEMO_EMAIL, name: "Bạn", color: "#3b82f6" }] },
};

export function createDemoBackend(): Backend {
  let state: DbState = {};
  try {
    state = deserialize(localStorage.getItem(DEMO_DB_KEY));
  } catch {}
  if (!state.config?.app) state = applyLocalWrites(state, [DEMO_CONFIG]);

  const listeners = new Set<() => void>();
  const persist = () => {
    try {
      localStorage.setItem(DEMO_DB_KEY, serialize(state));
    } catch {}
  };
  const watch = (run: () => void): Unsubscribe => {
    listeners.add(run);
    queueMicrotask(run);
    return () => {
      listeners.delete(run);
    };
  };
  persist();

  return {
    mode: "demo",
    listenQuery: (spec, next) => watch(() => next(runQuery(state, spec))),
    listenDoc(path, next) {
      const [col, id] = path.split("/");
      return watch(() => {
        const d = state[col]?.[id];
        next(d ? structuredClone(d) : null);
      });
    },
    getQuery: async (spec) => runQuery(state, spec),
    async commit(writes) {
      state = applyLocalWrites(state, writes);
      persist();
      listeners.forEach((l) => l());
      return "synced";
    },
    newId: () => crypto.randomUUID().replaceAll("-", "").slice(0, 20),
    email: () => DEMO_EMAIL,
  };
}

export function clearDemoData() {
  try {
    localStorage.removeItem(DEMO_DB_KEY);
  } catch {}
}

let current: Backend | null = null;

export function setBackend(b: Backend) {
  current = b;
}

export function getBackend(): Backend {
  return current ?? cloudBackend;
}
