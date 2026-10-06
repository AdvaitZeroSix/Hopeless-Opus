import fs from "node:fs";
import GameControl from "../models/gameControl.js";
import AppError from "../utils/AppError.js";

export const STORY = ["storyreal.json", "storyphase2.json"].flatMap((file) => JSON.parse(fs.readFileSync(new URL(`../story/${file}`, import.meta.url), "utf8")));
export const STORY_BY_ID = new Map(STORY.map((node) => [node.storyID, node]));
export const isMinigame = (id) => Boolean(id && (/^(?:2_)?MG/i.test(id) || id.startsWith("M")));
export const DEFAULT_CONTROL = { _id: "global", paused: false, notice: "", revision: 0 };
export const loadControl = async () => (await GameControl.findById("global").select("paused notice revision").lean()) || { ...DEFAULT_CONTROL };

export function getStory(id) {
  const node = STORY_BY_ID.get(id);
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
