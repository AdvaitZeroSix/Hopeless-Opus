import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { Volume2, VolumeX, FastForward, Play, ShieldAlert, Sparkles } from "lucide-react";
import MinigameLoader from "./MinigameLoader";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

export default function GameSlide() {
  const [story, setStory] = useState(null);
  const [userState, setUserState] = useState({ points: 0, inventory: {} });
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isLineComplete, setIsLineComplete] = useState(false);
  const [activeMinigame, setActiveMinigame] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [bgTransition, setBgTransition] = useState(false);

  const audioRef = useRef(null);

  // Helper to obtain bearer auth token
  const getAuthToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      sessionStorage.getItem("token") ||
      ""
    );
  };

  const getHeaders = () => {
    const token = getAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Process a loaded story node
  const processStoryNode = useCallback((node, state) => {
    if (!node) return;

    if (state) setUserState(state);
    setStory(node);
    setCurrentLineIndex(0);
    setDisplayedText("");
    setIsLineComplete(false);

    // If story ID starts with "M", trigger minigame immediately
    if (node.storyID && node.storyID.startsWith("M")) {
      setActiveMinigame(node.storyID);
    } else {
      setActiveMinigame(null);
    }

    // Trigger visual crossfade
    setBgTransition(true);
    setTimeout(() => setBgTransition(false), 300);
  }, []);

  // Fetch current story on mount
  const fetchCurrentStory = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const res = await axios.get(`${API_BASE}/story/current/me`, {
        headers: getHeaders(),
        withCredentials: true,
      });

      processStoryNode(res.data.story, res.data.userState);
    } catch (err) {
      console.error("Error loading current story:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load story node. Please ensure you are logged in."
      );
    } finally {
      setIsLoading(false);
    }
  }, [processStoryNode]);

  useEffect(() => {
    fetchCurrentStory();
  }, [fetchCurrentStory]);

  // Typewriter effect driven by currentLineIndex
  useEffect(() => {
    if (!story || !story.text || story.storyID.startsWith("M")) return;

    const currentLine = story.text[currentLineIndex] || "";
    setDisplayedText("");
    setIsLineComplete(false);

    let charIndex = 0;
    const typingInterval = setInterval(() => {
      charIndex++;
      setDisplayedText(currentLine.substring(0, charIndex));

      if (charIndex >= currentLine.length) {
        clearInterval(typingInterval);
        setIsLineComplete(true);
      }
    }, 22);

    return () => clearInterval(typingInterval);
  }, [story, currentLineIndex]);

  // Complete current line instantly (Skip)
  const skipCurrentLine = useCallback(() => {
    if (!story || !story.text) return;
    const currentLine = story.text[currentLineIndex] || "";
    setDisplayedText(currentLine);
    setIsLineComplete(true);
  }, [story, currentLineIndex]);

  // Advance dialogue or trigger regular slide completion
  const advanceDialogue = useCallback(() => {
    if (!story || !story.text) return;

    // If typewriter is still typing, finish the line instantly
    if (!isLineComplete) {
      skipCurrentLine();
      return;
    }

    // If there are more lines in this slide, advance line
    if (currentLineIndex < story.text.length - 1) {
      setCurrentLineIndex((prev) => prev + 1);
      return;
    }

    // If all lines complete and there are NO choices, auto-advance via level-end
    if (!story.choice || story.choice.length === 0) {
      handleLevelEnd();
    }
  }, [story, isLineComplete, currentLineIndex, skipCurrentLine]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeMinigame) return; // Don't intercept while playing minigame
      if (e.code === "Space" || e.code === "ArrowRight") {
        e.preventDefault();
        advanceDialogue();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advanceDialogue, activeMinigame]);

  // Handle choice button click
  const handleChoiceClick = async (choiceIndex) => {
    try {
      setIsLoading(true);
      const res = await axios.post(
        `${API_BASE}/story/current/choice`,
        {
          storyId: story.storyID,
          choiceIndex,
        },
        { headers: getHeaders(), withCredentials: true }
      );

      if (res.data.minigame) {
        setActiveMinigame(res.data.minigame.id);
        if (res.data.userState) setUserState(res.data.userState);
      } else if (res.data.nextStory) {
        processStoryNode(res.data.nextStory, res.data.userState);
      }
    } catch (err) {
      console.error("Error making choice:", err);
      setError(err.response?.data?.message || "Failed to submit choice.");
    } finally {
      setIsLoading(false);
    }
  };

  // Regular slide completion (linear nodes)
  const handleLevelEnd = async () => {
    try {
      setIsLoading(true);
      const res = await axios.post(
        `${API_BASE}/story/level-end`,
        { storyId: story.storyID },
        { headers: getHeaders(), withCredentials: true }
      );

      if (res.data.nextStory) {
        processStoryNode(res.data.nextStory, res.data.userState);
      }
    } catch (err) {
      console.error("Error advancing slide:", err);
      setError(err.response?.data?.message || "Failed to advance story.");
    } finally {
      setIsLoading(false);
    }
  };

  // Minigame completion callback
  const handleMinigameComplete = async (success) => {
    try {
      setIsLoading(true);
      const res = await axios.post(
        `${API_BASE}/story/level-end`,
        {
          storyId: activeMinigame,
          success,
        },
        { headers: getHeaders(), withCredentials: true }
      );

      setActiveMinigame(null);
      if (res.data.nextStory) {
        processStoryNode(res.data.nextStory, res.data.userState);
      }
    } catch (err) {
      console.error("Error completing minigame:", err);
      setError(err.response?.data?.message || "Failed to report minigame result.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const speaker = story?.characters?.[currentLineIndex] || null;
  const isLastLine = story?.text && currentLineIndex >= story.text.length - 1;
  const hasChoices = isLastLine && story?.choice && story.choice.length > 0;

  // Background fallback
  const currentBg =
    story?.backgroundImg ||
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1200";

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black select-none font-sans text-gray-100">
      {/* Background Image with Crossfade */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-500 ease-in-out ${
          bgTransition ? "opacity-30" : "opacity-100"
        }`}
        style={{ backgroundImage: `url(${currentBg})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/60" />
      </div>

      {/* Audio element */}
      {story?.backgroundMusic && (
        <audio
          ref={audioRef}
          src={`/audio/${story.backgroundMusic}`}
          loop
          autoPlay
          muted={isMuted}
        />
      )}

      {/* HUD Header */}
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 text-xs font-mono font-bold tracking-widest uppercase bg-cyan-950/80 border border-cyan-500/40 rounded-full text-cyan-400">
            Node: {story?.storyID || "---"}
          </span>
          <div className="flex items-center gap-2 text-xs font-mono text-gray-300">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Score: {userState.points ?? 0}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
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

      {/* Error Banner */}
      {error && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-5 py-3 rounded-xl bg-red-950/90 border border-red-500/60 text-red-200 text-sm shadow-2xl backdrop-blur-md">
          <ShieldAlert className="w-5 h-5 text-red-400" />
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchCurrentStory}
            className="ml-3 px-3 py-1 bg-red-800/60 hover:bg-red-700/60 rounded text-xs font-bold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Minigame Overlay or Dialogue Container */}
      <main className="relative z-20 flex flex-col justify-end w-full h-full p-6 md:p-12">
        {activeMinigame ? (
          <div className="flex items-center justify-center w-full h-full pb-10 animate-fade-in">
            <MinigameLoader
              id={activeMinigame}
              onComplete={handleMinigameComplete}
            />
          </div>
        ) : (
          <div className="w-full max-w-4xl mx-auto flex flex-col gap-4">
            {/* Interactive Choices Grid */}
            {hasChoices && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2 animate-fade-in">
                {story.choice.map((choiceText, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChoiceClick(idx)}
                    disabled={isLoading}
                    className="flex items-center justify-between px-6 py-4 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/90 border border-cyan-500/50 hover:border-cyan-300 text-cyan-200 font-semibold text-sm transition-all hover:scale-[1.02] shadow-[0_0_15px_rgba(6,182,212,0.15)] disabled:opacity-50"
                  >
                    <span>{choiceText}</span>
                    <Play className="w-4 h-4 text-cyan-400" />
                  </button>
                ))}
              </div>
            )}

            {/* Visual Novel Dialogue Box */}
            <div
              onClick={advanceDialogue}
              className="group relative cursor-pointer rounded-2xl bg-gray-950/80 backdrop-blur-xl border border-white/10 p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.8)] transition-all hover:border-cyan-500/40"
            >
              {/* Speaker Badge */}
              {speaker && (
                <div className="absolute -top-4 left-6 px-4 py-1 rounded-lg bg-cyan-950 border border-cyan-500/60 text-cyan-300 text-xs font-mono font-bold tracking-wider uppercase shadow-md">
                  {speaker}
                </div>
              )}

              {/* Dialogue Text */}
              <div className="min-h-[70px] text-base md:text-lg leading-relaxed text-gray-100 font-normal">
                {displayedText}
                {!isLineComplete && (
                  <span className="inline-block w-2 h-4 ml-1 bg-cyan-400 animate-pulse" />
                )}
              </div>

              {/* Bottom Controls Bar */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10 text-xs text-gray-400">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-300">
                    Line {currentLineIndex + 1} / {story?.text?.length || 1}
                  </span>
                  {!isLineComplete && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        skipCurrentLine();
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-cyan-300 transition-all"
                    >
                      <FastForward className="w-3 h-3" />
                      <span>Skip</span>
                    </button>
                  )}
                </div>

                <span className="flex items-center gap-1 font-mono text-[11px] text-cyan-400/80 group-hover:text-cyan-300">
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
