export const MINIGAME_RULES = {
  // Phase 1
  MG1A: {
    baseScore: 100,
    timerSeconds: 600,
    maxLives: 3,
    maxHints: 3,
    allowSkip: false,
    trackResets: true,
  },
  // MG1BD is the same puzzle reached via an alternate story branch; normalizeMinigameId()
  // below folds it into MG1B so there is a single scoring/session entry for both.
  MG1B: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG1C: {
    baseScore: 90,
    timerSeconds: 600,
    maxLives: 3,
    maxHints: 3,
    allowSkip: false,
    trackResets: true,
  },
  MG1D: {
    baseScore: 90,
    timerSeconds: 600,
    maxLives: 3,
    maxHints: 3,
    allowSkip: false,
    trackResets: true,
  },

  MG2: {
    baseScore: 100,
    timerSeconds: 900,
    maxLives: null,
    maxHints: 0,
    allowSkip: true,
    trackResets: false,
  },
  MG3: {
    baseScore: 100,
    timerSeconds: 900,
    maxLives: null,
    maxHints: 0,
    allowSkip: true,
    trackResets: true,
  },
  MG4A: {
    baseScore: 100,
    timerSeconds: 120,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG4B: {
    baseScore: 45,
    timerSeconds: 420,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG4C: {
    baseScore: 45,
    timerSeconds: 240,
    maxLives: 3,
    maxHints: 2,
    allowSkip: true,
    trackResets: false,
  },
  MG5: {
    baseScore: 100,
    timerSeconds: 180,
    maxLives: 1,
    maxHints: 0,
    allowSkip: false,
    trackResets: true,
  },
  MG6: {
    baseScore: 100,
    timerSeconds: 240,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: true,
  },
  MG7: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: null,
    maxHints: 10,
    allowSkip: false,
    trackResets: true,
  },

  // Phase 2
  MG8: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG9A: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG9B: {
    baseScore: 100,
    timerSeconds: 0,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG9C: {
    baseScore: 100,
    timerSeconds: 900,
    maxLives: null,
    maxHints: 0,
    allowSkip: true,
    trackResets: true,
  },
  MG9D: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: true,
  },
  MG9E: {
    baseScore: 100,
    timerSeconds: 900,
    maxLives: null,
    maxHints: 3,
    allowSkip: true,
    trackResets: true,
    // "Retries" here is every wrong card placement/accusation/method guess
    // (normal trial-and-error for this deduction puzzle), not a deliberate
    // full-board reset like other trackResets games — so it needs a much
    // gentler divisor than the default of 2 to avoid crushing a legitimate
    // elimination-based solve. See utils/scoringService.js.
    retryDivisorBase: 8,
  },
  MG9F: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: null,
    maxHints: 3,
    allowSkip: true,
    trackResets: true,
  },
  MG10: {
    baseScore: 100,
    timerSeconds: 0,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG11: {
    baseScore: 100,
    timerSeconds: 600,
    maxLives: 3,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG12: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: 3,
    maxHints: 0,
    allowSkip: true,
    trackResets: false,
  },
  MG13: {
    baseScore: 100,
    timerSeconds: 900,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },

  // Phase 3
  MG14: {
    baseScore: 100,
    timerSeconds: 0,
    maxLives: 5,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG15: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
  MG16: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: true,
  },
  MG17A: {
    baseScore: 100,
    timerSeconds: 600,
    maxLives: null,
    maxHints: 0,
    allowSkip: true,
    trackResets: true,
  },
  MG17B: {
    baseScore: 100,
    timerSeconds: 300,
    maxLives: null,
    maxHints: 0,
    allowSkip: true,
    trackResets: true,
  },
  MG18: {
    baseScore: 100,
    timerSeconds: 600,
    maxLives: null,
    maxHints: 0,
    allowSkip: true,
    trackResets: false,
  },
  MG19: {
    baseScore: 100,
    timerSeconds: 480,
    maxLives: null,
    maxHints: 0,
    allowSkip: false,
    trackResets: false,
  },
};

// Phase 2 reaches MG10 and MG12 through two story branches (materials-first "_m" and
// power-first "_p"). normalizeMinigameId() keeps that branch suffix, so without these
// entries the four nodes (2_MG10_m/_p, 2_MG12_m/_p) fall back to the default rules
// (300s timer, no skipping) instead of the real MG10 / MG12 rules.
for (const branch of ["M", "P"]) {
  MINIGAME_RULES[`MG10_${branch}`] = { ...MINIGAME_RULES.MG10 };
  MINIGAME_RULES[`MG12_${branch}`] = { ...MINIGAME_RULES.MG12 };
}

/**
 * Normalizes user/client passed minigame keys (e.g., "1a", "m1a", "mg1a", "2_MG8", "3_MG14") into "MG1A" / "MG8"
 */
export const normalizeMinigameId = (id = "") => {
  const upper = String(id)
    .toUpperCase()
    .trim()
    .replace(/^(?:[123]_)+/, "");
  const normalized = upper.startsWith("MG")
    ? upper
    : upper.startsWith("M")
      ? `MG${upper.slice(1)}`
      : `MG${upper}`;
  // Fold them here so every lookup (hints, retries, completion, status) resolves to one shared session.
  return normalized;
};
