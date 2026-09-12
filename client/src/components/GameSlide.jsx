import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Volume2,
  VolumeX,
  FastForward,
  Play,
  BookOpen,
  Compass,
  RotateCcw,
  User,
} from "lucide-react";
import MinigameLoader from "./MinigameLoader";
import STORY_NODES from "../story/storyreal.json";

export default function GameSlide() {
  // Build fast O(1) lookup dictionary for all 211 story nodes
  const storyMap = useMemo(() => {
    const map = {};
    if (Array.isArray(STORY_NODES)) {
      STORY_NODES.forEach((node) => {
        if (node && node.storyID) {
          map[node.storyID] = node;
        }
      });
    }
    return map;
  }, []);

  // Initial node: 01a (or the first available node in the story data)
  const initialNode = STORY_NODES?.[0] || null;

  const [story, setStory] = useState(initialNode);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isLineComplete, setIsLineComplete] = useState(false);
  const [activeMinigame, setActiveMinigame] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const [bgTransition, setBgTransition] = useState(false);
  const [jumpInput, setJumpInput] = useState("");

  const audioRef = useRef(null);

  // Transition to a target story node
  const goToNode = useCallback(
    (targetId) => {
      if (!targetId) return;

      // If target node is a minigame (starts with "M"), launch minigame
      if (targetId.startsWith("M")) {
        setActiveMinigame(targetId);
        return;
      }

      const nextNode = storyMap[targetId];
      if (nextNode) {
        setStory(nextNode);
        setCurrentLineIndex(0);
        setDisplayedText("");
        setIsLineComplete(false);
        setActiveMinigame(null);

        // Visual crossfade
        setBgTransition(true);
        setTimeout(() => setBgTransition(false), 250);
      } else {
        console.warn(`Story node "${targetId}" not found in story map.`);
      }
    },
    [storyMap]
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
    const isAction = dialogueText.startsWith("(") && dialogueText.endsWith(")");

    return {
      speaker: speakerName,
      dialogue: dialogueText,
      isPlayer1,
      isPlayer2,
      isLibrarian,
      isAction,
    };
  }, [story, currentLineIndex]);

  // Typewriter effect driven by currentLineIndex
  useEffect(() => {
    if (!story || !story.text || story.storyID?.startsWith("M")) return;

    const targetText = currentLineData.dialogue;
    setDisplayedText("");
    setIsLineComplete(false);

    let charIndex = 0;
    const speed = targetText.length > 100 ? 12 : 18;

    const typingInterval = setInterval(() => {
      charIndex++;
      setDisplayedText(targetText.substring(0, charIndex));

      if (charIndex >= targetText.length) {
        clearInterval(typingInterval);
        setIsLineComplete(true);
      }
    }, speed);

    return () => clearInterval(typingInterval);
  }, [story, currentLineIndex, currentLineData]);

  // Complete current line instantly (Skip typewriter)
  const skipCurrentLine = useCallback(() => {
    if (!currentLineData.dialogue) return;
    setDisplayedText(currentLineData.dialogue);
    setIsLineComplete(true);
  }, [currentLineData]);

  // Advance to next line or next node
  const advanceDialogue = useCallback(() => {
    if (!story || !story.text) return;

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

    // 3. If on last line and there are choices, wait for choice selection
    if (story.choice && story.choice.length > 0) {
      return;
    }

    // 4. If on last line and NO choices, advance to nextID[0]
    if (story.nextID && story.nextID.length > 0) {
      goToNode(story.nextID[0]);
    }
  }, [story, isLineComplete, currentLineIndex, skipCurrentLine, goToNode]);

  // Keyboard navigation (Space or Right Arrow)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeMinigame) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.code === "Space" || e.code === "ArrowRight") {
        e.preventDefault();
        advanceDialogue();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advanceDialogue, activeMinigame]);

  // Handle choice button selection
  const handleChoiceClick = (choiceIndex) => {
    if (!story || !story.nextID) return;
    const targetId = story.nextID[choiceIndex];
    if (targetId) {
      goToNode(targetId);
    }
  };

  // Minigame completion callback
  const handleMinigameComplete = (success) => {
    if (!story || !story.nextID) return;
    setActiveMinigame(null);

    // Minigame branching: success -> nextID[0], fail -> nextID[1] || nextID[0]
    const nextId =
      success === true
        ? story.nextID[0]
        : story.nextID[1] || story.nextID[0];

    if (nextId) {
      goToNode(nextId);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const isLastLine = story?.text && currentLineIndex >= story.text.length - 1;
  const hasChoices = isLastLine && story?.choice && story.choice.length > 0;

  // Background fallback (Frontend background designed by the web design team)
  const currentBg =
    story?.backgroundImg ||
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1200";

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans text-gray-100">
      {/* Background Image with Crossfade (Web design team's layout preserved) */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ease-in-out ${
          bgTransition ? "opacity-30" : "opacity-100"
        }`}
        style={{ backgroundImage: `url(${currentBg})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/60" />
      </div>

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
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-amber-400" />
          <h1 className="text-sm md:text-base font-serif font-bold tracking-wide text-amber-200">
            Hopeless Opus — The Locked Volume
          </h1>
          <span className="px-2 py-0.5 rounded bg-black/60 border border-white/10 text-[11px] font-mono text-gray-300">
            Node: {story?.storyID || "01a"}
          </span>
        </div>

        {/* Quick Node Navigator / Controls */}
        <div className="flex items-center gap-3">
          {/* Jump to any node ID */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (jumpInput.trim()) {
                goToNode(jumpInput.trim());
                setJumpInput("");
              }
            }}
            className="flex items-center gap-1.5 bg-black/60 border border-white/20 rounded-lg px-2.5 py-1 text-xs"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <input
              type="text"
              placeholder="Jump ID (e.g. 0201)..."
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              className="bg-transparent text-white placeholder-gray-400 text-xs w-32 outline-none font-mono"
            />
          </form>

          {/* Reset to Start (01a) */}
          <button
            type="button"
            onClick={() => goToNode("01a")}
            className="p-2 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 text-amber-300 transition-all hover:scale-105"
            title="Reset to Beginning (01a)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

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

      {/* Main Dialogue / Minigame Presentation Area */}
      <main className="relative z-20 flex flex-col justify-end w-full h-full p-6 md:p-12">
        {activeMinigame ? (
          <div className="flex items-center justify-center w-full h-full pb-10 animate-fade-in">
            <MinigameLoader
              id={activeMinigame}
              onComplete={handleMinigameComplete}
            />
          </div>
        ) : (
          <div className="w-full max-w-5xl mx-auto flex flex-col gap-4">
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

            {/* Character Stage: Left (Player 1) vs Right (Player 2) */}
            <div className="flex items-end justify-between px-4 sm:px-8 -mb-2 pointer-events-none">
              {/* LEFT CHARACTER: Player 1 */}
              <div
                className={`flex items-center gap-3 transition-all duration-300 ${
                  currentLineData.isPlayer1
                    ? "opacity-100 scale-105 translate-x-0"
                    : "opacity-45 scale-95 -translate-x-1"
                }`}
              >
                <div
                  className={`relative flex items-center justify-center w-14 h-14 rounded-2xl border-2 transition-all shadow-xl ${
                    currentLineData.isPlayer1
                      ? "bg-amber-950/90 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.4)]"
                      : "bg-gray-900/80 border-white/10"
                  }`}
                >
                  <User
                    className={`w-7 h-7 ${
                      currentLineData.isPlayer1 ? "text-amber-300" : "text-gray-400"
                    }`}
                  />
                  {currentLineData.isPlayer1 && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-ping" />
                  )}
                </div>
                <div className="flex flex-col">
                  <span
                    className={`font-mono text-xs uppercase font-bold tracking-wider ${
                      currentLineData.isPlayer1 ? "text-amber-300" : "text-gray-400"
                    }`}
                  >
                    Player 1
                  </span>
                  <span className="text-[10px] text-gray-400">Researcher</span>
                </div>
              </div>

              {/* RIGHT CHARACTER: Player 2 */}
              <div
                className={`flex items-center gap-3 flex-row-reverse transition-all duration-300 ${
                  currentLineData.isPlayer2
                    ? "opacity-100 scale-105 translate-x-0"
                    : "opacity-45 scale-95 translate-x-1"
                }`}
              >
                <div
                  className={`relative flex items-center justify-center w-14 h-14 rounded-2xl border-2 transition-all shadow-xl ${
                    currentLineData.isPlayer2
                      ? "bg-cyan-950/90 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                      : "bg-gray-900/80 border-white/10"
                  }`}
                >
                  <User
                    className={`w-7 h-7 ${
                      currentLineData.isPlayer2 ? "text-cyan-300" : "text-gray-400"
                    }`}
                  />
                  {currentLineData.isPlayer2 && (
                    <span className="absolute -top-1 -left-1 w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
                  )}
                </div>
                <div className="flex flex-col items-end">
                  <span
                    className={`font-mono text-xs uppercase font-bold tracking-wider ${
                      currentLineData.isPlayer2 ? "text-cyan-300" : "text-gray-400"
                    }`}
                  >
                    Player 2
                  </span>
                  <span className="text-[10px] text-gray-400">Strategist</span>
                </div>
              </div>
            </div>

            {/* Visual Novel Dialogue Box */}
            <div
              onClick={advanceDialogue}
              className={`group relative cursor-pointer rounded-2xl bg-gray-950/90 backdrop-blur-xl border p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.85)] transition-all ${
                currentLineData.isPlayer1
                  ? "border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.15)]"
                  : currentLineData.isPlayer2
                  ? "border-cyan-500/60 shadow-[0_0_30px_rgba(6,182,212,0.15)]"
                  : currentLineData.isLibrarian
                  ? "border-rose-500/60 shadow-[0_0_30px_rgba(244,63,94,0.15)]"
                  : "border-white/15 hover:border-amber-500/30"
              }`}
            >
              {/* Speaker Tag on top */}
              {currentLineData.speaker && (
                <div
                  className={`absolute -top-4 px-4 py-1 rounded-lg text-xs font-mono font-bold tracking-wider uppercase shadow-md border ${
                    currentLineData.isPlayer1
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
                className={`min-h-[72px] text-base md:text-lg leading-relaxed font-serif ${
                  currentLineData.isAction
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
                    className={`inline-block w-2 h-4 ml-1 animate-pulse ${
                      currentLineData.isPlayer1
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
