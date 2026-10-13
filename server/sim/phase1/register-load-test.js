// Phase 1 load test — simultaneous registration.
//
// Fires N team registrations at the server at (as close to) the same
// instant, to answer: "if 500 teams register at once, does the server
// hold up?" Reports latency percentiles and a status-code breakdown.
//
// Usage:
//   node server/sim/phase1/register-load-test.js [--users=500] [--base-url=http://localhost:8000] [--timeout-ms=30000]
//
// Env vars (CLI flags take precedence):
//   LOAD_TEST_USERS, LOAD_TEST_BASE_URL, LOAD_TEST_TIMEOUT_MS, NETDATA_URL
//
// If you have Netdata running on the target host (see
// server/docs/sim/netdata-monitoring.md), pass --netdata-url (or set
// NETDATA_URL) and the script prints the dashboard link up front so you can
// watch CPU/memory/network live while the run fires. Defaults to the
// target host on port 19999, Netdata's standard port.
//
// Every record this script creates has teamId "LOADTEST-<runId>-<index>".
// Run server/sim/phase1/cleanup-load-test-data.js afterwards to remove them.

import axios from "axios";
import https from "https";
import { performance } from "perf_hooks";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { createRandomTeam } from "../utils/randomTeam.js";
import { computeLatencyStats, formatMs } from "../utils/stats.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = {};
  for (const raw of argv) {
    const match = /^--([^=]+)=(.*)$/.exec(raw);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

const cliArgs = parseArgs(process.argv.slice(2));

const USER_COUNT = Number(cliArgs.users || process.env.LOAD_TEST_USERS || 500);
const TIMEOUT_MS = Number(cliArgs["timeout-ms"] || process.env.LOAD_TEST_TIMEOUT_MS || 30_000);
const RAW_BASE_URL = (
  cliArgs["base-url"] ||
  process.env.LOAD_TEST_BASE_URL ||
  `http://localhost:${process.env.PORT || 8000}`
).replace(/\/$/, "");

let BASE_URL_PARSED;
try {
  BASE_URL_PARSED = new URL(RAW_BASE_URL);
} catch {
  console.error(
    `Invalid --base-url "${RAW_BASE_URL}" — it needs a scheme, e.g. ` +
      `--base-url=https://13.55.30.233 or --base-url=http://localhost:8000`
  );
  process.exit(1);
}
const BASE_URL = RAW_BASE_URL;
const REGISTER_URL = `${BASE_URL}/api/users/register`;

// A TLS cert can only ever validate against a domain name, never a bare IP
// (there's no hostname to put in its SAN list). Hitting the server by raw
// IP over HTTPS will always fail ERR_TLS_CERT_ALTNAME_INVALID otherwise —
// that's a cert/hostname mismatch, not a sign the server is down or
// overloaded. Auto-relax cert validation when the target is a literal IP;
// --insecure-tls=false forces strict validation back on, --insecure-tls=true
// forces it off even against a domain (e.g. a self-signed staging cert).
const IS_IP_LITERAL = /^\d{1,3}(\.\d{1,3}){3}$/.test(BASE_URL_PARSED.hostname);
const INSECURE_TLS =
  cliArgs["insecure-tls"] !== undefined
    ? cliArgs["insecure-tls"] !== "false"
    : IS_IP_LITERAL;
const httpsAgent = INSECURE_TLS ? new https.Agent({ rejectUnauthorized: false }) : undefined;

const NETDATA_URL = cliArgs["netdata-url"]
  ? cliArgs["netdata-url"].replace(/\/$/, "")
  : process.env.NETDATA_URL
  ? process.env.NETDATA_URL.replace(/\/$/, "")
  : `http://${BASE_URL_PARSED.hostname}:19999`;

const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

async function registerOne(index) {
  const payload = createRandomTeam(runId, index);
  const start = performance.now();

  try {
    const res = await axios.post(REGISTER_URL, payload, {
      timeout: TIMEOUT_MS,
      validateStatus: () => true, // never throw on 4xx/5xx — we want to count them
      httpsAgent,
      // Do NOT follow redirects. axios/follow-redirects downgrades POST to
      // GET on a 301/302 (only 307/308 preserve method) — if the target
      // redirects http->https (e.g. an Nginx front door), silently
      // following it would re-send as GET and land on an unrelated route
      // (here, GET /:id, which requires auth), producing a confusing 401
      // that has nothing to do with registration actually working or not.
      // Surfacing the raw 301 instead makes a bad --base-url obvious.
      maxRedirects: 0,
    });
    const latencyMs = performance.now() - start;
    const ok = res.status === 201;
    const isRedirect = res.status >= 300 && res.status < 400;
    return {
      index,
      teamId: payload.teamId,
      status: res.status,
      latencyMs,
      message:
        res.data?.message ||
        (isRedirect
          ? `Redirected to ${res.headers?.location} — rerun with --base-url pointed at that origin instead`
          : ok
          ? undefined
          : `HTTP ${res.status} (no message body)`),
      ok,
    };
  } catch (err) {
    const latencyMs = performance.now() - start;
    return {
      index,
      teamId: payload.teamId,
      status: 0, // 0 = request never got a response (network error, timeout, ECONNREFUSED)
      latencyMs,
      message: err.code || err.message,
      ok: false,
    };
  }
}

async function main() {
  console.log(`Phase 1 load test — register ${USER_COUNT} teams simultaneously`);
  console.log(`Target: POST ${REGISTER_URL}`);
  if (INSECURE_TLS) {
    console.log(
      `TLS: certificate hostname validation disabled (${
        IS_IP_LITERAL ? "target is a bare IP" : "--insecure-tls"
      }) — do not use this base-url for anything but testing your own infra.`
    );
  }
  console.log(`Run ID: ${runId}`);
  if (NETDATA_URL) {
    console.log(`Watch live server metrics: ${NETDATA_URL}`);
  }
  console.log("");

  const batchStart = performance.now();
  const results = await Promise.all(
    Array.from({ length: USER_COUNT }, (_, i) => registerOne(i))
  );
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
  const failureCount = USER_COUNT - successCount;
  const throughputPerSec = USER_COUNT / (totalDurationMs / 1000);

  const overallStats = computeLatencyStats(allLatencies);
  const successStats = computeLatencyStats(successLatencies);

  console.log("--- Summary ---");
  console.log(`Total requests:   ${USER_COUNT}`);
  console.log(`Succeeded (201):  ${successCount}`);
  console.log(`Failed:           ${failureCount}`);
  console.log(`Total wall time:  ${formatMs(totalDurationMs)}`);
  console.log(`Throughput:       ${throughputPerSec.toFixed(1)} req/s\n`);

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
    console.log("\n--- Latency (successful registrations only) ---");
    console.log(
      `  min ${formatMs(successStats.min)}  avg ${formatMs(successStats.avg)}  ` +
        `p50 ${formatMs(successStats.p50)}  p95 ${formatMs(successStats.p95)}  ` +
        `p99 ${formatMs(successStats.p99)}  max ${formatMs(successStats.max)}`
    );
  }

  const report = {
    script: "phase1/register-load-test",
    runId,
    baseUrl: BASE_URL,
    netdataUrl: NETDATA_URL,
    requestedUsers: USER_COUNT,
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
  const outPath = cliArgs.out || path.join(resultsDir, "register-load-test.json");

  // One file for all runs: an array of per-run reports, appended to on
  // every invocation instead of overwritten or split into new files.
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
    `\nTo remove the ${successCount} test teams this run created, run:\n` +
      `  node server/sim/phase1/cleanup-load-test-data.js`
  );
}

main().catch((err) => {
  console.error("Load test crashed:", err);
  process.exit(1);
});
