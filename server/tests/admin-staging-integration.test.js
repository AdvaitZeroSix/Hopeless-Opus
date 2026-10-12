import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.NODE_ENV = "test";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: GameControl } = await import("../models/gameControl.js");
const { hashPassword } = await import("../utils/password.js");
const { STORY, isMinigame, phaseEndingIds } = await import("../services/storyContent.js");

test("staging scoring routes and story content coexist with admin gates", { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "admin_staging_integration_test" });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const password = crypto.randomBytes(16).toString("hex");
  const team = await User.create({
    teamId: "SCORING-INTEGRATION", password: await hashPassword(password), currentStoryId: "MG2", points: 10,
    teamLeader: { name: "Scoring player", delegateId: "D-SCORING", email: "scoring@example.test", phone: "9999999999", registrationNumber: "R-SCORING", institute: "Test Institute" },
  });
  await User.init();
  async function request(path, { method = "GET", token, body } = {}) {
    const response = await fetch(base + path, {
      method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, data: await response.json() };
  }
  const login = await request("/users/login", { method: "POST", body: { email: team.teamLeader.email, password } });
  assert.equal(login.status, 200);
  const token = login.data.accessToken;
  const post = (path, body) => request(path, { method: "POST", token, body });

  await t.test("Phase 3 graph and minigame handoffs survive with gated release", async () => {
    const phase3Game = STORY.find((node) => node.storyID.startsWith("3_MG"));
    assert.ok(phase3Game);
    assert.equal(isMinigame(phase3Game.storyID), true);
    assert.equal((await request(`/story/node/${phase3Game.storyID}`)).status, 200);
    assert.deepEqual(phaseEndingIds(2).sort(), ["2_519a", "2_520c", "2_520d", "2_521b"].sort());
    assert.equal((await request("/minigames/start", { method: "POST", body: { minigameId: "MG2" } })).status, 401);
  });

  await t.test("mounted scoring routes persist hints, retries and one completion award", async () => {
    assert.equal((await post("/minigames/start", { minigameId: "MG2" })).status, 200);
    assert.equal((await post("/minigames/hint", { minigameId: "MG2" })).data.hintsUsed, 1);
    assert.equal((await post("/minigames/retry-reset", { minigameId: "MG2", deductLife: false })).data.retries, 1);
    const completed = await post("/minigames/complete", { minigameId: "MG2", won: true });
    assert.equal(completed.status, 200);
    assert.equal(completed.data.score, 50);
    assert.equal(completed.data.totalPoints, 60);
    const repeated = await post("/minigames/complete", { minigameId: "MG2", won: true });
    assert.equal(repeated.data.totalPoints, 60);
    const advanced = await post("/story/level-end", { storyId: "MG2", success: true });
    assert.equal(advanced.status, 200);
    assert.equal(advanced.data.userState.points, 60);
    assert.equal((await User.findById(team._id)).minigames[0].hintsUsed, 1);
  });

  await t.test("closed, paused and revoked phases also block scoring mutations", async () => {
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: "2_MG8", "phaseAccess.2": true } });
    assert.equal((await post("/minigames/start", { minigameId: "2_MG8" })).data.code, "PHASE_LOCKED");
    await GameControl.create({ _id: "global", phases: { 1: { open: true }, 2: { open: true }, 3: { open: false } } });
    assert.equal((await post("/minigames/start", { minigameId: "2_MG8" })).status, 200);
    await GameControl.updateOne({ _id: "global" }, { $set: { paused: true } });
    for (const path of ["hint", "retry-reset", "skip", "complete"]) {
      assert.equal((await post(`/minigames/${path}`, { minigameId: "2_MG8", won: true })).data.code, "EVENT_PAUSED");
    }
    let saved = await User.findById(team._id);
    const game = saved.minigames.find((entry) => entry.minigameId === "MG8");
    assert.equal(game.completed, false);
    assert.equal(game.hintsUsed, 0);
    assert.equal(game.retries, 0);
    assert.equal(saved.points, 60);
    await GameControl.updateOne({ _id: "global" }, { $set: { paused: false } });
    await User.updateOne({ _id: team._id }, { $set: { "phaseAccess.2": false } });
    assert.equal((await post("/minigames/complete", { minigameId: "2_MG8", won: true })).data.code, "PHASE_LOCKED");
    await User.updateOne({ _id: team._id }, { $set: { "phaseAccess.2": true, "blacklist.team.active": true } });
    assert.equal((await post("/minigames/complete", { minigameId: "2_MG8", won: true })).data.code, "ACCOUNT_BLACKLISTED");
    saved = await User.findById(team._id);
    assert.equal(saved.points, 60);
  });

  await t.test("Phase 3 scoring obeys the phase gate and works when selected and opened", async () => {
    const node = STORY.find((entry) => entry.storyID.startsWith("3_MG"));
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: node.storyID, "blacklist.team.active": false, "phaseAccess.3": true } });
    await GameControl.updateOne({ _id: "global" }, { $set: { "phases.3.open": false } });
    assert.equal((await request("/story/current/me", { token })).data.code, "PHASE_LOCKED");
    assert.equal((await post("/minigames/start", { minigameId: node.storyID })).data.code, "PHASE_LOCKED");
    assert.equal((await User.findById(team._id)).minigames.length, 2);
    await GameControl.updateOne({ _id: "global" }, { $set: { "phases.3.open": true } });
    assert.equal((await request("/story/current/me", { token })).status, 200);
  });
  await t.test("missing checkpoints recover through authenticated access without clearing scoring", async () => {
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: "retired-node" } });
    await GameControl.updateOne({ _id: "global" }, { $set: { "phases.1.open": false } });
    assert.equal((await request("/story/current/me", { token })).data.code, "PHASE_LOCKED");
    assert.equal((await User.findById(team._id)).currentStoryId, "retired-node");
    await GameControl.updateOne({ _id: "global" }, { $set: { "phases.1.open": true, paused: true } });
    assert.equal((await request("/story/current/me", { token })).data.code, "EVENT_PAUSED");
    assert.equal((await User.findById(team._id)).currentStoryId, "retired-node");
    await GameControl.updateOne({ _id: "global" }, { $set: { paused: false } });
    assert.equal((await request("/story/current/me")).status, 401);
    const recovered = await request("/story/current/me", { token });
    assert.equal(recovered.status, 200);
    assert.equal(recovered.data.story.storyID, "01a");
    assert.equal(recovered.data.userState.points, 60);
    const saved = await User.findById(team._id);
    assert.equal(saved.currentStoryId, "01a");
    assert.equal(saved.points, 60);
    assert.equal(saved.minigames.length, 2);
  });
});
