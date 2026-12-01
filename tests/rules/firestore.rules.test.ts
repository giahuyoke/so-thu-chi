import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

let env: RulesTestEnvironment;
const LINH = "linh@example.com";
const STRANGER = "stranger@example.com";

const config = {
  allowedEmails: [LINH, "huy@example.com"],
  members: [
    { email: LINH, name: "Linh", color: "#ec4899" },
    { email: "huy@example.com", name: "Huy", color: "#3b82f6" },
  ],
};

const tx = (by: string) => ({
  type: "expense", amount: 60000, fee: 0, fromSourceId: "tien-mat", categoryId: "an-uong",
  date: "2026-12-01", note: "", createdBy: by, createdAt: new Date(), updatedBy: by, updatedAt: new Date(),
  deletedAt: null, deletedBy: null,
});

function db(email: string, verified = true) {
  return env.authenticatedContext(email, { email, email_verified: verified }).firestore();
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-so-thu-chi",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc("config/app").set(config);
    await ctx.firestore().doc("sources/tien-mat").set({ name: "Tiền mặt", balance: 0 });
  });
});

afterAll(async () => {
  await env.cleanup();
});

describe("quyền truy cập", () => {
  it("người chưa đăng nhập bị chặn", async () => {
    await assertFails(env.unauthenticatedContext().firestore().doc("sources/tien-mat").get());
  });

  it("email ngoài danh sách bị chặn", async () => {
    await assertFails(db(STRANGER).doc("sources/tien-mat").get());
    await assertFails(db(STRANGER).doc("config/app").get());
  });

  it("email chưa xác minh bị chặn", async () => {
    await assertFails(db(LINH, false).doc("sources/tien-mat").get());
  });

  it("email trong danh sách đọc/ghi được", async () => {
    await assertSucceeds(db(LINH).doc("sources/tien-mat").get());
    await assertSucceeds(db(LINH).doc("sources/tien-mat").set({ name: "Tiền mặt", balance: 5 }));
    await assertSucceeds(db(LINH).doc("stats/2026-12").set({ expense: 1 }, { merge: true }));
  });
});

describe("config/app", () => {
  it("không ai sửa được allowedEmails từ app", async () => {
    await assertFails(db(LINH).doc("config/app").update({ allowedEmails: [LINH, STRANGER] }));
  });

  it("được sửa members", async () => {
    await assertSucceeds(
      db(LINH).doc("config/app").update({ members: [{ email: LINH, name: "Linh", color: "#000000" }, config.members[1]] }),
    );
  });

  it("không tạo/xóa được config", async () => {
    await assertFails(db(LINH).doc("config/app").delete());
  });
});

describe("transactions", () => {
  it("tạo hợp lệ", async () => {
    await assertSucceeds(db(LINH).doc("transactions/t1").set(tx(LINH)));
  });

  it("createdBy phải là chính mình", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set(tx("huy@example.com")));
  });

  it("phí âm bị từ chối", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set({ ...tx(LINH), fee: -1 }));
  });

  it("số tiền không nguyên bị từ chối", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set({ ...tx(LINH), amount: 1.5 }));
  });

  it("loại không hợp lệ bị từ chối", async () => {
    await assertFails(db(LINH).doc("transactions/t1").set({ ...tx(LINH), type: "hack" }));
  });

  it("người kia sửa được nhưng updatedBy phải là chính họ, createdBy không đổi", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("transactions/t1").set(tx(LINH));
    });
    const huy = db("huy@example.com");
    await assertSucceeds(huy.doc("transactions/t1").set({ amount: 70000, updatedBy: "huy@example.com" }, { merge: true }));
    await assertFails(huy.doc("transactions/t1").set({ amount: 1, updatedBy: LINH }, { merge: true }));
    await assertFails(huy.doc("transactions/t1").set({ createdBy: "huy@example.com", updatedBy: "huy@example.com" }, { merge: true }));
  });

  it("xóa vĩnh viễn được", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await ctx.firestore().doc("transactions/t1").set(tx(LINH));
    });
    await assertSucceeds(db(LINH).doc("transactions/t1").delete());
  });
});

describe("collection lạ", () => {
  it("bị chặn hoàn toàn", async () => {
    await assertFails(db(LINH).doc("secrets/x").set({ a: 1 }));
  });
});
