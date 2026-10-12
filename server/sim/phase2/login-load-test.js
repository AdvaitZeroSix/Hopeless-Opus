// Phase 2 load test — simultaneous login burst.
//
// Phase 2 has no registration step of its own: teams already registered in
// Phase 1, and the ~15% who survive elimination carry over. The analogous
// "everyone hits one auth endpoint at once" moment for Phase 2 is logging
// back in when Phase 2 opens — same bcrypt.compare + JWT-issuance code
// path that was the actual bottleneck in Phase 1's registration test.
//
// This script is self-contained: it first registers N teams (a setup
// phase, NOT part of the measured results), then fires N simultaneous
// POST /api/users/login calls using those teams' real credentials. That
// second wave is what gets measured and reported, mirroring
// phase1/register-load-test.js's report shape.
//
// Usage:
//   node server/sim/phase2/login-load-test.js [--users=500] [--base-url=http://localhost:8000] [--timeout-ms=30000]
//
// Env vars (CLI flags take precedence):
//   LOAD_TEST_USERS, LOAD_TEST_BASE_URL, LOAD_TEST_TIMEOUT_MS, NETDATA_URL
//
// Every record this script creates has teamId "P2LOGIN-<runId>-<index>".
// Run server/sim/phase2/cleanup-login-test-data.js afterwards to remove them.

import { performance } from "perf_hooks";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { createRandomTeam } from "../utils/randomTeam.js";
import { computeLatencyStats, formatMs } from "../utils/stats.js";
import { resolveTargetConfig, parseArgs } from "../utils/targetConfig.js";
import { createApiClient } from "../utils/apiClient.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const cliArgs = parseArgs(process.argv.slice(2));

const USER_COUNT = Number(cliArgs.users || process.env.LOAD_TEST_USERS || 500);
const TIMEOUT_MS = Number(cliArgs["timeout-ms"] || process.env.LOAD_TEST_TIMEOUT_MS || 30_000);
const PREFIX = "P2LOGIN";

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
    password: payload.password,
    ok: res.status === 201,
    status: res.status,
    message: res.data?.message || res.error,
  };
}

async function loginOne(team) {
  const res = await api.call("post", "/api/users/login", {
    body: { email: team.teamId, password: team.password },
  });
  const ok = res.status === 200;
  return {
    index: team.index,
    teamId: team.teamId,
    status: res.status,
    latencyMs: res.latencyMs,
    message: res.data?.message || res.error || (ok ? undefined : `HTTP ${res.status} (no message body)`),
    ok,
  };
}

async function main() {
  console.log(
    `Phase 2 load test — register ${USER_COUNT} teams (setup), then log them all in simultaneously`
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

  console.log("--- Setup: registering teams (not part of the measured login burst) ---");
  const setupStart = performance.now();
  const registrations = await Promise.all(Array.from({ length: USER_COUNT }, (_, i) => registerOne(i)));
  const setupDurationMs = performance.now() - setupStart;
  const registered = registrations.filter((r) => r.ok);
  const failedSetup = registrations.filter((r) => !r.ok);
  console.log(`Registered ${registered.length}/${USER_COUNT} teams in ${formatMs(setupDurationMs)}`);
  if (failedSetup.length > 0) {
    console.log(`WARNING: ${failedSetup.length} teams failed to register and will be skipped in the login burst.`);
    console.log(`  Sample failure reasons: ${failedSetup.slice(0, 5).map((r) => r.message).join("; ")}`);
  }
  console.log("");

  if (registered.length === 0) {
    console.error("No teams registered successfully — cannot run the login burst. Aborting.");
    process.exit(1);
  }

  console.log(`--- Login burst: ${registered.length} teams logging in simultaneously ---\n`);
  const batchStart = performance.now();
  const results = await Promise.all(registered.map((team) => loginOne(team)));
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
  console.log(`Teams registered (setup):  ${registered.length}/${USER_COUNT}`);
  console.log(`Logins succeeded (200):    ${successCount}`);
  console.log(`Logins failed:             ${failureCount}`);
  console.log(`Total wall time (login):   ${formatMs(totalDurationMs)}`);
  console.log(`Throughput:                ${throughputPerSec.toFixed(1)} req/s\n`);

  console.log("--- Status code breakdown (login) ---");
  for (const [status, count] of Object.entries(statusCounts).sort()) {
    const label = status === "0" ? "0 (no response / network error)" : status;
    console.log(`  ${label}: ${count}`);
  }

  if (Object.keys(messageCounts).length > 0) {
    console.log("\n--- Failure reasons (login) ---");
    for (const [message, count] of Object.entries(messageCounts)) {
      console.log(`  ${count}x  ${message}`);
    }
  }

  console.log("\n--- Latency (all login requests) ---");
  console.log(
    `  min ${formatMs(overallStats.min)}  avg ${formatMs(overallStats.avg)}  ` +
      `p50 ${formatMs(overallStats.p50)}  p95 ${formatMs(overallStats.p95)}  ` +
      `p99 ${formatMs(overallStats.p99)}  max ${formatMs(overallStats.max)}`
  );

  if (successLatencies.length > 0) {
    console.log("\n--- Latency (successful logins only) ---");
    console.log(
      `  min ${formatMs(successStats.min)}  avg ${formatMs(successStats.avg)}  ` +
        `p50 ${formatMs(successStats.p50)}  p95 ${formatMs(successStats.p95)}  ` +
        `p99 ${formatMs(successStats.p99)}  max ${formatMs(successStats.max)}`
    );
  }

  const report = {
    script: "phase2/login-load-test",
    runId,
    baseUrl,
    netdataUrl,
    requestedUsers: USER_COUNT,
    teamsRegistered: registered.length,
    setupDurationMs,
    timestamp: new Date().toISOString(),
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
  const outPath = cliArgs.out || path.join(resultsDir, "login-load-test.json");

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
      `  node server/sim/phase2/cleanup-login-test-data.js`
  );
}

main().catch((err) => {
  console.error("Login load test crashed:", err);
  process.exit(1);
});
