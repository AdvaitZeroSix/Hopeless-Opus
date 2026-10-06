import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
process.env.NODE_ENV = 'test';
const { default: app } = await import('../app.js');
const { default: User } = await import('../models/user.js');
const { hashPassword, comparePassword } = await import('../utils/password.js');

test('game registrations appear in the shared admin directory and counts', { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'registration_test' });
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const member = (name, suffix) => ({ name, delegateId: `D-${suffix}`, email: `${suffix}@example.test`, phone: '9999999999', registrationNumber: `R-${suffix}`, institute: 'Test Institute' });
  const password = crypto.randomBytes(16).toString('hex');
  const admin = await User.create({ teamId: 'OPERATIONS', role: 'admin', teamLeader: member('Event Admin', 'admin'), password: await hashPassword(password) });
  await User.init();

  async function request(path, { method = 'GET', token, body } = {}) {
    const response = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: response.status, data: await response.json() };
  }
  const staff = await request('/users/login', { method: 'POST', body: { email: admin.teamLeader.email, password } });
  assert.equal(staff.status, 200);
  const adminRequest = (path) => request(`/admin${path}`, { token: staff.data.accessToken });
  const before = (await adminRequest('/analytics')).data;
  const payload = { teamId: 'REGISTERED-THROUGH-GAME', teamLeader: member('New Team Leader', 'registered-lead'), player2: member('New Second Player', 'registered-second'), password: crypto.randomBytes(16).toString('hex') };
  const registration = await request('/users/register', { method: 'POST', body: payload });
  assert.equal(registration.status, 201);
  const directory = await adminRequest(`/teams?search=${encodeURIComponent(payload.player2.email)}`);
  assert.equal(directory.status, 200);
  assert.equal(directory.data.total, 1);
  const registered = directory.data.teams[0];
  assert.equal(registered._id, registration.data.user._id);
  assert.equal(registered.teamId, payload.teamId);
  assert.deepEqual(registered.teamLeader, payload.teamLeader);
  assert.deepEqual(registered.player2, payload.player2);
  assert.equal(registered.currentStoryId, '01a');
  assert.equal(registered.password, undefined);
  const counts = (await adminRequest('/analytics')).data;
  assert.equal(counts.teams, before.teams + 1);
  assert.equal(counts.players, before.players + 2);
  const saved = await User.findById(registered._id);
  assert.notEqual(saved.password, payload.password);
  assert.equal(await comparePassword(payload.password, saved.password), true);
  assert.equal((await request('/admin/teams', { token: registration.data.accessToken })).status, 403);
  for (const player of [payload.teamLeader, payload.player2]) {
    const login = await request('/users/login', { method: 'POST', body: { email: player.email, password: payload.password } });
    assert.equal(login.status, 200);
    assert.equal(login.data.user._id, registered._id);
  }
});
