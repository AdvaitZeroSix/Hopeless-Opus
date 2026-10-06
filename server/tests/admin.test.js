import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { Resend } from "resend";

process.env.JWT_SECRET = crypto.randomBytes(32).toString("hex");
process.env.NODE_ENV = "test";
process.env.RESEND_API_KEY = `re_${crypto.randomBytes(20).toString("hex")}`;
process.env.EMAIL_FROM = "Event Operations <operations@example.test>";
const { default: app } = await import("../app.js");
const { default: User } = await import("../models/user.js");
const { default: Audit } = await import("../models/adminAudit.js");
const { default: GameControl } = await import("../models/gameControl.js");
const { default: Flag } = await import("../models/moderationFlag.js");
const { default: MinigameSession } = await import("../models/minigameSession.js");
const { comparePassword } = await import("../utils/password.js");
const { hashPassword } = await import("../utils/password.js");
const { STORY } = await import("../services/storyContent.js");

test("admin dashboard end-to-end API workflows", { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "admin_test" });
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const originalPassword = crypto.randomBytes(16).toString("hex");
  let temporaryPassword;
  const mail = [];
  let mailMode = 'accepted';
  const provider = Object.getPrototypeOf(new Resend(process.env.RESEND_API_KEY).emails);
  t.mock.method(provider, 'send', async (message) => {
    mail.push(message);
    if (mailMode === 'failed' || (mailMode === 'partial' && message.to[0] === 'second@example.test')) throw new Error('Test email provider unavailable');
    return { data: { id: crypto.randomUUID() }, error: null };
  });
  const emailedPassword = (message) => message.text.match(/Temporary password: (\S+)/)[1];
  const finalPassword = crypto.randomBytes(16).toString("hex");
  const member = (name, suffix) => ({ name, delegateId: `D-${suffix}`, email: `${suffix}@example.test`, phone: "9999999999", registrationNumber: `R-${suffix}`, institute: "Test Institute" });
  const admin = await User.create({ teamId: "OPERATIONS", role: "admin", teamLeader: member("Event Admin", "admin"), password: await hashPassword(originalPassword) });
  const team = await User.create({ teamId: "OP-101", teamLeader: member("Asha Test", "lead"), player2: member("Mira Test", "second"), password: await hashPassword(originalPassword) });
  await User.create({ teamId: "OP-102", teamLeader: member("=SUM(1,1)", "formula"), player2: member("Dev Test", "fourth"), password: await hashPassword(originalPassword) });
  await Promise.all([User.init(), GameControl.init(), Audit.init()]);

  async function request(path, { method = "GET", token, body, cookie } = {}) {
    const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const text = await response.text();
    return { status: response.status, data: response.headers.get("content-type")?.includes("json") ? JSON.parse(text) : text, cookie: response.headers.get("set-cookie")?.split(";")[0] };
  }
  async function login(email, password = originalPassword) { return request("/users/login", { method: "POST", body: { email, password } }); }
  const adminLogin = await login(admin.teamLeader.email);
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.accessToken;
  const initialLogin = await login(team.teamLeader.email);
  let playerToken = initialLogin.data.accessToken;
  const adminRequest = (path, options = {}) => request(`/admin${path}`, { token: adminToken, ...options });
  const currentControl = async () => (await adminRequest("/nodes")).data.control;

  await t.test("rejects missing auth, player roles and unsafe payloads", async () => {
    assert.equal((await request("/admin/teams")).status, 401);
    assert.equal((await request("/admin/teams", { token: playerToken })).status, 403);
    assert.equal((await adminRequest(`/teams/${team._id}/flags`, { method: "POST", body: { target: "invented", reason: "Test incident" } })).status, 400);
    assert.equal((await adminRequest(`/teams/${team._id}/flags`, { method: "POST", body: { target: "team", reason: "Test incident", points: 9999 } })).status, 400);
    assert.equal((await adminRequest("/teams/not-an-id")).status, 400);
  });

  await t.test("lists and searches both members without exposing credentials", async () => {
    const list = await adminRequest("/teams");
    assert.equal(list.status, 200);
    assert.equal(list.data.total, 2);
    assert.equal(list.data.teams[0].player2.name, "Mira Test");
    assert.equal(list.data.teams[0].password, undefined);
    assert.equal(list.data.teams[0].sessionId, undefined);
    assert.equal(list.data.teams[0].resetPasswordToken, undefined);
    assert.equal(initialLogin.data.user.sessionId, undefined);
    const searched = await adminRequest("/teams?search=second%40example.test");
    assert.equal(searched.data.total, 1);
    assert.equal((await adminRequest("/teams?search=%5B")).data.total, 0);
    const csv = await adminRequest("/teams/export");
    assert.equal(csv.status, 200);
    assert.ok(csv.data.includes("second@example.test"));
    assert.ok(csv.data.includes("'=SUM(1,1)"));
  });

  await t.test("analytics separates checkpoint snapshots from unavailable tracking", async () => {
    const { data } = await adminRequest("/analytics");
    assert.equal(data.teams, 2);
    assert.equal(data.players, 4);
    assert.equal(data.availability.phaseFunnel, false);
    assert.equal(data.availability.scoring, false);
    assert.equal(data.availability.hints, false);
    assert.equal(data.games[0].completed, null);
    assert.equal(data.games[0].medianWallSeconds, null);
    assert.equal(data.checkpoints[0].count, 2);
  });

  await t.test("creates member and team flags, resolves with an audit trail", async () => {
    const teamFlag = await adminRequest(`/teams/${team._id}/flags`, { method: "POST", body: { target: "team", reason: "Investigate unexpected progression" } });
    const memberFlag = await adminRequest(`/teams/${team._id}/flags`, { method: "POST", body: { target: "player2", reason: "Member incident reported" } });
    assert.equal(teamFlag.status, 201);
    assert.equal(memberFlag.status, 201);
    assert.equal((await adminRequest("/teams?status=flagged")).data.total, 1);
    assert.equal((await adminRequest("/analytics")).data.openFlags, 2);
    assert.equal((await adminRequest(`/flags/${memberFlag.data.flag._id}/resolve`, { method: "PATCH", body: { reason: "Reviewed and cleared" } })).status, 200);
    assert.equal((await adminRequest(`/flags/${memberFlag.data.flag._id}/resolve`, { method: "PATCH", body: { reason: "Repeated resolution" } })).status, 409);
    assert.equal((await request("/story/current/me", { token: playerToken })).status, 200);
  });

  await t.test("team blacklisting revokes access for both emails and refresh tokens", async () => {
    const body = { target: "team", active: true, confirmedTeamId: team.teamId, reason: "Confirmed team misconduct" };
    assert.equal((await adminRequest(`/teams/${team._id}/blacklist`, { method: "PATCH", body: { ...body, confirmedTeamId: "wrong" } })).status, 400);
    assert.equal((await adminRequest(`/teams/${team._id}/blacklist`, { method: "PATCH", body })).status, 200);
    assert.equal((await request("/story/current/me", { token: playerToken })).status, 401);
    assert.equal((await request("/users/refresh", { method: "POST", cookie: initialLogin.cookie })).status, 401);
    assert.equal((await login(team.teamLeader.email)).status, 403);
    assert.equal((await login(team.player2.email)).status, 403);
    assert.equal((await adminRequest("/teams?status=blacklisted")).data.total, 1);
    assert.equal((await adminRequest(`/teams/${team._id}/blacklist`, { method: "PATCH", body: { ...body, active: false, reason: "Appeal accepted" } })).status, 200);
  });

  await t.test("member blacklisting cannot be bypassed with the shared Team ID", async () => {
    const body = { target: "teamLeader", active: true, confirmedTeamId: team.teamId, reason: "Confirmed member misconduct" };
    assert.equal((await adminRequest(`/teams/${team._id}/blacklist`, { method: "PATCH", body })).status, 200);
    assert.equal((await login(team.teamLeader.email)).status, 403);
    assert.equal((await login(team.teamId)).status, 403);
    const second = await login(team.player2.email);
    assert.equal(second.status, 200);
    assert.equal((await request("/story/current/me", { token: second.data.accessToken })).status, 200);
    assert.equal((await request("/users/refresh", { method: "POST", cookie: second.cookie })).status, 200);
    assert.equal((await adminRequest(`/teams/${team._id}/blacklist`, { method: "PATCH", body: { ...body, active: false, reason: "Member reinstated" } })).status, 200);
    playerToken = (await login(team.teamLeader.email)).data.accessToken;
  });

  await t.test("missing email configuration leaves the password unchanged", async () => {
    const saved = await User.findById(team._id);
    const sender = process.env.EMAIL_FROM;
    delete process.env.EMAIL_FROM;
    const reset = await adminRequest(`/teams/${team._id}/password`, { method: "POST", body: { confirmedTeamId: team.teamId, reason: "Verified recovery request" } });
    process.env.EMAIL_FROM = sender;
    assert.equal(reset.status, 503);
    assert.equal(reset.data.code, "EMAIL_NOT_CONFIGURED");
    assert.equal((await User.findById(team._id)).password, saved.password);
    assert.equal(mail.length, 0);
  });

  await t.test("generates, hashes and emails the same password to both members", async () => {
    const body = { confirmedTeamId: team.teamId, reason: "Verified recovery request" };
    assert.equal((await adminRequest(`/teams/${team._id}/password`, { method: "POST", body: { ...body, newPassword: "not-accepted-from-client" } })).status, 400);
    assert.equal((await adminRequest(`/teams/${team._id}/password`, { method: "POST", body: { ...body, confirmedTeamId: "wrong" } })).status, 400);
    const reset = await adminRequest(`/teams/${team._id}/password`, { method: "POST", body });
    assert.equal(reset.status, 200);
    assert.equal(reset.data.warning, false);
    assert.equal(mail.length, 2);
    assert.deepEqual(mail.map((m) => m.to[0]).sort(), [team.teamLeader.email, team.player2.email].sort());
    assert.ok(mail.every((m) => m.from === process.env.EMAIL_FROM && m.text.includes(team.teamId)));
    temporaryPassword = emailedPassword(mail[0]);
    assert.equal(emailedPassword(mail[1]), temporaryPassword);
    assert.ok(temporaryPassword.length >= 20);
    const stored = await User.findById(team._id);
    assert.notEqual(stored.password, temporaryPassword);
    assert.equal(await comparePassword(temporaryPassword, stored.password), true);
    assert.ok(!JSON.stringify(reset.data).includes(temporaryPassword));
    assert.equal((await request("/story/current/me", { token: playerToken })).status, 401);
    assert.equal((await login(team.teamLeader.email)).status, 400);
    assert.equal((await login(team.player2.email, temporaryPassword)).status, 200);
    const temporary = await login(team.teamLeader.email, temporaryPassword);
    assert.equal(temporary.status, 200);
    assert.equal(temporary.data.user.mustChangePassword, true);
    assert.equal((await request("/users/me", { token: temporary.data.accessToken })).status, 200);
    const blocked = await request("/story/current/me", { token: temporary.data.accessToken });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.data.code, "PASSWORD_CHANGE_REQUIRED");
    assert.equal((await request("/users/change-password", { method: "POST", token: temporary.data.accessToken, body: { currentPassword: temporaryPassword, newPassword: finalPassword } })).status, 200);
    assert.equal((await request("/story/current/me", { token: temporary.data.accessToken })).status, 401);
    assert.equal((await login(team.player2.email, finalPassword)).status, 200);
    const leader = await login(team.teamLeader.email, finalPassword);
    assert.equal(leader.data.user.mustChangePassword, false);
    playerToken = leader.data.accessToken;
    const serialized = JSON.stringify(await Audit.find().lean());
    assert.ok(!serialized.includes(temporaryPassword));
    assert.ok(!serialized.includes(finalPassword));
    assert.ok(!serialized.includes(originalPassword));
    assert.ok(!serialized.includes(stored.password));
  });

  await t.test("reports partial and failed email sends without claiming delivery", async () => {
    const failedTeam = await User.create({ teamId: "MAIL-FAILURE", teamLeader: member("Mail Test", "mail-lead"), player2: member("Other Test", "mail-second"), password: await hashPassword(originalPassword) });
    mailMode = 'failed';
    const allFailed = await adminRequest(`/teams/${failedTeam._id}/password`, { method: "POST", body: { confirmedTeamId: failedTeam.teamId, reason: "Mail failure test" } });
    assert.equal(allFailed.data.passwordChanged, true);
    assert.equal(allFailed.data.warning, true);
    assert.ok(allFailed.data.delivery.every((entry) => entry.status === 'failed'));
    mailMode = 'partial';
    const partial = await adminRequest(`/teams/${team._id}/password`, { method: "POST", body: { confirmedTeamId: team.teamId, reason: "Partial mail failure test" } });
    assert.equal(partial.data.warning, true);
    assert.deepEqual(partial.data.delivery.map((entry) => entry.status), ['accepted', 'failed']);
    assert.ok(partial.data.message.includes(team.player2.email));
    assert.equal((await Audit.findOne({ action: 'password.reset', reason: 'Partial mail failure test' })).status, 'failed');
    mailMode = 'accepted';
    await adminRequest(`/teams/${team._id}/password`, { method: "POST", body: { confirmedTeamId: team.teamId, reason: "Recover after mail test" } });
    const recoveryPassword = emailedPassword(mail.at(-1));
    const signedIn = await login(team.teamLeader.email, recoveryPassword);
    await request('/users/change-password', { method: 'POST', token: signedIn.data.accessToken, body: { currentPassword: recoveryPassword, newPassword: finalPassword } });
    playerToken = (await login(team.teamLeader.email, finalPassword)).data.accessToken;
    await adminRequest(`/teams/${failedTeam._id}`, { method: "DELETE", body: { confirmedTeamId: failedTeam.teamId, reason: "Remove isolated mail test fixture" } });
  });

  await t.test("moves only the selected team to a valid node with stale-write protection", async () => {
    const body = { storyId: '01b', expectedStoryId: '01a', confirmedTeamId: team.teamId, reason: 'Recover a stuck team' };
    const catalog = await adminRequest('/nodes');
    assert.equal(catalog.data.nodes.length, STORY.length);
    assert.ok(catalog.data.nodes.every((node) => node.storyId && node.label));
    assert.equal((await adminRequest(`/teams/${team._id}/story`, { method: 'PATCH', body: { ...body, storyId: 'missing' } })).status, 400);
    assert.equal((await adminRequest(`/teams/${team._id}/story`, { method: 'PATCH', body: { ...body, confirmedTeamId: 'wrong' } })).status, 400);
    assert.equal((await adminRequest(`/teams/${team._id}/story`, { method: 'PATCH', body: { ...body, expectedStoryId: '01b' } })).status, 409);
    await User.updateOne({ _id: team._id }, { $set: { points: 42, inventory: { clue: true } } });
    assert.equal((await adminRequest(`/teams/${team._id}/story`, { method: 'PATCH', body })).status, 200);
    assert.equal((await request('/story/current/me', { token: playerToken })).status, 401);
    const changed = await User.findById(team._id);
    assert.equal(changed.currentStoryId, '01b');
    assert.equal(changed.points, 42);
    assert.deepEqual(changed.inventory, { clue: true });
    assert.equal((await User.findOne({ teamId: 'OP-102' })).currentStoryId, '01a');
    assert.equal((await adminRequest(`/teams/${team._id}/story`, { method: 'PATCH', body })).status, 409);
    playerToken = (await login(team.teamLeader.email, finalPassword)).data.accessToken;
    assert.equal((await request('/story/current/me', { token: playerToken })).data.story.storyID, '01b');
    assert.equal((await request('/story/current/choice', { method: 'POST', token: playerToken, body: { storyId: '01a', choiceIndex: 0 } })).status, 409);
    assert.equal((await request('/story/current/choice', { method: 'POST', token: playerToken, body: { storyId: '01b', choiceIndex: 0 } })).status, 200);
    assert.equal((await adminRequest(`/teams/${team._id}/story`, { method: 'PATCH', body: { ...body, storyId: '01a', expectedStoryId: '0201' } })).status, 200);
    playerToken = (await login(team.teamLeader.email, finalPassword)).data.accessToken;
    assert.equal((await adminRequest(`/teams/${admin._id}/story`, { method: 'PATCH', body })).status, 404);
    assert.equal((await adminRequest('/content/01a', { method: 'PUT', body: { reason: 'Removed content editing endpoint' } })).status, 404);
  });

  await t.test("pause blocks private progression and public fallback previews", async () => {
    const control = await currentControl();
    const body = { paused: true, notice: "Please wait during maintenance", revision: control.revision, reason: "Investigating a game issue" };
    assert.equal((await adminRequest("/event", { method: "PATCH", body })).status, 200);
    assert.equal((await request("/story/current/me", { token: playerToken })).status, 423);
    assert.equal((await request("/story/start")).status, 423);
    assert.equal((await request("/story/advance", { method: "POST", body: { currentStoryId: "01a", choiceIndex: 0 } })).status, 423);
    assert.equal((await request("/story/status")).data.paused, true);
    assert.equal((await User.findById(team._id)).currentStoryId, "01a");
    assert.equal((await adminRequest("/event", { method: "PATCH", body: { ...body, paused: false, revision: (await currentControl()).revision } })).status, 200);
  });

  await t.test("deletes a confirmed team and related records while retaining audit history", async () => {
    const body = { confirmedTeamId: team.teamId, reason: 'Confirmed team deletion' };
    assert.equal((await request(`/admin/teams/${team._id}`, { method: 'DELETE', token: playerToken, body })).status, 403);
    assert.equal((await adminRequest(`/teams/${team._id}`, { method: 'DELETE', body: { ...body, confirmedTeamId: 'wrong' } })).status, 400);
    assert.ok(await User.exists({ _id: team._id }));
    assert.equal((await adminRequest(`/teams/${admin._id}`, { method: 'DELETE', body })).status, 404);
    await MinigameSession.create({ user: team._id, minigameId: 'MG2', completed: false });
    const playerLogin = await login(team.teamLeader.email, finalPassword);
    assert.equal((await adminRequest(`/teams/${team._id}`, { method: 'DELETE', body })).status, 200);
    assert.equal(await User.countDocuments({ _id: team._id }), 0);
    assert.equal(await Flag.countDocuments({ user: team._id }), 0);
    assert.equal(await MinigameSession.countDocuments({ user: team._id }), 0);
    assert.equal((await request('/users/me', { token: playerLogin.data.accessToken })).status, 401);
    assert.equal((await request('/users/refresh', { method: 'POST', cookie: playerLogin.cookie })).status, 401);
    assert.equal((await login(team.teamLeader.email, finalPassword)).status, 400);
    assert.equal((await login(team.player2.email, finalPassword)).status, 400);
    assert.equal((await adminRequest(`/teams/${team._id}`)).status, 404);
    assert.equal((await adminRequest(`/teams/${team._id}`, { method: 'DELETE', body })).status, 404);
    assert.equal((await adminRequest('/teams')).data.total, 1);
    assert.equal((await adminRequest('/analytics')).data.players, 2);
    assert.ok(await Audit.exists({ action: 'team.delete', target: team.teamId, status: 'completed' }));
  });

  await t.test("retains a credential-free audit after team deletion", async () => {
    const result = await adminRequest("/audit?limit=100");
    assert.equal(result.status, 200);
    assert.ok(result.data.entries.some((entry) => entry.action === "password.reset" && entry.status === "completed"));
    assert.ok(result.data.entries.some((entry) => entry.action === "story.move"));
    assert.ok(result.data.entries.every((entry) => entry.reason && entry.actorName));
    const history = JSON.stringify(await Audit.find().lean());
    assert.ok(mail.every((message) => !history.includes(emailedPassword(message))));
    assert.equal(await User.countDocuments({ role: "user" }), 1);
  });

});
