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
const { default: Audit } = await import("../models/adminAudit.js");
const { hashPassword } = await import("../utils/password.js");
const { STORY, TEST_PHASES } = await import("../services/storyContent.js");

test("persisted all-phase testing mode applies to existing and new teams", { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const password = crypto.randomBytes(16).toString("hex");
  const hashed = await hashPassword(password);
  const member = (id) => ({ name: id, delegateId: `D-${id}`, email: `${id}@example.test`, phone: "9999999999", registrationNumber: id, institute: "Test Institute" });
  const admin = await User.create({ role: "admin", teamId: "TESTING-ADMIN", password: hashed, teamLeader: member("admin") });
  const team = await User.create({ teamId: "TESTING-TEAM", password: hashed, teamLeader: member("leader"), player2: member("second"), points: 23, inventory: { keepsake: true } });
  await Promise.all([Control.init(), User.init(), Audit.init()]);
  async function request(path, { token, method = "GET", body } = {}) {
    const r = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, data: await r.json() };
  }
  const login = async (email) => (await request('/users/login', { method: 'POST', body: { email, password } })).data.accessToken;
  const adminToken = await login(admin.teamLeader.email);
  let token = await login(team.teamLeader.email);
  const get = (path) => request(path, { token });
  const adminGet = (path) => request('/admin' + path, { token: adminToken });
  const mode = (enabled, revision) => request('/admin/phases/testing', { token: adminToken, method: 'PATCH', body: { enabled, revision, reason: 'Integration test phase access' } });

  await t.test("admin-only validated toggle persists with revision and email audit", async () => {
    assert.equal((await adminGet('/phases')).data.testingAllPhasesOpen, false);
    assert.equal((await request('/admin/phases/testing', { method: 'PATCH', body: { enabled: true, revision: 0, reason: 'Test mode' } })).status, 401);
    assert.equal((await request('/admin/phases/testing', { token, method: 'PATCH', body: { enabled: true, revision: 0, reason: 'Test mode' } })).status, 403);
    assert.equal((await request('/admin/phases/testing', { token: adminToken, method: 'PATCH', body: { enabled: 'true', revision: 0, reason: 'Test mode' } })).status, 400);
    assert.equal((await request('/admin/phases/testing', { token: adminToken, method: 'PATCH', body: { enabled: true, revision: 0, reason: 'Test mode', players: 'all' } })).status, 400);
    assert.equal((await mode(true, 0)).status, 200);
    const control = await Control.findById('global');
    assert.equal(control.testingAllPhasesOpen, true);
    assert.equal(control.phases[2].open, false);
    assert.equal(control.phases[3].open, false);
    assert.equal((await mode(false, 0)).status, 409);
    const audit = await Audit.findOne({ action: 'phase.testing-mode' }).lean();
    assert.equal(audit.actorEmail, admin.teamLeader.email);
    assert.equal(audit.before.testingAllPhasesOpen, false);
    assert.equal(audit.after.testingAllPhasesOpen, true);
  });
  await t.test("all three phases allow unselected unfinished teams while preserving their records", async () => {
    const summary = (await adminGet('/phases')).data;
    assert.ok(summary.phases.every((phase) => phase.open && phase.contentAvailable && phase.selected === 1));
    assert.equal(summary.phases[2].startNode, TEST_PHASES[2].startNode);
    for (const phase of [1, 2, 3]) {
      await User.updateOne({ _id: team._id }, { $set: { currentStoryId: TEST_PHASES[phase - 1].startNode } });
      assert.equal((await get('/story/current/me')).status, 200);
      const status = (await get('/story/phase-access')).data;
      assert.equal(status.testingAllPhasesOpen, true);
      assert.equal(status.allowed, true);
    }
    const directory = await adminGet('/phases/teams?phase=3&filter=selected');
    assert.equal(directory.data.total, 1);
    assert.equal(directory.data.teams[0].access.allowed, true);
    const saved = await User.findById(team._id);
    assert.equal(saved.phaseAccess[2], false);
    assert.equal(saved.phaseAccess[3], false);
    assert.equal(saved.phaseCompletion[1], undefined);
    assert.equal(saved.phaseCompletion[2], undefined);
    assert.equal(saved.points, 23);
    assert.equal(saved.inventory.keepsake, true);
  });
  await t.test("Phase 2 to Phase 3 progression and Phase 3 scoring use the testing gate", async () => {
    const ending = STORY.find((node) => node.storyID === '2_519a');
    assert.ok(ending.nextID.length);
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: ending.storyID } });
    const advance = await request('/story/current/choice', { token, method: 'POST', body: { storyId: ending.storyID, choiceIndex: 0 } });
    assert.equal(advance.status, 200);
    assert.equal((await User.findById(team._id)).currentStoryId, ending.nextID[0]);
    const game = STORY.find((node) => node.storyID.startsWith('3_MG'));
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: game.storyID } });
    assert.equal((await request('/minigames/start', { token, method: 'POST', body: { minigameId: game.storyID } })).status, 200);
    assert.equal((await request('/minigames/complete', { token, method: 'POST', body: { minigameId: game.storyID, won: true } })).status, 200);
  });
  await t.test("new registrations receive effective testing access; pause and blacklist still apply", async () => {
    const freshMember = member('new-registration');
    const registered = await request('/users/register', { method: 'POST', body: { teamId: 'NEW-TESTING-TEAM', teamLeader: freshMember, password } });
    assert.equal(registered.status, 201);
    const freshToken = registered.data.accessToken;
    const selected = await adminGet('/phases/teams?phase=3&filter=selected');
    assert.equal(selected.data.total, 2);
    assert.ok(selected.data.teams.every((row) => row.access.allowed));
    await User.updateOne({ teamId: 'NEW-TESTING-TEAM' }, { $set: { currentStoryId: TEST_PHASES[2].startNode } });
    assert.equal((await request('/story/current/me', { token: freshToken })).status, 200);
    await Control.collection.updateOne({ _id: 'global' }, { $set: { paused: true } });
    assert.equal((await get('/story/current/me')).data.code, 'EVENT_PAUSED');
    assert.equal((await request('/minigames/start', { token, method: 'POST', body: { minigameId: 'MG2' } })).data.code, 'EVENT_PAUSED');
    await Control.collection.updateOne({ _id: 'global' }, { $set: { paused: false } });
    await User.updateOne({ _id: team._id }, { $set: { 'blacklist.team.active': true } });
    assert.equal((await get('/story/current/me')).data.code, 'ACCOUNT_BLACKLISTED');
    await User.updateOne({ _id: team._id }, { $set: { 'blacklist.team.active': false } });
    token = await login(team.teamLeader.email);
  });
  await t.test("turning mode off restores saved gates; direct database edits take effect without a restart", async () => {
    assert.equal((await mode(false, 1)).status, 200);
    assert.equal((await get('/story/current/me')).data.code, 'PHASE_LOCKED');
    const normal = (await adminGet('/phases')).data;
    assert.equal(normal.testingAllPhasesOpen, false);
    assert.equal(normal.phases[1].open, false);
    assert.equal(normal.phases[2].contentAvailable, false);
    const gameCount = (await User.findById(team._id)).minigames.length;
    await Control.collection.updateOne({ _id: 'global' }, { $set: { testingAllPhasesOpen: true } });
    assert.equal((await get('/story/current/me')).status, 200);
    assert.equal((await get('/story/phase-access')).data.testingAllPhasesOpen, true);
    await Control.collection.updateOne({ _id: 'global' }, { $set: { testingAllPhasesOpen: false } });
    assert.equal((await get('/story/current/me')).data.code, 'PHASE_LOCKED');
    assert.equal((await User.findById(team._id)).minigames.length, gameCount);
  });
});
