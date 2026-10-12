import crypto from "crypto";

// Generates a unique, schema-valid registration payload for simulated load
// testing. `runId` scopes all generated records to one test run so repeat
// runs never collide with each other or with real data, and so the matching
// cleanup script can find and remove exactly what this run created. `prefix`
// lets different sim scripts use distinct, independently-cleanable teamId
// prefixes (e.g. "LOADTEST" for pure registration load, "MGTEST" for the
// minigame playthrough sim) while sharing this same generator.
export function createRandomTeam(runId, index, prefix = "LOADTEST") {
  const suffix = `${runId}-${index}`;

  return {
    teamId: `${prefix}-${suffix}`,
    teamLeader: {
      name: `${prefix} Leader ${index}`,
      email: `${prefix.toLowerCase()}.${suffix}@example.com`,
      phone: `9${String(index).padStart(9, "0").slice(-9)}`,
      registrationNumber: `REG-${suffix}`,
      institute: `${prefix} Institute`,
      delegateId: `DEL-${suffix}`,
    },
    password: `${prefix}!${crypto.randomBytes(4).toString("hex")}`,
  };
}

// Prefix shared by every record register-load-test.js creates, so its
// cleanup script can match on it with a single query instead of tracking
// IDs separately.
export const LOAD_TEST_TEAM_ID_PREFIX = "LOADTEST-";
