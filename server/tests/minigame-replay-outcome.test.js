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

// A second /story/level-end for an already-completed minigame session must
// branch on the result recorded the first time, not on whatever this later
// request claims — otherwise a lost/skipped session can be replayed with
// success:true onto the win branch (e.g. a race with /minigames/skip or
// /minigames/complete, or a direct API call after the client's own timeout
// report already lost the game).
test("a second level-end call cannot overturn an already-recorded minigame result", { timeout: 60000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const password = crypto.randomBytes(16).toString("hex");
  const hashed = await hashPassword(password);
  const member = (id) => ({ name: id, delegateId: `D-${id}`, email: `${id}@example.test`, phone: "9999999999", registrationNumber: id, institute: "Test Institute" });
  await Control.create({ _id: "global" });

  async function request(path, { token, method = "GET", body } = {}) {
    const r = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, data: await r.json() };
  }
  const login = async (email) => (await request("/users/login", { method: "POST", body: { email, password } })).data.accessToken;

  await t.test("lose, then win: stays on the lose branch and is not re-scored", async () => {
    const team = await User.create({ teamId: "REPLAY-LOSE", password: hashed, teamLeader: member("lose-leader"), currentStoryId: "MG1A" });
    const token = await login(team.teamLeader.email);
    const lose = await request("/story/level-end", { token, method: "POST", body: { storyId: "MG1A", success: false } });
    assert.equal(lose.status, 200);
    assert.equal(lose.data.nextStory.storyID, "1101b"); // MG1A's lose branch
    assert.equal(lose.data.score, 0);

    const replay = await request("/story/level-end", { token, method: "POST", body: { storyId: "MG1A", success: true } });
    // The session already moved on, so this is a stale-checkpoint conflict —
    // but even if it weren't, the branch must still honor the loss.
    assert.equal(replay.status, 409);

    const saved = await User.findById(team._id).lean();
    assert.equal(saved.currentStoryId, "1101b");
    assert.equal(saved.points, 0);
    assert.equal(saved.minigames[0].won, false);
  });

  await t.test("skip, then win on the same (stale) checkpoint: branch still honors the skip", async () => {
    const team = await User.create({ teamId: "REPLAY-SKIP", password: hashed, teamLeader: member("skip-leader"), currentStoryId: "MG2" });
    const token = await login(team.teamLeader.email);
    await request("/minigames/start", { token, method: "POST", body: { minigameId: "MG2" } });
    const skip = await request("/minigames/skip", { token, method: "POST", body: { minigameId: "MG2" } });
    assert.equal(skip.status, 200);
    assert.equal(skip.data.score, -5);

    // The story checkpoint hasn't moved yet (only the minigame session was
    // marked completed by /skip), so this level-end is NOT a stale-checkpoint
    // conflict — it's exactly the replay scenario the fix targets.
    const le = await request("/story/level-end", { token, method: "POST", body: { storyId: "MG2", success: true } });
    assert.equal(le.status, 200);
    assert.equal(le.data.nextStory.storyID, "2401b"); // MG2's lose/skip branch, not 2401a (win)
    assert.equal(le.data.score, -5); // the already-recorded skip score, not re-scored as a win

    const saved = await User.findById(team._id).lean();
    assert.equal(saved.currentStoryId, "2401b");
    assert.equal(saved.minigames[0].won, false);
    assert.equal(saved.minigames[0].skipped, true);
  });

  // The very first /story/level-end call for a minigame — not a replay — must
  // also branch on what scoreMinigameCompletion actually recorded, not on the
  // client's raw success flag: a win claimed after the session's own timer
  // expired is scored as a loss (see minigameScoring.js's timedOut check), and
  // the story branch has to agree with that, not take the client's word for it.
  await t.test("a timed-out win claim on the first level-end call still routes to the loss branch", async () => {
    const team = await User.create({ teamId: "REPLAY-TIMEOUT", password: hashed, teamLeader: member("timeout-leader"), currentStoryId: "MG1A" });
    const token = await login(team.teamLeader.email);
    const start = await request("/minigames/start", { token, method: "POST", body: { minigameId: "MG1A" } });
    assert.equal(start.status, 200);

    // Back-date the session's startedAt past MG1A's timerSeconds (600s) so the
    // server's own clock shows it timed out, without touching anything else.
    await User.updateOne({ _id: team._id, "minigames.minigameId": "MG1A" }, { $set: { "minigames.$.startedAt": new Date(Date.now() - 700 * 1000) } });

    const le = await request("/story/level-end", { token, method: "POST", body: { storyId: "MG1A", success: true } });
    assert.equal(le.status, 200);
    assert.equal(le.data.nextStory.storyID, "1101b"); // MG1A's lose branch, not 1101a (win)
    assert.equal(le.data.score, 0);

    const saved = await User.findById(team._id).lean();
    assert.equal(saved.currentStoryId, "1101b");
    assert.equal(saved.minigames[0].won, false);
  });
});
