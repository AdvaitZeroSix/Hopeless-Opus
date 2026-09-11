import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";

const riddles = [
  {
    id: "lotus",
    answerSymbol: "lotus",
    text: `No metal, no stone, yet adorned in grace,\nIn shadowed waters, I claim my place…`,
    hints: [
      "Where darkness dwells, seek the one that still emerges pure.",
      "Among the symbols, find the sacred bloom that rises from still waters.",
    ],
  },
  {
    id: "moon",
    answerSymbol: "moon",
    text: `Beneath the dark, I softly gleam,\nA silent guide through every dream.\nIn ancient tales, I mark the night,\nA pale old witness to forgotten light.`,
    hints: [
      "When daylight fades and shadows grow, look to the one that starts to glow.",
      "No sunlit flame, yet still I shine; I rule the night with borrowed light.",
    ],
  },
  {
    id: "ring",
    answerSymbol: "ring",
    text: `A circle unbroken, through ages it stays,\nA silent seal of power in forgotten days.\nWorn close to the hand, yet holding a tale,\nIts endless form guards secrets without fail.`,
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

const symbolIcon = (symbol) => {
  const paths = {
    moon: <path d="M43 8C24 13 17 37 30 50c7 7 18 8 27 1C38 52 25 31 43 8Z" />,
    diamond: (
      <path d="m12 24 10-12h20l10 12-20 28L12 24Zm0 0h40M22 12l10 12 10-12" />
    ),
    lotus: (
      <path d="M32 54C17 47 12 34 15 24c8 3 14 11 17 19 3-8 9-16 17-19 3 10-2 23-17 30ZM32 43C22 38 20 25 24 13c5 5 8 12 8 21 0-9 3-16 8-21 4 12 2 25-8 30ZM16 43c7 0 12 2 16 7-9 2-16-1-16-7Zm32 0c-7 0-12 2-16 7 9 2 16-1 16-7Z" />
    ),
    ring: (
      <>
        <circle cx="32" cy="32" r="18" />
        <circle cx="32" cy="32" r="10" />
      </>
    ),
    star: (
      <path d="m32 8 6 17 18 .4-14 11 5 18-15-10-15 10 5-18-14-11 18-.4 6-17Z" />
    ),
  };
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="size-6 fill-none stroke-current [stroke-width:3]"
    >
      {paths[symbol] || paths.star}
    </svg>
  );
};

function HintDialog({ riddle, unlocked, onUnlock, onClose }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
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
                className={`min-h-[94px] w-full rounded border border-[#87562c] p-4 text-[#f4dca0] shadow-[inset_0_0_14px_#1f0c0a] transition-[transform,background] duration-200 ${isUnlocked ? "cursor-default bg-[#e5cd98] text-left leading-[1.4] text-[#432b17] shadow-[inset_0_0_12px_#906c42]" : "cursor-pointer bg-[linear-gradient(120deg,#40201d,#6b3329)] hover:scale-[1.01] hover:[transform:rotateX(5deg)]"}`}
                onClick={() => !isUnlocked && onUnlock(riddle.id, index)}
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
                    <small className="text-[#d8b77e]">Break the wax seal</small>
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

function RiddlePage({ hintsUnlocked, onUnlockHint, disabled }) {
  const [openRiddle, setOpenRiddle] = useState(null);
  return (
    <article className="h-full overflow-auto bg-[radial-gradient(ellipse_at_top,#f5e5b8,#c7aa70)] p-[14px_12px] text-left text-[#342314] shadow-[inset_0_0_25px_#815d33]">
      <p className="mb-[0.55rem] text-[0.58rem] font-bold uppercase tracking-[0.14em] text-[#805923]">
        Three signs bind the lock
      </p>
      {riddles.map((riddle, index) => (
        <section
          className="mb-[0.34rem] grid grid-cols-1 items-start border-b border-[#8b693d66] pb-[0.48rem] last:mb-0 last:border-b-0"
          key={riddle.id}
        >
          <div className="relative min-w-0 pl-[1.35rem]">
            <span className="absolute left-0 top-0 text-[0.67rem] font-bold text-[#98712d]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <p className="mb-[0.3rem] whitespace-pre-line text-[0.65rem] leading-[1.28]">
              {riddle.text}
            </p>
            <button
              className="cursor-pointer border-0 bg-transparent p-0 text-[0.62rem] text-[#74421d] underline decoration-1 underline-offset-[3px] hover:text-[#35120f] disabled:cursor-not-allowed disabled:opacity-55"
              type="button"
              onClick={() => setOpenRiddle(riddle)}
              disabled={disabled}
            >
              Reveal a hint
            </button>
          </div>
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
        </section>
      ))}
    </article>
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
  const bookTransform =
    orientation === "cover"
      ? "[transform:rotateX(4deg)_rotateY(-8deg)]"
      : "[transform:scale(1.08)_rotateX(-15deg)_rotateY(70deg)_translateX(-28px)]";
  return (
    <div className="grid h-[515px] place-items-center [perspective:1400px] [perspective-origin:50%_27%] max-[560px]:h-[460px]">
      <div
        className={`relative h-[430px] w-[320px] [--book-half-depth:41px] [transform-style:preserve-3d] transition-transform duration-[580ms] [transition-timing-function:cubic-bezier(0.2,0.75,0.25,1)] ${bookTransform} max-[560px]:[transform:scale(0.82)!important] ${orientation === "spine" ? "max-[560px]:[transform:scale(0.88)_rotateX(-15deg)_rotateY(70deg)_translateX(-28px)!important]" : ""}`}
      >
        <div className="absolute -bottom-[70px] left-[15px] h-[90px] w-[330px] bg-black opacity-55 blur-[23px] [transform:rotateX(72deg)_translateZ(-75px)]" />
        <div className="absolute left-4 top-[9px] h-[412px] w-[292px] rounded-[3px_9px_9px_3px] bg-[repeating-linear-gradient(to_bottom,#d2b980_0_2px,#8d704a_3px,#d9c18c_5px)] shadow-[inset_3px_0_#866140]" />
        <div
          className={`absolute left-0 top-0 z-[1] h-[82px] w-[320px] overflow-hidden bg-[repeating-linear-gradient(to_bottom,#f5e8c5_0_6px,#c7aa74_7px_8px)] opacity-0 shadow-[inset_0_-5px_8px_#59402166] transition-opacity duration-200 [transform:translateZ(calc(var(--book-half-depth)*-1))_rotateX(90deg)] [transform-origin:top] ${orientation === "spine" ? "opacity-100" : ""}`}
          aria-hidden="true"
        >
          {[
            "top-[15%]",
            "top-[31%]",
            "top-[49%]",
            "top-[68%]",
            "top-[85%]",
          ].map((top) => (
            <i
              key={top}
              className={`absolute left-0 right-0 h-px bg-[#805f3d66] ${top}`}
            />
          ))}
        </div>
        <div className="absolute inset-0 rounded-[7px_13px_13px_7px] bg-[linear-gradient(115deg,#240e12,#6d3128_43%,#2c1216)] shadow-[inset_4px_0_4px_#a15e43,inset_-5px_0_14px_#150609,0_25px_30px_#0000008c] [backface-visibility:hidden] [transform:translateZ(var(--book-half-depth))] before:absolute before:inset-[11px] before:rounded-[4px_9px_9px_4px] before:border before:border-[#bb8547aa] before:content-[''] before:pointer-events-none">
          <div className="absolute inset-[22px] rounded-[4px_10px_10px_4px] border border-[#b58442aa] bg-[#27111055] p-[9px]">
            <RiddlePage
              hintsUnlocked={hintsUnlocked}
              onUnlockHint={onUnlockHint}
              disabled={disabled}
            />
          </div>
        </div>
        <div className="absolute left-[calc(var(--book-half-depth)*-2)] top-0 z-[2] flex h-[430px] w-[82px] flex-col items-center bg-[linear-gradient(90deg,#160608_0%,#351214_17%,#7a3d31_50%,#2b0b0e_100%)] p-[14px_9px] text-[#c99b50] shadow-[inset_9px_0_12px_#120407,inset_-8px_0_11px_#100407] [transform:translateZ(var(--book-half-depth))_rotateY(-90deg)] [transform-origin:right_center] before:absolute before:inset-1 before:rounded-[50%_6px_6px_50%] before:border-l before:border-l-[#d49d5555] before:border-r before:border-r-[#140406bb] before:content-[''] before:pointer-events-none after:absolute after:bottom-0 after:left-[10px] after:top-0 after:w-[15px] after:bg-[linear-gradient(90deg,#e1a35a35,transparent)] after:content-[''] after:pointer-events-none after:blur-[2px]">
          <div className="absolute inset-[14px_9px] z-[1] grid grid-rows-3 place-items-center">
            {slotSymbols.map((symbol, index) => (
              <button
                key={`slot-${index}`}
                type="button"
                className="grid size-12 cursor-pointer place-items-center rounded-full border border-[#c28a45] bg-[radial-gradient(circle_at_35%_30%,#4b241f,#1c0709)] p-[5px] text-[#e3c684] shadow-[inset_0_0_8px_#000,0_1px_1px_#a76e3d] hover:brightness-125 disabled:cursor-not-allowed"
                onClick={() => handleSlotClick(index)}
                disabled={disabled}
                aria-label={`Set symbol for slot ${index + 1}`}
              >
                {symbol ? (
                  symbolIcon(symbol)
                ) : (
                  <span className="text-xs text-[#9c7045]">✦</span>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="absolute inset-0 rounded-[7px_13px_13px_7px] bg-[linear-gradient(115deg,#240e12,#6d3128_43%,#2c1216)] shadow-[inset_4px_0_4px_#a15e43,inset_-5px_0_14px_#150609,0_25px_30px_#0000008c] [backface-visibility:hidden] [transform:translateZ(calc(var(--book-half-depth)*-1))_rotateY(180deg)] before:absolute before:inset-[11px] before:rounded-[4px_9px_9px_4px] before:border before:border-[#bb8547aa] before:content-[''] before:pointer-events-none" />
      </div>
    </div>
  );
}

export default function M1A() {
  const [orientation, setOrientation] = useState("cover");
  const [slotSymbols, setSlotSymbols] = useState(initialSlots);
  const [timeRemaining, setTimeRemaining] = useState(GAME_DURATION_SECONDS);
  const [gameStatus, setGameStatus] = useState("playing");
  const [hintsUnlocked, setHintsUnlocked] = useState(() =>
    Object.fromEntries(riddles.map(({ id }) => [id, [false, false]])),
  );
  const flipOrientation = useCallback(
    () =>
      setOrientation((current) => (current === "cover" ? "spine" : "cover")),
    [],
  );
  useEffect(() => {
    if (gameStatus === "won" || gameStatus === "timed-out") return undefined;
    const intervalId = window.setInterval(
      () =>
        setTimeRemaining((current) => {
          if (current > 1) return current - 1;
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
        event.key === "ArrowLeft" || event.key === "ArrowRight";
      if (
        !isArrowKey ||
        gameStatus !== "playing" ||
        document.querySelector("[data-hint-modal]")
      )
        return;
      event.preventDefault();
      flipOrientation();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [flipOrientation, gameStatus]);
  const unlockHint = (riddleId, hintIndex) =>
    setHintsUnlocked((current) => ({
      ...current,
      [riddleId]: current[riddleId].map(
        (unlocked, index) => unlocked || index === hintIndex,
      ),
    }));
  const restart = (resetTimer = false) => {
    setOrientation("cover");
    setSlotSymbols(initialSlots);
    if (resetTimer) setTimeRemaining(GAME_DURATION_SECONDS);
    setGameStatus("playing");
    setHintsUnlocked(
      Object.fromEntries(riddles.map(({ id }) => [id, [false, false]])),
    );
  };
  const active = gameStatus === "playing";
  const minutes = String(Math.floor(timeRemaining / 60)).padStart(2, "0");
  const seconds = String(timeRemaining % 60).padStart(2, "0");
  const timedOut = gameStatus === "timed-out";
  const won = gameStatus === "won";
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-[radial-gradient(circle_at_50%_42%,#465261_0%,#19212a_35%,#0e1013_85%)] px-5 pb-[5.25rem] pt-16 font-serif text-[#f1dfb5] max-[560px]:pt-[5.5rem]">
      <div className="absolute -left-72 -top-80 z-[-1] size-[42rem] rounded-full bg-[#c38b44] opacity-[0.16] blur-[80px]" />
      <div className="absolute -bottom-[22rem] -right-72 z-[-1] size-[42rem] rounded-full bg-[#772e2e] opacity-[0.16] blur-[80px]" />
      <div className="fixed right-6 top-5 z-[2] flex flex-col items-end text-[0.61rem] uppercase tracking-[0.14em] text-[#d4bd88] max-[560px]:right-4 max-[560px]:top-4">
        <span>Time remaining</span>
        <strong className="text-[1.35rem] tracking-[0.08em] text-[#f1dfb5]">
          {minutes}:{seconds}
        </strong>
      </div>
      <section
        className="relative w-full max-w-[850px] text-center"
        aria-label="The Locked Volume puzzle"
      >
        <p className="mb-[0.45rem] text-[0.67rem] uppercase tracking-[0.2em] text-[#e3c684]">
          An antique puzzle of signs
        </p>
        <h1 className="mb-[1.2rem] text-[clamp(1.9rem,5vw,3.5rem)] font-normal tracking-[0.04em] [text-shadow:0_3px_18px_#000] max-[560px]:text-[2rem]">
          The Locked Volume
        </h1>
        <BookScene
          orientation={orientation}
          slotSymbols={slotSymbols}
          setSlotSymbols={setSlotSymbols}
          hintsUnlocked={hintsUnlocked}
          onUnlockHint={unlockHint}
          disabled={!active}
        />
        <div className="pointer-events-none absolute left-1/2 top-[59%] flex w-[calc(100%+150px)] -translate-x-1/2 -translate-y-1/2 items-center justify-between max-[720px]:w-[calc(100%-0.5rem)] max-[560px]:top-[56%]">
          <button
            type="button"
            onClick={flipOrientation}
            disabled={!active}
            aria-label="View previous side"
            className="pointer-events-auto grid size-[42px] place-items-center rounded-full border border-[#b38953] bg-[#27191a] p-0 text-[2rem] leading-none text-[#e3c684] hover:enabled:bg-[#573126] disabled:opacity-45"
          >
            ‹
          </button>
          <span className="absolute left-1/2 top-[248px] -translate-x-1/2 whitespace-nowrap text-[0.8rem] tracking-[0.08em] text-[#d6be8b] max-[560px]:top-[210px]">
            {orientation === "cover" ? "Read the leaves" : "Set the spine"}
          </span>
          <button
            type="button"
            onClick={flipOrientation}
            disabled={!active}
            aria-label="View next side"
            className="pointer-events-auto grid size-[42px] place-items-center rounded-full border border-[#b38953] bg-[#27191a] p-0 text-[2rem] leading-none text-[#e3c684] hover:enabled:bg-[#573126] disabled:opacity-45"
          >
            ›
          </button>
        </div>
      </section>
      <div className="fixed bottom-[1.4rem] left-1/2 z-[2] flex -translate-x-1/2 gap-[0.7rem] max-[560px]:bottom-4 max-[560px]:w-[calc(100%-2rem)] max-[560px]:justify-center [&>button]:cursor-pointer [&>button]:rounded-[3px] [&>button]:px-4 [&>button]:py-[0.72rem] [&>button]:tracking-[0.06em] max-[560px]:[&>button]:text-[0.78rem]">
        <button
          className="border border-[#856d4c] bg-[#171a1b] text-[#d5c198]"
          type="button"
        >
          Skip puzzle
        </button>
        <button
          className="border border-[#e3bd6d] bg-[linear-gradient(#e3bd6d,#a87838)] font-bold text-[#28150f] disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          onClick={() =>
            setGameStatus(
              slotSymbols.every(
                (symbol, index) => symbol === answerSequence[index],
              )
                ? "won"
                : "lost",
            )
          }
          disabled={!active}
        >
          Confirm sequence <span className="text-[1.1rem]">→</span>
        </button>
      </div>
      {gameStatus !== "playing" && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-[#07090acc]">
          <section
            className={`w-[min(92%,480px)] border p-8 text-center shadow-[0_0_60px_#000] ${won ? "border-[#c99b50]" : "border-[#a75042]"} bg-[radial-gradient(circle,#42271e,#1c1112)]`}
          >
            <span
              className={`block text-[2.3rem] ${won ? "text-[#e3c684]" : "text-[#d77361]"}`}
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
            {!timedOut && (
              <button
                className="cursor-pointer border border-[#c99b50] bg-[#e3c684] px-4 py-[0.72rem] text-[#2b1710]"
                type="button"
                onClick={() => restart(won)}
              >
                {won ? "Seal it anew" : "Try again"}
              </button>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
