// Phase 2 minigames load test — N teams (default 250) play through the
// Phase 2 story (server/story/storyphase2.json) and its minigames
// (2_MG8, 2_MG9A-F, 2_MG10, 2_MG11, 2_MG12, 2_MG13) simultaneously.
//
// Like Phase 1's script, this does NOT hardcode the story graph — it
// drives the real API, picking a random choiceIndex at every branch and
// playing whatever minigame it's told to reach with a randomized win/lose
// outcome. Phase 2's graph is more complex than Phase 1's: node "2_1004c"
// forks a team into playing either {2_MG9A, 2_MG9B, 2_MG9C} or
// {2_MG9D, 2_MG9E, 2_MG9F} (never both), then node "2_1013j" lets a team
// tackle the materials/knowledge/power "pillars" (each guarding one of
// 2_MG10/2_MG11/2_MG12) in any order, and 2_MG13 is optional — skippable
// via a choice at node "2_513". The script doesn't know any of this by
// name; it just follows whatever nextID/choice the live server returns.
//
// IMPORTANT: a freshly registered team's currentStoryId defaults to "01a"
// (Phase 1's start) — reaching Phase 2 normally requires actually
// finishing Phase 1. To test Phase 2 specifically without replaying all of
// Phase 1 for every simulated team (which, at current cross-region DB
// latency, would likely exceed the 15-minute JWT token window before even
// reaching Phase 2), this script seeds each test team's currentStoryId
// directly in MongoDB to Phase 2's start node right after registering.
// That means it needs DB write access via MONGO_URI (server/.env) — same
// requirement the cleanup scripts already have. Run it locally against a
// local DB, or on the deployment host itself against production.
//
// The server also now gates every story/minigame call behind
// assertPhaseAccess(): a team needs phaseAccess.2=true (which this script's
// seeding step sets, scoped to its own test teams) AND Phase 2 must be
// globally open (GameControl.phases.2.open — NOT touched by default; relies
// on Phase 2 already being open in production, same as for any real team
// currently playing. Pass --open-phase-globally=true to force it open
// locally if no admin action has done so in your dev DB yet — this flag
// affects every team, not just test ones, so only use it against a local/
// non-production database).
//
// Usage:
//   node server/sim/phase2/minigames-load-test.js [--users=250] [--base-url=http://localhost:8000] [--win-rate=0.5]
//
// Env vars (CLI flags take precedence):
//   LOAD_TEST_USERS, LOAD_TEST_BASE_URL, LOAD_TEST_TIMEOUT_MS, NETDATA_URL
//
// Every record this script creates has teamId "P2MGTEST-<runId>-<index>".
// Run server/sim/phase2/cleanup-minigame-test-data.js afterwards to remove them.

import "dotenv/config";
import mongoose from "mongoose";
import { performance } from "perf_hooks";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { connectDB } from "../../db/db.js";
import User from "../../models/user.js";
import GameControl from "../../models/gameControl.js";
import { createRandomTeam } from "../utils/randomTeam.js";
import { computeLatencyStats, formatMs } from "../utils/stats.js";
import { resolveTargetConfig, parseArgs } from "../utils/targetConfig.js";
import { createApiClient } from "../utils/apiClient.js";
import { isMinigameId } from "../utils/storyHelpers.js";
// Authoritative definition of "Phase 2 ending" straight from the server's
// own service module, not a client-side guess — this correctly includes
// "2_519a" (Phase 2's official end node), which still has a non-empty
// nextID (it bridges to Phase 3's "3_1"). A naive "nextID.length === 0"
// check would miss it and this script would try to advance past it,
// which requires Phase 3 access this script deliberately never sets up.
import { isPhaseEnding } from "../../services/storyContent.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const cliArgs = parseArgs(process.argv.slice(2));

const USER_COUNT = Number(cliArgs.users || process.env.LOAD_TEST_USERS || 250);
const TIMEOUT_MS = Number(cliArgs["timeout-ms"] || process.env.LOAD_TEST_TIMEOUT_MS || 30_000);
const WIN_RATE = Math.min(1, Math.max(0, Number(cliArgs["win-rate"] ?? 0.5)));
// Phase 2 has 180 story nodes; a full playthrough (pre-fork spine + one
// MG9 family + all 3 pillar sub-quests + the MG13 gate + an ending) is a
// large fraction of that. 300 is a generous safety cap against a
// traversal bug becoming an infinite loop, not an expected normal count.
const MAX_STEPS = Number(cliArgs["max-steps"] || 300);
// Opt-in only: upserts GameControl.phases.2.open = true, a GLOBAL flag
// that affects every real team, not just this run's test teams. Off by
// default — the seeding step only sets phaseAccess.2 (scoped per test
// team), relying on Phase 2 already being open in production, same as it
// would be for any real team currently playing. Useful locally when no
// admin has opened Phase 2 in your dev GameControl doc yet.
const OPEN_PHASE_GLOBALLY = cliArgs["open-phase-globally"] === "true";

const PREFIX = "P2MGTEST";
const PHASE2_START_STORY_ID = "2_1001";

// Every team is expected to play exactly these 5 minigames (MG8, MG10,
// MG11, MG12, plus exactly 3 of the 6 MG9 variants) — MG13 is optional,
// skippable via a story choice, so it's deliberately not in this set.
const MANDATORY_SINGLE_MINIGAMES = ["2_MG8", "2_MG10", "2_MG11", "2_MG12"];
const MG9_VARIANTS = ["2_MG9A", "2_MG9B", "2_MG9C", "2_MG9D", "2_MG9E", "2_MG9F"];

const { baseUrl, httpsAgent, httpAgent, isIpLiteral, insecureTls, netdataUrl } = resolveTargetConfig(cliArgs, {
  defaultBaseUrl: `http://localhost:${process.env.PORT || 8000}`,
});

const api = createApiClient({ baseUrl, httpsAgent, httpAgent, timeoutMs: TIMEOUT_MS });

const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function randomIndex(lengthExclusive) {
  return Math.floor(Math.random() * lengthExclusive);
}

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

// Plays one simulated team through Phase 2's story + minigames, starting
// from wherever currentStoryId already points (expected to be
// PHASE2_START_STORY_ID, set by the DB seeding step before this runs).
// Stops when the team leaves Phase 2's "2_" story-ID namespace (e.g. an
// ending that bridges to Phase 3's "3_1", which isn't this script's
// scope) or hits a node with no further nextID (a non-bridging ending).
async function playTeam(team) {
  const { index, teamId, token } = team;
  const steps = []; // kept only for failed teams, to aid debugging
  const minigamesPlayed = [];
  const teamStart = performance.now();
  let currentId = null;

  function finish(ok, failureReason) {
    return {
      index,
      teamId,
      ok,
      failureReason,
      minigamesPlayed,
      finalStoryId: currentId,
      totalLatencyMs: performance.now() - teamStart,
      steps: ok ? undefined : steps,
    };
  }

  function recordStep(stage, result) {
    steps.push({
      stage,
      status: result.status,
      latencyMs: result.latencyMs,
      message: result.data?.message || result.error,
    });
    return result;
  }

  function describeFailure(result, fallback) {
    return result.data?.message || result.error || `HTTP ${result.status}` || fallback;
  }

  const startRes = recordStep("story:current/me", await api.call("get", "/api/story/current/me", { token }));
  if (!startRes.ok || !startRes.data?.story) {
    return finish(false, `could not fetch starting story node: ${describeFailure(startRes, "no story in response")}`);
  }
  let node = startRes.data.story;
  currentId = node.storyID;

  if (!currentId.startsWith("2_")) {
    return finish(
      false,
      `team did not start in Phase 2 (currentStoryId='${currentId}') — DB seeding to ${PHASE2_START_STORY_ID} likely did not take effect`
    );
  }

  let reachedEnd = false;

  for (let step = 0; step < MAX_STEPS; step++) {
    if (isMinigameId(currentId)) {
      const minigameId = currentId; // exact casing as given by the server

      const mgStartRes = recordStep(
        `minigame:start:${minigameId}`,
        await api.call("post", "/api/minigames/start", { token, body: { minigameId } })
      );
      if (!mgStartRes.ok) {
        return finish(false, `minigame start failed (${minigameId}): ${describeFailure(mgStartRes)}`);
      }

      const won = Math.random() < WIN_RATE;

      const mgCompleteRes = recordStep(
        `minigame:complete:${minigameId}`,
        await api.call("post", "/api/minigames/complete", { token, body: { minigameId, won } })
      );
      if (!mgCompleteRes.ok) {
        return finish(false, `minigame complete failed (${minigameId}): ${describeFailure(mgCompleteRes)}`);
      }
      minigamesPlayed.push({
        minigameId,
        won,
        score: mgCompleteRes.data?.score,
        totalPoints: mgCompleteRes.data?.totalPoints,
      });

      const levelEndRes = recordStep(
        `story:level-end:${minigameId}`,
        await api.call("post", "/api/story/level-end", { token, body: { storyId: minigameId, success: won } })
      );
      if (!levelEndRes.ok || !levelEndRes.data?.nextStory) {
        return finish(false, `level-end failed after ${minigameId}: ${describeFailure(levelEndRes, "no nextStory returned")}`);
      }

      node = levelEndRes.data.nextStory;
      currentId = node.storyID;
      continue;
    }

    if (isPhaseEnding(currentId, 2)) {
      // A Phase 2 ending — including "2_519a", which still has a nextID
      // (it bridges to Phase 3's "3_1"). Stop here rather than advancing
      // past it: that would need Phase 3 access, out of this script's scope.
      reachedEnd = true;
      break;
    }

    if (!node?.nextID || node.nextID.length === 0) {
      // Defensive fallback — should already be caught by isPhaseEnding
      // above, since phaseEndingIds(2) includes every empty-nextID node.
      reachedEnd = true;
      break;
    }

    const choiceIndex = node.nextID.length > 1 ? randomIndex(node.nextID.length) : 0;

    const choiceRes = recordStep(
      `story:choice:${currentId}`,
      await api.call("post", "/api/story/current/choice", { token, body: { storyId: currentId, choiceIndex } })
    );
    if (!choiceRes.ok) {
      return finish(false, `story choice failed at '${currentId}': ${describeFailure(choiceRes)}`);
    }

    if (choiceRes.data?.minigame?.id) {
      currentId = choiceRes.data.minigame.id;
      node = null;
    } else if (choiceRes.data?.nextStory) {
      node = choiceRes.data.nextStory;
      currentId = node.storyID;
    } else {
      return finish(false, `story choice at '${currentId}' returned neither a minigame nor a nextStory`);
    }
  }

  if (!reachedEnd) {
    return finish(false, `did not reach an end within ${MAX_STEPS} steps (stuck at '${currentId}') — possible traversal bug`);
  }

  const playedIds = new Set(minigamesPlayed.map((m) => m.minigameId.toUpperCase()));
  const missingMandatory = MANDATORY_SINGLE_MINIGAMES.filter((id) => !playedIds.has(id));
  const mg9Played = MG9_VARIANTS.filter((id) => playedIds.has(id));
  if (missingMandatory.length > 0 || mg9Played.length !== 3) {
    return finish(
      false,
      `reached an end but mandatory minigames incomplete — missing: [${missingMandatory.join(
        ", "
      )}], MG9 variants played: [${mg9Played.join(", ")}] (expected exactly 3)`
    );
  }

  return finish(true, null);
}

async function seedTeamsToPhase2(teamIds) {
  if (teamIds.length === 0) return { matched: 0, modified: 0 };
  await connectDB();

  if (OPEN_PHASE_GLOBALLY) {
    console.log("--open-phase-globally set: forcing GameControl.phases.2.open = true (affects EVERY team, not just test teams).");
    await GameControl.findOneAndUpdate(
      { _id: "global" },
      { $set: { "phases.2.open": true } },
      { upsert: true, setDefaultsOnInsert: true }
    );
  }

  const result = await User.updateMany(
    { teamId: { $in: teamIds } },
    // "phaseAccess.2: true" is required in addition to currentStoryId: the
    // server now gates every story/minigame call behind assertPhaseAccess(),
    // which checks both that this team was "selected" for Phase 2
    // (phaseAccess.2) AND that Phase 2 is globally open
    // (GameControl.phases.2.open — not touched here unless
    // --open-phase-globally was passed; relies on Phase 2 already being
    // open in production, same as it would be for any real team playing
    // right now).
    { $set: { currentStoryId: PHASE2_START_STORY_ID, "phaseAccess.2": true } }
  );
  await mongoose.disconnect();
  return { matched: result.matchedCount, modified: result.modifiedCount };
}

async function main() {
  console.log(
    `Phase 2 minigames load test — ${USER_COUNT} teams register, get seeded to Phase 2's start, ` +
      `then play through minigames 8-13 simultaneously`
  );
  console.log(`Target: ${baseUrl}`);
  if (insecureTls) {
    console.log(
      `TLS: certificate hostname validation disabled (${
        isIpLiteral ? "target is a bare IP" : "--insecure-tls"
      }) — do not use this base-url for anything but testing your own infra.`
    );
  }
  console.log(`Win rate: ${(WIN_RATE * 100).toFixed(0)}% per minigame (randomized independently per team/minigame)`);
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

  console.log(`\n--- Setup: seeding ${registered.length} teams to Phase 2 start (${PHASE2_START_STORY_ID}) in MongoDB ---`);
  const seedStart = performance.now();
  let seedResult;
  try {
    seedResult = await seedTeamsToPhase2(registered.map((r) => r.teamId));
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
    console.log(`WARNING: fewer teams were seeded than registered — some may fail the Phase 2 start check.`);
  }
  console.log("");

  console.log(`--- Burst: ${registered.length} teams playing through Phase 2 minigames 8-13 simultaneously ---\n`);
  const batchStart = performance.now();
  const results = await Promise.all(registered.map((team) => playTeam(team)));
  const totalDurationMs = performance.now() - batchStart;

  const successCount = results.filter((r) => r.ok).length;
  const failureCount = registered.length - successCount;

  const failureReasons = {};
  for (const r of results) {
    if (!r.ok && r.failureReason) {
      failureReasons[r.failureReason] = (failureReasons[r.failureReason] || 0) + 1;
    }
  }

  const perMinigame = {};
  for (const r of results) {
    for (const mg of r.minigamesPlayed) {
      const key = mg.minigameId.toUpperCase();
      if (!perMinigame[key]) perMinigame[key] = { played: 0, won: 0, totalScore: 0 };
      perMinigame[key].played += 1;
      if (mg.won) perMinigame[key].won += 1;
      if (typeof mg.score === "number") perMinigame[key].totalScore += mg.score;
    }
  }

  const latencyStats = computeLatencyStats(results.map((r) => r.totalLatencyMs));
  const successLatencyStats = computeLatencyStats(results.filter((r) => r.ok).map((r) => r.totalLatencyMs));

  console.log("--- Summary ---");
  console.log(`Teams registered + seeded: ${registered.length}/${USER_COUNT}`);
  console.log(`Completed Phase 2 MGs:     ${successCount}`);
  console.log(`Failed:                    ${failureCount}`);
  console.log(`Total wall time (burst):   ${formatMs(totalDurationMs)}\n`);

  if (Object.keys(failureReasons).length > 0) {
    console.log("--- Failure reasons ---");
    for (const [reason, count] of Object.entries(failureReasons)) {
      console.log(`  ${count}x  ${reason}`);
    }
    console.log("");
  }

  console.log("--- Per-minigame results (across teams that reached each one) ---");
  for (const id of ["2_MG8", "2_MG9A", "2_MG9B", "2_MG9C", "2_MG9D", "2_MG9E", "2_MG9F", "2_MG10", "2_MG11", "2_MG12", "2_MG13"]) {
    const s = perMinigame[id];
    if (!s) {
      console.log(`  ${id}: not reached by any team`);
      continue;
    }
    const avgScore = s.played ? (s.totalScore / s.played).toFixed(1) : "0";
    const winPct = s.played ? ((s.won / s.played) * 100).toFixed(0) : "0";
    console.log(`  ${id}: played ${s.played}, won ${s.won} (${winPct}%), avg score ${avgScore}`);
  }

  console.log("\n--- Time to complete Phase 2 minigame playthrough per team (all teams) ---");
  console.log(
    `  min ${formatMs(latencyStats.min)}  avg ${formatMs(latencyStats.avg)}  ` +
      `p50 ${formatMs(latencyStats.p50)}  p95 ${formatMs(latencyStats.p95)}  ` +
      `p99 ${formatMs(latencyStats.p99)}  max ${formatMs(latencyStats.max)}`
  );
  if (successLatencyStats.count > 0) {
    console.log("\n--- Time to complete (successful teams only) ---");
    console.log(
      `  min ${formatMs(successLatencyStats.min)}  avg ${formatMs(successLatencyStats.avg)}  ` +
        `p50 ${formatMs(successLatencyStats.p50)}  p95 ${formatMs(successLatencyStats.p95)}  ` +
        `p99 ${formatMs(successLatencyStats.p99)}  max ${formatMs(successLatencyStats.max)}`
    );
  }

  const report = {
    script: "phase2/minigames-load-test",
    runId,
    baseUrl,
    netdataUrl,
    requestedUsers: USER_COUNT,
    teamsRegistered: registered.length,
    teamsSeeded: seedResult.modified,
    winRate: WIN_RATE,
    maxSteps: MAX_STEPS,
    timestamp: new Date().toISOString(),
    regDurationMs,
    seedDurationMs,
    totalDurationMs,
    successCount,
    failureCount,
    failureReasons,
    perMinigame,
    latency: { all: latencyStats, successfulOnly: successLatencyStats },
    results,
  };

  const resultsDir = path.join(__dirname, "results");
  mkdirSync(resultsDir, { recursive: true });
  const outPath = cliArgs.out || path.join(resultsDir, "minigames-load-test.json");

  let runs = [];
  if (existsSync(outPath)) {
    try {
      runs = JSON.parse(readFileSync(outPath, "utf8"));
      if (!Array.isArray(runs)) runs = [];
    } catch {
      runs = [];
    }
  }
  runs.push(report);
  writeFileSync(outPath, JSON.stringify(runs, null, 2));
  console.log(`\nRun appended to ${outPath} (${runs.length} run(s) total)`);
  console.log(
    `\nTo remove the ${registered.length} test teams this run created, run:\n` +
      `  node server/sim/phase2/cleanup-minigame-test-data.js`
  );
}

main().catch((err) => {
  console.error("Phase 2 minigames load test crashed:", err);
  process.exit(1);
});
