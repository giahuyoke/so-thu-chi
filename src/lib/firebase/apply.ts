import { doc, increment, writeBatch, type Firestore } from "firebase/firestore";
import { nest } from "@/domain/paths";
import type { Write } from "@/domain/writes";

/** Ghi toàn bộ `writes` trong một batch nguyên khối. */
export function applyWrites(db: Firestore, writes: Write[]): Promise<void> {
  const batch = writeBatch(db);
  for (const w of writes) {
    const ref = doc(db, w.path);
    switch (w.kind) {
      case "set":
        batch.set(ref, w.data);
        break;
      case "merge":
        batch.set(ref, w.data, { merge: true });
        break;
      case "increment":
        batch.set(ref, nest(w.fields, (n) => increment(n)), { merge: true });
        break;
      case "delete":
        batch.delete(ref);
        break;
    }
  }
  return batch.commit();
}
