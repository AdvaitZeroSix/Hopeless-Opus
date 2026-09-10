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
const PAGE_LAYER_COUNT = 5;
const css = String.raw;
const styles = css`
  /* ---- Shared game shell ---- */
  :root {
    --ink: #0e1013;
    --night: #19212a;
    --gold: #c99b50;
    --gold-soft: #e3c684;
    --cream: #f1dfb5;
    --shadow: rgba(0, 0, 0, 0.55);
  }
  * {
    box-sizing: border-box;
  }
  html,
  body,
  #root {
    min-height: 100%;
    margin: 0;
  }
  body {
    min-width: 320px;
    background: var(--ink);
    color: var(--cream);
    font-family: Georgia, "Times New Roman", serif;
  }
  button {
    font: inherit;
  }
  .game-shell {
    min-height: 100vh;
    position: relative;
    isolation: isolate;
    display: grid;
    place-items: center;
    overflow: hidden;
    padding: 4rem 1.25rem 5.25rem;
    color: var(--cream);
    background: radial-gradient(
      circle at 50% 42%,
      #465261 0%,
      var(--night) 35%,
      var(--ink) 85%
    );
  }
  .ambient {
    position: absolute;
    z-index: -1;
    width: 42rem;
    height: 42rem;
    border-radius: 50%;
    opacity: 0.16;
    filter: blur(80px);
  }
  .ambient-one {
    top: -20rem;
    left: -18rem;
    background: #c38b44;
  }
  .ambient-two {
    right: -18rem;
    bottom: -22rem;
    background: #772e2e;
  }
  .game-stage {
    position: relative;
    width: min(100%, 850px);
    text-align: center;
  }
  .eyebrow {
    margin: 0 0 0.45rem;
    color: var(--gold-soft);
    font-size: 0.67rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }
  .game-stage h1 {
    margin: 0 0 1.2rem;
    font-size: clamp(1.9rem, 5vw, 3.5rem);
    font-weight: normal;
    letter-spacing: 0.04em;
    text-shadow: 0 3px 18px #000;
  }
  .scene {
    height: 515px;
    display: grid;
    place-items: center;
    perspective: 1400px;
    perspective-origin: 50% 27%;
  }
  /* ---- Book and spine ---- */
  .book {
    --book-depth: 82px;
    --book-half-depth: 41px;
    width: 320px;
    height: 430px;
    position: relative;
    transform-style: preserve-3d;
    transition: transform 0.58s cubic-bezier(0.2, 0.75, 0.25, 1);
  }
  .book--cover {
    transform: rotateX(4deg) rotateY(-8deg);
  }
  .book--spine {
    transform: scale(1.08) rotateX(-15deg) rotateY(70deg) translateX(-28px);
  }
  .book-cover,
  .book-back {
    position: absolute;
    inset: 0;
    border-radius: 7px 13px 13px 7px;
    backface-visibility: hidden;
    background: linear-gradient(115deg, #240e12, #6d3128 43%, #2c1216);
    box-shadow:
      inset 4px 0 4px #a15e43,
      inset -5px 0 14px #150609,
      0 25px 30px var(--shadow);
  }
  .book-cover {
    transform: translateZ(var(--book-half-depth));
  }
  .book-back {
    transform: translateZ(calc(var(--book-half-depth) * -1)) rotateY(180deg);
  }
  .book-cover:before,
  .book-back:before {
    content: "";
    position: absolute;
    inset: 11px;
    border: 1px solid #bb8547aa;
    border-radius: 4px 9px 9px 4px;
    pointer-events: none;
  }
  .book-pages {
    position: absolute;
    top: 9px;
    left: 16px;
    width: 292px;
    height: 412px;
    border-radius: 3px 9px 9px 3px;
    transform: translateZ(0);
    background: repeating-linear-gradient(
      to bottom,
      #d2b980 0 2px,
      #8d704a 3px,
      #d9c18c 5px
    );
    box-shadow: inset 3px 0 #866140;
  }
  .book-page-edge {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    width: 320px;
    height: var(--book-depth);
    overflow: hidden;
    opacity: 0;
    transform: translateZ(calc(var(--book-half-depth) * -1)) rotateX(90deg);
    transform-origin: top;
    background: repeating-linear-gradient(
      to bottom,
      #f5e8c5 0 6px,
      #c7aa74 7px 8px
    );
    box-shadow: inset 0 -5px 8px #59402166;
    transition: opacity 0.2s;
  }
  .book--spine .book-page-edge {
    opacity: 1;
  }
  .book-page-edge i {
    position: absolute;
    right: 0;
    left: 0;
    height: 1px;
    background: #805f3d66;
  }
  .book-page-edge i:nth-child(1) {
    top: 15%;
  }
  .book-page-edge i:nth-child(2) {
    top: 31%;
  }
  .book-page-edge i:nth-child(3) {
    top: 49%;
  }
  .book-page-edge i:nth-child(4) {
    top: 68%;
  }
  .book-page-edge i:nth-child(5) {
    top: 85%;
  }
  .book-spine {
    position: absolute;
    top: 0;
    left: calc(var(--book-depth) * -1);
    z-index: 2;
    width: var(--book-depth);
    height: 430px;
    padding: 14px 9px;
    display: flex;
    flex-direction: column;
    align-items: center;
    color: var(--gold);
    transform: translateZ(var(--book-half-depth)) rotateY(-90deg);
    transform-origin: right center;
    background: linear-gradient(
      90deg,
      #160608 0%,
      #351214 17%,
      #7a3d31 50%,
      #2b0b0e 100%
    );
    box-shadow:
      inset 9px 0 12px #120407,
      inset -8px 0 11px #100407;
  }
  .book-spine:before {
    content: "";
    position: absolute;
    inset: 4px;
    border-left: 1px solid #d49d5555;
    border-right: 1px solid #140406bb;
    border-radius: 50% 6px 6px 50%;
    pointer-events: none;
  }
  .book-spine:after {
    content: "";
    position: absolute;
    top: 0;
    bottom: 0;
    left: 10px;
    width: 15px;
    background: linear-gradient(90deg, #e1a35a35, transparent);
    filter: blur(2px);
    pointer-events: none;
  }
  .book-shadow {
    position: absolute;
    bottom: -70px;
    left: 15px;
    width: 330px;
    height: 90px;
    opacity: 0.55;
    transform: rotateX(72deg) translateZ(-75px);
    background: #000;
    filter: blur(23px);
  }
  .cover-frame {
    position: absolute;
    inset: 22px;
    padding: 9px;
    border: 1px solid #b58442aa;
    border-radius: 4px 10px 10px 4px;
    background: #27111055;
  }
  .spine-slots {
    position: absolute;
    inset: 14px 9px;
    z-index: 1;
    display: grid;
    grid-template-rows: repeat(3, 1fr);
    place-items: center;
  }
  .spine-slot {
    width: 48px;
    height: 48px;
    padding: 5px;
    display: grid;
    place-items: center;
    border: 1px solid #c28a45;
    border-radius: 50%;
    color: var(--gold-soft);
    cursor: pointer;
    background: radial-gradient(circle at 35% 30%, #4b241f, #1c0709);
    box-shadow:
      inset 0 0 8px #000,
      0 1px 1px #a76e3d;
  }
  .spine-slot:hover:not(:disabled) {
    transform: translateZ(2px);
    filter: brightness(1.25);
  }
  .spine-slot:disabled {
    cursor: not-allowed;
  }
  .spine-slot svg,
  .riddle-slot svg {
    width: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3;
  }
  .slot-empty {
    color: #9c7045;
    font-size: 12px;
  }
  .orientation-toggle {
    position: absolute;
    top: 59%;
    left: 50%;
    width: calc(100% + 150px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }
  .orientation-toggle button {
    width: 42px;
    height: 42px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 1px solid #b38953;
    border-radius: 50%;
    color: var(--gold-soft);
    cursor: pointer;
    font-size: 2rem;
    line-height: 1;
    pointer-events: auto;
    background: #27191a;
  }
  .orientation-toggle button:hover:not(:disabled) {
    background: #573126;
  }
  .orientation-toggle button:disabled {
    opacity: 0.45;
  }
  .orientation-toggle span {
    position: absolute;
    top: 248px;
    left: 50%;
    color: #d6be8b;
    font-size: 0.8rem;
    letter-spacing: 0.08em;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  /* ---- Riddles and hints ---- */
  .riddle-page {
    height: 100%;
    padding: 14px 12px;
    overflow: auto;
    color: #342314;
    text-align: left;
    background: radial-gradient(ellipse at top, #f5e5b8, #c7aa70);
    box-shadow: inset 0 0 25px #815d33;
  }
  .page-kicker {
    margin: 0 0 0.55rem;
    color: #805923;
    font-size: 0.58rem;
    font-weight: bold;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
  .riddle {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    margin-bottom: 0.34rem;
    padding: 0 0 0.48rem;
    border-bottom: 1px solid #8b693d66;
  }
  .riddle:last-child {
    margin-bottom: 0;
    border-bottom: 0;
  }
  .riddle-content {
    position: relative;
    min-width: 0;
    padding-left: 1.35rem;
  }
  .riddle-content > span {
    position: absolute;
    top: 0;
    left: 0;
    color: #98712d;
    font-size: 0.67rem;
    font-weight: bold;
  }
  .riddle-content p {
    margin: 0 0 0.3rem;
    white-space: pre-line;
    font-size: 0.65rem;
    line-height: 1.28;
  }
  .hint-button {
    padding: 0;
    border: 0;
    color: #74421d;
    cursor: pointer;
    font-size: 0.62rem;
    text-decoration: underline;
    text-underline-offset: 3px;
    background: transparent;
  }
  .hint-button:hover:not(:disabled) {
    color: #35120f;
  }
  .hint-button:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
  /* ---- Timer and result controls ---- */
  .timer {
    position: fixed;
    top: 1.25rem;
    right: 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: end;
    color: #d4bd88;
    font-size: 0.61rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    z-index: 2;
  }
  .timer strong {
    color: var(--cream);
    font-size: 1.35rem;
    letter-spacing: 0.08em;
  }
  .action-bar {
    position: fixed;
    bottom: 1.4rem;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 0.7rem;
    z-index: 2;
  }
  .action-bar button,
  .result-banner button {
    padding: 0.72rem 1rem;
    border-radius: 3px;
    cursor: pointer;
    letter-spacing: 0.06em;
  }
  .skip-button {
    border: 1px solid #856d4c;
    color: #d5c198;
    background: #171a1b;
  }
  .confirm-button {
    border: 1px solid #e3bd6d;
    color: #28150f;
    background: linear-gradient(#e3bd6d, #a87838);
    font-weight: bold;
  }
  .confirm-button span {
    font-size: 1.1rem;
  }
  .confirm-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .result-overlay {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: #07090acc;
    z-index: 20;
  }
  .result-banner {
    width: min(92%, 480px);
    padding: 3rem 2rem;
    text-align: center;
    border: 1px solid var(--gold);
    background: radial-gradient(circle, #42271e, #1c1112);
    box-shadow: 0 0 60px #000;
  }
  .result-banner.lost {
    border-color: #a75042;
  }
  .result-symbol {
    display: block;
    color: var(--gold-soft);
    font-size: 2.3rem;
  }
  .lost .result-symbol {
    color: #d77361;
  }
  .result-banner p {
    margin: 0.5rem 0;
    text-transform: uppercase;
    font-size: 0.65rem;
    letter-spacing: 0.18em;
    color: #d0b67e;
  }
  .result-banner h2 {
    margin: 0 0 1.5rem;
    font-weight: normal;
    font-size: 1.9rem;
  }
  .result-banner button {
    border: 1px solid var(--gold);
    color: #2b1710;
    background: var(--gold-soft);
  }
  .hint-modal {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: grid;
    place-items: center;
    padding: 1rem;
    background: #080a0acc;
    backdrop-filter: blur(5px);
    animation: fade 0.2s ease;
  }
  .hint-dialog {
    position: relative;
    width: min(100%, 470px);
    padding: 2rem;
    border: 1px solid #c49853;
    border-radius: 7px;
    color: #402917;
    background: radial-gradient(ellipse, #f1dfae, #c9a971);
    box-shadow:
      0 20px 70px #000,
      inset 0 0 30px #8b6434;
  }
  .hint-dialog h2 {
    margin: 0 0 1rem;
    font-size: 1.45rem;
    font-weight: normal;
  }
  .dialog-close {
    position: absolute;
    top: 0.65rem;
    right: 0.8rem;
    border: 0;
    background: transparent;
    color: #4a1d16;
    font-size: 1.8rem;
    cursor: pointer;
  }
  .hint-cards {
    display: grid;
    gap: 0.75rem;
  }
  .hint-card {
    min-height: 94px;
    width: 100%;
    padding: 1rem;
    border: 1px solid #87562c;
    border-radius: 4px;
    color: #f4dca0;
    background: linear-gradient(120deg, #40201d, #6b3329);
    box-shadow: inset 0 0 14px #1f0c0a;
    cursor: pointer;
    transition:
      transform 0.25s,
      background 0.25s;
  }
  .hint-card:not(.is-unlocked):hover {
    transform: rotateX(5deg) scale(1.01);
  }
  .hint-card b {
    display: block;
    font-size: 1.1rem;
    letter-spacing: 0.06em;
  }
  .hint-card small {
    color: #d8b77e;
  }
  .hint-card.is-unlocked {
    color: #432b17;
    text-align: left;
    background: #e5cd98;
    box-shadow: inset 0 0 12px #906c42;
    cursor: default;
    line-height: 1.4;
  }
  .hint-card.is-unlocked span {
    animation: reveal 0.35s ease;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes reveal {
    from {
      opacity: 0;
      transform: rotateX(45deg);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  @media (max-width: 720px) {
    .orientation-toggle {
      width: calc(100% - 0.5rem);
    }
  }
  @media (max-width: 560px) {
    .game-shell {
      padding-top: 5.5rem;
    }
    .game-stage h1 {
      font-size: 2rem;
    }
    .scene {
      height: 460px;
    }
    .book {
      transform: scale(0.82) !important;
    }
    .book--spine {
      transform: scale(0.88) rotateX(-15deg) rotateY(70deg) translateX(-28px) !important;
    }
    .orientation-toggle {
      top: 56%;
      width: calc(100% - 0.5rem);
    }
    .orientation-toggle span {
      top: 210px;
    }
    .timer {
      right: 1rem;
      top: 1rem;
    }
    .action-bar {
      bottom: 1rem;
      width: calc(100% - 2rem);
      justify-content: center;
    }
    .action-bar button {
      font-size: 0.78rem;
    }
  }
`;

const symbolIcon = (symbol) => {
  const iconProps = { viewBox: "0 0 64 64", "aria-hidden": true };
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
  return <svg {...iconProps}>{paths[symbol] || paths.star}</svg>;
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
    <div className="hint-modal" role="presentation" onMouseDown={onClose}>
      <section
        className="hint-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Riddle hints"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          className="dialog-close"
          type="button"
          onClick={onClose}
          aria-label="Close hints"
        >
          ×
        </button>
        <p className="page-kicker">Whispers from the margin</p>
        <h2>A hint for the riddle</h2>
        <div className="hint-cards">
          {riddle.hints.map((hint, index) => {
            const isUnlocked = unlocked[index];
            return (
              <button
                key={hint}
                type="button"
                className={`hint-card ${isUnlocked ? "is-unlocked" : ""}`}
                onClick={() => !isUnlocked && onUnlock(riddle.id, index)}
              >
                {isUnlocked ? (
                  <span>{hint}</span>
                ) : (
                  <>
                    <b>Unlock</b>
                    <small>Break the wax seal</small>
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
    <article className="riddle-page">
      <p className="page-kicker">Three signs bind the lock</p>
      {riddles.map((riddle, index) => (
        <section className="riddle" key={riddle.id}>
          <div className="riddle-content">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <p>{riddle.text}</p>
            <button
              className="hint-button"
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
  return (
    <div className={`scene scene--${orientation}`}>
      <div className={`book book--${orientation}`}>
        <div className="book-shadow" />
        <div className="book-pages" />
        <div className="book-page-edge" aria-hidden="true">
          {Array.from({ length: PAGE_LAYER_COUNT }, (_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="book-cover">
          <div className="cover-frame">
            <RiddlePage
              hintsUnlocked={hintsUnlocked}
              onUnlockHint={onUnlockHint}
              disabled={disabled}
            />
          </div>
        </div>
        <div className="book-spine">
          <div className="spine-slots">
            {slotSymbols.map((symbol, index) => (
              <button
                key={`slot-${index}`}
                type="button"
                className="spine-slot"
                onClick={() => handleSlotClick(index)}
                disabled={disabled}
                aria-label={`Set symbol for slot ${index + 1}`}
              >
                {symbol ? (
                  symbolIcon(symbol)
                ) : (
                  <span className="slot-empty">✦</span>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="book-back" />
      </div>
    </div>
  );
}

export default function M1A() {
  // These states make the book, timer, and hint overlay restart as one puzzle.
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
        document.querySelector(".hint-modal")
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
    <>
      <style>{styles}</style>
      <main className="game-shell">
        <div className="ambient ambient-one" />
        <div className="ambient ambient-two" />
        <div className="timer">
          <span>Time remaining</span>
          <strong>
            {minutes}:{seconds}
          </strong>
        </div>
        <section className="game-stage" aria-label="The Locked Volume puzzle">
          <p className="eyebrow">An antique puzzle of signs</p>
          <h1>The Locked Volume</h1>
          <BookScene
            orientation={orientation}
            slotSymbols={slotSymbols}
            setSlotSymbols={setSlotSymbols}
            hintsUnlocked={hintsUnlocked}
            onUnlockHint={unlockHint}
            disabled={!active}
          />
          <div className="orientation-toggle">
            <button
              type="button"
              onClick={flipOrientation}
              disabled={!active}
              aria-label="View previous side"
            >
              ‹
            </button>
            <span>
              {orientation === "cover" ? "Read the leaves" : "Set the spine"}
            </span>
            <button
              type="button"
              onClick={flipOrientation}
              disabled={!active}
              aria-label="View next side"
            >
              ›
            </button>
          </div>
        </section>
        <div className="action-bar">
          <button className="skip-button" type="button">
            Skip puzzle
          </button>
          <button
            className="confirm-button"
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
            Confirm sequence <span>→</span>
          </button>
        </div>
        {gameStatus !== "playing" && (
          <div className="result-overlay">
            <section className={`result-banner ${won ? "won" : "lost"}`}>
              <span className="result-symbol">{won ? "✦" : "✕"}</span>
              <p>
                {won
                  ? "The lock yields"
                  : timedOut
                    ? "The final grain has fallen"
                    : "The volume remains sealed"}
              </p>
              <h2>
                {won
                  ? "The Locked Volume Opens"
                  : timedOut
                    ? "Time has run out"
                    : "The sequence is not the key"}
              </h2>
              {!timedOut && (
                <button type="button" onClick={() => restart(won)}>
                  {won ? "Seal it anew" : "Try again"}
                </button>
              )}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
