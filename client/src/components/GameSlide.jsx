import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Volume2,
  VolumeX,
  FastForward,
  Play,
  BookOpen,
} from "lucide-react";
import MinigameLoader from "./MinigameLoader";
import STORY_ASSET_MAP from "../story/storyAssetMap.json";
import assetMap from "../story/cloudinaryAssetMap.json";
import { useQuery } from "@tanstack/react-query";
import { runtimeStatus } from "../features/admin/api.js";

import { minigameFor } from "../minigames/registry.js";
import { advanceStory, isMinigame, loadCurrentStory, loadPhaseAccess } from "../story.js";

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
  const refreshPhaseAccess = teamAccess.refetch;
  const phaseAvailable = teamAccess.data?.allowed;
  const phaseLocked = phaseAvailable === false;
  const phaseGate = phaseLocked || Boolean(teamAccess.data?.atBoundary);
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
    setCurrentLineIndex(0);
    setDisplayedText("");
    setIsLineComplete(false);
    setPoemStage(0);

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
  // minigame node. The server decides where that leads.
  const advance = useCallback(
    async (fromId, options) => {
      if (busy || paused || phaseLocked) return;
      setBusy(true);
      setError("");
      try {
        const result = await advanceStory(fromId, options);
        await show(result.minigameId ? { storyID: result.minigameId } : result.story);
        void refreshPhaseAccess();
      } catch (err) {
        setError(err.response?.data?.message || err.message);
        void refreshPhaseAccess();
      } finally {
        setBusy(false);
      }
    },
    [busy, show, paused, phaseLocked, refreshPhaseAccess]
  );

  // Parse current line for speaker, character identity, and clean dialogue
  const currentLineData = useMemo(() => {
    if (!story || !story.text || story.text.length === 0) {
      return {
        speaker: null,
        dialogue: "",
        isPlayer1: false,
        isPlayer2: false,
        isLibrarian: false,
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
    } else if (characterFromSchema) {
      speakerName = characterFromSchema;
    }

    const upperSpeaker = (speakerName || "").toUpperCase();
    const isPlayer1 = upperSpeaker.includes("PLAYER 1");
    const isPlayer2 = upperSpeaker.includes("PLAYER 2");
    const isLibrarian = upperSpeaker.includes("LIBRARIAN");
    const isShopkeeper = upperSpeaker.includes("SHOPKEEPER");
    const isAction = dialogueText.startsWith("(") && dialogueText.endsWith(")");

    return {
      speaker: speakerName,
      dialogue: dialogueText,
      isPlayer1,
      isPlayer2,
      isLibrarian,
      isShopkeeper,
      isAction,
    };
  }, [story, currentLineIndex]);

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

  // Advance to next line or next node / minigame
  const advanceDialogue = useCallback(() => {
    if (!story || !story.text || activeMinigame || paused || phaseGate) return;

    // The opening poem reveals its left half, then its right half, then moves on
    if (story.storyID === "01a") {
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

    // 4. Otherwise move on — the server resolves nextID[0], minigame or scene
    advance(story.storyID, { choiceIndex: 0 });
  }, [story, isLineComplete, currentLineIndex, skipCurrentLine, advance, activeMinigame, paused, phaseGate, poemStage]);

  // Keyboard navigation (Space or Right Arrow)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeMinigame) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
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
    (success) => {
      const isWin = typeof success === "boolean" ? success : Boolean(success?.solved ?? success?.success ?? success);
      advance(activeMinigame, { success: isWin });
    },
    [advance, activeMinigame]
  );

  // The <audio>/<video> `muted` props follow this; no story node has music yet,
  // so gating on audioRef made cutscene sound impossible to turn on.
  const toggleMute = () => setIsMuted((m) => !m);

  // The opening poem (node 01a) is shown without the dialogue box
  const isPoem = story?.storyID === "01a";

  const isLastLine = story?.text && currentLineIndex >= story.text.length - 1;
  const hasChoices = isLastLine && story?.choice && story.choice.length > 1;

  // Background and cutscene video resolver from storyAssetMap
  const currentMedia =
    story?.backgroundImg ||
    STORY_ASSET_MAP[story?.storyID] ||
    assetMap["Library.png"] ||
    "https://res.cloudinary.com/jfogycon/image/upload/f_auto,q_auto/v1791033447/hopeless_opus/story/Library.png";

  const isVideo = currentMedia.toLowerCase().endsWith(".mp4");

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans text-gray-100">
      {paused && <div className="absolute inset-0 z-50 grid place-items-center bg-black/85 p-6" role="alert"><section className="max-w-md rounded-xl border border-amber-400/30 bg-admin-sidebar p-8 text-center"><h2 className="mb-3 text-2xl font-semibold text-amber-200">Event paused</h2><p className="text-sm leading-6">{controls.data.notice || "Please wait for an administrator to resume the event."}</p><p className="mt-4 text-xs text-slate-400">Your saved checkpoint is retained. In-game timers continue in this version.</p><a className="mt-5 inline-block text-sm text-amber-200" href="/">Back to home</a></section></div>}
      {!paused && phaseGate && <div className="absolute inset-0 z-50 grid place-items-center bg-black/85 p-6"><section className="max-w-lg rounded-xl border border-amber-400/30 bg-amber-950 p-8 text-center" aria-labelledby="phase-gate-title">
        <p className="mb-3 text-xs uppercase tracking-widest text-amber-300">Hopeless Opus · Day {teamAccess.data.currentPhase}</p>
        <h2 id="phase-gate-title" className="mb-4 font-serif text-3xl text-amber-100">{teamAccess.data.atBoundary ? `Phase ${teamAccess.data.currentPhase} complete` : `Phase ${teamAccess.data.phase} is locked`}</h2>
        <p role="status" className="text-sm leading-6 text-amber-100/80">{teamAccess.data.message}</p>
        <p className="mt-4 text-xs leading-5 text-amber-100/60">Your team's checkpoint is saved. This page checks for admin access changes automatically.</p>
        {teamAccess.data.allowed && <button type="button" className="mt-6 rounded-lg bg-amber-200 px-6 py-3 font-semibold text-amber-950 disabled:opacity-50" disabled={busy || !story} onClick={() => advance(teamAccess.data.currentStoryId, { choiceIndex: 0 })}>Continue to Phase {teamAccess.data.phase}</button>}
        {error && teamAccess.data.allowed && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}
        <a className="mt-6 block text-sm text-amber-200 underline" href="/">Back to home</a>
      </section></div>}
      {/* Background Image or Cutscene Video */}
      {isVideo ? (
        <video
          key={currentMedia}
          src={currentMedia}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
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
      {/* Hidden during minigames: it sat above them and swallowed clicks on their top bar */}
      <header hidden={!!activeMinigame} className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent">
        <div className="flex items-center gap-3">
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
      <main className={`relative z-20 flex flex-col justify-end w-full h-full ${activeMinigame ? "p-0" : "p-6 md:p-12"}`}>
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
                  className={`text-left text-xl sm:text-2xl md:text-3xl lg:text-5xl ${
                    half === 1 && poemStage < 1 ? "hidden sm:block sm:invisible" : ""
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
            <p className="mt-6 font-mono text-[11px] text-[#5a4630]">
              {poemStage < 1 ? "Click or Press Space to continue ▼" : "Click or Press Space to advance ▼"}
            </p>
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

            {/* Character Stage: Left (Player 1 / Librarian / Shopkeeper) vs Right (Player 2) */}
            <div className="flex items-end justify-between px-4 sm:px-8 -mb-2 pointer-events-none">
              {/* LEFT CHARACTER: Player 1 / Librarian / Shopkeeper */}
              <div
                className={`flex items-center gap-3 transition-all duration-300 ${currentLineData.isPlayer1 || currentLineData.isLibrarian || currentLineData.isShopkeeper
                  ? "scale-105 translate-x-0"
                  : "scale-100"
                  }`}
              >
                <div
                  className={`relative flex items-center justify-center w-14 h-14 rounded-2xl border-2 transition-all shadow-xl overflow-hidden bg-gray-950 ${currentLineData.isPlayer1
                    ? "border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.5)] ring-2 ring-amber-400/40"
                    : currentLineData.isLibrarian
                      ? "border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.5)] ring-2 ring-rose-500/40"
                      : currentLineData.isShopkeeper
                        ? "border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)] ring-2 ring-emerald-500/40"
                        : "border-white/30 shadow-md"
                    }`}
                >
                  <img
                    src={
                      currentLineData.isLibrarian
                        ? assetMap["characters/librarian.png"]
                        : currentLineData.isShopkeeper
                          ? assetMap["characters/shopkeeper.png"]
                          : assetMap["characters/player1.jpeg"]
                    }
                    alt={currentLineData.speaker || "Player 1"}
                    className="w-full h-full object-cover block"
                  />
                  {(currentLineData.isPlayer1 || currentLineData.isLibrarian || currentLineData.isShopkeeper) && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-ping" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span
                    className={`font-mono text-xs uppercase font-bold tracking-wider transition-colors ${currentLineData.isLibrarian
                      ? "text-rose-300"
                      : currentLineData.isShopkeeper
                        ? "text-emerald-300"
                        : currentLineData.isPlayer1
                          ? "text-amber-300"
                          : "text-gray-300"
                      }`}
                  >
                    {currentLineData.isLibrarian
                      ? "Librarian"
                      : currentLineData.isShopkeeper
                        ? "Shopkeeper"
                        : "Player 1"}
                  </span>
                </div>
              </div>

              {/* RIGHT CHARACTER: Player 2 */}
              <div
                className={`flex items-center gap-3 flex-row-reverse transition-all duration-300 ${currentLineData.isPlayer2
                  ? "scale-105 translate-x-0"
                  : "scale-100"
                  }`}
              >
                <div
                  className={`relative flex items-center justify-center w-14 h-14 rounded-2xl border-2 transition-all shadow-xl overflow-hidden bg-gray-950 ${currentLineData.isPlayer2
                    ? "border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.5)] ring-2 ring-cyan-400/40"
                    : "border-white/30 shadow-md"
                    }`}
                >
                  <img
                    src={assetMap["characters/player2.png"]}
                    alt="Player 2"
                    className="w-full h-full object-cover block"
                  />
                  {currentLineData.isPlayer2 && (
                    <span className="absolute -top-1 -left-1 w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
                  )}
                </div>
                <div className="flex flex-col items-end">
                  <span
                    className={`font-mono text-xs uppercase font-bold tracking-wider transition-colors ${currentLineData.isPlayer2 ? "text-cyan-300" : "text-gray-300"
                      }`}
                  >
                    Player 2
                  </span>
                </div>
              </div>
            </div>

            {/* Visual Novel Dialogue Box */}
            <div
              onClick={advanceDialogue}
              className={`group relative cursor-pointer rounded-2xl bg-gray-950/90 backdrop-blur-xl border p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.85)] transition-all ${currentLineData.isPlayer1
                ? "border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.15)]"
                : currentLineData.isPlayer2
                  ? "border-cyan-500/60 shadow-[0_0_30px_rgba(6,182,212,0.15)]"
                  : currentLineData.isLibrarian
                    ? "border-rose-500/60 shadow-[0_0_30px_rgba(244,63,94,0.15)]"
                    : "border-white/15 hover:border-amber-500/30"
                }`}
            >
              {/* Speaker Tag */}
              {currentLineData.speaker && (
                <div
                  className={`absolute -top-4 px-4 py-1 rounded-lg text-xs font-mono font-bold tracking-wider uppercase shadow-md border ${currentLineData.isPlayer1
                    ? "left-8 bg-amber-950/95 border-amber-500 text-amber-300"
                    : currentLineData.isPlayer2
                      ? "right-8 bg-cyan-950/95 border-cyan-500 text-cyan-300"
                      : currentLineData.isLibrarian
                        ? "left-8 bg-rose-950/95 border-rose-500 text-rose-300"
                        : "left-8 bg-gray-900 border-white/20 text-gray-200"
                    }`}
                >
                  {currentLineData.speaker}
                </div>
              )}

              {/* Dialogue Text with Typewriter */}
              <div
                className={`min-h-[72px] text-base md:text-lg leading-relaxed font-serif ${currentLineData.isAction
                  ? "italic text-amber-200/80"
                  : currentLineData.isPlayer1
                    ? "text-amber-50"
                    : currentLineData.isPlayer2
                      ? "text-cyan-50"
                      : currentLineData.isLibrarian
                        ? "text-rose-100"
                        : "text-gray-200"
                  }`}
              >
                {displayedText}
                {!isLineComplete && (
                  <span
                    className={`inline-block w-2 h-4 ml-1 animate-pulse ${currentLineData.isPlayer1
                      ? "bg-amber-400"
                      : currentLineData.isPlayer2
                        ? "bg-cyan-400"
                        : "bg-white"
                      }`}
                  />
                )}
              </div>

              {/* Bottom Controls Bar */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10 text-xs text-gray-400">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-400">
                    Line {currentLineIndex + 1} / {story?.text?.length || 1}
                  </span>
                  {!isLineComplete && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        skipCurrentLine();
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-amber-300 transition-all"
                    >
                      <FastForward className="w-3 h-3" />
                      <span>Skip</span>
                    </button>
                  )}
                </div>

                <span className="flex items-center gap-1 font-mono text-[11px] text-amber-400/90 group-hover:text-amber-300">
                  {hasChoices
                    ? "Choose an option above ▲"
                    : isLineComplete
                      ? "Click or Press Space to advance ▼"
                      : "Typing..."}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
