import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.NODE_ENV = "test";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Control } = await import("../models/gameControl.js");
const { hashPassword } = await import("../utils/password.js");

// Once a minigame's life budget is exhausted, /minigames/retry-reset must
// reject further retries even before /minigames/complete has landed — the
// window a player mashing the retry button, a client race, or a direct API
// call could otherwise exploit to rack up extra retries against a session
// that is already over.
test("retry-reset is rejected once livesLeft reaches 0", { timeout: 60000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const password = crypto.randomBytes(16).toString("hex");
  const hashed = await hashPassword(password);
  await Control.create({ _id: "global" });

  async function request(path, { token, method = "GET", body } = {}) {
    const r = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, data: await r.json() };
  }
  const login = async (email) => (await request("/users/login", { method: "POST", body: { email, password } })).data.accessToken;

  const team = await User.create({ teamId: "NO-RETRY", password: hashed, teamLeader: { name: "leader", delegateId: "D-1", email: "no-retry@example.test", phone: "9999999999", registrationNumber: "1", institute: "Test" }, currentStoryId: "MG1A" });
  const token = await login(team.teamLeader.email);
  await request("/minigames/start", { token, method: "POST", body: { minigameId: "MG1A" } });

  // MG1A starts with 3 lives; take all 3 away.
  const r1 = await request("/minigames/retry-reset", { token, method: "POST", body: { minigameId: "MG1A", deductLife: true } });
  assert.equal(r1.status, 200); assert.equal(r1.data.livesLeft, 2);
  const r2 = await request("/minigames/retry-reset", { token, method: "POST", body: { minigameId: "MG1A", deductLife: true } });
  assert.equal(r2.status, 200); assert.equal(r2.data.livesLeft, 1);
  const r3 = await request("/minigames/retry-reset", { token, method: "POST", body: { minigameId: "MG1A", deductLife: true } });
  assert.equal(r3.status, 200); assert.equal(r3.data.livesLeft, 0);

  // A further retry, arriving before /minigames/complete, must be rejected —
  // not silently accepted as a no-op 200.
  const r4 = await request("/minigames/retry-reset", { token, method: "POST", body: { minigameId: "MG1A", deductLife: true } });
  assert.equal(r4.status, 400);
  assert.match(r4.data.message, /no lives/i);

  const saved = await User.findOne({ teamId: "NO-RETRY" }).lean();
  assert.equal(saved.minigames[0].retries, 3); // not 4 — the rejected call recorded nothing
  assert.equal(saved.minigames[0].livesLeft, 0);
  assert.equal(saved.minigames[0].completed, false); // /complete was never called in this test

  // The loss can still be recorded normally after the lives ran out.
  const complete = await request("/story/level-end", { token, method: "POST", body: { storyId: "MG1A", success: false } });
  assert.equal(complete.status, 200);
  assert.equal(complete.data.nextStory.storyID, "1101b");
});
