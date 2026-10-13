import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  Loader2,
  Sparkles,
  ShieldAlert,
  Cpu,
  Home as HomeIcon,
} from "lucide-react";
import { minigameFor } from "../minigames/registry.js";
import { preloadMinigameAssets } from "../minigames/minigameAssets.js";
import loadingBg from "../assets/loading/loading_bg.jpg";
import gearLeft from "../assets/loading/gear_left.png";
import gearRight from "../assets/loading/gear_right.png";
import { api } from "../lib/api.js";

const sessionStartRequests = new Map();

function getSessionCacheKey(minigameId) {
  if (!minigameId) return null;
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const identity = user._id || user.id || user.teamId || "current-user";
    return `minigame-session:${identity}:${minigameId}`;
  } catch {
    return `minigame-session:current-user:${minigameId}`;
  }
}

function readCachedSession(minigameId) {
  const cacheKey = getSessionCacheKey(minigameId);
  if (!cacheKey) return null;
  try {
    const session = JSON.parse(localStorage.getItem(cacheKey) || "null");
    return session?.minigameId === minigameId && session?.startedAt
      ? session
      : null;
  } catch {
    return null;
  }
}

function writeCachedSession(minigameId, session) {
  const cacheKey = getSessionCacheKey(minigameId);
  if (cacheKey && session)
    localStorage.setItem(cacheKey, JSON.stringify(session));
}

function clearCachedSession(minigameId) {
  const cacheKey = getSessionCacheKey(minigameId);
  if (cacheKey) localStorage.removeItem(cacheKey);
}

function startMinigameSession(minigameId) {
  let request = sessionStartRequests.get(minigameId);
  if (!request) {
    request = api.post("/minigames/start", { minigameId }).finally(() => {
      sessionStartRequests.delete(minigameId);
    });
    sessionStartRequests.set(minigameId, request);
  }
  return request;
}

const TITLE_MAP = {
  MG1A: "The Locked Volume",
  MG1C: "The Locked Volume",
  MG1B: "Restricted Archive",
  MG1D: "Restricted Archive",
  MG2: "Fragment Assembly",
  MG3: "Bridge Network",
  MG4A: "Moongod Sanctuary",
  MG4B: "The Drowned Bloom",
  MG4C: "Temple Shape Grid",
  MG5: "The Lighthouse Signal",
  MG6: "Sequence Lock",
  MG8: "The Cipher Wheel",
  MG7: "Labyrinth of Lights",
  M9A: "The Cardinal Principles",
  MG9A: "The Cardinal Principles",
  MG9B: "The Elder Path",
  MG9C: "The Merchant's Web",
  MG9D: "The River Crossing",
  MG9E: "The Investigator's Board",
  MG9F: "Tower of Vessels",
  MG10: "The Celestial Scale",
  MG11: "The Celestial Compass",
  MG12: "The Stepwell Maze",
  MG13: "The Bridge of Knots",
  MG14: "The Alchemist's Duel",
  MG15: "Sacred Box Restoration",
  MG16: "The Wall Shifter",
  MG17A: "Sacred Tile Match",
  MG17B: "The Lotus Trial",
  MG18: "The Summation Wheel",
  MG19: "The Clock & Radio Vault",
};

const DESCRIPTIONS = {
  MG1A: "Align cosmic runes and unlock the ancient tome.",
  MG1C: "Align cosmic runes and unlock the ancient tome.",
  MG1B: "Bypass the restricted archive mathematical wards.",
  MG1D: "Bypass the restricted archive mathematical wards.",
  MG2: "Restore the fractured parchment verses into true order.",
  MG3: "Navigate the guarded bridge network across celestial waters.",
  MG4A: "Restore divine mudras to honor the sanctuary guardian.",
  MG4B: "Dive beneath turbulent ocean whirlpools to recover relics.",
  MG4C: "Decrypt the shifting geometric matrix before stability collapses.",
  MG5: "Align the prism mirrors to illuminate the beacon.",
  MG6: "Crack the chronological frequency sequence.",
  MG7: "Chart the path through the blinding maze of light.",
  MG8: "Decipher the rotating cipher mechanism of the stepwell.",
  M9A: "Understand the cardinal principles and ancient philosophies.",
  MG9A: "Understand the cardinal principles and ancient philosophies.",
  MG9B: "Walk the sacred path and seek counsel of the elders.",
  MG9C: "Trade wisely with the merchants to acquire the relic.",
  MG9D: "Cross the turbulent river safely with the priests.",
  MG9E: "Connect the clues on the board to identify the relic thief.",
  MG9F: "Stack and arrange the sacred vessels into harmony.",
  MG10: "Balance the weights upon the celestial scales.",
  MG11: "Align the stars and chart your celestial navigation.",
  MG12: "Guide the floodwaters through the labyrinthine stepwell maze.",
  MG13: "Untangle and cross the sacred bridges of knots.",
  MG14: "Outsmart the rival alchemist and claim the true apparatus.",
  MG15: "Slide the sacred symbols into their rightful places before time runs out.",
  MG16: "Shift the walls to complete every square before your moves run out.",
  MG17A: "Match the ancient sacred tiles to awaken the sanctuary.",
  MG17B: "Conquer the sacred lotus trial and prove your mastery.",
  MG18: "Align the rotating concentric rings to unlock the ancient mechanism.",
  MG19: "Tune the frequencies and deduce the dial symbols to unlock the vault.",
};

function MinigameHomeButton() {
  return (
    <a
      href="/"
      aria-label="Return to home"
      title="Home"
      className="fixed left-4 top-4 z-[1100] inline-flex min-h-11 items-center gap-2 border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-3 pb-2 pt-1.5 font-serif text-[11px] font-bold leading-none tracking-[0.16em] text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_3px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,transform] duration-200 hover:-translate-y-px hover:brightness-[1.18] focus-visible:-translate-y-px focus-visible:brightness-[1.18] focus-visible:[outline:1px_solid_#e5ad4c] max-[480px]:left-3 max-[480px]:top-3 max-[480px]:px-2.5"
    >
      <HomeIcon aria-hidden="true" className="h-4 w-4" />
      <span>HOME</span>
    </a>
  );
}

function LoadingScreen({ puzzleTitle, keyId, progress }) {
  const description = DESCRIPTIONS[keyId] || "Reconstructing relic archives...";

  const getStatusText = (pct) => {
    if (pct < 28) return "Unsealing the archive...";
    if (pct < 62) return "Tracing the missing sequence...";
    if (pct < 92) return "Aligning memory fragments...";
    return "The record is ready...";
  };

  const safeProgress = Math.max(4, Math.min(progress, 100));

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0b0704] font-serif text-[#f7ead1] select-none">
      <style>{`
        @keyframes opus-gear-cw {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes opus-gear-ccw {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }

        @keyframes opus-pulse {
          0%, 100% { opacity: 0.35; transform: scale(0.94); }
          50% { opacity: 0.85; transform: scale(1.05); }
        }

        @keyframes opus-ember {
          0% { transform: translateY(0) scale(0.8); opacity: 0; }
          20% { opacity: 0.85; }
          100% { transform: translateY(-90px) scale(1.15); opacity: 0; }
        }

        .opus-ember {
          animation: opus-ember 4.5s ease-in infinite;
        }
      `}</style>

      {/* Darkened local background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${loadingBg})` }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,5,3,0.97)_0%,rgba(12,7,4,0.86)_42%,rgba(10,6,3,0.42)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_76%_48%,rgba(207,144,48,0.17),transparent_30%),radial-gradient(circle_at_15%_90%,rgba(117,62,19,0.24),transparent_32%)]" />

      {/* Fine outer frame */}
      <div className="pointer-events-none absolute inset-5 border border-[#bc91454d]" />
      <div className="pointer-events-none absolute inset-7 border border-[#d6ad6340]" />

      {/* Slow floating ember particles */}
      <span className="opus-ember absolute left-[48%] top-[76%] h-1 w-1 rounded-full bg-[#f7ca75] shadow-[0_0_10px_#f4b84e]" />
      <span className="opus-ember absolute left-[65%] top-[82%] h-1.5 w-1.5 rounded-full bg-[#eab654] shadow-[0_0_12px_#eab654] [animation-delay:1.1s]" />
      <span className="opus-ember absolute left-[85%] top-[68%] h-1 w-1 rounded-full bg-[#f4d48f] shadow-[0_0_10px_#f4b84e] [animation-delay:2.4s]" />

      <section className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] items-center px-16 py-14">
        {/* Left archive information panel */}
        <div className="relative w-[44%] min-w-[500px] border border-[#c495476b] bg-[#100a06d9] px-12 py-14 shadow-[0_24px_70px_rgba(0,0,0,0.58)] backdrop-blur-[2px]">
          <div className="pointer-events-none absolute inset-2 border border-[#d8af6252]" />

          <div className="relative">
            <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.34em] text-[#e0bd7b]">
              <span className="h-px w-9 bg-[#d3aa61]" />
              <span>Hopeless Opus</span>
              <span className="h-1.5 w-1.5 rounded-full border border-[#e8c97f]" />
            </div>

            <p className="mt-14 text-[11px] uppercase tracking-[0.3em] text-[#c9a96d]">
              Archive entry / {keyId}
            </p>

            <div className="mt-5 h-px w-28 bg-gradient-to-r from-[#c99a50] to-transparent" />

            <h1 className="mt-7 max-w-md text-5xl leading-[1.03] tracking-wide text-[#fff0d3] [text-shadow:0_3px_18px_rgba(0,0,0,0.85)]">
              {puzzleTitle}
            </h1>

            <p className="mt-7 max-w-sm text-base leading-7 text-[#dac39a]">
              {description}
            </p>

            <div className="mt-16">
              <div className="mb-3 flex items-center justify-between text-[11px] uppercase tracking-[0.15em] text-[#e1c895]">
                <span className="italic normal-case tracking-wide">
                  {getStatusText(progress)}
                </span>
                <span className="font-mono text-[#f5cb73]">
                  {safeProgress}%
                </span>
              </div>

              <div className="relative h-2 border border-[#d0a55c9c] bg-[#160c06] p-[2px] shadow-[inset_0_2px_8px_rgba(0,0,0,0.9)]">
                <div
                  className="h-full bg-gradient-to-r from-[#7d4218] via-[#d49334] to-[#ffe0a0] shadow-[0_0_12px_rgba(239,181,79,0.8)] transition-all duration-500 ease-out"
                  style={{ width: `${safeProgress}%` }}
                />
                <span
                  className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-[#ffe0a0] bg-[#6e3b16] shadow-[0_0_12px_rgba(255,202,102,0.85)] transition-all duration-500"
                  style={{ left: `calc(${safeProgress}% - 8px)` }}
                />
              </div>

              <p className="mt-4 text-[10px] uppercase tracking-[0.24em] text-[#b9965c]">
                Clockwork alignment in progress
              </p>
            </div>
          </div>
        </div>

        {/* Right clockwork / astrolabe composition */}
        <div className="relative ml-auto h-[620px] w-[54%]">
          <div className="absolute left-1/2 top-1/2 h-[410px] w-[410px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d3a75a55] shadow-[0_0_100px_rgba(205,137,39,0.16)]" />

          <div className="absolute left-1/2 top-1/2 h-[295px] w-[295px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#e1bc704f]">
            <div
              className="absolute inset-4 rounded-full border border-[#d4a85c55]"
              style={{ animation: "opus-gear-ccw 18s linear infinite" }}
            />
          </div>

          <img
            src={gearLeft}
            alt=""
            draggable={false}
            className="absolute left-[22%] top-[22%] w-[48%] select-none opacity-95 drop-shadow-[0_18px_28px_rgba(0,0,0,0.75)]"
            style={{ animation: "opus-gear-cw 18s linear infinite" }}
          />

          <img
            src={gearRight}
            alt=""
            draggable={false}
            className="absolute left-[56%] top-[51%] w-[34%] select-none opacity-90 drop-shadow-[0_14px_24px_rgba(0,0,0,0.7)]"
            style={{ animation: "opus-gear-ccw 15s linear infinite" }}
          />

          {/* Central archive seal */}
          <div className="absolute left-1/2 top-1/2 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#f3cf7e] bg-[#2a1509] shadow-[0_0_40px_rgba(238,178,64,0.62)]">
            <div
              className="h-16 w-16 rounded-full border border-[#f1c166] bg-[radial-gradient(circle,#ffe5a5_0%,#c87c25_36%,#311507_72%)]"
              style={{ animation: "opus-pulse 2.6s ease-in-out infinite" }}
            />
          </div>

          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] uppercase tracking-[0.34em] text-[#d6b26f]">
            Archive mechanism active
          </p>
        </div>
      </section>
    </main>
  );
}

/**
 * Mounts the game for an MG* story node with zero-latency preloading.
 * Preloads and off-thread decodes all Cloudinary image assets before revealing the game.
 */
export default function MinigameLoader({ id, onComplete }) {
  const rawKey = (id || "").toUpperCase();
  const key = rawKey.replace(/^[23]_/, "");
  const game = minigameFor(key);
  const Component = game?.Component;
  const puzzleTitle = TITLE_MAP[key] || key;

  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [session, setSession] = useState(null);
  const [sessionError, setSessionError] = useState("");
  const completionReported = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setSession(null);
    setSessionError("");
    completionReported.current = false;
    const cachedSession = readCachedSession(key);
    if (cachedSession) {
      setSession(cachedSession);
      return () => {
        cancelled = true;
      };
    }
    startMinigameSession(key)
      .then(({ data }) => {
        if (!cancelled) {
          setSession(data.game);
          writeCachedSession(key, data.game);
        }
      })
      .catch((error) => {
        if (!cancelled)
          setSessionError(
            error.response?.data?.message ||
              "Could not start this minigame session.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const updateSession = useCallback(
    (updates) => {
      setSession((current) => {
        if (!current) return current;
        const updated = { ...current, ...updates };
        if (typeof updates.retries === "number") {
          updated.retries = Math.max(current.retries || 0, updates.retries);
        }
        if (typeof updates.hintsUsed === "number") {
          updated.hintsUsed = Math.max(
            current.hintsUsed || 0,
            updates.hintsUsed,
          );
        }
        if (typeof updates.livesLeft === "number") {
          updated.livesLeft = Math.min(
            current.livesLeft ?? updates.livesLeft,
            updates.livesLeft,
          );
        }
        writeCachedSession(key, updated);
        return updated;
      });
    },
    [key],
  );

  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Reads session via a ref instead of depending on it, so this callback's
  // identity stays stable across the hint/retry/life-loss updates that
  // replace `session` during normal play (consumers like useMinigameOutcome
  // key an effect off this identity).
  const reportComplete = useCallback(
    (outcome) => {
      if (!onComplete || completionReported.current) return;
      completionReported.current = true;
      clearCachedSession(key);
      const currentSession = sessionRef.current;
      const payload =
        typeof outcome === "object" && outcome !== null
          ? { ...outcome }
          : { success: Boolean(outcome) };
      const elapsed = currentSession?.startedAt
        ? Math.max(
            1,
            Math.floor(
              (Date.now() - new Date(currentSession.startedAt).getTime()) /
                1000,
            ),
          )
        : undefined;
      if (elapsed !== undefined) payload.timeTakenSeconds = elapsed;
      payload.retries ??= currentSession?.retries ?? 0;
      payload.hintsUsed ??= currentSession?.hintsUsed ?? 0;
      onComplete(payload);
    },
    [key, onComplete],
  );

  useEffect(() => {
    let isCancelled = false;
    setAssetsLoaded(false);
    setProgress(10);

    const startTime = Date.now();

    preloadMinigameAssets(key, (pct) => {
      if (!isCancelled) {
        setProgress(Math.max(10, pct));
      }
    }).then(() => {
      if (isCancelled) return;
      setProgress(100);

      // Ensure minimal display time so UI feels smooth, then mount
      const elapsed = Date.now() - startTime;
      const remainingWait = Math.max(0, 350 - elapsed);

      setTimeout(() => {
        if (!isCancelled) {
          setAssetsLoaded(true);
        }
      }, remainingWait + 120);
    });

    return () => {
      isCancelled = true;
    };
  }, [key]);

  if (!Component) {
    return (
      <>
        <MinigameHomeButton />
        <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-center bg-[#06090e] text-slate-300 font-mono p-6">
          <div className="flex flex-col items-center max-w-sm p-8 bg-red-950/20 border border-red-500/30 rounded-2xl text-center">
            <ShieldAlert className="w-8 h-8 text-red-400 mb-3" />
            <h3 className="text-sm font-bold text-red-300 uppercase tracking-widest mb-1">
              Challenge Unavailable
            </h3>
            <p className="text-xs text-red-400/80 mb-4">
              No minigame registered for ID: {key}
            </p>
            {onComplete && (
              <button
                onClick={() => onComplete(true)}
                className="px-4 py-2 bg-red-900/40 hover:bg-red-900/60 border border-red-500/40 text-red-200 text-xs rounded-lg transition"
              >
                Skip Challenge
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  if (sessionError) {
    return (
      <>
        <MinigameHomeButton />
        <div className="min-h-screen flex items-center justify-center bg-[#06090e] p-6 text-center text-red-200">
          {sessionError}
        </div>
      </>
    );
  }

  return (
    <>
      <MinigameHomeButton />
      <div className="relative w-full h-full flex flex-col items-center justify-center">
        {!assetsLoaded || !session ? (
          <LoadingScreen
            puzzleTitle={puzzleTitle}
            keyId={key}
            progress={progress}
          />
        ) : (
          <Suspense
            fallback={
              <LoadingScreen
                puzzleTitle={puzzleTitle}
                keyId={key}
                progress={100}
              />
            }
          >
            <div className="w-full h-full animate-fade-in">
              {/* key: a fresh mount per node, so MG1B and MG1Bd never share state */}
              <Component
                key={key}
                onComplete={reportComplete}
                session={session}
                onSessionUpdate={updateSession}
              />
            </div>
          </Suspense>
        )}
      </div>
    </>
  );
}
