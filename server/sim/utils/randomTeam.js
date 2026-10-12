import crypto from "crypto";

// Generates a unique, schema-valid registration payload for simulated load
// testing. `runId` scopes all generated records to one test run so repeat
// runs never collide with each other or with real data, and so the matching
// cleanup script can find and remove exactly what this run created.
export function createRandomTeam(runId, index) {
  const suffix = `${runId}-${index}`;

  return {
    teamId: `LOADTEST-${suffix}`,
    teamLeader: {
      name: `Load Test Leader ${index}`,
      email: `loadtest.${suffix}@example.com`,
      phone: `9${String(index).padStart(9, "0").slice(-9)}`,
      registrationNumber: `REG-${suffix}`,
      institute: "Load Test Institute",
      delegateId: `DEL-${suffix}`,
    },
    password: `LoadTest!${crypto.randomBytes(4).toString("hex")}`,
  };
}

// Prefix shared by every record a sim script creates, so a cleanup script
// can match on it with a single query instead of tracking IDs separately.
export const LOAD_TEST_TEAM_ID_PREFIX = "LOADTEST-";
