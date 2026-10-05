import { useCallback, useEffect, useState } from "react";
import useMinigameOutcome from '../useMinigameOutcome.js'
import { createPortal } from "react-dom";

import book1 from "../assets/M1A/book1.png";
import book2 from "../assets/M1A/book2.png";
import diamond from "../assets/M1A/diamond.png";
import lotus from "../assets/M1A/lotus.png";
import moon from "../assets/M1A/moon.png";
import ring from "../assets/M1A/ring.png";
import star from "../assets/M1A/star.png";

const symbolImages = {
  diamond,
  lotus,
  moon,
  ring,
  star,
};

// --- PRECISE ALIGNMENT CONTROLS ---
const BOOK1_VIEWBOX = "0 0 1295 1214";

const spineSlots = [
  { cx: 444.2, cy: 403.3, rx: 41.4, ry: 44.3, rotate: 9.61 },
  { cx: 449.4, cy: 653.6, rx: 40.1, ry: 40.8, rotate: 12.51 },
  { cx: 449.4, cy: 893.5, rx: 41.2, ry: 40.0, rotate: 18.45 },
];

const hintHitboxPositions = [
  { top: "41.24%", left: "46.54%", width: "7.6%", height: "3.2%" },
  { top: "54.58%", left: "46.54%", width: "7.6%", height: "3.4%" },
  { top: "67.58%", left: "46.58%", width: "7.7%", height: "3.2%" },
];

// ----------------------------------

const riddles = [
  {
    id: "lotus",
    answerSymbol: "lotus",
    hints: [
      "Where darkness dwells, seek the one that still emerges pure.",
      "Among the symbols, find the sacred bloom that rises from still waters.",
    ],
  },
  {
    id: "moon",
    answerSymbol: "moon",
    hints: [
      "When daylight fades and shadows grow, look to the one that starts to glow.",
      "No sunlit flame, yet still I shine; I rule the night with borrowed light.",
    ],
  },
  {
    id: "ring",
    answerSymbol: "ring",
    hints: [
      "No start, no finish, its form does not bend; what begins in a circle may never quite end.",
      "An ancient circle, with no end in sight, once held by the chosen, it marked their might.",
    ],
  },
];

const symbolCycle = ["moon", "diamond", "lotus", "ring", "star"];
const answerSequence = riddles.map(({ answerSymbol }) => answerSymbol);
const initialSlots = ["", "", ""];
const GAME_DURATION_SECONDS = 600;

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
      className="fixed inset-0 z-10 grid place-items-center bg-[#080a0acc] p-4 backdrop-blur-[5px] motion-safe:animate-[fade_0.2s_ease]"
    >
      <section
        className="relative w-full max-w-[470px] rounded-[7px] border border-[#c49853] bg-[radial-gradient(ellipse,#f1dfae,#c9a971)] p-8 text-[#402917] shadow-[0_20px_70px_#000,inset_0_0_30px_#8b6434]"
        role="dialog"
        aria-modal="true"
        aria-label="Riddle hints"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          className="absolute right-[0.8rem] top-[0.65rem] cursor-pointer border-0 bg-transparent text-[1.8rem] text-[#4a1d16]"
          type="button"
          onClick={onClose}
          aria-label="Close hints"
        >
          ×
        </button>

        <p className="mb-[0.55rem] text-[0.58rem] font-bold uppercase tracking-[0.14em] text-[#805923]">
          Whispers from the margin
        </p>

        <h2 className="mb-4 text-[1.45rem] font-normal">
          A hint for the riddle
        </h2>

        <div className="grid gap-3">
          {riddle.hints.map((hint, index) => {
            const isUnlocked = unlocked[index];

            return (
              <button
                key={hint}
                type="button"
                className={`min-h-[94px] w-full rounded border border-[#87562c] p-4 text-[#f4dca0] shadow-[inset_0_0_14px_#1f0c0a] transition-[transform,background] duration-200 ${isUnlocked
                  ? "cursor-default bg-[#e5cd98] text-left leading-[1.4] text-[#432b17] shadow-[inset_0_0_12px_#906c42]"
                  : "cursor-pointer bg-[linear-gradient(120deg,#40201d,#6b3329)] hover:scale-[1.01] hover:[transform:rotateX(5deg)]"
                  }`}
                onClick={() =>
                  !isUnlocked && onUnlock(riddle.id, index)
                }
              >
                {isUnlocked ? (
                  <span className="motion-safe:animate-[reveal_0.35s_ease]">
                    {hint}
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
            );
          })}
        </div>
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
          ? symbolCycle[
          (symbolCycle.indexOf(symbol) + 1) % symbolCycle.length
          ]
          : symbol,
      ),
    );
  };

  return (
    <div className="relative inline-block max-w-none text-center">
      {orientation === "spine" ? (
        <div className="relative inline-block transition-opacity duration-500 fade-in">
          <img
            src={book1}
            alt="The Locked Volume Spine"
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
            className="block max-h-[90vh] w-auto select-none pointer-events-none drop-shadow-2xl"
          />

          <svg
            className="absolute inset-0 h-full w-full select-none"
            viewBox={BOOK1_VIEWBOX}
            preserveAspectRatio="none"
            aria-label="Symbol lock"
            style={{ userSelect: "none" }}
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
                  className={`book-slot ${disabled ? "" : "cursor-pointer"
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
                      className="book-slot-symbol select-none"
                      draggable={false}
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
                      userSelect="none"
                    >
                      ✦
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          <style>{`
            .book-slot-symbol {
              transition: filter 180ms ease;
              user-select: none;
              -webkit-user-select: none;
              -webkit-user-drag: none;
            }

            .book-slot:hover .book-slot-symbol {
              filter: brightness(1.35) url(#symbolGlow);
            }

            .book-slot {
              user-select: none;
              -webkit-user-select: none;
            }
          `}</style>
        </div>
      ) : (
        <div className="relative inline-block transition-opacity duration-500 fade-in">
          <img
            src={book2}
            alt="The Locked Volume Cover"
            draggable={false}
            onDragStart={(event) => event.preventDefault()}
            className="block max-h-[90vh] w-auto pointer-events-none select-none drop-shadow-2xl"
          />

          {riddles.map((riddle, index) => (
            <div key={riddle.id}>
              <button
                type="button"
                className="absolute cursor-pointer rounded bg-white/0 hover:bg-white/15 hover:shadow-[0_0_8px_rgba(255,255,255,0.2)] transition-all disabled:cursor-not-allowed"
                style={{
                  top: hintHitboxPositions[index].top,
                  left: hintHitboxPositions[index].left,
                  width: hintHitboxPositions[index].width,
                  height: hintHitboxPositions[index].height,
                  transform: "translate(-50%, -50%)",
                }}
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

export default function M1A({ onComplete }) {
  const [orientation, setOrientation] = useState("cover");
  const [slotSymbols, setSlotSymbols] = useState(initialSlots);
  const [timeRemaining, setTimeRemaining] = useState(
    GAME_DURATION_SECONDS,
  );
  const [gameStatus, setGameStatus] = useState("playing");
  useMinigameOutcome(gameStatus === "playing" ? null : gameStatus === "won", onComplete);

  const [hintsUnlocked, setHintsUnlocked] = useState(() =>
    Object.fromEntries(
      riddles.map(({ id }) => [id, [false, false]]),
    ),
  );

  const flipOrientation = useCallback(
    () =>
      setOrientation((current) =>
        current === "cover" ? "spine" : "cover",
      ),
    [],
  );

  useEffect(() => {
    if (
      gameStatus === "won" ||
      gameStatus === "timed-out"
    ) {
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
  }, [gameStatus]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isArrowKey =
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight";

      if (
        !isArrowKey ||
        gameStatus !== "playing" ||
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
  }, [flipOrientation, gameStatus]);

  const unlockHint = (riddleId, hintIndex) =>
    setHintsUnlocked((current) => ({
      ...current,
      [riddleId]: current[riddleId].map(
        (unlocked, index) =>
          unlocked || index === hintIndex,
      ),
    }));

  const restart = (resetTimer = false) => {
    setOrientation("cover");
    setSlotSymbols(initialSlots);

    if (resetTimer) {
      setTimeRemaining(GAME_DURATION_SECONDS);
    }

    setGameStatus("playing");

    setHintsUnlocked(
      Object.fromEntries(
        riddles.map(({ id }) => [id, [false, false]]),
      ),
    );
  };

  const active = gameStatus === "playing";

  const minutes = String(
    Math.floor(timeRemaining / 60),
  ).padStart(2, "0");

  const seconds = String(
    timeRemaining % 60,
  ).padStart(2, "0");

  const timedOut = gameStatus === "timed-out";
  const won = gameStatus === "won";

  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#465261_0%,#19212a_35%,#0e1013_85%)] px-5 pb-[5.25rem] pt-8 font-serif text-[#f1dfb5] select-none">
      <div className="absolute -left-72 -top-80 z-[-1] size-[42rem] rounded-full bg-[#c38b44] opacity-[0.16] blur-[80px]" />

      <div className="absolute -bottom-[22rem] -right-72 z-[-1] size-[42rem] rounded-full bg-[#772e2e] opacity-[0.16] blur-[80px]" />

      <div className="fixed right-6 top-5 z-[2] flex flex-col items-end text-[0.61rem] uppercase tracking-[0.14em] text-[#d4bd88] max-[560px]:right-4 max-[560px]:top-4">
        <span>Time remaining</span>

        <strong className="text-[1.35rem] tracking-[0.08em] text-[#f1dfb5]">
          {minutes}:{seconds}
        </strong>
      </div>

      <section
        className="relative flex w-full justify-center text-center"
        aria-label="The Locked Volume puzzle"
      >
        <BookScene
          orientation={orientation}
          slotSymbols={slotSymbols}
          setSlotSymbols={setSlotSymbols}
          hintsUnlocked={hintsUnlocked}
          onUnlockHint={unlockHint}
          disabled={!active}
        />

        <div className="pointer-events-none absolute left-1/2 top-[50%] flex w-[calc(100%+80px)] max-w-[1200px] -translate-x-1/2 -translate-y-1/2 items-center justify-between max-[850px]:w-[calc(100%-1rem)]">
          <button
            type="button"
            onClick={flipOrientation}
            disabled={!active}
            aria-label="View previous side"
            className="pointer-events-auto grid size-[54px] place-items-center rounded-full border border-[#b38953] bg-[#27191a] p-0 text-[2.5rem] leading-none text-[#e3c684] shadow-lg hover:enabled:bg-[#573126] disabled:opacity-45"
          >
            ‹
          </button>

          <button
            type="button"
            onClick={flipOrientation}
            disabled={!active}
            aria-label="View next side"
            className="pointer-events-auto grid size-[54px] place-items-center rounded-full border border-[#b38953] bg-[#27191a] p-0 text-[2.5rem] leading-none text-[#e3c684] shadow-lg hover:enabled:bg-[#573126] disabled:opacity-45"
          >
            ›
          </button>
        </div>
      </section>

      <div className="fixed bottom-[1.4rem] left-1/2 z-[2] flex -translate-x-1/2 gap-[0.7rem] max-[560px]:bottom-4 max-[560px]:w-[calc(100%-2rem)] max-[560px]:justify-center [&>button]:cursor-pointer [&>button]:rounded-[3px] [&>button]:px-6 [&>button]:py-[0.72rem] [&>button]:tracking-[0.06em] max-[560px]:[&>button]:text-[0.78rem]">
        <button
          className="border border-[#e3bd6d] bg-[linear-gradient(#e3bd6d,#a87838)] font-bold text-[#28150f] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={() =>
            setGameStatus(
              slotSymbols.every(
                (symbol, index) =>
                  symbol === answerSequence[index],
              )
                ? "won"
                : "lost",
            )
          }
          disabled={!active}
        >
          Confirm sequence{" "}
          <span className="text-[1.1rem]">→</span>
        </button>
      </div>

      {gameStatus !== "playing" && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-[#07090acc] backdrop-blur-[2px]">
          <section
            className={`w-[min(92%,480px)] border p-8 text-center shadow-[0_0_60px_#000] ${won
              ? "border-[#c99b50]"
              : "border-[#a75042]"
              } bg-[radial-gradient(circle,#42271e,#1c1112)]`}
          >
            <span
              className={`block text-[2.3rem] ${won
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

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              {won ? (
                <button
                  className="w-full sm:w-auto cursor-pointer border border-[#c99b50] bg-[#e3c684] px-6 py-[0.72rem] font-semibold text-[#2b1710] transition-colors hover:bg-[#f1dfae] shadow-lg"
                  type="button"
                  onClick={() => onComplete?.(true)}
                >
                  Continue Story →
                </button>
              ) : (
                <button
                  className="w-full sm:w-auto cursor-pointer border border-[#a75042] bg-[#d77361] px-6 py-[0.72rem] font-semibold text-[#1c1112] transition-colors hover:bg-[#e48b7b] shadow-lg"
                  type="button"
                  onClick={() => onComplete?.(false)}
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
