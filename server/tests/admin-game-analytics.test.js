import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.NODE_ENV = "test";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { hashPassword } = await import("../utils/password.js");

test("admin game analytics reads embedded team records", { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const password = crypto.randomBytes(16).toString("hex");
  const hashed = await hashPassword(password);
  const member = (id) => ({ name: `${id} player`, email: `${id}@example.test`, delegateId: `D-${id}`, phone: "9999999999", registrationNumber: id, institute: "Test Institute" });
  const startedAt = new Date("2026-10-12T09:00:00Z");
  const admin = await User.create({ teamId: "STAFF", role: "admin", password: hashed, teamLeader: member("staff"), minigames: [{ minigameId: "MG2", completed: true, hintsUsed: 99, score: 9999 }] });
  const a = await User.create({ teamId: "A-TEAM", password: hashed, teamLeader: member("alpha"), player2: member("second"), minigames: [
    { minigameId: "MG2", startedAt, completedAt: new Date(+startedAt + 129000), timeTakenSeconds: 129, completed: true, won: true, hintsUsed: 2, retries: 3, livesLeft: 0, score: 0, timerSeconds: 300 },
    { minigameId: "M2", startedAt, completedAt: new Date(+startedAt + 61000), timeTakenSeconds: 61, completed: true, won: false, hintsUsed: 1, score: 0 },
    { minigameId: "MG8", startedAt, completed: false, timeTakenSeconds: 999 },
    { minigameId: "MG99", hintsUsed: 1 },
    { minigameId: "MG1BD", completed: true, won: true, timeTakenSeconds: 30 },
    { minigameId: "1_mg9a", hintsUsed: 1 },
    { minigameId: "MG3", completed: true, skipped: true, score: -5, timeTakenSeconds: 0 },
  ] });
  await User.create({ teamId: "B-TEAM", password: hashed, teamLeader: member("beta"), minigames: [{ minigameId: "2_mg2", completed: true, timeTakenSeconds: 0, hintsUsed: 0, score: 0 }] });
  await User.collection.insertOne({ teamId: "C-TEAM", role: "user", password: hashed, teamLeader: member("missing"), currentStoryId: "01a", minigames: [{ minigameId: "MG2", completed: true }] });
  async function request(path, { token, body } = {}) {
    const r = await fetch(base + path, { method: body ? "POST" : "GET", headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, data: await r.json() };
  }
  const login = async (email) => (await request("/users/login", { body: { email, password } })).data.accessToken;
  const token = await login(admin.teamLeader.email);
  const playerToken = await login(a.teamLeader.email);
  const get = (path) => request('/admin' + path, { token });

  await t.test("summary groups ID aliases, excludes staff and computes measured completion median", async () => {
    const { data } = await get('/analytics');
    const game = data.games.find((entry) => entry.id === 'MG2');
    assert.equal(game.recordedSessions, 4);
    assert.equal(game.teamsRecorded, 3);
    assert.equal(game.completed, 4);
    assert.equal(game.medianWallSeconds, 61);
    assert.equal(game.totalHints, 3);
    assert.equal(game.totalScore, 0);
    assert.equal(data.games.filter((entry) => entry.id === 'MG2').length, 1);
    assert.equal(data.games.find((entry) => entry.id === 'MG8').medianWallSeconds, null);
    assert.equal(data.games.find((entry) => entry.id === 'MG3').medianWallSeconds, null);
    assert.equal(data.games.find((entry) => entry.id === 'MG3').totalScore, -5);
    assert.equal(data.games.find((entry) => entry.id === 'MG19').completed, null);
    assert.equal(data.availability.hints, true);
    assert.equal(data.games.find((entry) => entry.id === 'MG1B').teamsRecorded, 1);
    assert.ok(data.games.find((entry) => entry.id === 'MG1B').storyIds.some((id) => id.toUpperCase() === 'MG1BD'));
  });
  await t.test("game rows expose every stored field, preserve zeros and missing values, and paginate", async () => {
    const first = await get('/analytics/games/MG2?limit=2');
    assert.equal(first.status, 200);
    assert.equal(first.data.total, 4);
    assert.equal(first.data.teams.length, 2);
    const row = first.data.teams[0];
    assert.equal(row.teamId, 'A-TEAM');
    assert.equal(row.player2.delegateId, 'D-second');
    assert.equal(row.completionSeconds, 129);
    assert.equal(row.record.hintsUsed, 2);
    assert.equal(row.record.retries, 3);
    assert.equal(row.record.livesLeft, 0);
    assert.equal(row.record.score, 0);
    assert.equal(row.record.startedAt, startedAt.toISOString());
    assert.equal(row.record.timerSeconds, 300);
    assert.equal(row.record.completed, true);
    assert.equal(row.record.won, true);
    assert.equal(row.record.skipped, false);
    assert.ok(row.record._id);
    assert.ok(!JSON.stringify(first.data).includes(hashed));
    assert.equal(row.password, undefined);
    assert.equal(row.sessionId, undefined);
    const second = await get('/analytics/games/2_MG2?limit=2&page=2');
    assert.equal(second.data.teams[0].completionSeconds, 0);
    assert.equal(second.data.teams[1].completionSeconds, null);
    assert.equal(second.data.teams[1].record.hintsUsed, undefined);
    const found = await get('/analytics/games/M2?search=D-second');
    assert.equal(found.data.total, 2);
    assert.equal((await get('/analytics/games/MG2?search=%5B')).data.total, 0);
    assert.equal((await get('/analytics/games/MG1B')).data.teams[0].record.minigameId, 'MG1BD');
    assert.equal((await get('/analytics/games/1_MG9A')).data.teams[0].record.minigameId, '1_mg9a');
  });
  await t.test("game telemetry stays admin-only and rejects malformed queries", async () => {
    assert.equal((await request('/admin/analytics/games/MG2')).status, 401);
    assert.equal((await request('/admin/analytics/games/MG2', { token: playerToken })).status, 403);
    assert.equal((await get('/analytics/games/MG2?limit=101')).status, 400);
    assert.equal((await get('/analytics/games/MG2?password=bad')).status, 400);
    assert.equal((await get('/analytics/games/%24invalid')).status, 400);
    assert.equal((await get('/analytics/games/MG99999')).status, 404);
    const empty = await get('/analytics/games/MG19');
    assert.equal(empty.status, 200);
    assert.equal(empty.data.total, 0);
    assert.equal((await get('/analytics/games/MG99?search=no-match')).status, 200);
    assert.equal((await get('/analytics/games/MG99?page=2')).data.total, 1);
  });
  await t.test("new gameplay writes appear in per-team analytics without importing session data", async () => {
    const live = await User.create({ teamId: 'LIVE-TEAM', password: hashed, currentStoryId: 'MG2', teamLeader: member('live') });
    const liveToken = await login(live.teamLeader.email);
    for (const path of ['start', 'hint', 'retry-reset']) assert.equal((await request('/minigames/' + path, { token: liveToken, body: { minigameId: 'MG2', deductLife: false } })).status, 200);
    assert.equal((await request('/minigames/complete', { token: liveToken, body: { minigameId: 'MG2', won: true } })).status, 200);
    const { data } = await get('/analytics/games/MG2?search=LIVE-TEAM');
    assert.equal(data.total, 1);
    assert.equal(data.teams[0].record.hintsUsed, 1);
    assert.equal(data.teams[0].record.retries, 1);
    assert.equal(data.teams[0].record.completed, true);
    assert.ok(data.teams[0].completionSeconds >= 0);
  });
});
