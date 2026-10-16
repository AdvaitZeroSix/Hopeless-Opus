import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.NODE_ENV = "test";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Audit } = await import("../models/adminAudit.js");
const { default: GameControl } = await import("../models/gameControl.js");
const { hashPassword } = await import("../utils/password.js");
const { STORY } = await import("../services/storyContent.js");

test("phase admission requires completion, team selection and a manual opening", { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "phase_access_test" });
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const password = crypto.randomBytes(16).toString("hex");
  const member = (suffix) => ({ name: suffix, delegateId: `D-${suffix}`, email: `${suffix.toLowerCase()}@example.test`, phone: "9999999999", registrationNumber: `R-${suffix}`, institute: "Test Institute" });
  const admin = await User.create({ teamId: "OPERATIONS", role: "admin", teamLeader: member("admin"), password: await hashPassword(password) });
  const team = await User.create({ teamId: "FINISHER", teamLeader: member("leader"), player2: member("second"), password: await hashPassword(password), currentStoryId: "55", points: 12, inventory: { keepsake: true } });
  const incomplete = await User.create({ teamId: "INCOMPLETE", teamLeader: member("incomplete"), password: await hashPassword(password) });
  await Promise.all([User.init(), GameControl.init(), Audit.init()]);
  async function request(path, { method = "GET", token, body } = {}) {
    const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: response.status, data: await response.json() };
  }
  async function login(email) { const result = await request("/users/login", { method: "POST", body: { email, password } }); assert.equal(result.status, 200); return result.data.accessToken; }
  const staff = await login(admin.teamLeader.email);
  let player = await login(team.teamLeader.email);
  const adminRequest = (path, options = {}) => request(`/admin${path}`, { token: staff, ...options });
  const select = (selected, revision, target = team) => adminRequest(`/teams/${target._id}/phase`, { method: "PATCH", body: { phase: 2, selected, revision, confirmedTeamId: target.teamId, reason: "Review day one qualifiers" } });
  const release = (open, revision, phase = 2) => adminRequest('/phases', { method: "PATCH", body: { phase, open, revision, reason: "Open the next event day" } });
  const advance = (storyId) => request('/story/current/choice', { token: player, method: "POST", body: { storyId, choiceIndex: 0 } });

  await t.test("dropdown data, role checks, validation and eligibility", async () => {
    assert.equal((await request('/admin/phases')).status, 401);
    assert.equal((await request('/admin/phases', { token: player })).status, 403);
    const overview = (await adminRequest('/phases')).data;
    assert.deepEqual(overview.phases.map((p) => p.open), [true, false, false]);
    assert.equal(overview.phases[2].contentAvailable, true);
    assert.equal((await select(true, 0, incomplete)).status, 400);
    assert.equal((await adminRequest('/phases/teams?phase=2&filter=ready')).data.total, 1);
    assert.equal((await adminRequest('/phases/teams?phase=2&search=FINISHER')).data.teams[0].access.eligible, true);
    assert.equal((await adminRequest('/phases/teams?phase=4')).status, 400);
    assert.equal((await adminRequest('/phases', { method: 'PATCH', body: { phase: 2, open: true, revision: 0, reason: 'Test unknown fields', actorEmail: 'spoof@example.test' } })).status, 400);
    const records = JSON.stringify((await adminRequest('/phases/teams?phase=2')).data);
    assert.ok(!records.includes('"password"') && !records.includes('sessionId'));
  });

  await t.test("finishing teams stay at the boundary until selected AND opened; opening Phase 2 shifts waiting teams; revocation locks reads and writes", async () => {
    assert.equal((await request('/story/current/me', { token: player })).data.story.storyID, '55');
    assert.equal((await advance('55')).data.code, 'PHASE_LOCKED');
    assert.equal((await select(true, 0)).status, 200);
    assert.equal((await select(false, 0)).status, 409);
    assert.equal((await advance('55')).status, 423);
    assert.equal((await request('/story/phase-access', { token: player })).data.reason, 'phase_closed');
    // Leaving an existing Phase 1 ending records completion, while Phase 1 is still open.
    const predecessor = STORY.find((node) => node.nextID[0] === '55' && !/MG/.test(node.storyID));
    assert.ok(predecessor);
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: predecessor.storyID }, $unset: { 'phaseCompletion.1': '' } });
    assert.equal((await advance(predecessor.storyID)).data.nextStory.storyID, '55');
    assert.ok((await User.findById(team._id)).phaseCompletion[1]);
    assert.equal((await release(true, 0)).status, 200);
    assert.equal((await release(false, 0)).status, 409);
    // Opening Phase 2 also shifts the waiting finisher straight to its starting node.
    const entered = await User.findById(team._id);
    assert.equal(entered.currentStoryId, '2_1001');
    assert.equal(entered.phaseAccess[2], true);
    assert.equal(entered.points, 12);
    assert.equal(entered.inventory.keepsake, true);
    assert.equal((await request('/story/phase-access', { token: player })).data.allowed, true);
    assert.equal((await request('/story/current/me', { token: player })).data.story.storyID, '2_1001');
    const upcoming = await request('/story/upcoming?limit=3', { token: player }); // asset prefetch must work for a selected team
    assert.equal(upcoming.status, 200);
    assert.equal(upcoming.data.nodes[0].storyID, '2_1001');
    assert.equal((await advance('55')).status, 409); // Stale node after the shift.
    assert.equal((await select(false, entered.phaseAccessRevision)).status, 200);
    assert.equal((await request('/story/current/me', { token: player })).status, 423);
    assert.equal((await advance('2_1001')).status, 423);
    assert.equal((await request('/story/upcoming', { token: player })).status, 423); // and stay gated once deselected
    const deselected = await User.findById(team._id);
    assert.equal((await select(true, deselected.phaseAccessRevision)).status, 200);
    assert.equal((await release(false, 1)).status, 200);
    assert.equal((await request('/story/current/me', { token: player })).status, 423);
    assert.equal((await User.findById(team._id)).currentStoryId, '2_1001');
    assert.equal((await release(true, 2)).status, 200);
    player = await login(team.player2.email);
    assert.equal((await request('/story/current/me', { token: player })).status, 200);
    // A fresh team sitting at a Phase 2 node without selection stays locked;
    // it wasn't part of the cohort moved by the earlier shift.
    const straggler = await User.create({ teamId: 'STRAGGLER', teamLeader: member('straggler'), password: await hashPassword(password), currentStoryId: '2_1001' });
    const stragglerToken = await login(straggler.teamLeader.email);
    assert.equal((await request('/story/current/me', { token: stragglerToken })).status, 423);
  });

  await t.test("Phase 2 completion and Phase 3 requires selection and opening", async () => {
    // 2_3G hands off to minigame 2_MG11; the pillar router must not rewrite that route.
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: '2_3G' } });
    assert.equal((await advance('2_3G')).data.minigame.id, '2_MG11');
    assert.equal((await User.findById(team._id)).phaseCompletion[2], undefined);
    const phase2Predecessor = STORY.find((node) => node.nextID[0] === '2_520a');
    assert.ok(phase2Predecessor);
    await User.updateOne({ _id: team._id }, { $set: { currentStoryId: phase2Predecessor.storyID } });
    assert.equal((await advance(phase2Predecessor.storyID)).data.nextStory.storyID, '2_520a');
    assert.ok((await User.findById(team._id)).phaseCompletion[2]);
    assert.equal((await adminRequest('/phases/teams?phase=3&filter=ready')).data.total, 1);
    assert.equal((await request('/story/phase-access', { token: player })).data.reason, 'not_selected');
    assert.equal((await advance('2_520a')).status, 423);
    assert.equal((await release(true, 2, 3)).status, 409);
    assert.equal((await adminRequest(`/teams/${team._id}/phase`, { method: 'PATCH', body: { phase: 3, selected: true, revision: 2, confirmedTeamId: team.teamId, reason: 'Review day two qualifier' } })).status, 409);
    assert.equal((await User.findById(team._id)).currentStoryId, '2_520a');
    const history = await Audit.find({ action: /^phase\./ }).lean();
    assert.ok(history.length >= 6);
    assert.ok(history.every((entry) => entry.actorEmail === admin.teamLeader.email && entry.status === 'completed'));
  });

  await t.test("opening Phase 2 moves every Phase 1 team regardless of node, closes Phase 1, preserving other teams and data", async () => {
    const fixture = async (suffix, currentStoryId = '55') => User.create({ teamId: `SHIFT-${suffix}`, teamLeader: member(`shift-${suffix}`), player2: member(`shift-second-${suffix}`), password: await hashPassword(password), currentStoryId, points: 37, inventory: { clue: suffix } });
    const first = await fixture('A'), second = await fixture('B'), waiting = await fixture('C'), midPhase = await fixture('D', '01a'), entered = await fixture('E', '2_1002');
    await User.updateOne({ _id: admin._id }, { $set: { currentStoryId: '55' } });
    const shift = (body = {}) => adminRequest('/phases', { method: 'PATCH', body: { phase: 2, open: true, revision: 4, reason: 'Shift every day one finisher', ...body } });
    assert.equal((await request('/admin/phases', { method: 'PATCH', token: player, body: { phase: 2, open: true, revision: 4, reason: 'Shift every day one finisher' } })).status, 403);
    assert.equal((await shift({ phase: 5 })).status, 400);
    assert.equal((await shift({ teams: [String(first._id)] })).status, 400); // Cohort cannot be client-supplied.
    assert.equal((await shift({ revision: 2 })).status, 409);
    assert.equal((await release(false, 3)).status, 200);
    assert.equal((await GameControl.findById('global')).phases[2].open, false);
    await GameControl.updateOne({ _id: 'global' }, { $set: { paused: true } });
    assert.equal((await shift()).status, 423);
    assert.equal((await shift({ phase: 3 })).status, 423);
    await GameControl.updateOne({ _id: 'global' }, { $set: { paused: false } });
    const session = await login(first.teamLeader.email);
    const beforeSession = (await User.findById(first._id)).sessionId;
    const moved = await shift();
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
    assert.equal(moved.data.changed, 4);
    assert.equal(moved.data.skipped, 0);
    assert.equal((await GameControl.findById('global')).phases[2].open, true);
    assert.equal((await GameControl.findById('global')).phases[1].open, false); // Mutual exclusivity: opening Phase 2 closes Phase 1.
    for (const team of [first, second, waiting, midPhase]) {
      const stored = await User.findById(team._id);
      assert.equal(stored.currentStoryId, '2_1001');
      assert.equal(stored.phaseAccess[2], true);
      assert.ok(stored.phaseCompletion[1]);
      assert.equal(stored.points, 37);
      assert.deepEqual(stored.inventory, { clue: team.inventory.clue });
    }
    assert.equal((await User.findById(first._id)).sessionId, beforeSession);
    assert.equal((await request('/story/current/me', { token: session })).data.story.storyID, '2_1001');
    assert.equal((await User.findById(entered._id)).currentStoryId, '2_1002');
    assert.equal((await User.findById(admin._id)).currentStoryId, '55');
    assert.equal((await shift()).status, 409); // Old confirmation cannot be replayed.
    const repeat = await shift({ revision: 5 }); // Reopening with nobody left waiting is a harmless no-op.
    assert.equal(repeat.status, 200, JSON.stringify(repeat.data));
    assert.equal(repeat.data.changed, 0);
    const audit = await Audit.findOne({ action: 'phase.release', target: 'global/phase-2', 'after.changed': 4 }).lean();
    assert.equal(audit.actorEmail, admin.teamLeader.email);
    assert.equal(audit.after.changed, 4);
    const batch = await Audit.findOne({ action: 'phase.shift-batch', reason: 'Shift every day one finisher' }).lean();
    assert.deepEqual(batch.after.changed.map((team) => team.teamId).sort(), ['SHIFT-A', 'SHIFT-B', 'SHIFT-C', 'SHIFT-D']);
  });

  await t.test("all means all: shifts more than 1,000 teams through bounded audit batches", async () => {
    const hash = await hashPassword(password);
    const teams = Array.from({ length: 1001 }, (_, index) => ({ teamId: `MANY-${index}`, teamLeader: member(`many-${index}`), password: hash, currentStoryId: '55' }));
    await User.insertMany(teams);
    const moved = await adminRequest('/phases', { method: 'PATCH', body: { phase: 2, open: true, revision: 6, reason: 'Shift all teams across multiple batches' } });
    assert.equal(moved.status, 200, JSON.stringify(moved.data));
    assert.equal(moved.data.changed, 1001);
    assert.equal(await User.countDocuments({ teamId: /^MANY-/, currentStoryId: '55' }), 0);
    assert.equal(await User.countDocuments({ teamId: /^MANY-/, currentStoryId: '2_1001', 'phaseAccess.2': true }), 1001);
    const batches = await Audit.find({ action: 'phase.shift-batch', reason: 'Shift all teams across multiple batches' }).lean();
    assert.equal(batches.length, 6);
    assert.ok(batches.every((batch) => batch.before.teams.length <= 200 && batch.actorEmail === admin.teamLeader.email));
  });
});
