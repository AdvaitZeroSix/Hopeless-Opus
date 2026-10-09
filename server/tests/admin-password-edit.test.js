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
const { comparePassword } = await import("../utils/password.js");
const { hashPassword } = await import("../utils/password.js");

test("editable passwords and admin email attribution", { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: "admin_test" });
  const server = await new Promise((resolve) => { const listener = app.listen(0, "127.0.0.1", () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const originalPassword = crypto.randomBytes(16).toString("hex");
  let emailCalls = 0;
  const generatedPasswords = [];
  const provider = Object.getPrototypeOf(new Resend(process.env.RESEND_API_KEY).emails);
  t.mock.method(provider, 'send', async () => { emailCalls++; throw new Error('Admin reset must not send email'); });
  const finalPassword = crypto.randomBytes(16).toString("hex");
  const member = (name, suffix) => ({ name, delegateId: `D-${suffix}`, email: `${suffix}@example.test`, phone: "9999999999", registrationNumber: `R-${suffix}`, institute: "Test Institute" });
  const admin = await User.create({ teamId: "OPERATIONS", role: "admin", teamLeader: member("Event Admin", "admin"), password: await hashPassword(originalPassword) });
  const team = await User.create({ teamId: "OP-101", teamLeader: member("Asha Test", "lead"), player2: member("Mira Test", "second"), password: await hashPassword(originalPassword) });
  await User.create({ teamId: "OP-102", teamLeader: member("=SUM(1,1)", "formula"), player2: member("Dev Test", "fourth"), password: await hashPassword(originalPassword) });
  await Promise.all([User.init(), GameControl.init(), Audit.init()]);

  async function request(path, { method = "GET", token, body, cookie } = {}) {
    const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const text = await response.text();
    return { status: response.status, data: response.headers.get("content-type")?.includes("json") ? JSON.parse(text) : text, cookie: response.headers.get("set-cookie")?.split(";")[0], cacheControl: response.headers.get("cache-control") };
  }
  async function login(email, password = originalPassword) { return request("/users/login", { method: "POST", body: { email, password } }); }
  const adminLogin = await login(admin.teamLeader.email);
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.accessToken;
  const adminRequest = (path, options = {}) => request(`/admin${path}`, { token: adminToken, ...options });

  await t.test("edits a generated password, hashes it for both members and rejects stale or invalid edits", async () => {
    const reset = await adminRequest(`/teams/${team._id}/password`, { method: "POST", body: { confirmedTeamId: team.teamId, reason: "Prepare an editable password" } });
    const generated = reset.data.temporaryPassword;
    const edited = crypto.randomBytes(18).toString("base64url");
    generatedPasswords.push(generated, edited);
    const signedIn = await login(team.player2.email, generated);
    const path = `/teams/${team._id}/password`;
    const body = { confirmedTeamId: team.teamId, currentPassword: generated, newPassword: edited, reason: "Admin edited the generated password" };
    assert.equal((await request(`/admin${path}`, { method: "PATCH", body })).status, 401);
    assert.equal((await request(`/admin${path}`, { method: "PATCH", token: signedIn.data.accessToken, body })).status, 403);
    for (const invalid of [{ newPassword: "short" }, { newPassword: "é".repeat(37) }, { confirmedTeamId: "wrong" }, { actorEmail: "spoof@example.test" }]) {
      assert.equal((await adminRequest(path, { method: "PATCH", body: { ...body, ...invalid } })).status, 400);
    }
    const before = await User.findById(team._id);
    const result = await adminRequest(path, { method: "PATCH", body });
    assert.equal(result.status, 200);
    assert.equal(result.cacheControl, "no-store");
    assert.equal(result.data.passwordChanged, true);
    assert.equal(result.data.temporaryPassword, undefined);
    const stored = await User.findById(team._id);
    assert.notEqual(stored.password, before.password);
    assert.equal(await comparePassword(edited, stored.password), true);
    assert.equal(await comparePassword(generated, stored.password), false);
    assert.equal(stored.points, before.points);
    assert.deepEqual(stored.inventory, before.inventory);
    assert.equal(stored.mustChangePassword, true);
    assert.equal(stored.resetPasswordToken, null);
    assert.equal((await request('/users/me', { token: signedIn.data.accessToken })).status, 401);
    assert.equal((await request('/users/refresh', { method: 'POST', cookie: signedIn.cookie })).status, 401);
    assert.equal((await login(team.teamLeader.email, generated)).status, 400);
    assert.equal((await login(team.teamLeader.email, edited)).status, 200);
    const second = await login(team.player2.email, edited);
    assert.equal(second.status, 200);
    assert.equal((await adminRequest(path, { method: "PATCH", body })).status, 409);
    const history = JSON.stringify(await Audit.find().lean());
    assert.ok(!history.includes(edited) && !history.includes(generated) && !history.includes(stored.password));
    assert.ok(!JSON.stringify((await adminRequest('/teams')).data).includes(edited));
    assert.equal(emailCalls, 0);
    assert.equal((await request('/users/change-password', { method: 'POST', token: second.data.accessToken, body: { currentPassword: edited, newPassword: finalPassword } })).status, 200);
    assert.equal((await adminRequest(path, { method: "PATCH", body: { ...body, currentPassword: finalPassword } })).status, 409);
    assert.equal((await login(team.teamLeader.email, finalPassword)).status, 200);
  });

  await t.test("audit email identifies the signed-in admin member and survives profile changes", async () => {
    const staff = await User.create({ teamId: "SECOND-STAFF", role: "admin", teamLeader: member("Staff Leader", "staff-lead"), player2: member("Staff Second", "staff-second"), password: await hashPassword(originalPassword) });
    const signedIn = await login(staff.player2.email);
    const remaining = await User.findOne({ teamId: 'OP-102' });
    assert.equal((await request(`/admin/teams/${remaining._id}/flags`, { method: "POST", token: signedIn.data.accessToken, body: { target: "team", reason: "Email attribution check" } })).status, 201);
    await User.updateOne({ _id: staff._id }, { $set: { 'player2.email': 'changed@example.test' } });
    const history = (await adminRequest('/audit?limit=100')).data.entries;
    const entry = history.find((item) => item.reason === "Email attribution check");
    assert.equal(entry.actorName, staff.player2.name);
    assert.equal(entry.actorEmail, staff.player2.email);
    assert.notEqual(entry.actorEmail, staff.teamLeader.email);
  });
});
