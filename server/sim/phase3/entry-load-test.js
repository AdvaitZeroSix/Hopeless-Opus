// Phase 3 load test — simultaneous arrival at Phase 3's first node.
//
// Phase 3 has no entry action of its own to stress-test — no registration
// (Phase 1), no login (Phase 2's equivalent burst). Teams who made it this
// far are already authenticated and simply continue straight from Phase 2.
// So the analogous "everyone hits the server at the same moment" burst for
// Phase 3 is every surviving team's client requesting the Phase 3 opening
// screen the instant it unlocks — i.e. GET /api/story/current/me returning
// story node "3_1" (server/story/storyphase3.json's first node) for all of
// them at once.
//
// Like phase2/minigames-load-test.js, this needs a way to get test teams
// positioned at Phase 3's start without actually playing through all of
// Phase 1 and Phase 2 first (which, at current cross-region DB latency,
// would blow the 15-minute JWT token window long before reaching Phase 3).
// So: register teams via the API (setup), seed currentStoryId="3_1"
// directly in MongoDB (setup), then fire the real measured burst — every
// team calling GET /api/story/current/me at once.
//
// Usage:
//   node server/sim/phase3/entry-load-test.js [--users=500] [--base-url=http://localhost:8000]
//
// Env vars (CLI flags take precedence):
//   LOAD_TEST_USERS, LOAD_TEST_BASE_URL, LOAD_TEST_TIMEOUT_MS, NETDATA_URL
//
// Every record this script creates has teamId "P3LOAD-<runId>-<index>".
// Run server/sim/phase3/cleanup-entry-test-data.js afterwards to remove them.

import "dotenv/config";
import mongoose from "mongoose";
import { performance } from "perf_hooks";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { connectDB } from "../../db/db.js";
import User from "../../models/user.js";
import { createRandomTeam } from "../utils/randomTeam.js";
import { computeLatencyStats, formatMs } from "../utils/stats.js";
import { resolveTargetConfig, parseArgs } from "../utils/targetConfig.js";
import { createApiClient } from "../utils/apiClient.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const cliArgs = parseArgs(process.argv.slice(2));

const USER_COUNT = Number(cliArgs.users || process.env.LOAD_TEST_USERS || 500);
const TIMEOUT_MS = Number(cliArgs["timeout-ms"] || process.env.LOAD_TEST_TIMEOUT_MS || 30_000);
const PREFIX = "P3LOAD";
const PHASE3_START_STORY_ID = "3_1";

const { baseUrl, httpsAgent, httpAgent, isIpLiteral, insecureTls, netdataUrl } = resolveTargetConfig(cliArgs, {
  defaultBaseUrl: `http://localhost:${process.env.PORT || 8000}`,
});

const api = createApiClient({ baseUrl, httpsAgent, httpAgent, timeoutMs: TIMEOUT_MS });

const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

async function registerOne(index) {
  const payload = createRandomTeam(runId, index, PREFIX);
  const res = await api.call("post", "/api/users/register", { body: payload });
  return {
    index,
    teamId: payload.teamId,
    ok: res.status === 201,
    token: res.data?.accessToken,
    message: res.data?.message || res.error,
  };
}

async function fetchEntryOne(team) {
  const res = await api.call("get", "/api/story/current/me", { token: team.token });
  const ok = res.status === 200 && res.data?.story?.storyID === PHASE3_START_STORY_ID;
  return {
    index: team.index,
    teamId: team.teamId,
    status: res.status,
    latencyMs: res.latencyMs,
    storyID: res.data?.story?.storyID,
    message:
      res.data?.message ||
      res.error ||
      (ok
        ? undefined
        : res.status === 200
        ? `expected storyID '${PHASE3_START_STORY_ID}', got '${res.data?.story?.storyID}'`
        : `HTTP ${res.status} (no message body)`),
    ok,
  };
}

async function seedTeamsToPhase3(teamIds) {
  if (teamIds.length === 0) return { matched: 0, modified: 0 };
  await connectDB();
  const result = await User.updateMany(
    { teamId: { $in: teamIds } },
    { $set: { currentStoryId: PHASE3_START_STORY_ID } }
  );
  await mongoose.disconnect();
  return { matched: result.matchedCount, modified: result.modifiedCount };
}

async function main() {
  console.log(
    `Phase 3 load test — register ${USER_COUNT} teams, seed them to Phase 3's start, ` +
      `then have them all arrive at the opening node simultaneously`
  );
  console.log(`Target: ${baseUrl}`);
  if (insecureTls) {
    console.log(
      `TLS: certificate hostname validation disabled (${
        isIpLiteral ? "target is a bare IP" : "--insecure-tls"
      }) — do not use this base-url for anything but testing your own infra.`
    );
  }
  console.log(`Run ID: ${runId}`);
  console.log(`Watch live server metrics: ${netdataUrl}`);
  console.log("");

  console.log("--- Setup: registering teams ---");
  const regStart = performance.now();
  const registrations = await Promise.all(Array.from({ length: USER_COUNT }, (_, i) => registerOne(i)));
  const regDurationMs = performance.now() - regStart;
  const registered = registrations.filter((r) => r.ok && r.token);
  const failedReg = registrations.filter((r) => !r.ok || !r.token);
  console.log(`Registered ${registered.length}/${USER_COUNT} teams in ${formatMs(regDurationMs)}`);
  if (failedReg.length > 0) {
    console.log(`WARNING: ${failedReg.length} teams failed to register and will be skipped.`);
    console.log(`  Sample failure reasons: ${failedReg.slice(0, 5).map((r) => r.message).join("; ")}`);
  }

  if (registered.length === 0) {
    console.error("No teams registered successfully — cannot continue. Aborting.");
    process.exit(1);
  }

  console.log(`\n--- Setup: seeding ${registered.length} teams to Phase 3 start (${PHASE3_START_STORY_ID}) in MongoDB ---`);
  const seedStart = performance.now();
  let seedResult;
  try {
    seedResult = await seedTeamsToPhase3(registered.map((r) => r.teamId));
  } catch (err) {
    console.error(
      `MongoDB seeding failed: ${err.message}\n` +
        `This script needs DB write access via MONGO_URI (server/.env) — run it where that resolves ` +
        `to the right database (locally against a local DB, or on the deployment host against production).`
    );
    process.exit(1);
  }
  const seedDurationMs = performance.now() - seedStart;
  console.log(
    `Seeded ${seedResult.modified}/${registered.length} teams in ${formatMs(seedDurationMs)} ` +
      `(matched ${seedResult.matched})`
  );
  if (seedResult.modified < registered.length) {
    console.log(`WARNING: fewer teams were seeded than registered — some may fail the Phase 3 arrival check.`);
  }
  console.log("");

  console.log(
    `--- Burst: ${registered.length} teams requesting Phase 3's opening node simultaneously ---\n`
  );
  const batchStart = performance.now();
  const results = await Promise.all(registered.map((team) => fetchEntryOne(team)));
  const totalDurationMs = performance.now() - batchStart;

  const statusCounts = {};
  const messageCounts = {};
  const successLatencies = [];
  const allLatencies = [];

  for (const r of results) {
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    allLatencies.push(r.latencyMs);
    if (r.ok) {
      successLatencies.push(r.latencyMs);
    } else if (r.message) {
      messageCounts[r.message] = (messageCounts[r.message] || 0) + 1;
    }
  }

  const successCount = results.filter((r) => r.ok).length;
  const failureCount = registered.length - successCount;
  const throughputPerSec = registered.length / (totalDurationMs / 1000);

  const overallStats = computeLatencyStats(allLatencies);
  const successStats = computeLatencyStats(successLatencies);

  console.log("--- Summary ---");
  console.log(`Teams registered + seeded:  ${registered.length}/${USER_COUNT}`);
  console.log(`Arrived at '3_1' (200):     ${successCount}`);
  console.log(`Failed:                     ${failureCount}`);
  console.log(`Total wall time (burst):    ${formatMs(totalDurationMs)}`);
  console.log(`Throughput:                 ${throughputPerSec.toFixed(1)} req/s\n`);

  console.log("--- Status code breakdown ---");
  for (const [status, count] of Object.entries(statusCounts).sort()) {
    const label = status === "0" ? "0 (no response / network error)" : status;
    console.log(`  ${label}: ${count}`);
  }

  if (Object.keys(messageCounts).length > 0) {
    console.log("\n--- Failure reasons ---");
    for (const [message, count] of Object.entries(messageCounts)) {
      console.log(`  ${count}x  ${message}`);
    }
  }

  console.log("\n--- Latency (all requests) ---");
  console.log(
    `  min ${formatMs(overallStats.min)}  avg ${formatMs(overallStats.avg)}  ` +
      `p50 ${formatMs(overallStats.p50)}  p95 ${formatMs(overallStats.p95)}  ` +
      `p99 ${formatMs(overallStats.p99)}  max ${formatMs(overallStats.max)}`
  );

  if (successLatencies.length > 0) {
    console.log("\n--- Latency (successful arrivals only) ---");
    console.log(
      `  min ${formatMs(successStats.min)}  avg ${formatMs(successStats.avg)}  ` +
        `p50 ${formatMs(successStats.p50)}  p95 ${formatMs(successStats.p95)}  ` +
        `p99 ${formatMs(successStats.p99)}  max ${formatMs(successStats.max)}`
    );
  }

  const report = {
    script: "phase3/entry-load-test",
    runId,
    baseUrl,
    netdataUrl,
    requestedUsers: USER_COUNT,
    teamsRegistered: registered.length,
    teamsSeeded: seedResult.modified,
    timestamp: new Date().toISOString(),
    regDurationMs,
    seedDurationMs,
    totalDurationMs,
    throughputPerSec,
    successCount,
    failureCount,
    statusCounts,
    messageCounts,
    latency: { all: overallStats, successfulOnly: successStats },
    results,
  };

  const resultsDir = path.join(__dirname, "results");
  mkdirSync(resultsDir, { recursive: true });
  const outPath = cliArgs.out || path.join(resultsDir, "entry-load-test.json");

  let runs = [];
  if (existsSync(outPath)) {
    try {
      runs = JSON.parse(readFileSync(outPath, "utf8"));
      if (!Array.isArray(runs)) runs = [];
    } catch {
      runs = []; // corrupt or empty file — start fresh rather than crash
    }
  }
  runs.push(report);
  writeFileSync(outPath, JSON.stringify(runs, null, 2));
  console.log(`\nRun appended to ${outPath} (${runs.length} run(s) total)`);
  console.log(
    `\nTo remove the ${registered.length} test teams this run created, run:\n` +
      `  node server/sim/phase3/cleanup-entry-test-data.js`
  );
}

main().catch((err) => {
  console.error("Phase 3 load test crashed:", err);
  process.exit(1);
});
