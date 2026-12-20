import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import sharp from "sharp";
import { initials, Unauthorized } from "../src/domain/profile.ts";
import { facebook } from "../src/infrastructure/facebook.ts";
import { sqlite } from "../src/infrastructure/sqlite.ts";
import { profiles } from "../src/application/profiles.ts";
import { app } from "../src/http/app.ts";
const user = { id: "1", name: "Ana De Melo", email: "ana@example.com" };
test("initials handle whitespace, single names and missing names", () => {
  assert.deepEqual(["  Ana De  Melo ", "Elia", "J", " "].map(initials), [
    "AM",
    "EL",
    "J",
    null,
  ]);
});
test("provider checks the audience and account subject", async () => {
  const data = {
    type: "USER",
    user_id: "1",
    app_id: "other",
    is_valid: true,
    expires_at: Date.now(),
  };
  const verify = facebook("mine", "fixture", "v1.0", async (url) =>
    Response.json(String(url).includes("debug_token") ? { data } : user),
  );
  await assert.rejects(verify("example"), Unauthorized);
  data.app_id = "mine";
  assert.deepEqual(await verify("example"), user);
  data.user_id = "2";
  await assert.rejects(verify("example"), Unauthorized);
});
test("sessions expire and an unrelated subject cannot claim an email", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  let now = 0;
  const service = profiles(
    sqlite(db),
    async (id) => ({ ...user, id }),
    () => now,
  );
  const result = await service.login("one");
  await assert.rejects(service.login("two"), Unauthorized);
  assert.equal(service.owner(result.accessToken), "one");
  now = result.expiresAt;
  assert.throws(() => service.owner(result.accessToken), Unauthorized);
});
test("invalid uploads and failed writes preserve the previous photo", async (t) => {
  const db = new DatabaseSync(":memory:");
  const service = profiles(sqlite(db), async () => user);
  const server = app(service).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    db.close();
  });
  const url =
    "http://127.0.0.1:" +
    (server.address() as { port: number }).port +
    "/me/picture";
  const { accessToken } = await service.login("test");
  const send = (method: string, body?: Uint8Array<ArrayBuffer>) =>
    fetch(url, {
      method,
      headers: {
        authorization: "Bearer " + accessToken,
        "Content-Type": "image/png",
      },
      body,
    });
  assert.equal((await fetch(url)).status, 401);
  const bytes = new Uint8Array(
    await sharp({
      create: { width: 8, height: 8, channels: 3, background: "red" },
    })
      .png()
      .toBuffer(),
  );
  assert.equal((await (await send("PUT", bytes)).json()).initials, null);
  assert.equal((await send("PUT", new Uint8Array([1]))).status, 422);
  db.exec(
    "CREATE TRIGGER fail BEFORE UPDATE ON profiles BEGIN SELECT RAISE(ABORT,'failure'); END",
  );
  assert.equal((await send("DELETE")).status, 500);
  assert.equal((await send("GET")).headers.get("content-type"), "image/png");
  db.exec("DROP TRIGGER fail");
  assert.equal((await (await send("DELETE")).json()).initials, "AM");
  assert.equal((await send("GET")).status, 404);
});
