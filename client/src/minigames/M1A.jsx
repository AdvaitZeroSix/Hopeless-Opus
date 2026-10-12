import { useCallback, useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { createPortal } from "react-dom";
import { api } from "../lib/api.js";

import { M1A_ASSETS } from "./minigameAssets.js";

const { background, book1, book2, diamond, lotus, moon, ring, star } = M1A_ASSETS;

const symbolImages = {
  diamond,
  lotus,
  moon,
  ring,
  star,
};

// --- PRECISE ALIGNMENT CONTROLS ---

const BOOK1_VIEWBOX = "0 0 1295 1214";

// The book art sits inside wide transparent margins (cover: 30.7-69.3% x,
// 18.0-85.7% y of the image; spine: 27.3-72.4% x, 6.2-94.9% y). The stage is
// sized to the visible cover book, and each image is scaled and offset so its
// book fills the stage, keeping both views the same height.
const BOOK_STAGE_CLASSES =
  "h-[min(78vh,calc((100vw_-_14rem)/0.763))] aspect-[0.763]";
const BOOK_IMAGE_CLASSES = {
  cover: "h-[147.7%] aspect-[1200/896] -translate-x-1/2 -translate-y-[51.85%]",
  spine: "h-[112.7%] aspect-[1295/1214] -translate-x-[49.85%] -translate-y-[50.55%]",
};

const spineSlots = [
  { cx: 444.2, cy: 403.3, rx: 41.4, ry: 44.3, rotate: 9.61 },
  { cx: 449.4, cy: 653.6, rx: 40.1, ry: 40.8, rotate: 12.51 },
  { cx: 449.4, cy: 893.5, rx: 41.2, ry: 40.0, rotate: 18.45 },
];

// Tailwind classes must be written out in full so the compiler can detect them.
const hintHitboxClasses = [
  "top-[41.24%] left-[46.54%] w-[7.6%] h-[3.2%]",
  "top-[54.58%] left-[46.54%] w-[7.6%] h-[3.4%]",
  "top-[67.58%] left-[46.58%] w-[7.7%] h-[3.2%]",
];

// ----------------------------------

const riddles = [
  {
    id: "lotus",
    answerSymbol: "lotus",
    hint: "Among the symbols, find the sacred bloom that rises from still waters.",
  },
  {
    id: "moon",
    answerSymbol: "moon",
    hint: "When daylight fades and shadows grow, look to the one that starts to glow.",
  },
  {
    id: "ring",
    answerSymbol: "ring",
    hint: "No start, no finish, its form does not bend; what begins in a circle may never quite end.",
  },
];

const symbolCycle = ["moon", "diamond", "lotus", "ring", "star"];
const answerSequence = riddles.map(({ answerSymbol }) => answerSymbol);
const initialSlots = ["", "", ""];
const GAME_DURATION_SECONDS = 600;
const MAX_LIVES = 3;

const HINT_STORAGE_KEY = "m1a-hints-unlocked";
const INSTRUCTIONS_STORAGE_KEY = "m1a-instructions-dismissed";

function instructionStorageKey(startedAt) {
  return `${INSTRUCTIONS_STORAGE_KEY}:${startedAt || "pending"}`;
}

function hasDismissedInstructions(startedAt) {
  try {
    return localStorage.getItem(instructionStorageKey(startedAt)) === "true";
  } catch {
    return false;
  }
}

function rememberInstructionsDismissed(startedAt) {
  try {
    localStorage.setItem(instructionStorageKey(startedAt), "true");
  } catch {
    /* ignore storage errors */
  }
}

// Scoped to the session start so hints from an abandoned or reset run (or
// another team on the same browser) don't show up already unlocked.
function hintStorageKey(startedAt) {
  return `${HINT_STORAGE_KEY}:${startedAt}`;
}

function secondsLeftInSession(session) {
  if (!session?.startedAt) return GAME_DURATION_SECONDS;

  const elapsed = Math.floor(
    (Date.now() - new Date(session.startedAt).getTime()) / 1000,
  );
  return Math.max(0, (session.timerSeconds ?? GAME_DURATION_SECONDS) - elapsed);
}

function readUnlockedHints(startedAt) {
  try {
    const raw = startedAt
      ? JSON.parse(localStorage.getItem(hintStorageKey(startedAt)) || "null")
      : null;
    return Object.fromEntries(riddles.map(({ id }) => [id, raw?.[id] === true]));
  } catch {
    return Object.fromEntries(riddles.map(({ id }) => [id, false]));
  }
}

const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

// Fill gradient lives in the HUD (see #m1a-heart-fill) so the three hearts share one id.
function HeartIcon({ filled, warn }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`size-[1.6rem] ${
        filled ? "drop-shadow-[0_0_6px_rgba(214,58,47,0.6)]" : ""
      } ${warn ? "motion-safe:animate-pulse" : ""}`}
    >
      <path
        d={HEART_PATH}
        fill={filled ? "url(#m1a-heart-fill)" : "#2a1c18"}
        stroke={filled ? "#5a110e" : "#8d7262"}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M6.6 6.2C5.2 6.5 4.3 7.6 4.2 9"
          fill="none"
          stroke="#ffe0d8"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.8"
        />
      )}
    </svg>
  );
}

function HintDialog({ riddle, unlocked, onUnlock, onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", closeOnEscape);

    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      data-hint-modal
      role="presentation"
      onMouseDown={onClose}
      className="fixed inset-0 z-50 grid place-items-center bg-[#080a0acc] p-4 font-serif backdrop-blur-[5px] motion-safe:animate-[fade_0.2s_ease]"
    >
      <section
        className="relative w-full max-w-[470px] rounded-[7px] border border-[#c49853] bg-[radial-gradient(ellipse,#f1dfae,#c9a971)] p-8 text-[#402917] shadow-[0_20px_70px_#000,inset_0_0_30px_#8b6434]"
        role="dialog"
        aria-modal="true"
        aria-label="Riddle hint"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          className="absolute right-[0.8rem] top-[0.65rem] cursor-pointer border-0 bg-transparent text-[1.8rem] text-[#4a1d16]"
          type="button"
          onClick={onClose}
          aria-label="Close hint"
        >
          ×
        </button>

        <p className="mb-[0.55rem] text-[0.66rem] font-bold uppercase tracking-[0.14em] text-[#6e4b1d]">
          Whispers from the margin
        </p>

        <h2 className="mb-4 text-[1.45rem] font-normal">
          A hint for the riddle
        </h2>

        <button
          type="button"
          className={`min-h-[94px] w-full rounded border p-4 transition-[transform,background] duration-200 ${
            unlocked
              ? "cursor-default border-[#8a6a3a] bg-[#f6e9c4] text-left text-[1.02rem] font-medium leading-[1.5] text-[#2e1b0c] shadow-[inset_0_0_10px_#c9a56a]"
              : "cursor-pointer border-[#87562c] bg-[linear-gradient(120deg,#40201d,#6b3329)] text-[#f4dca0] shadow-[inset_0_0_14px_#1f0c0a] hover:scale-[1.01] hover:[transform:rotateX(5deg)]"
          }`}
          onClick={() => !unlocked && onUnlock(riddle.id)}
        >
          {unlocked ? (
            <span className="block motion-safe:animate-[reveal_0.35s_ease]">
              {riddle.hint}
            </span>
          ) : (
            <>
              <b className="block text-[1.1rem] tracking-[0.06em]">
                Unlock
              </b>

              <small className="text-[#d8b77e]">
                Break the wax seal
              </small>
            </>
          )}
        </button>
      </section>
    </div>
  );
}

function BookScene({
  orientation,
  slotSymbols,
  setSlotSymbols,
  hintsUnlocked,
  onUnlockHint,
  disabled,
}) {
  const [openRiddle, setOpenRiddle] = useState(null);

  const handleSlotClick = (slotIndex) => {
    if (disabled) return;

    setSlotSymbols((current) =>
      current.map((symbol, index) =>
        index === slotIndex
          ? symbolCycle[(symbolCycle.indexOf(symbol) + 1) % symbolCycle.length]
          : symbol,
      ),
    );
  };

  return (
    // pointer-events-none so the images' transparent margins never cover the
    // arrows or confirm button; the slots and hint links opt back in.
    <div className="pointer-events-none absolute inset-0">
      {orientation === "spine" ? (
        <div className={`absolute left-1/2 top-1/2 transition-opacity duration-500 fade-in ${BOOK_IMAGE_CLASSES.spine}`}>
          <img
            src={book1}
            alt="The Locked Volume Spine"
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
            className="block h-full w-full select-none pointer-events-none drop-shadow-2xl"
          />

          <svg
            className="absolute inset-0 h-full w-full select-none"
            viewBox={BOOK1_VIEWBOX}
            preserveAspectRatio="none"
            aria-label="Symbol lock"
          >
            <defs>
              <filter
                id="symbolGlow"
                x="-60%"
                y="-60%"
                width="220%"
                height="220%"
              >
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="6"
                  floodColor="#f3d99a"
                  floodOpacity="0.85"
                />
              </filter>
            </defs>

            {slotSymbols.map((symbol, index) => {
              const slot = spineSlots[index];
              const iconSize = Math.max(slot.rx, slot.ry) * 2.3;

              return (
                <g
                  key={`slot-${index}`}
                  role="button"
                  tabIndex={disabled ? -1 : 0}
                  aria-label={`Set symbol for slot ${index + 1}`}
                  onClick={() => handleSlotClick(index)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleSlotClick(index);
                    }
                  }}
                  className={`group select-none ${
                    disabled ? "" : "cursor-pointer"
                  }`}
                >
                  <ellipse
                    cx={slot.cx}
                    cy={slot.cy}
                    rx={slot.rx * 1.4}
                    ry={slot.ry * 1.4}
                    transform={`rotate(${slot.rotate} ${slot.cx} ${slot.cy})`}
                    fill="transparent"
                    pointerEvents="all"
                  />

                  {symbol ? (
                    <image
                      href={symbolImages[symbol]}
                      x={slot.cx - iconSize / 2}
                      y={slot.cy - iconSize / 2}
                      width={iconSize}
                      height={iconSize}
                      preserveAspectRatio="xMidYMid meet"
                      pointerEvents="none"
                      filter="url(#symbolGlow)"
                      draggable={false}
                      className="select-none transition-[filter] duration-200 [-webkit-user-drag:none] [filter:brightness(1.3)_url(#symbolGlow)] group-hover:[filter:brightness(1.6)_url(#symbolGlow)]"
                    />
                  ) : (
                    <text
                      x={slot.cx}
                      y={slot.cy + iconSize * 0.14}
                      textAnchor="middle"
                      fill="#c49853"
                      opacity="0.6"
                      fontSize={iconSize * 0.5}
                      pointerEvents="none"
                      className="select-none"
                    >
                      ✦
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className={`absolute left-1/2 top-1/2 transition-opacity duration-500 fade-in ${BOOK_IMAGE_CLASSES.cover}`}>
          <img
            src={book2}
            alt="The Locked Volume Cover"
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
            className="block h-full w-full pointer-events-none select-none drop-shadow-2xl"
          />

          {riddles.map((riddle, index) => (
            <div key={riddle.id}>
              <button
                type="button"
                className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded bg-white/0 transition-all hover:bg-white/15 hover:shadow-[0_0_8px_rgba(255,255,255,0.2)] disabled:cursor-not-allowed ${hintHitboxClasses[index]}`}
                onClick={() => setOpenRiddle(riddle)}
                disabled={disabled}
                title="Reveal a hint"
                aria-label={`Reveal a hint for riddle ${index + 1}`}
              />

              {openRiddle?.id === riddle.id &&
                createPortal(
                  <HintDialog
                    riddle={riddle}
                    unlocked={hintsUnlocked[riddle.id]}
                    onUnlock={onUnlockHint}
                    onClose={() => setOpenRiddle(null)}
                  />,
                  document.body,
                )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function M1A({ onComplete, session, onSessionUpdate }) {
  const [orientation, setOrientation] = useState("cover");
  const [slotSymbols, setSlotSymbols] = useState(initialSlots);
  const initialLives = session?.livesLeft ?? MAX_LIVES;
  const [initialTimeRemaining] = useState(() => secondsLeftInSession(session));
  const [timeRemaining, setTimeRemaining] = useState(initialTimeRemaining);
  const [gameStatus, setGameStatus] = useState(
    initialTimeRemaining === 0
      ? "timed-out"
      : initialLives === 0
        ? "lost"
        : "playing",
  );
  const [lives, setLives] = useState(initialLives);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryCount, setRetryCount] = useState(session?.retries ?? 0);
  const [hintsUsedCount, setHintsUsedCount] = useState(session?.hintsUsed ?? 0);
  const [hintsUnlocked, setHintsUnlocked] = useState(
    () => readUnlockedHints(session?.startedAt),
  );
  const [lifeLossNotice, setLifeLossNotice] = useState(null);
  const [confirmPulse, setConfirmPulse] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(
    () => !hasDismissedInstructions(session?.startedAt),
  );
  const [timerStarted, setTimerStarted] = useState(
    () => hasDismissedInstructions(session?.startedAt),
  );
  const [isStarting, setIsStarting] = useState(false);
  const startRequestedRef = useRef(Boolean(session?.startedAt));
  const startedAtRef = useRef(session?.startedAt ?? null);

  const outcome =
    gameStatus === "playing"
      ? null
      : {
          won: gameStatus === "won",
          hintsUsed: hintsUsedCount,
          retries: retryCount,
        };

  useMinigameOutcome(outcome, onComplete);

  const active =
    gameStatus === "playing" &&
    timerStarted &&
    !instructionsOpen;

  const allSlotsFilled = slotSymbols.every(Boolean);

  const flipOrientation = useCallback(
    () =>
      setOrientation((current) =>
        current === "cover" ? "spine" : "cover",
      ),
    [],
  );

  useEffect(() => {
    if (gameStatus !== "playing" || !timerStarted) {
      return undefined;
    }

    const intervalId = window.setInterval(
      () =>
        setTimeRemaining((current) => {
          if (current > 1) {
            return current - 1;
          }

          window.clearInterval(intervalId);
          setGameStatus("timed-out");
          return 0;
        }),
      1000,
    );

    return () => window.clearInterval(intervalId);
  }, [gameStatus, timerStarted]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isArrowKey =
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight";

      if (
        !isArrowKey ||
        !active ||
        document.querySelector("[data-hint-modal]")
      ) {
        return;
      }

      event.preventDefault();
      flipOrientation();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () =>
      window.removeEventListener("keydown", handleKeyDown);
  }, [flipOrientation, active]);

  useEffect(() => {
    if (gameStatus !== "playing" && startedAtRef.current) {
      try {
        localStorage.removeItem(hintStorageKey(startedAtRef.current));
      } catch {
        /* ignore storage errors */
      }
    }
  }, [gameStatus]);

  useEffect(() => {
    if (!lifeLossNotice) return undefined;

    const timeoutId = window.setTimeout(() => setLifeLossNotice(null), 3200);
    return () => window.clearTimeout(timeoutId);
  }, [lifeLossNotice]);

  useEffect(() => {
    if (!confirmPulse) return undefined;

    const timeoutId = window.setTimeout(() => setConfirmPulse(false), 700);
    return () => window.clearTimeout(timeoutId);
  }, [confirmPulse]);

  const unlockHint = (riddleId) => {
    if (
      hintsUnlocked[riddleId] ||
      hintsUsedCount >= 3
    ) return;
    const nextUnlocked = { ...hintsUnlocked, [riddleId]: true };
    setHintsUnlocked(nextUnlocked);
    if (startedAtRef.current) {
      try {
        localStorage.setItem(
          hintStorageKey(startedAtRef.current),
          JSON.stringify(nextUnlocked),
        );
      } catch {
        /* ignore storage errors */
      }
    }
    const nextHintsUsed = hintsUsedCount + 1;
    setHintsUsedCount(nextHintsUsed);
    onSessionUpdate?.({ hintsUsed: nextHintsUsed });
    api.post("/minigames/hint", { minigameId: "MG1A" })
      .then(({ data }) => {
        setHintsUsedCount((current) =>
          Math.max(current, data.hintsUsed ?? nextHintsUsed),
        );
        onSessionUpdate?.({ hintsUsed: data.hintsUsed ?? nextHintsUsed });
      })
      .catch((error) => console.error("Failed to record MG1A hint:", error));
  };

  const closeInstructions = async () => {
    if (isStarting) return;

    if (startRequestedRef.current) {
      rememberInstructionsDismissed(session?.startedAt);
      setInstructionsOpen(false);
      setTimerStarted(true);
      return;
    }

    setIsStarting(true);
    try {
      const { data } = await api.post("/minigames/start", {
        minigameId: "MG1A",
      });
      const duration =
        data?.game?.timerSeconds ??
        data?.rules?.timerSeconds ??
        session?.timerSeconds ??
        GAME_DURATION_SECONDS;

      startRequestedRef.current = true;
      startedAtRef.current = data?.game?.startedAt ?? null;
      setTimeRemaining(duration);
      onSessionUpdate?.(data?.game);
      rememberInstructionsDismissed(data?.game?.startedAt);
      setInstructionsOpen(false);
      setTimerStarted(true);
    } catch (error) {
      console.error("Failed to start MG1A:", error);
    } finally {
      setIsStarting(false);
    }
  };

  const handleConfirm = async () => {
    if (isSubmitting || gameStatus !== "playing" || !allSlotsFilled) return;
    setConfirmPulse(true);
    const correct = slotSymbols.every(
      (symbol, index) => symbol === answerSequence[index],
    );

    if (correct) {
      setGameStatus("won");
      return;
    }

    const remainingLives = Math.max(0, lives - 1);
    const nextRetryCount = retryCount + 1;
    setRetryCount(nextRetryCount);
    setLives(remainingLives);
    setLifeLossNotice(remainingLives);
    onSessionUpdate?.({ retries: nextRetryCount, livesLeft: remainingLives });
    setIsSubmitting(true);
    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId: "MG1A",
        deductLife: true,
      });
      setRetryCount(data.retries ?? nextRetryCount);
      setLives(data.livesLeft ?? remainingLives);
      onSessionUpdate?.({
        retries: data.retries ?? nextRetryCount,
        livesLeft: data.livesLeft ?? remainingLives,
      });
    } catch (error) {
      console.error("Failed to record MG1A retry:", error);
    } finally {
      setIsSubmitting(false);
    }
    // The timer may have run out while the request was in flight; keep that ending.
    if (remainingLives === 0) {
      setGameStatus((current) => (current === "playing" ? "lost" : current));
    }
  };

  const minutes = String(
    Math.floor(timeRemaining / 60),
  ).padStart(2, "0");

  const seconds = String(
    timeRemaining % 60,
  ).padStart(2, "0");

  const timedOut = gameStatus === "timed-out";
  const won = gameStatus === "won";

  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0e1013] px-5 py-4 font-serif text-[#f1dfb5] select-none">
      {/* Background image + dark overlay (no inline styles) */}
      <img
        src={background}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none fixed inset-0 -z-20 h-full w-full select-none object-cover object-center"
      />

      <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_50%_42%,rgba(70,82,97,0.25)_0%,rgba(25,33,42,0.4)_35%,rgba(14,16,19,0.6)_85%)]" />

      <div className="absolute -left-72 -top-80 z-[-1] size-[42rem] rounded-full bg-[#c38b44] opacity-[0.16] blur-[80px]" />

      <div className="absolute -bottom-[22rem] -right-72 z-[-1] size-[42rem] rounded-full bg-[#772e2e] opacity-[0.16] blur-[80px]" />

      <div className="fixed right-6 top-5 z-[10] flex items-center gap-6 rounded-md border border-[#b38953]/60 bg-[#171215]/70 px-4 py-2 text-[0.68rem] uppercase tracking-[0.14em] text-[#d4bd88] backdrop-blur-sm max-[560px]:right-4 max-[560px]:top-4 max-[560px]:gap-3 max-[560px]:px-3">
        <div className="flex flex-col items-end">
          <span>Lives</span>

          <svg width="0" height="0" className="absolute" aria-hidden="true">
            <defs>
              <radialGradient id="m1a-heart-fill" cx="35%" cy="30%" r="80%">
                <stop offset="0%" stopColor="#ff8f7f" />
                <stop offset="45%" stopColor="#d8342b" />
                <stop offset="100%" stopColor="#7c1311" />
              </radialGradient>
            </defs>
          </svg>

          <div
            role="img"
            aria-label={`${lives} of ${MAX_LIVES} lives left`}
            className="mt-1 flex items-center gap-1"
          >
            {Array.from({ length: MAX_LIVES }, (_, index) => (
              <HeartIcon
                key={index}
                filled={index < lives}
                warn={lives === 1 && index === 0}
              />
            ))}
          </div>
        </div>

        <div className="h-8 w-px bg-[#b38953]/50" />

        <div className="flex flex-col items-end">
          <span>Time remaining</span>

          <strong className="text-[1.35rem] tracking-[0.08em] text-[#f1dfb5]">
            {minutes}:{seconds}
          </strong>
        </div>
      </div>

      {lifeLossNotice !== null && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed left-1/2 top-6 z-30 -translate-x-1/2 border border-[#e08a77] bg-[#421d1b]/95 px-6 py-3 text-center text-[#ffe0d6] shadow-[0_0_28px_rgba(215,115,97,0.75)] motion-safe:animate-[pulse_0.7s_ease-out]"
        >
          <strong className="block text-[1.1rem] tracking-[0.08em]">Life lost</strong>
          <span className="text-[0.72rem] uppercase tracking-[0.14em]">
            {lifeLossNotice} {lifeLossNotice === 1 ? "life remains" : "lives remain"}
          </span>
        </div>
      )}

      {instructionsOpen && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#07090ae6] p-4 backdrop-blur-[5px]">
          <section
            className="w-full max-w-[560px] border border-[#c49853] bg-[radial-gradient(ellipse_at_top,#4a3321,#1c1112_72%)] p-8 text-center shadow-[0_20px_70px_#000,inset_0_0_30px_#5d3b1e]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m1a-instructions-title"
          >
            <p className="text-[0.65rem] uppercase tracking-[0.18em] text-[#d0b67e]">
              The Locked Volume
            </p>
            <h2 id="m1a-instructions-title" className="mt-2 text-[1.9rem] font-normal text-[#f1dfb5]">
              Unlock the sequence
            </h2>
            <ol className="mt-5 list-decimal space-y-3 pl-5 text-left leading-relaxed text-[#e4d0a1]">
              <li>Use the arrows to turn between the book cover and spine.</li>
              <li>On the cover, click “Reveal a hint” under a riddle to unlock its hint (three in total).</li>
              <li>On the spine, click each symbol slot to form the correct sequence, then confirm it.</li>
            </ol>
            <p className="mt-5 text-[0.8rem] uppercase tracking-[0.12em] text-[#d0b67e]">
              The 10-minute timer starts when you begin.
            </p>
            <button
              className="mt-6 border border-[#e3bd6d] bg-[linear-gradient(#e3bd6d,#a87838)] px-7 py-3 font-bold text-[#28150f] shadow-[0_0_24px_rgba(227,189,109,0.45)] transition-all hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
              type="button"
              onClick={closeInstructions}
              disabled={isStarting}
            >
              {isStarting ? "Beginning…" : "Begin puzzle"}
            </button>
          </section>
        </div>
      )}

      <section
        className="relative flex w-full justify-center text-center"
        aria-label="The Locked Volume puzzle"
      >
        <div className={`relative ${BOOK_STAGE_CLASSES}`}>
          <BookScene
            orientation={orientation}
            slotSymbols={slotSymbols}
            setSlotSymbols={setSlotSymbols}
            hintsUnlocked={hintsUnlocked}
            onUnlockHint={unlockHint}
            disabled={!active || isSubmitting}
          />

          <button
            type="button"
            onClick={flipOrientation}
            disabled={!active}
            aria-label="View previous side"
            className="absolute right-full top-1/2 z-[3] mr-6 grid size-[54px] -translate-y-1/2 place-items-center rounded-full border border-[#b38953] bg-[#27191a] p-0 text-[2.5rem] leading-none text-[#e3c684] shadow-lg hover:enabled:bg-[#573126] disabled:opacity-45"
          >
            ‹
          </button>

          <button
            type="button"
            onClick={flipOrientation}
            disabled={!active}
            aria-label="View next side"
            className="absolute left-full top-1/2 z-[3] ml-6 grid size-[54px] -translate-y-1/2 place-items-center rounded-full border border-[#b38953] bg-[#27191a] p-0 text-[2.5rem] leading-none text-[#e3c684] shadow-lg hover:enabled:bg-[#573126] disabled:opacity-45"
          >
            ›
          </button>
        </div>
      </section>

      <div className="relative z-[3] mt-[2.5vh] flex justify-center gap-[0.7rem] [&>button]:cursor-pointer [&>button]:rounded-[3px] [&>button]:px-6 [&>button]:py-[0.72rem] [&>button]:tracking-[0.06em] max-[560px]:[&>button]:text-[0.78rem]">
        <button
          className={`border border-[#e3bd6d] bg-[linear-gradient(#e3bd6d,#a87838)] font-bold text-[#28150f] transition-all hover:enabled:brightness-110 disabled:cursor-not-allowed disabled:border-[#8a6a3e] disabled:bg-none disabled:bg-[#2b1d17]/90 disabled:text-[#c9ab74] ${
            confirmPulse
              ? "scale-105 brightness-125 shadow-[0_0_24px_rgba(255,222,135,0.95)] motion-safe:animate-[pulse_0.7s_ease-out]"
              : ""
          }`}
          type="button"
          onClick={handleConfirm}
          disabled={!active || isSubmitting || !allSlotsFilled}
          title={allSlotsFilled ? undefined : "Set all three symbols on the spine first"}
        >
          Confirm sequence{" "}
          <span className="text-[1.1rem]">→</span>
        </button>
      </div>

      {gameStatus !== "playing" && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-[#07090acc] backdrop-blur-[2px]">
          <section
            className={`w-[min(92%,480px)] border p-8 text-center shadow-[0_0_60px_#000] ${
              won
                ? "border-[#c99b50]"
                : "border-[#a75042]"
            } bg-[radial-gradient(circle,#42271e,#1c1112)]`}
          >
            <span
              className={`block text-[2.3rem] ${
                won
                  ? "text-[#e3c684]"
                  : "text-[#d77361]"
              }`}
            >
              {won ? "✦" : "✕"}
            </span>

            <p className="my-2 text-[0.65rem] uppercase tracking-[0.18em] text-[#d0b67e]">
              {won
                ? "The lock yields"
                : timedOut
                  ? "The final grain has fallen"
                  : "The volume remains sealed"}
            </p>

            <h2 className="mb-6 text-[1.9rem] font-normal">
              {won
                ? "The Locked Volume Opens"
                : timedOut
                  ? "Time has run out"
                  : "The sequence is not the key"}
            </h2>

            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              {won ? (
                <button
                  className="w-full cursor-pointer border border-[#c99b50] bg-[#e3c684] px-6 py-[0.72rem] font-semibold text-[#2b1710] shadow-lg transition-colors hover:bg-[#f1dfae] sm:w-auto"
                  type="button"
                  onClick={() => onComplete?.(outcome)}
                >
                  Continue Story →
                </button>
              ) : (
                <button
                  className="w-full cursor-pointer border border-[#a75042] bg-[#d77361] px-6 py-[0.72rem] font-semibold text-[#1c1112] shadow-lg transition-colors hover:bg-[#e48b7b] sm:w-auto"
                  type="button"
                  onClick={() => onComplete?.(outcome)}
                >
                  Continue Story →
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
