// Matches server/controllers/storyController.js's isMinigameId() exactly,
// so sim scripts detect minigame nodes the same way the server does across
// all three phases: bare "MG1A" in Phase 1, "2_MG8" in Phase 2, "3_MG14"
// (expected) in Phase 3. Keeping this in one place means a script never
// drifts from the server's own definition.
export function isMinigameId(id) {
  return typeof id === "string" && (/^(?:[23]_|\d+_)?MG/i.test(id) || id.startsWith("M"));
}
