// Phase 1 minigames load test — 500 teams register, then play through the
// whole Phase 1 story (server/story/storyreal.json), including minigames
// MG1A, MG1B, MG1Bd, MG2, MG3, MG4A, MG4B, MG4C, MG5, MG6, MG7, all at once.
//
// This does NOT hardcode the story graph. It drives the real API exactly
// like a real client would: fetch the current node, pick a (random)
// choiceIndex when the node branches, and when the server reports the next
// node is a minigame, play it (start -> complete -> level-end) with a
// randomized win/lose outcome. Because win/lose and the one real branch
// point in Phase 1 (node "0802": key vs back-corridor, which sends a team
// down either the MG1A or the MG1Bd family, never both) are both
// randomized per team, different simulated teams naturally end up taking
// different paths through the minigames — exactly like 500 real teams
// playing concurrently would.
//
// Usage:
//   node server/sim/phase1/minigames-load-test.js [--users=500] [--base-url=http://localhost:8000] [--win-rate=0.5]
//
// Env vars (CLI flags take precedence):
//   LOAD_TEST_USERS, LOAD_TEST_BASE_URL, LOAD_TEST_TIMEOUT_MS, NETDATA_URL
//
// Every record this script creates has teamId "MGTEST-<runId>-<index>".
// Run server/sim/phase1/cleanup-minigame-test-data.js afterwards to remove them.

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
const WIN_RATE = Math.min(1, Math.max(0, Number(cliArgs["win-rate"] ?? 0.5)));
// Phase 1 has 223 story nodes total; a full MG1-MG7 playthrough touches a
// large chunk of them one node at a time. 300 is a generous ceiling against
// a traversal bug (e.g. a dead-end node) turning into an infinite loop,
// not a number expected to be hit in a normal run.
const MAX_STEPS = Number(cliArgs["max-steps"] || 300);

const PREFIX = "MGTEST";

const { baseUrl, httpsAgent, httpAgent, isIpLiteral, insecureTls, netdataUrl } = resolveTargetConfig(cliArgs, {
  defaultBaseUrl: `http://localhost:${process.env.PORT || 8000}`,
});

const api = createApiClient({ baseUrl, httpsAgent, httpAgent, timeoutMs: TIMEOUT_MS });

const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function isMinigameNode(storyId) {
  return typeof storyId === "string" && storyId.toUpperCase().startsWith("MG");
}

function randomIndex(lengthExclusive) {
  return Math.floor(Math.random() * lengthExclusive);
}

// Plays one simulated team through registration -> full Phase 1 story ->
// minigames 1-7, stopping right after MG7 is completed and level-ended
// (Phase 1's minigame scope ends there; the story continues toward the
// Phase 2 bridge, which is out of scope for this script).
async function playTeam(index) {
  const payload = createRandomTeam(runId, index, PREFIX);
  const steps = []; // kept only for failed teams, to aid debugging
  const minigamesPlayed = [];
  const teamStart = performance.now();
  let currentId = null;

  function finish(ok, failureReason) {
    return {
      index,
      teamId: payload.teamId,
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

  // 1. Register the team, get its accessToken.
  const regRes = recordStep("register", await api.call("post", "/api/users/register", { body: payload }));
  if (!regRes.ok || !regRes.data?.accessToken) {
    return finish(false, `registration failed: ${describeFailure(regRes, "no accessToken returned")}`);
  }
  const token = regRes.data.accessToken;

  // 2. Fetch the starting story node (defaults to "01a" for a fresh team).
  const startRes = recordStep("story:current/me", await api.call("get", "/api/story/current/me", { token }));
  if (!startRes.ok || !startRes.data?.story) {
    return finish(false, `could not fetch starting story node: ${describeFailure(startRes, "no story in response")}`);
  }
  let node = startRes.data.story;
  currentId = node.storyID;

  let reachedMG7 = false;

  for (let step = 0; step < MAX_STEPS; step++) {
    if (isMinigameNode(currentId)) {
      const minigameId = currentId; // exact casing as given by the server — findStoryNode() later does a case-sensitive lookup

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

      if (minigameId.toUpperCase() === "MG7") {
        reachedMG7 = true;
        break;
      }

      node = levelEndRes.data.nextStory;
      currentId = node.storyID;
      continue;
    }

    // Regular (non-minigame) story node: advance via a choice. Linear nodes
    // have a single nextID (choiceIndex is always 0); real branch points
    // have more than one, and we pick randomly among them so different
    // teams take different paths, same as different real players would.
    if (!node?.nextID || node.nextID.length === 0) {
      return finish(false, `story node '${currentId}' has no nextID — dead end before reaching MG7`);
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
      node = null; // minigame nodes don't carry nextID/choice content — handled at top of next iteration
    } else if (choiceRes.data?.nextStory) {
      node = choiceRes.data.nextStory;
      currentId = node.storyID;
    } else {
      return finish(false, `story choice at '${currentId}' returned neither a minigame nor a nextStory`);
    }
  }

  if (!reachedMG7) {
    return finish(false, `did not reach MG7 within ${MAX_STEPS} steps (stuck at '${currentId}') — possible traversal bug`);
  }

  return finish(true, null);
}

async function main() {
  console.log(
    `Phase 1 minigames load test — ${USER_COUNT} teams register and play through minigames 1-7 simultaneously`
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

  const batchStart = performance.now();
  const results = await Promise.all(Array.from({ length: USER_COUNT }, (_, i) => playTeam(i)));
  const totalDurationMs = performance.now() - batchStart;

  const successCount = results.filter((r) => r.ok).length;
  const failureCount = USER_COUNT - successCount;

  const failureReasons = {};
  for (const r of results) {
    if (!r.ok && r.failureReason) {
      failureReasons[r.failureReason] = (failureReasons[r.failureReason] || 0) + 1;
    }
  }

  const perMinigame = {}; // "MG1A" -> { played, won, totalScore }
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
  console.log(`Total teams:          ${USER_COUNT}`);
  console.log(`Completed MG1-MG7:    ${successCount}`);
  console.log(`Failed:               ${failureCount}`);
  console.log(`Total wall time:      ${formatMs(totalDurationMs)}\n`);

  if (Object.keys(failureReasons).length > 0) {
    console.log("--- Failure reasons ---");
    for (const [reason, count] of Object.entries(failureReasons)) {
      console.log(`  ${count}x  ${reason}`);
    }
    console.log("");
  }

  console.log("--- Per-minigame results (across teams that reached each one) ---");
  for (const id of ["MG1A", "MG1B", "MG1BD", "MG2", "MG3", "MG4A", "MG4B", "MG4C", "MG5", "MG6", "MG7"]) {
    const s = perMinigame[id];
    if (!s) {
      console.log(`  ${id}: not reached by any team`);
      continue;
    }
    const avgScore = s.played ? (s.totalScore / s.played).toFixed(1) : "0";
    const winPct = s.played ? ((s.won / s.played) * 100).toFixed(0) : "0";
    console.log(`  ${id}: played ${s.played}, won ${s.won} (${winPct}%), avg score ${avgScore}`);
  }

  console.log("\n--- Time to complete full MG1-MG7 playthrough per team (all teams) ---");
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
    script: "phase1/minigames-load-test",
    runId,
    baseUrl,
    netdataUrl,
    requestedUsers: USER_COUNT,
    winRate: WIN_RATE,
    maxSteps: MAX_STEPS,
    timestamp: new Date().toISOString(),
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
      runs = []; // corrupt or empty file — start fresh rather than crash
    }
  }
  runs.push(report);
  writeFileSync(outPath, JSON.stringify(runs, null, 2));
  console.log(`\nRun appended to ${outPath} (${runs.length} run(s) total)`);
  console.log(
    `\nTo remove the ${USER_COUNT} test teams this run created, run:\n` +
      `  node server/sim/phase1/cleanup-minigame-test-data.js`
  );
}

main().catch((err) => {
  console.error("Minigames load test crashed:", err);
  process.exit(1);
});
