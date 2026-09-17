// Story graph self-check: node check-story.mjs
// Fails if the branch structure breaks — a nextID with no node, a node nothing
// reaches, or a minigame node the client has no entry for.
import assert from "node:assert";
import fs from "node:fs";

const story = JSON.parse(fs.readFileSync(new URL("./storyreal.json", import.meta.url), "utf-8"));
const registry = fs.readFileSync(new URL("../../client/src/minigames/registry.js", import.meta.url), "utf-8");

const nodes = new Map(story.map((s) => [s.storyID, s]));
const registered = new Set([...registry.matchAll(/^\s{2}(MG[\dA-Z]+):/gm)].map((m) => m[1]));

for (const node of story) {
  // "55" is the ending; every other node must lead somewhere.
  assert(node.nextID.length > 0 || node.storyID === "55", `${node.storyID} is a dead end`);
  for (const next of node.nextID) {
    assert(nodes.has(next), `${node.storyID} -> ${next} does not exist`);
  }
  if (/^MG/i.test(node.storyID)) {
    assert(registered.has(node.storyID.toUpperCase()), `${node.storyID} is missing from the client registry`);
    assert(node.nextID.length <= 2, `${node.storyID} needs at most a win and a lose branch`);
  }
  // A node that hands off to a minigame lets the game pick the branch.
  if (node.nextID.some((n) => /^MG/i.test(n))) {
    assert(node.nextID.length === 1, `${node.storyID} must point at exactly one minigame`);
  }
}

const seen = new Set(["01a"]);
for (const id of seen) nodes.get(id).nextID.forEach((n) => seen.add(n));
const orphans = story.map((s) => s.storyID).filter((id) => !seen.has(id));
assert.deepEqual(orphans, [], `unreachable from 01a: ${orphans}`);

console.log(`ok — ${story.length} nodes, ${registered.size} minigame nodes registered`);
