import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
const { MINIGAME_RULES, normalizeMinigameId } = await import("../config/minigameRules.js");
const { STORY, isMinigame } = await import("../services/storyContent.js");

test("Phase 2 _m/_p minigame branches use the real MG10 / MG12 rules", () => {
  for (const [branch, base] of [["MG10_M", "MG10"], ["MG10_P", "MG10"], ["MG12_M", "MG12"], ["MG12_P", "MG12"]]) {
    assert.deepEqual(MINIGAME_RULES[branch], MINIGAME_RULES[base], `${branch} should match ${base}`);
  }
  assert.equal(MINIGAME_RULES.MG10_M.timerSeconds, 0, "MG10 has no timer");
  assert.equal(MINIGAME_RULES.MG12_P.allowSkip, true, "MG12 allows skipping");
});

test("every Phase 2 minigame node has its own rules entry (no silent fallback to defaults)", () => {
  const missing = STORY.filter((node) => node.storyID.startsWith("2_") && isMinigame(node.storyID))
    .map((node) => node.storyID)
    .filter((id) => !MINIGAME_RULES[normalizeMinigameId(id)]);
  assert.deepEqual(missing, []);
});
