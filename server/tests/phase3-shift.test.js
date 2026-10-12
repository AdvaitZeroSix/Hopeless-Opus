import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.NODE_ENV = "test";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Control } = await import("../models/gameControl.js");
const { default: Audit } = await import("../models/adminAudit.js");
const { phaseEndingIds } = await import("../services/storyContent.js");

test("Phase 3 shift admits only completed Phase 2 teams in the real global top 30", { timeout: 90000 }, async t => {
  const mongo = await MongoMemoryServer.create(); await mongoose.connect(mongo.getUri());
  const server = await new Promise(resolve => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise(resolve => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const member = i => ({ name: String(i), delegateId: `D-${i}`, email: `${i}@example.test`, phone: "9999999999", registrationNumber: String(i), institute: "Test" });
  const endings = phaseEndingIds(2);
  const records = Array.from({ length: 35 }, (_, i) => ({ teamId: `PH3-${String(i + 1).padStart(2, '0')}`, teamLeader: member(i), player2: member(`second-${i}`), password: 'private-hash', sessionId: `session-${i}`, points: i >= 28 && i <= 30 ? 72 : 100 - i, registeredAt: new Date(i * 1000),
    currentStoryId: i === 0 ? '55' : i === 1 ? '2_1001' : i === 2 ? '3_10' : endings[i % endings.length], phaseAccess: { 2: true, 3: i === 2 },
    phaseCompletion: i === 1 || i === 3 ? { 1: new Date(1), 2: new Date(2) } : {}, inventory: { keepsake: i },
    minigames: [{ minigameId: 'MG1A', completed: true, score: 20, hintsUsed: 1 }] }));
  const teams = await User.create(records);
  const admin = await User.create({ role: 'admin', teamId: 'PH3-ADMIN', password: 'private-hash', teamLeader: member('admin'), points: 9999, sessionId: 'admin-session' });
  await Control.create({ _id: 'global', phases: { 1: { open: true }, 2: { open: true }, 3: { open: false } } });
  const token = user => jwt.sign({ userId: String(user._id), sessionId: user.sessionId, member: 'teamLeader', type: 'access' }, process.env.JWT_SECRET);
  const request = async (path, user, body) => { const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, { method: body ? 'POST' : 'GET', headers: { ...(user ? { Authorization: `Bearer ${token(user)}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); return { status: response.status, data: await response.json() }; };
  const shift = (body = {}, user = admin) => request('/admin/phases/shift', user, { transition: '2_to_3', revision: 0, reason: 'Move qualified top 30 teams', ...body });
  await t.test('phase cards separate current playing teams from all branch endings', async () => {
    const terminal = await User.create({ teamId: 'COUNT-P3-END', teamLeader: member('terminal'), password: 'private-hash', currentStoryId: '3_90A', phaseCompletion: { 1: new Date(), 2: new Date() } });
    const unknown = await User.create({ teamId: 'COUNT-UNKNOWN', teamLeader: member('unknown'), password: 'private-hash', currentStoryId: 'retired-node' });
    try {
      const phases = (await request('/admin/phases', admin)).data.phases;
      assert.deepEqual(phases.map(({ inProgress, atEnding }) => ({ inProgress, atEnding })), [
        { inProgress: 0, atEnding: 1 }, { inProgress: 1, atEnding: 32 }, { inProgress: 1, atEnding: 1 }
      ]);
      // A team that shifted forward retains completion without counting at a past ending.
      assert.equal(phases[0].atEnding, 1); assert.equal(phases[1].atEnding, 32);
      assert.ok(phases.every(phase => phase.teamsHere === phase.inProgress + phase.atEnding));
    } finally { await User.deleteMany({ _id: { $in: [terminal._id, unknown._id] } }); }
  });
  await t.test('preview excludes historical finishers away from the final node and rejects unsafe/stale requests', async () => {
    const overview = (await request('/admin/phases', admin)).data;
    assert.equal(overview.phase3Shift.ready, 27); assert.equal(overview.phase3Shift.teams.length, 30);
    const historicalFinisher = overview.phase3Shift.teams.find(team => team.teamId === teams[1].teamId);
    assert.equal(historicalFinisher.ready, false); assert.equal(historicalFinisher.state, 'not_at_phase_2_ending');
    const leaderboard = (await request('/users/leaderboard')).data.leaderboard;
    assert.deepEqual(overview.phase3Shift.teams.map(t => t.teamId), leaderboard.slice(0, 30).map(t => t.teamId));
    assert.equal((await shift({}, null)).status, 401); assert.equal((await shift({}, teams[0])).status, 403);
    assert.equal((await shift({ teams: [String(teams[34]._id)] })).status, 400);
    assert.equal((await shift({ revision: 99 })).status, 409);
    await Control.updateOne({ _id: 'global' }, { $set: { paused: true } }); assert.equal((await shift()).status, 423);
    await Control.updateOne({ _id: 'global' }, { $set: { paused: false, testingAllPhasesOpen: true } }); assert.equal((await shift()).status, 400);
    await Control.updateOne({ _id: 'global' }, { $set: { testingAllPhasesOpen: false } });
    assert.equal((await Control.findById('global')).phases[3].open, false);
    assert.equal((await request('/story/phase-access', teams[3])).data.reason, 'not_selected');
    assert.equal((await request('/story/current/me', teams[2])).data.code, 'PHASE_LOCKED');
  });
  await t.test('confirmed shift moves all qualified ranks, opens gameplay and preserves team data', async () => {
    const result = await shift(); assert.equal(result.status, 200, JSON.stringify(result.data));
    assert.equal(result.data.changed, 27); assert.equal(result.data.skipped, 0);
    assert.equal((await Control.findById('global')).phases[3].open, true);
    for (let i = 0; i < teams.length; i++) {
      const saved = await User.findById(teams[i]._id).lean();
      const moved = i >= 3 && i < 30;
      assert.equal(saved.currentStoryId, moved ? '3_1' : records[i].currentStoryId);
      assert.equal(saved.phaseAccess[3], moved || i === 2);
      assert.equal(saved.phaseAccessRevision, moved ? 1 : 0);
      assert.equal(saved.points, records[i].points); assert.equal(saved.sessionId, records[i].sessionId);
      assert.deepEqual(saved.inventory, records[i].inventory); assert.equal(saved.minigames[0].score, 20);
      if(moved) assert.ok(saved.phaseCompletion[2]);
    }
    assert.equal((await User.findById(teams[3]._id)).phaseCompletion[2].getTime(), 2);
    assert.equal((await request('/story/current/me', teams[3])).data.story.storyID, '3_1');
    assert.equal((await request('/story/current/me', teams[34])).status, 200); // Still playing Phase 2.
    assert.equal((await request('/story/phase-access', teams[34])).data.reason, 'not_selected');
    const audit = await Audit.findOne({ action: 'phase.shift', target: 'phase-2-to-3' }).lean();
    assert.equal(audit.actorEmail, admin.teamLeader.email); assert.equal(audit.before.leaderboard.length, 30); assert.equal(audit.after.changed, 27);
    assert.equal(audit.after.destination, '3_1'); assert.equal(audit.status, 'completed');
    assert.equal((await shift()).status, 409); // Old confirmation is not replayable.
    assert.equal((await shift({ revision: 1 })).status, 400); // No rewind/backfill/re-opening when nobody is eligible.
    assert.equal((await Control.findById('global')).revision, 1);
  });
  await t.test('concurrent score changes skip a captured qualifier instead of overwriting it', async () => {
    await User.updateOne({ _id: teams[3]._id }, { $set: { currentStoryId: endings[0], "phaseAccess.3": false } });
    const before = await User.findById(teams[3]._id).lean();
    const originalCreate = Audit.create;
    let injected = false;
    Audit.create = async function (...args) {
      const log = await originalCreate.apply(this, args);
      if (!injected && args[0].target === 'phase-2-to-3') {
        injected = true;
        await User.updateOne({ _id: teams[3]._id }, { $inc: { points: 1 } });
      }
      return log;
    };
    try {
      const result = await shift({ revision: 1 });
      assert.equal(result.status, 200); assert.equal(result.data.changed, 0); assert.equal(result.data.skipped, 1);
      const saved = await User.findById(teams[3]._id).lean();
      assert.equal(saved.currentStoryId, before.currentStoryId); assert.equal(saved.phaseAccess[3], false);
      assert.equal(saved.points, before.points + 1); assert.equal(saved.phaseAccessRevision, before.phaseAccessRevision);
      const audit = await Audit.findOne({ target: 'phase-2-to-3', 'after.revision': 2 }).lean();
      assert.equal(audit.after.skippedTeams[0].teamId, saved.teamId);
    } finally { Audit.create = originalCreate; }
  });

});
