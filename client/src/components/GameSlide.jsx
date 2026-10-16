import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Volume2,
  VolumeX,
  Play,
  BookOpen,
} from "lucide-react";
import MinigameLoader from "./MinigameLoader";
import TimeJumpScreen from "./TimeJumpScreen";
import STORY_ASSET_MAP from "../story/storyAssetMap.json";
import assetMap from "../story/cloudinaryAssetMap.json";
import { useQuery } from "@tanstack/react-query";
import { runtimeStatus } from "../features/admin/api.js";
import { getMe } from "../lib/api.js";
import { minigameFor } from "../minigames/registry.js";
import { advanceStory, isMinigame, loadCurrentStory, loadPhaseAccess, predictNext } from "../story.js";
import { preloadUpcoming } from "../story/preloadUpcoming.js";
import { advanceStoryView } from "../story/advanceStoryView.js";

function readStoredPoints() {
  try {
    const stored = JSON.parse(localStorage.getItem("user") || "null");
    return stored?.points ?? 0;
  } catch {
    return 0;
  }
}

// Character visual definitions and themes
const CHARACTER_CONFIGS = {
  PLAYER1: {
    id: "PLAYER1",
    name: "Player 1",
    avatarKey: "characters/player1.jpeg",
    borderColor: "border-amber-400",
    activeRing: "ring-2 ring-amber-400/40 shadow-[0_0_20px_rgba(245,158,11,0.5)]",
    tagBg: "bg-amber-950/95 border-amber-500 text-amber-300",
    textColor: "text-amber-300",
    dialogueTextColor: "text-amber-50",
    dialogueBorder: "border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.15)]",
    pulseColor: "bg-amber-400",
    cursorColor: "bg-amber-400",
  },
  PLAYER2: {
    id: "PLAYER2",
    name: "Player 2",
    avatarKey: "characters/player2.png",
    borderColor: "border-cyan-400",
    activeRing: "ring-2 ring-cyan-400/40 shadow-[0_0_20px_rgba(6,182,212,0.5)]",
    tagBg: "bg-cyan-950/95 border-cyan-500 text-cyan-300",
    textColor: "text-cyan-300",
    dialogueTextColor: "text-cyan-50",
    dialogueBorder: "border-cyan-500/60 shadow-[0_0_30px_rgba(6,182,212,0.15)]",
    pulseColor: "bg-cyan-400",
    cursorColor: "bg-cyan-400",
  },
  LIBRARIAN: {
    id: "LIBRARIAN",
    name: "Librarian",
    avatarKey: "characters/librarian.png",
    borderColor: "border-rose-500",
    activeRing: "ring-2 ring-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.5)]",
    tagBg: "bg-rose-950/95 border-rose-500 text-rose-300",
    textColor: "text-rose-300",
    dialogueTextColor: "text-rose-100",
    dialogueBorder: "border-rose-500/60 shadow-[0_0_30px_rgba(244,63,94,0.15)]",
    pulseColor: "bg-rose-400",
    cursorColor: "bg-rose-400",
  },
  SHOPKEEPER: {
    id: "SHOPKEEPER",
    name: "Shopkeeper",
    avatarKey: "characters/shopkeeper.png",
    borderColor: "border-emerald-500",
    activeRing: "ring-2 ring-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.5)]",
    tagBg: "bg-emerald-950/95 border-emerald-500 text-emerald-300",
    textColor: "text-emerald-300",
    dialogueTextColor: "text-emerald-100",
    dialogueBorder: "border-emerald-500/60 shadow-[0_0_30px_rgba(16,185,129,0.15)]",
    pulseColor: "bg-emerald-400",
    cursorColor: "bg-emerald-400",
  },
  OLD_WOMAN: {
    id: "OLD_WOMAN",
    name: "Old Woman",
    avatarKey: "characters/old_woman.png",
    borderColor: "border-orange-400",
    activeRing: "ring-2 ring-orange-400/40 shadow-[0_0_20px_rgba(251,146,60,0.5)]",
    tagBg: "bg-orange-950/95 border-orange-500 text-orange-300",
    textColor: "text-orange-300",
    dialogueTextColor: "text-orange-50",
    dialogueBorder: "border-orange-500/60 shadow-[0_0_30px_rgba(251,146,60,0.15)]",
    pulseColor: "bg-orange-400",
    cursorColor: "bg-orange-400",
  },
  ACHARYA: {
    id: "ACHARYA",
    name: "Acharya",
    avatarKey: "characters/acharya.jpg",
    borderColor: "border-red-500",
    activeRing: "ring-2 ring-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.5)]",
    tagBg: "bg-red-950/95 border-red-500 text-red-300",
    textColor: "text-red-300",
    dialogueTextColor: "text-red-50",
    dialogueBorder: "border-red-500/60 shadow-[0_0_30px_rgba(239,68,68,0.15)]",
    pulseColor: "bg-red-400",
    cursorColor: "bg-red-400",
  },
  ALCHEMIST: {
    id: "ALCHEMIST",
    name: "Alchemist",
    avatarKey: "characters/alchemist.png",
    borderColor: "border-purple-500",
    activeRing: "ring-2 ring-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.5)]",
    tagBg: "bg-purple-950/95 border-purple-500 text-purple-300",
    textColor: "text-purple-300",
    dialogueTextColor: "text-purple-50",
    dialogueBorder: "border-purple-500/60 shadow-[0_0_30px_rgba(168,85,247,0.15)]",
    pulseColor: "bg-purple-400",
    cursorColor: "bg-purple-400",
  },
  GUARD: {
    id: "GUARD",
    name: "Guard",
    avatarKey: "characters/guard.jpg",
    borderColor: "border-rose-600",
    activeRing: "ring-2 ring-rose-600/40 shadow-[0_0_20px_rgba(225,29,72,0.5)]",
    tagBg: "bg-rose-950/95 border-rose-600 text-rose-300",
    textColor: "text-rose-300",
    dialogueTextColor: "text-rose-50",
    dialogueBorder: "border-rose-600/60 shadow-[0_0_30px_rgba(225,29,72,0.15)]",
    pulseColor: "bg-rose-500",
    cursorColor: "bg-rose-500",
  },
  STUDENT: {
    id: "STUDENT",
    name: "Student",
    avatarKey: "characters/student.png",
    borderColor: "border-yellow-400",
    activeRing: "ring-2 ring-yellow-400/40 shadow-[0_0_20px_rgba(250,204,21,0.5)]",
    tagBg: "bg-yellow-950/95 border-yellow-500 text-yellow-300",
    textColor: "text-yellow-300",
    dialogueTextColor: "text-yellow-50",
    dialogueBorder: "border-yellow-500/60 shadow-[0_0_30px_rgba(250,204,21,0.15)]",
    pulseColor: "bg-yellow-400",
    cursorColor: "bg-yellow-400",
  },
  PRIEST: {
    id: "PRIEST",
    name: "Priest",
    avatarKey: "characters/priest.jpg",
    borderColor: "border-amber-500",
    activeRing: "ring-2 ring-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.5)]",
    tagBg: "bg-amber-950/95 border-amber-600 text-amber-300",
    textColor: "text-amber-300",
    dialogueTextColor: "text-amber-50",
    dialogueBorder: "border-amber-600/60 shadow-[0_0_30px_rgba(245,158,11,0.15)]",
    pulseColor: "bg-amber-400",
    cursorColor: "bg-amber-400",
  },
  CITIZEN: {
    id: "CITIZEN",
    name: "Citizen",
    avatarKey: "characters/citizen.png",
    borderColor: "border-amber-600",
    activeRing: "ring-2 ring-amber-600/40 shadow-[0_0_20px_rgba(217,119,6,0.5)]",
    tagBg: "bg-amber-950/95 border-amber-600 text-amber-300",
    textColor: "text-amber-300",
    dialogueTextColor: "text-amber-50",
    dialogueBorder: "border-amber-600/60 shadow-[0_0_30px_rgba(217,119,6,0.15)]",
    pulseColor: "bg-amber-500",
    cursorColor: "bg-amber-500",
  },
};

// "POTTER" -> "Potter": label for a speaker who has no portrait
const formatSpeakerName = (name) =>
  name.trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

const getCharacterKey = (name) => {
  if (!name || typeof name !== "string") return null;
  const upper = name.trim().toUpperCase();
  if (upper.includes("PLAYER 1") || upper === "P1") return "PLAYER1";
  if (upper.includes("PLAYER 2") || upper === "P2") return "PLAYER2";
  if (upper.includes("ACHARYA")) return "ACHARYA";
  if (upper.includes("ALCHEMIST")) return "ALCHEMIST";
  if (upper.includes("LIBRARIAN")) return "LIBRARIAN";
  if (upper.includes("GUARD") || upper.includes("SOLDIER")) return "GUARD";
  if (upper.includes("OLD WOMAN") || upper.includes("OLD_WOMAN") || upper.includes("POTTERWOMAN") || upper.includes("POTTER")) return "OLD_WOMAN";
  if (upper.includes("STUDENT") || upper.includes("SHISHYA") || upper.includes("DISCIPLE")) return "STUDENT";
  if (upper.includes("PRIEST") || upper.includes("PUJARI")) return "PRIEST";
  if (upper.includes("SHOPKEEPER")) return "SHOPKEEPER";
  if (upper.includes("CITIZEN")) return "CITIZEN";
  return null;
};

/**
 * The /play visual novel.
 *
 * The server owns progress: the page opens on the team's saved node
 * (`User.currentStoryId`) and every advance goes through the API, which maps the
 * choice or minigame result through `nextID` and saves it. The client never
 * picks the next node or holds the story graph.
 */
function normalizeStoryNode(node) {
  if (!node || !Array.isArray(node.text)) return node;
  const normalizedText = [];
  const normalizedCharacters = [];
  for (let i = 0; i < node.text.length; i++) {
    const line = node.text[i] || "";
    const char = node.characters?.[i] || null;
    const speakerOnly = line.match(/^([A-Za-z0-9\s_]+):\s*$/);
    if (speakerOnly && i + 1 < node.text.length) {
      const nextLine = (node.text[i + 1] || "").trim();
      const nextHasSpeaker = nextLine.match(/^([A-Za-z0-9\s_]+):\s*(.*)$/s);
      if (!nextHasSpeaker) {
        normalizedText.push(`${speakerOnly[1]}: ${nextLine}`);
        normalizedCharacters.push(speakerOnly[1]);
        i++; // Merged with next line
        continue;
      }
    }
    normalizedText.push(line);
    normalizedCharacters.push(char);
  }
  return {
    ...node,
    text: normalizedText,
    characters: normalizedCharacters,
  };
}

export default function GameSlide() {
  const controls = useQuery({ queryKey: ["runtime-status"], queryFn: runtimeStatus, refetchInterval: 5000 });
  const paused = Boolean(controls.data?.paused);
  const revision = controls.data?.revision ?? 0;
  const [story, setStory] = useState(null);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isLineComplete, setIsLineComplete] = useState(false);
  const [activeMinigame, setActiveMinigame] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [isMuted, setIsMuted] = useState(true);
  const [bgTransition, setBgTransition] = useState(false);
  const teamAccess = useQuery({ queryKey: ["team-phase-access"], queryFn: loadPhaseAccess, refetchInterval: 5000 });
  const userQuery = useQuery({ queryKey: ["user-me"], queryFn: getMe, refetchInterval: 10000 });
  const points = userQuery.data?.user?.points ?? readStoredPoints();
  const refreshPhaseAccess = teamAccess.refetch;
  const phaseAvailable = teamAccess.data?.allowed;
  const phaseLocked = phaseAvailable === false;
  const isPhase3Ending = Boolean(teamAccess.data?.atBoundary && teamAccess.data?.currentPhase === 3);
  const [finalSceneDone, setFinalSceneDone] = useState(false);
  const [showCredits, setShowCredits] = useState(true);
  // Credits play with sound (the HUD toggle defaults to muted); this is their own toggle.
  const [creditsMuted, setCreditsMuted] = useState(false);
  const creditsRef = useRef(null);
  // Every Phase 3 ending is a real scene, so the team reads it before the credits roll
  // instead of the gate covering it the moment the checkpoint lands on it.
  const awaitingFinalScene =
    isPhase3Ending && !finalSceneDone && !phaseLocked && !(error && !story) &&
    (!story || story.storyID === teamAccess.data?.currentStoryId);
  const phaseGate = phaseLocked || (Boolean(teamAccess.data?.atBoundary) && !awaitingFinalScene);
  const creditsPlaying = !paused && phaseGate && isPhase3Ending && showCredits;
  // Opening poem (01a): 0 = left half shown, 1 = both halves shown
  const [poemStage, setPoemStage] = useState(0);

  const audioRef = useRef(null);
  const loadedNodeRef = useRef(null);
  const loadedRevisionRef = useRef(-1);
  const loadedAllowedRef = useRef(undefined);
  const savedStoryId = teamAccess.data?.currentStoryId;

  // Show a node the server returned. An MG* node is a hand-off: mount its game
  // instead. One with no game built yet (MG7) is walked straight through.
  const show = useCallback(async (next) => {
    let current = next;
    while (current && isMinigame(current.storyID)) {
      if (minigameFor(current.storyID)?.Component) {
        loadedNodeRef.current = current.storyID;
        setActiveMinigame(current.storyID);
        return;
      }
      const result = await advanceStory(current.storyID, { success: true });
      current = result.minigameId ? { storyID: result.minigameId } : result.story;
    }

    loadedNodeRef.current = current?.storyID || null;
    setActiveMinigame(null);
    setStory(normalizeStoryNode(current) || null);
    if (current?.storyID) preloadUpcoming(current.storyID);
    setCurrentLineIndex(0);
    setDisplayedText("");
    setIsLineComplete(false);
    setPoemStage(0);
    setFinalSceneDone(false);
    setShowCredits(true);

    // Visual crossfade
    setBgTransition(true);
    setTimeout(() => setBgTransition(false), 250);
  }, []);

  // Resume where the team left off.
  useEffect(() => {
    if (phaseAvailable === undefined && !teamAccess.isError) return;
    if (phaseAvailable && savedStoryId === loadedNodeRef.current && revision === loadedRevisionRef.current && phaseAvailable === loadedAllowedRef.current) return;
    loadedRevisionRef.current = revision;
    loadedAllowedRef.current = phaseAvailable;
    loadCurrentStory()
      .then((next) => { setError(""); return show(next); })
      .catch((err) => setError(err.response?.data?.message || err.message))
      .finally(() => setBusy(false));
  }, [show, revision, phaseAvailable, teamAccess.isError, savedStoryId]);

  // Move forward from `fromId`: `choiceIndex` on a story node, `success` on a
  // minigame node. The server decides where that leads and persists it; we
  // preview ordinary scenes from the cached graph. Minigame entry waits for
  // the saved checkpoint before mounting a game that starts a server session.
  const advance = useCallback(
    async (fromId, options) => {
      if (busy || paused || phaseLocked) return;
      setBusy(true);
      setError("");

      const previousStory = story;
      const previousMinigame = activeMinigame;
      const predicted = predictNext(fromId, options);
      try {
        await advanceStoryView({
          predicted,
          previous: previousMinigame ? { storyID: previousMinigame } : previousStory,
          advance: () => advanceStory(fromId, options),
          show,
        });
        void refreshPhaseAccess();
      } catch (err) {
        setError(err.response?.data?.message || err.message);
        void refreshPhaseAccess();
      } finally {
        setBusy(false);
      }
    },
    [busy, show, paused, phaseLocked, refreshPhaseAccess, story, activeMinigame]
  );

  // Parse current line for speaker, character identity, and clean dialogue
  const currentLineData = useMemo(() => {
    if (!story || !story.text || story.text.length === 0) {
      return {
        speaker: null,
        characterKey: null,
        dialogue: "",
        isPlayer1: false,
        isPlayer2: false,
        isLibrarian: false,
        isShopkeeper: false,
        isAction: false,
      };
    }

    const raw = story.text[currentLineIndex] || "";
    const characterFromSchema = story.characters?.[currentLineIndex] || null;

    // Check for inline speaker format: "PLAYER 1: ...", "PLAYER 2: ...", "LIBRARIAN: ..."
    const speakerMatch = raw.match(/^([A-Za-z0-9\s_]+):\s*(.*)$/s);

    let speakerName = null;
    let dialogueText = raw.trim();

    if (speakerMatch) {
      speakerName = speakerMatch[1].trim();
      dialogueText = speakerMatch[2].trim();
    } else if (characterFromSchema && characterFromSchema.toLowerCase() !== "narrator") {
      speakerName = characterFromSchema;
    }

    const characterKey = getCharacterKey(speakerName);
    const isAction = dialogueText.startsWith("(") && dialogueText.endsWith(")");

    return {
      speaker: isAction ? null : speakerName,
      characterKey: isAction ? null : characterKey,
      dialogue: dialogueText,
      isPlayer1: !isAction && characterKey === "PLAYER1",
      isPlayer2: !isAction && characterKey === "PLAYER2",
      isLibrarian: !isAction && characterKey === "LIBRARIAN",
      isShopkeeper: !isAction && characterKey === "SHOPKEEPER",
      isAction,
    };
  }, [story, currentLineIndex]);

  // Determine stage participants for the current slide (who is in the scene)
  const sceneParticipants = useMemo(() => {
    if (!story) return { left: CHARACTER_CONFIGS.PLAYER1, right: CHARACTER_CONFIGS.PLAYER2 };

    const speakerKeys = new Set();

    if (Array.isArray(story.characters)) {
      story.characters.forEach((c) => {
        const k = getCharacterKey(c);
        if (k) speakerKeys.add(k);
      });
    }

    if (Array.isArray(story.text)) {
      story.text.forEach((line) => {
        if (typeof line === "string") {
          const match = line.match(/^([A-Za-z0-9\s_]+):\s*(.*)$/s);
          if (match) {
            const k = getCharacterKey(match[1]);
            if (k) speakerKeys.add(k);
          }
        }
      });
    }

    const hasP1 = speakerKeys.has("PLAYER1");
    const hasP2 = speakerKeys.has("PLAYER2");

    // All NPC speakers present on this slide
    const npcs = [...speakerKeys].filter((k) => k !== "PLAYER1" && k !== "PLAYER2");

    // Dynamic: If the currently speaking character on this line is an NPC, put that NPC on stage!
    const activeKey = currentLineData.characterKey;
    const isCurrentNpc = activeKey && activeKey !== "PLAYER1" && activeKey !== "PLAYER2";
    const currentNpc = isCurrentNpc
      ? CHARACTER_CONFIGS[activeKey]
      : (npcs[0] ? CHARACTER_CONFIGS[npcs[0]] : null);

    // Both players speaking -> standard P1 & P2 stage
    if (hasP1 && hasP2 && !isCurrentNpc) {
      return { left: CHARACTER_CONFIGS.PLAYER1, right: CHARACTER_CONFIGS.PLAYER2 };
    }

    // NPC + Player 2
    if (currentNpc && (hasP2 || isCurrentNpc) && !hasP1) {
      return { left: currentNpc, right: CHARACTER_CONFIGS.PLAYER2 };
    }

    // NPC + Player 1
    if (currentNpc && hasP1 && !hasP2) {
      return { left: CHARACTER_CONFIGS.PLAYER1, right: currentNpc };
    }

    // Two NPCs or NPC alone
    if (currentNpc) {
      const otherNpcKey = npcs.find((k) => k !== currentNpc.id);
      return { left: currentNpc, right: otherNpcKey ? CHARACTER_CONFIGS[otherNpcKey] : null };
    }

    // Only Player 1
    if (hasP1 && !hasP2) {
      return { left: CHARACTER_CONFIGS.PLAYER1, right: null };
    }

    // Only Player 2
    if (hasP2 && !hasP1) {
      return { left: null, right: CHARACTER_CONFIGS.PLAYER2 };
    }

    return { left: CHARACTER_CONFIGS.PLAYER1, right: CHARACTER_CONFIGS.PLAYER2 };
  }, [story, currentLineData.characterKey]);

  // Active speaker positioning on stage
  const activeSpeakerSide = useMemo(() => {
    if (!currentLineData.characterKey) return null;
    if (sceneParticipants.left && sceneParticipants.left.id === currentLineData.characterKey) {
      return "left";
    }
    if (sceneParticipants.right && sceneParticipants.right.id === currentLineData.characterKey) {
      return "right";
    }
    return currentLineData.isPlayer2 ? "right" : "left";
  }, [currentLineData.characterKey, currentLineData.isPlayer2, sceneParticipants]);

  const activeSpeakerConfig = useMemo(() => {
    if (!currentLineData.speaker) return null;
    if (currentLineData.characterKey && CHARACTER_CONFIGS[currentLineData.characterKey]) {
      return CHARACTER_CONFIGS[currentLineData.characterKey];
    }
    return {
      id: "OTHER",
      name: currentLineData.speaker,
      avatarKey: null,
      borderColor: "border-amber-400/60",
      activeRing: "ring-2 ring-amber-400/30 shadow-md",
      tagBg: "bg-gray-900/95 border-white/20 text-gray-200",
      textColor: "text-gray-300",
      dialogueTextColor: "text-gray-200",
      dialogueBorder: "border-white/20",
      pulseColor: "bg-amber-400",
      cursorColor: "bg-white",
    };
  }, [currentLineData.speaker, currentLineData.characterKey]);

  // Typewriter effect driven by currentLineIndex
  useEffect(() => {
    if (!story || !story.text || activeMinigame || paused) return;

    const targetText = currentLineData.dialogue;
    let typingInterval;
    const frame = requestAnimationFrame(() => {
      setDisplayedText("");
      setIsLineComplete(false);
      if (story.storyID === "01a") {
        setDisplayedText(targetText);
        setIsLineComplete(true);
        return;
      }
      let charIndex = 0;
      const speed = targetText.length > 100 ? 12 : 18;
      typingInterval = setInterval(() => {
        charIndex++;
        setDisplayedText(targetText.substring(0, charIndex));
        if (charIndex >= targetText.length) {
          clearInterval(typingInterval);
          setIsLineComplete(true);
        }
      }, speed);
    });
    return () => { cancelAnimationFrame(frame); clearInterval(typingInterval); };
  }, [story, currentLineIndex, currentLineData, activeMinigame, paused]);

  // Complete current line instantly (Skip typewriter)
  const skipCurrentLine = useCallback(() => {
    if (!currentLineData.dialogue) return;
    setDisplayedText(currentLineData.dialogue);
    setIsLineComplete(true);
  }, [currentLineData]);

  // Background and cutscene video resolver from storyAssetMap
  const currentMedia =
    story?.backgroundImg ||
    STORY_ASSET_MAP[story?.storyID] ||
    assetMap["Library.png"] ||
    "https://res.cloudinary.com/jfogycon/image/upload/f_auto,q_auto/v1791033447/hopeless_opus/story/Library.png";

  const isVideo = Boolean(
    currentMedia &&
      (currentMedia.toLowerCase().includes(".mp4") ||
        currentMedia.toLowerCase().includes("/video/upload/") ||
        currentMedia.toLowerCase().includes(".webm"))
  );

  // The opening poem (node 01a) is shown without the dialogue box
  const isPoem = story?.storyID === "01a";

  const isCutscene = Boolean(
    story?.isCutscene ||
    story?.dialogueBox === false ||
    (isVideo && (!story?.text || story.text.length === 0 || (story.text.length === 1 && !story.text[0]?.trim())))
  );

  // Advance to next line or next node / minigame
  const advanceDialogue = useCallback(() => {
    if (!story || activeMinigame || paused || phaseGate) return;

    // Pure video cutscene with no dialogue box
    if (isCutscene) {
      if (awaitingFinalScene) {
        setFinalSceneDone(true);
        return;
      }
      advance(story.storyID, { choiceIndex: 0 });
      return;
    }

    if (!story.text) return;

    // The opening poem reveals its left half, then its right half, then moves on
    if (isPoem) {
      if (poemStage === 0) {
        setPoemStage(1);
        return;
      }
      advance(story.storyID, { choiceIndex: 0 });
      return;
    }

    // 1. If typewriter is still typing, finish line instantly
    if (!isLineComplete) {
      skipCurrentLine();
      return;
    }

    // 2. If there are more lines in this node, advance line
    if (currentLineIndex < story.text.length - 1) {
      setCurrentLineIndex((prev) => prev + 1);
      return;
    }

    // 3. On the last line of a branching node, wait for a choice
    if (story.choice && story.choice.length > 1) {
      return;
    }

    // 4. The last line of a Phase 3 ending hands over to the credits
    if (awaitingFinalScene) {
      setFinalSceneDone(true);
      return;
    }

    // 5. Otherwise move on — the server resolves nextID[0], minigame or scene
    advance(story.storyID, { choiceIndex: 0 });
  }, [story, isLineComplete, currentLineIndex, skipCurrentLine, advance, activeMinigame, paused, phaseGate, poemStage, isCutscene, isPoem, awaitingFinalScene]);

  // Keyboard navigation (Space or Right Arrow)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeMinigame) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") {
        e.preventDefault();
        advanceDialogue();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advanceDialogue, activeMinigame]);

  // Handle choice button selection
  const handleChoiceClick = (choiceIndex) => {
    if (!story) return;
    advance(story.storyID, { choiceIndex });
  };

  // Minigame finished: the server picks the win or lose branch of the MG* node
  const handleMinigameComplete = useCallback(
    (outcome) => {
      if (typeof outcome === "object" && outcome !== null) {
        const isWin = Boolean(outcome.solved ?? outcome.success ?? outcome.won);
        advance(activeMinigame, {
          success: isWin,
          skipped: Boolean(outcome.skipped),
          hintsUsed: outcome.hintsUsed ?? outcome.hints ?? 0,
          retries: outcome.retries ?? 0,
          timeTakenSeconds: outcome.timeTakenSeconds ?? outcome.timeTaken,
        });
      } else {
        const isWin = typeof outcome === "boolean" ? outcome : Boolean(outcome);
        advance(activeMinigame, { success: isWin });
      }
    },
    [advance, activeMinigame]
  );

  // The <audio>/<video> `muted` props follow this; no story node has music yet,
  // so gating on audioRef made cutscene sound impossible to turn on.
  const toggleMute = () => setIsMuted((m) => !m);

  // Start the credits with sound; if the browser refuses, play them muted instead
  // of leaving a frozen frame (the credits toggle lets the player turn sound on).
  useEffect(() => {
    const video = creditsRef.current;
    if (!creditsPlaying || !video) return;
    video.play().catch(() => {
      video.muted = true;
      setCreditsMuted(true);
      video.play().catch(() => {});
    });
  }, [creditsPlaying]);

  // Time Jump Transition detection
  const timeJumpData = useMemo(() => {
    if (!story) return null;
    const isJumpId = typeof story.storyID === "string" && /jump/i.test(story.storyID);
    const lineWithJump = (story.text || []).find(
      (t) => typeof t === "string" && /jump\s*in\s*time/i.test(t)
    );
    if (!isJumpId && !lineWithJump && !story.isJumpInTime) return null;

    let fromYear = "YEAR 1";
    let toYear = "YEAR 2";
    const text = lineWithJump || story.text?.[0] || "Jump in time";

    const NODE_YEAR_MAP = {
      "2_img_jumpin_1002c": { fromYear: "1564", toYear: "2026" },
      "2_img_jumpin_1003e": { fromYear: "2026", toYear: "1564" },
      "2_img_jumpin_1013g": { fromYear: "1564", toYear: "2026" },
      "2_img_jumpin_1014e": { fromYear: "2026", toYear: "1564" },
      "2_img_jumpin_501": { fromYear: "1564", toYear: "2026" },
      "2_img_jumpin_511": { fromYear: "2026", toYear: "1564" },
      "3_3": { fromYear: "2026", toYear: "1987" },
      "3_37": { fromYear: "1987", toYear: "2026" },
      "3_43a": { fromYear: "2026", toYear: "1987" },
      "3_43A": { fromYear: "2026", toYear: "1987" },
      "3_62": { fromYear: "2007", toYear: "2026" },
    };

    if (story.storyID && NODE_YEAR_MAP[story.storyID]) {
      fromYear = NODE_YEAR_MAP[story.storyID].fromYear;
      toYear = NODE_YEAR_MAP[story.storyID].toYear;
    }

    if (lineWithJump) {
      const match = lineWithJump.match(/from\s+([A-Za-z0-9\s]+?)\s+to\s+([A-Za-z0-9\s]+)/i);
      if (match) {
        fromYear = match[1].trim();
        toYear = match[2].trim();
      }
    }

    const isVideoMedia =
      typeof story.backgroundImg === "string" &&
      (story.backgroundImg.toLowerCase().endsWith(".mp4") ||
        story.backgroundImg.toLowerCase().endsWith(".webm") ||
        story.backgroundImg.includes("/video/upload/"));

    return {
      fromYear,
      toYear,
      text,
      customMedia: isVideoMedia ? story.backgroundImg : null,
    };
  }, [story]);
  const isLastLine = story?.text && currentLineIndex >= story.text.length - 1;
  const hasChoices = isLastLine && story?.choice && story.choice.length > 1;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans text-gray-100">
      {/* Points badge: visible on /play, but hidden during phase 2 and phase 3 minigames (storyID prefixed "2_"/"3_") */}
      {!/^[23]_/.test(activeMinigame || "") && !creditsPlaying && (
        <div
          className="fixed top-4 right-4 z-60 flex items-center gap-2 border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-4 py-2 rounded-full font-serif text-sm font-bold leading-none tracking-wide text-[#e8b65c] [outline:1px_solid_#351b08] [text-shadow:1px_2px_3px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901]"
          title="Your team's points"
        >
          <span aria-hidden="true">✦</span>
          <span>{points} pts</span>
        </div>
      )}
      {paused && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-black/85 p-6" role="alert">
          <section className="max-w-md rounded-xl border border-amber-400/30 bg-admin-sidebar p-8 text-center">
            <h2 className="mb-3 text-2xl font-semibold text-amber-200">Event paused</h2>
            <p className="text-sm leading-6">{controls.data?.notice || "Please wait for an administrator to resume the event."}</p>
            <p className="mt-4 text-xs text-slate-400">Your saved checkpoint is retained. In-game timers continue in this version.</p>
            <a className="mt-5 inline-block text-sm text-amber-200" href="/">Back to home</a>
          </section>
        </div>
      )}
      {creditsPlaying && (
        <>
          <video
            key="end-credits-video"
            ref={creditsRef}
            src="/hoend.mp4"
            autoPlay
            playsInline
            muted={creditsMuted}
            onEnded={() => setShowCredits(false)}
            onClick={() => setShowCredits(false)}
            className="fixed inset-0 w-full h-full object-cover z-50 bg-black cursor-pointer"
          />
          {/* The HUD toggle sits under the video, so the credits carry their own */}
          <button
            type="button"
            onClick={() => setCreditsMuted((m) => !m)}
            className="fixed bottom-4 right-4 z-[60] p-3 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 text-gray-200 transition-all hover:scale-105"
            title={creditsMuted ? "Unmute Audio" : "Mute Audio"}
          >
            {creditsMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </>
      )}
      {!paused && phaseGate && (!isPhase3Ending || !showCredits) && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-black/85 p-6">
          <section className="max-w-lg rounded-xl border border-amber-400/30 bg-amber-950 p-8 text-center" aria-labelledby="phase-gate-title">
            <p className="mb-3 text-xs uppercase tracking-widest text-amber-300">
              Hopeless Opus · Day {teamAccess.data?.currentPhase}
            </p>
            <h2 id="phase-gate-title" className="mb-4 font-serif text-3xl text-amber-100">
              {teamAccess.data?.atBoundary ? `Phase ${teamAccess.data?.currentPhase} complete` : `Phase ${teamAccess.data?.phase} is locked`}
            </h2>
            <p role="status" className="text-sm leading-6 text-amber-100/80">
              {isPhase3Ending ? "That is the end of the story. Thank you for playing." : teamAccess.data?.message}
            </p>
            <p className="mt-4 text-xs leading-5 text-amber-100/60">
              Your team's checkpoint is saved. This page checks for admin access changes automatically.
            </p>
            {teamAccess.data?.allowed && !isPhase3Ending && (
              <button
                type="button"
                className="mt-6 rounded-lg bg-amber-200 px-6 py-3 font-semibold text-amber-950 disabled:opacity-50"
                disabled={busy || !story}
                onClick={() => advance(teamAccess.data?.currentStoryId, { choiceIndex: 0 })}
              >
                Continue to Phase {teamAccess.data?.phase}
              </button>
            )}
            {error && teamAccess.data?.allowed && (
              <p role="alert" className="mt-4 text-sm text-rose-200">
                {error}
              </p>
            )}
            <a className="mt-6 block text-sm text-amber-200 underline" href="/">
              Back to home
            </a>
          </section>
        </div>
      )}
      {/* Background Image or Cutscene Video */}
      {isVideo ? (
        <video
          key={currentMedia}
          src={currentMedia}
          autoPlay
          loop={!isCutscene}
          onEnded={isCutscene ? () => advance(story.storyID, { choiceIndex: 0 }) : undefined}
          muted={isMuted}
          playsInline
          className={`absolute inset-0 w-full h-full object-cover ${isCutscene ? "cursor-pointer" : ""}`}
          onClick={isCutscene ? advanceDialogue : undefined}
        />
      ) : (
        <div
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ease-in-out ${bgTransition ? "opacity-30" : "opacity-100"
            }`}
          style={{ backgroundImage: `url(${currentMedia})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/60" />
        </div>
      )}

      {/* Background Audio */}
      {story?.backgroundMusic && (
        <audio
          ref={audioRef}
          src={story.backgroundMusic}
          loop
          autoPlay
          muted={isMuted}
        />
      )}

      {/* Top Header Bar */}
      {/* Hidden during minigames and time jumps */}
      <header hidden={!!activeMinigame || !!timeJumpData} className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent">
        <div className="flex items-center gap-3">
          <a
            href="/"
            aria-label="Return to home"
            title="Home"
            className="border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-[14px] pb-[7px] pt-[6px] font-serif text-sm font-bold leading-none tracking-[0.16em] text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_3px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,transform] duration-200 hover:-translate-y-px hover:brightness-[1.18] focus-visible:-translate-y-px focus-visible:brightness-[1.18] focus-visible:[outline:1px_solid_#e5ad4c]"
          >
            HOME
          </a>
          <BookOpen className="w-5 h-5 text-amber-400" />
          <h1 className="text-sm md:text-base font-serif font-bold tracking-wide text-amber-200">
            Hopeless Opus — Visual Novel
          </h1>
          {/* Node ID is a spoiler-free debugging aid; dev builds only */}
          {import.meta.env.DEV && story && (
            <span className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-[11px] font-mono text-gray-300">
              Node: {story.storyID}
            </span>
          )}
        </div>

        {/* Jump-to-node and reset were removed: progress is saved on the server,
            so the client can't move the team to an arbitrary node. */}
        <div className="flex items-center gap-3">
          {/* Audio Toggle */}
          <button
            type="button"
            onClick={toggleMute}
            className="p-2 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 text-gray-200 transition-all hover:scale-105"
            title={isMuted ? "Unmute Audio" : "Mute Audio"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Presentation Area: Minigame or Dialogue */}
      <main className={`relative z-20 flex flex-col justify-end w-full h-full ${activeMinigame || isCutscene || timeJumpData ? "p-0" : "p-6 md:p-12 md:pb-5"}`}>
        {activeMinigame ? (
          /* Minigame Challenge (Triggered between dialogues before next dialogue comes) */
          <div className="relative flex items-center justify-center w-full h-full animate-fade-in overflow-hidden">
            <MinigameLoader
              id={activeMinigame}
              onComplete={handleMinigameComplete}
            />
          </div>
        ) : !story ? (
          <div className="w-full max-w-5xl mx-auto mb-[20vh] text-center font-serif text-lg text-amber-200">
            {error || (busy ? "Opening the ledger…" : "The end — for now.")}
          </div>
        ) : isPoem ? (
          /* Opening poem: no dialogue box. The left half appears first, in full;
             the right half appears only once the reader advances. */
          <div
            onClick={advanceDialogue}
            className="absolute inset-0 overflow-y-auto top-14 sm:top-16 md:top-24 px-4 sm:px-8 md:pl-64 md:pr-12 pb-16 cursor-pointer ink-font font-bold leading-relaxed text-[#2b1d0e] [-webkit-text-stroke:0.6px_#2b1d0e]"
          >
            {/* First half of the poem on the left, second half on the right */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-8 md:gap-16">
              {[0, Math.ceil(story.text.length / 2)].map((start, half) => (
                <div
                  key={half === 1 ? `${start}-${poemStage}` : start}
                  className={`text-left text-xl sm:text-2xl md:text-3xl lg:text-5xl ${half === 1 && poemStage < 1 ? "hidden sm:block sm:invisible" : ""
                    }`}
                >
                  {story.text
                    .slice(start, start + Math.ceil(story.text.length / 2))
                    .map((line, k) => (
                      <p
                        key={start + k}
                        className="min-h-[1.3em] sm:min-h-[1.6em] ink-line"
                        style={{ animationDelay: `${k * 0.15}s` }}
                      >
                        {half === 0 || poemStage >= 1 ? line : ""}
                      </p>
                    ))}
                </div>
              ))}
            </div>
          </div>
        ) : timeJumpData ? (
          /* Time Jump Transition Screen */
          <TimeJumpScreen
            key={`tj-${story.storyID}-${timeJumpData.fromYear}-${timeJumpData.toYear}`}
            fromYear={timeJumpData.fromYear}
            toYear={timeJumpData.toYear}
            text={timeJumpData.text}
            customMedia={timeJumpData.customMedia}
            onComplete={() => advance(story.storyID, { choiceIndex: 0 })}
          />
        ) : isCutscene ? (
          /* Fullscreen Video Cutscene without dialogue box */
          <div
            onClick={advanceDialogue}
            className="absolute inset-0 cursor-pointer flex flex-col justify-end p-8 pointer-events-auto select-none"
          >
          </div>
        ) : (
          /* Standard Dialogue Presentation */
          <div className="w-full max-w-5xl mx-auto flex flex-col gap-4">
            {error && (
              <p className="rounded-lg border border-rose-500/50 bg-rose-950/80 px-4 py-2 text-sm text-rose-200">
                {error}
              </p>
            )}
            {/* Interactive Choices Grid */}
            {hasChoices && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2 animate-fade-in">
                {story.choice.map((choiceText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChoiceClick(idx)}
                    className="flex items-center justify-between px-6 py-4 rounded-xl bg-amber-950/85 hover:bg-amber-900 border border-amber-500/60 hover:border-amber-300 text-amber-200 font-serif font-semibold text-sm transition-all hover:scale-[1.02] shadow-[0_0_20px_rgba(245,158,11,0.25)]"
                  >
                    <span>{choiceText}</span>
                    <Play className="w-4 h-4 text-amber-400" />
                  </button>
                ))}
              </div>
            )}

            {/* Visual Novel Dialogue Box */}
            <div
              onClick={advanceDialogue}
              className={`group relative mt-14 cursor-pointer rounded-2xl border bg-gray-950/5 p-6 pt-16 backdrop-blur-[2px] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_20px_50px_rgba(0,0,0,0.35)] transition-all md:p-8 md:pt-20 ${
                activeSpeakerConfig
                  ? activeSpeakerConfig.dialogueBorder
                  : "border-white/15 hover:border-amber-500/30"
              }`}
            >
              {/* Only the character who is speaking shows a portrait, overlapping the dialogue card's upper corner. */}
              {sceneParticipants.left && sceneParticipants.left.avatarKey && assetMap[sceneParticipants.left.avatarKey] && activeSpeakerSide === "left" && !currentLineData.isAction && (
                <div
                  className={`pointer-events-none absolute -top-12 -left-6 z-10 flex items-center gap-3 transition-all duration-300 sm:-left-10 ${
                    activeSpeakerSide === "left"
                      ? "scale-105 opacity-100"
                      : activeSpeakerSide === "right"
                        ? "scale-95 opacity-70"
                        : "scale-100 opacity-90"
                  }`}
                >
                  <div
                    className={`relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 bg-gray-950 shadow-xl transition-all ${
                      activeSpeakerSide === "left"
                        ? `${sceneParticipants.left.borderColor} ${sceneParticipants.left.activeRing}`
                        : "border-white/30 shadow-md"
                    }`}
                  >
                    <img src={assetMap[sceneParticipants.left.avatarKey]} alt={sceneParticipants.left.name} className="block h-full w-full object-cover" />
                    {activeSpeakerSide === "left" && (
                      <>
                        <span className={`absolute -right-1 -top-1 h-3 w-3 rounded-full ${sceneParticipants.left.pulseColor} animate-ping`} />
                        <span className={`absolute inset-x-1 bottom-1 rounded bg-black/70 px-1 py-0.5 text-center font-mono text-[10px] font-bold uppercase tracking-wide ${sceneParticipants.left.textColor}`}>
                          {sceneParticipants.left.name}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {sceneParticipants.right && sceneParticipants.right.avatarKey && assetMap[sceneParticipants.right.avatarKey] && activeSpeakerSide === "right" && !currentLineData.isAction && (
                <div
                  className={`pointer-events-none absolute -top-12 -right-6 z-10 flex flex-row-reverse items-center gap-3 transition-all duration-300 sm:-right-10 ${
                    activeSpeakerSide === "right"
                      ? "scale-105 opacity-100"
                      : activeSpeakerSide === "left"
                        ? "scale-95 opacity-70"
                        : "scale-100 opacity-90"
                  }`}
                >
                  <div
                    className={`relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 bg-gray-950 shadow-xl transition-all ${
                      activeSpeakerSide === "right"
                        ? `${sceneParticipants.right.borderColor} ${sceneParticipants.right.activeRing}`
                        : "border-white/30 shadow-md"
                    }`}
                  >
                    <img src={assetMap[sceneParticipants.right.avatarKey]} alt={sceneParticipants.right.name} className="block h-full w-full object-cover" />
                    {activeSpeakerSide === "right" && (
                      <>
                        <span className={`absolute -left-1 -top-1 h-3 w-3 rounded-full ${sceneParticipants.right.pulseColor} animate-ping`} />
                        <span className={`absolute inset-x-1 bottom-1 rounded bg-black/70 px-1 py-0.5 text-center font-mono text-[10px] font-bold uppercase tracking-wide ${sceneParticipants.right.textColor}`}>
                          {sceneParticipants.right.name}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Dialogue Text with Typewriter */}
              <div
                className={`min-h-[72px] text-base md:text-lg leading-relaxed font-serif ${currentLineData.isAction
                  ? "italic text-amber-200/80"
                  : activeSpeakerConfig
                    ? activeSpeakerConfig.dialogueTextColor
                    : "text-gray-200"
                  }`}
              >
                {currentLineData.speaker && !currentLineData.characterKey && (
                  <span className="mr-2 font-bold text-amber-300">
                    {formatSpeakerName(currentLineData.speaker)}:
                  </span>
                )}
                {displayedText}
                {!isLineComplete && (
                  <span
                    className={`inline-block w-2 h-4 ml-1 animate-pulse ${activeSpeakerConfig ? activeSpeakerConfig.cursorColor : "bg-white"
                      }`}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
