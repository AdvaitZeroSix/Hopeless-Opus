import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
process.env.NODE_ENV = 'test';
const { default: app } = await import('../app.js');
const { default: User } = await import('../models/user.js');
const { default: GameControl } = await import('../models/gameControl.js');
const { hashPassword, comparePassword } = await import('../utils/password.js');

test('game registrations appear in the shared admin directory and counts', { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'registration_test' });
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const member = (name, suffix) => ({ name, delegateId: `D-${suffix}`, email: `${suffix}@example.test`, phone: '9999999999', registrationNumber: `R-${suffix}`, institute: 'Test Institute' });
  // Open registration keeps only name/email/phone; teamId is server-generated and delegateId/registrationNumber/institute are dropped. See docs/OPEN-REGISTRATION.md.
  const acceptedMember = ({ name, email, phone }) => ({ name, email, phone });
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
  assert.match(registered.teamId, /^TEAM\d{5}$/); // server-generated, never the client-supplied teamId
  assert.notEqual(registered.teamId, payload.teamId);
  assert.deepEqual(registered.teamLeader, acceptedMember(payload.teamLeader));
  assert.deepEqual(registered.player2, acceptedMember(payload.player2));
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
  const player = await request('/users/login', { method: 'POST', body: { email: payload.teamLeader.email, password: payload.password } });
  const playerToken = player.data.accessToken;
  const catalog = await adminRequest('/nodes');
  assert.ok(catalog.data.nodes.some((node) => node.storyId === '2_MG8'));
  assert.ok((await adminRequest('/analytics')).data.games.some((game) => game.id === 'MG8' && game.storyIds.includes('2_MG8')));
  await User.updateOne({ _id: saved._id }, { $set: { currentStoryId: '2_MG8' } });
  assert.equal((await request('/story/current/me', { token: playerToken })).status, 423);
  // Phase 2 regression fixtures represent a qualified team in an opened phase.
  await User.updateOne({ _id: saved._id }, { $set: { 'phaseAccess.2': true, 'phaseCompletion.1': new Date() } });
  await GameControl.create({ _id: 'global', phases: { 1: { open: true }, 2: { open: true }, 3: { open: false } } });
  const levelEnd = await request('/story/level-end', { method: 'POST', token: playerToken, body: { storyId: '2_MG8', success: true } });
  assert.equal(levelEnd.status, 200);
  assert.equal(levelEnd.data.nextStory.storyID, '2_1002a');
  await User.updateOne({ _id: saved._id }, { $set: { currentStoryId: '2_3G', inventory: { clue: true, pillars: { materials: true, knowledge: true, power: false } } } });
  const current = await request('/story/current/me', { token: playerToken });
  assert.deepEqual(current.data.story.nextID, ['2_MG11']);
  const next = await request('/story/current/choice', { method: 'POST', token: playerToken, body: { storyId: '2_3G', choiceIndex: 0 } });
  assert.equal(next.status, 200);
  assert.equal(next.data.nextStory, null); // landing on a minigame node returns `minigame`, not `nextStory`
  assert.equal(next.data.minigame.id, '2_MG11');
  assert.equal(next.data.userState.inventory.clue, true);
  await User.updateOne({ _id: saved._id }, { $set: { currentStoryId: '2_4m_m' } });
  const ending = await request('/story/current/choice', { method: 'POST', token: playerToken, body: { storyId: '2_4m_m', choiceIndex: 0 } });
  assert.equal(ending.status, 200);
  assert.equal(ending.data.nextStory.storyID, '2_4n_m');
  assert.equal(ending.data.userState.inventory.pillars.power, true);
  assert.deepEqual(ending.data.nextStory.nextID, ['2_501']);
});

test('a team can register with a single player', { timeout: 90000 }, async (t) => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'solo_registration_test' });
  const server = await new Promise((resolve) => { const listener = app.listen(0, '127.0.0.1', () => resolve(listener)); });
  t.after(async () => { await new Promise((resolve) => server.close(resolve)); await mongoose.disconnect(); await mongo.stop(); });
  await User.init();
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const register = async (body) => {
    const response = await fetch(`${base}/users/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  };
  const leader = (suffix) => ({ name: 'Solo Player', delegateId: `D-${suffix}`, email: `${suffix}@example.test`, phone: '9999999999', registrationNumber: `R-${suffix}`, institute: 'Test Institute' });
  const password = crypto.randomBytes(16).toString('hex');

  // Two solo teams in a row also prove the sparse player2 indexes allow many one-player teams.
  for (const suffix of ['solo-one', 'solo-two']) {
    const solo = await register({ teamId: suffix.toUpperCase(), teamLeader: leader(suffix), password });
    assert.equal(solo.status, 201);
    const saved = await User.findById(solo.data.user._id).lean();
    assert.equal(saved.player2, undefined);
  }
  const login = await fetch(`${base}/users/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'solo-one@example.test', password }) });
  assert.equal(login.status, 200);

  // A partly filled second player could never log in, so it is rejected outright.
  const partial = await register({ teamId: 'PARTIAL-PLAYER-TWO', teamLeader: leader('partial-lead'), player2: { phone: '8888888888' }, password });
  assert.equal(partial.status, 400);
  assert.equal(await User.countDocuments({ teamId: 'PARTIAL-PLAYER-TWO' }), 0);
});
