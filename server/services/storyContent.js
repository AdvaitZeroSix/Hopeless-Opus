import fs from "node:fs";
import GameControl from "../models/gameControl.js";
import AppError from "../utils/AppError.js";

const phaseFiles = ["storyreal.json", "storyphase2.json", "storyphase3.json"];
let phaseStories = [];
export const STORY = [];
export const STORY_PHASE = new Map();
export const STORY_BY_ID = new Map();

export function reloadStories() {
  try {
    phaseStories = phaseFiles.map((file) =>
      JSON.parse(fs.readFileSync(new URL(`../story/${file}`, import.meta.url), "utf8"))
    );
    STORY.length = 0;
    STORY.push(...phaseStories.flat());

    STORY_PHASE.clear();
    phaseStories.forEach((nodes, index) => {
      nodes.forEach((node) => STORY_PHASE.set(node.storyID, index + 1));
    });

    STORY_BY_ID.clear();
    STORY.forEach((node) => STORY_BY_ID.set(node.storyID, node));
    return true;
  } catch (err) {
    console.error("Failed to load story files:", err);
    return false;
  }
}

reloadStories();

try {
  const storyDir = new URL("../story", import.meta.url);
  const watcher = fs.watch(storyDir, (_eventType, filename) => {
    if (filename && filename.endsWith(".json")) {
      reloadStories();
    }
  });
  if (watcher && typeof watcher.unref === "function") {
    watcher.unref();
  }
} catch {
  // Watcher fallback
}

export const PHASES = [
  { phase: 1, day: 1, startNode: "01a", endNode: "55", contentAvailable: true },
  { phase: 2, day: 2, startNode: "2_1001", endNode: "2_520a", contentAvailable: true },
  // Keep release unavailable as requested, even though staging supplies its graph.
  { phase: 3, day: 3, startNode: "3_1", endNode: "3_90A", contentAvailable: true },
];
export const isMinigame = (id) => Boolean(id && (/^(?:[23]_|\d+_)?MG/i.test(id) || id.startsWith("M")));
// Phase 2 now has several terminal outcomes after the completed Yantra.
export function phaseEndingIds(phase) {
  return [
    PHASES[phase - 1]?.endNode,
    ...((phase === 2 || phase === 3)
      ? (phaseStories[phase - 1] || []).filter((node) => node.nextID.length === 0).map((node) => node.storyID)
      : []),
  ].filter(Boolean);
}
export const isPhaseEnding = (id, phase) => phaseEndingIds(phase).includes(id);
export const DEFAULT_CONTROL = { _id: "global", paused: false, notice: "", revision: 0, phases: { 1: { open: true }, 2: { open: false }, 3: { open: false } } };

// ponytail: loadControl() is called on every story request; cache it briefly so
// a Mongo round-trip doesn't happen per-request. Bump CONTROL_CACHE_MS down (or
// to 0) if admin pause/notice changes need to take effect faster than this.
const CONTROL_CACHE_MS = 5000;
let controlCache = null;
let controlCacheAt = 0;
export const loadControl = async () => {
  const now = Date.now();
  if (controlCache && now - controlCacheAt < CONTROL_CACHE_MS) return controlCache;
  controlCache = (await GameControl.findById("global").select("paused notice revision phases").lean()) || { ...DEFAULT_CONTROL };
  controlCacheAt = now;
  return controlCache;
};

export function getStory(id) {
  let node = STORY_BY_ID.get(id);
  if (!node) {
    reloadStories();
    node = STORY_BY_ID.get(id);
  }
  if (!node) throw new AppError(404, `Story node '${id}' not found`);
  return node;
}

export function assertRunning(control) {
  if (control.paused) throw new AppError(423, control.notice || "The event is paused by an administrator", "EVENT_PAUSED");
}

// Preserve the game's Phase 2 milestone and remaining-pillar behavior.
export function updatePillarProgress(user, currentNodeId) {
  user.inventory ||= {};
  user.inventory.pillars ||= { materials: false, knowledge: false, power: false };
  if (currentNodeId === "2_2011a") user.inventory.pillars.materials = true;
  if (["2_3H", "2_3G", "2_3G_2"].includes(currentNodeId)) user.inventory.pillars.knowledge = true;
  if (["2_4m", "2_4L"].includes(currentNodeId)) user.inventory.pillars.power = true;
}

export function getDynamicStoryNode(story, user) {
  if (!["2_2011a", "2_3G", "2_3G_2", "2_3H", "2_4m"].includes(story.storyID)) return story;
  const pillars = user?.inventory?.pillars || {};
  const remaining = { "2_201": !pillars.materials, "2_3A": !pillars.knowledge, "2_4a": !pillars.power };
  const nextID = [];
  const choice = [];
  story.nextID.forEach((id, index) => {
    if (remaining[id]) {
      nextID.push(id);
      if (story.choice?.[index]) choice.push(story.choice[index]);
    }
  });
  return { ...story, nextID: nextID.length ? nextID : ["2_4n"], choice: nextID.length ? choice : ["Complete the Kamal Yantra."] };
}
