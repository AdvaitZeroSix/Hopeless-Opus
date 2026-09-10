import { useEffect, useState } from "react";
/*
=========================================================
LOTUS PUZZLE
=========================================================

The lotus is ONE silhouette divided into 5 regions.

1. CENTER
2. LEFT INNER
3. RIGHT INNER
4. LEFT OUTER
5. RIGHT OUTER

The five paths share their boundaries.

There are NO internal lines visible to the player.
Only the outer lotus silhouette is shown.
*/

// =======================================================
// 1. CENTER REGION
// =======================================================

const CENTER = `
M 300 430
C 270 400 250 340 255 285
C 250 205 270 110 300 65
C 330 110 350 205 345 285
C 350 340 330 400 300 430
Z
`;

// =======================================================
// 2. LEFT INNER REGION
// =======================================================

const LEFT_INNER = `
M 300 430
C 270 400 250 340 255 285
C 225 240 185 205 130 190
C 128 230 140 265 175 300
C 200 345 245 400 300 430
Z
`;

// =======================================================
// 3. RIGHT INNER REGION
// =======================================================

const RIGHT_INNER = `
M 300 430
C 330 400 350 340 345 285
C 375 240 415 205 470 190
C 472 230 460 265 425 300
C 400 345 355 400 300 430
Z
`;

// =======================================================
// 4. LEFT OUTER REGION
// =======================================================

const LEFT_OUTER = `
M 300 430
C 245 400 200 345 175 300
C 135 280 95 270 50 270
C 53 315 70 360 105 385
C 160 425 235 440 300 430
Z
`;

// =======================================================
// 5. RIGHT OUTER REGION
// =======================================================

const RIGHT_OUTER = `
M 300 430
C 355 400 400 345 425 300
C 465 280 505 270 550 270
C 547 315 530 360 495 385
C 440 425 365 440 300 430
Z
`;

// =======================================================
// MASTER OUTER SILHOUETTE
// =======================================================

const LOTUS_OUTLINE = `
M 300 430
C 235 440 160 425 105 385
C 70 360 53 315 50 270
C 95 270 135 280 175 300
C 140 265 128 230 130 190
C 185 205 225 240 255 285
C 250 205 270 110 300 65
C 330 110 350 205 345 285
C 375 240 415 205 470 190
C 472 230 460 265 425 300
C 465 280 505 270 550 270
C 547 315 530 360 495 385
C 440 425 365 440 300 430
Z
`;

// =======================================================
// FRAGMENT DATA
// =======================================================

const FRAGMENTS = [
  {
    id: 1,
    name: "CENTER",
    path: CENTER,
    color: "#ddd4be",
  },
  {
    id: 2,
    name: "LEFT INNER",
    path: LEFT_INNER,
    color: "#c7bfd0",
  },
  {
    id: 3,
    name: "RIGHT INNER",
    path: RIGHT_INNER,
    color: "#c7bfd0",
  },
  {
    id: 4,
    name: "LEFT OUTER",
    path: LEFT_OUTER,
    color: "#b9b1c4",
  },
  {
    id: 5,
    name: "RIGHT OUTER",
    path: RIGHT_OUTER,
    color: "#b9b1c4",
  },
];

// =======================================================
// APP
// =======================================================

function App() {
  // -----------------------------------------------------
  // SCREEN
  // landing -> game -> win
  // -----------------------------------------------------

  const [screen, setScreen] = useState("landing");

  // -----------------------------------------------------
  // GAME STATE
  // -----------------------------------------------------

  const [placed, setPlaced] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [complete, setComplete] = useState(false);

  // -----------------------------------------------------
  // TIMER
  // -----------------------------------------------------

  useEffect(() => {
    if (screen !== "game" || complete) return;

    const timer = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, complete]);

  // -----------------------------------------------------
  // FORMAT TIME
  // -----------------------------------------------------

  const formatTime = (value = seconds) => {
    const minutes = Math.floor(value / 60);
    const secs = value % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      secs
    ).padStart(2, "0")}`;
  };

  // -----------------------------------------------------
  // START GAME
  // -----------------------------------------------------

  const startGame = () => {
    setPlaced([]);
    setDragging(null);
    setMoves(0);
    setSeconds(0);
    setComplete(false);
    setScreen("game");
  };

  // -----------------------------------------------------
  // START DRAG
  // -----------------------------------------------------

  const handleDragStart = (event, id) => {
    if (placed.includes(id)) return;

    setDragging(id);

    event.dataTransfer.effectAllowed = "move";

    event.dataTransfer.setData(
      "text/plain",
      String(id)
    );
  };

  // -----------------------------------------------------
  // DRAG OVER
  // -----------------------------------------------------

  const handleDragOver = (event) => {
    event.preventDefault();

    event.dataTransfer.dropEffect = "move";
  };

  // -----------------------------------------------------
  // DROP
  // -----------------------------------------------------

  const handleDrop = (event) => {
    event.preventDefault();

    const id = Number(
      event.dataTransfer.getData("text/plain")
    );

    if (!id) return;

    placeFragment(id);
  };

  // -----------------------------------------------------
  // PLACE FRAGMENT
  // -----------------------------------------------------

  const placeFragment = (id) => {
    if (!id) return;

    if (placed.includes(id)) return;

    const newPlaced = [...placed, id];

    setPlaced(newPlaced);

    setMoves((previous) => previous + 1);

    setDragging(null);

    // All five fragments are now inside the lotus.
    if (newPlaced.length === FRAGMENTS.length) {
      setComplete(true);

      // Give the final fragment time to reveal itself
      // before moving to the results screen.
      setTimeout(() => {
        setScreen("win");
      }, 900);
    }
  };

  // -----------------------------------------------------
  // CLICK FRAGMENT
  // -----------------------------------------------------

  const handleFragmentClick = (id) => {
    if (placed.includes(id)) return;

    setDragging(id);
  };

  // -----------------------------------------------------
  // CLICK BOARD
  // -----------------------------------------------------

  const handleBoardClick = () => {
    if (!dragging) return;

    placeFragment(dragging);
  };

  // -----------------------------------------------------
  // RESET GAME
  // -----------------------------------------------------

  const resetGame = () => {
    setPlaced([]);
    setDragging(null);
    setMoves(0);
    setSeconds(0);
    setComplete(false);
  };

  // -----------------------------------------------------
  // PLAY AGAIN
  // -----------------------------------------------------

  const playAgain = () => {
    resetGame();
    setScreen("game");
  };

  // -----------------------------------------------------
  // BACK TO LANDING
  // -----------------------------------------------------

  const backToLanding = () => {
    resetGame();
    setScreen("landing");
  };

  // -----------------------------------------------------
  // REMAINING FRAGMENTS
  // -----------------------------------------------------

  const remaining = FRAGMENTS.filter(
    (fragment) => !placed.includes(fragment.id)
  );

  // =====================================================
  // LANDING PAGE
  // =====================================================

  if (screen === "landing") {
    return (
      <>
        <style>{`
/* =========================================================
   RESET
   ========================================================= */

* {
  box-sizing: border-box;
}

html,
body,
#root {
  margin: 0;
  min-height: 100%;
}

body {
  background: #10100f;
  color: #eee7d8;

  font-family:
    Inter,
    Arial,
    sans-serif;
}

button {
  font-family: inherit;
}


/* =========================================================
   APP
   ========================================================= */

.app {
  width: min(1220px, calc(100% - 48px));

  margin: 0 auto;

  padding: 65px 0 80px;
}


/* =========================================================
   HEADER
   ========================================================= */

.header {
  margin-bottom: 28px;
}

.eyebrow {
  margin-bottom: 13px;

  color: #81796c;

  font-size: 9px;

  letter-spacing: 5px;

  text-transform: uppercase;
}

.header-row {
  display: flex;

  justify-content: space-between;

  align-items: flex-end;

  gap: 30px;
}

h1 {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(48px, 6vw, 72px);

  font-weight: 400;

  line-height: 0.95;

  letter-spacing: -2px;
}

.game-subtitle {
  margin: 16px 0 0;

  color: #716b62;

  font-size: 11px;

  letter-spacing: 0.4px;
}


/* =========================================================
   STATS
   ========================================================= */

.stats {
  display: flex;

  gap: 42px;
}

.stat {
  display: flex;

  flex-direction: column;

  align-items: flex-end;

  gap: 7px;
}

.stat span {
  color: #777065;

  font-size: 8px;

  letter-spacing: 4px;
}

.stat strong {
  color: #e6ddcc;

  font-family: Georgia, serif;

  font-size: 23px;

  font-weight: 400;
}


/* =========================================================
   GAME BOARD
   ========================================================= */

.lotus-board {
  position: relative;

  height: 610px;

  overflow: hidden;

  border: 1px solid #34322e;

  background:
    radial-gradient(
      ellipse at center,
      #181715 0%,
      #141412 52%,
      #10100f 100%
    );

  transition:
    border-color 0.3s ease,
    box-shadow 0.3s ease;
}

.lotus-board.drag-active {
  border-color: #777064;

  box-shadow:
    inset 0 0 100px rgba(255, 255, 255, 0.025);
}

.lotus-board.finished {
  border-color: #9b907c;
}


/* =========================================================
   BOARD INSTRUCTION
   ========================================================= */

.board-instruction {
  position: absolute;

  top: 27px;

  left: 0;
  right: 0;

  z-index: 5;

  text-align: center;

  color: #777065;

  font-size: 8px;

  letter-spacing: 4px;

  pointer-events: none;
}


/* =========================================================
   LOTUS CONTAINER
   ========================================================= */

.lotus-container {
  position: absolute;

  left: 50%;

  top: 50%;

  width: min(650px, 78%);

  aspect-ratio: 600 / 500;

  transform:
    translate(-50%, -44%);
}


/* =========================================================
   LOTUS SVG
   ========================================================= */

.lotus {
  width: 100%;
  height: 100%;

  display: block;

  overflow: visible;

  pointer-events: none;
}


/* =========================================================
   PLACED FRAGMENTS
   ========================================================= */

.placed-fragment {
  stroke: none;

  pointer-events: none;

  animation:
    fragmentReveal 0.55s ease-out both;
}

@keyframes fragmentReveal {

  0% {
    opacity: 0;

    filter:
      brightness(1.5)
      blur(2px);
  }

  100% {
    opacity: 1;

    filter:
      brightness(1)
      blur(0);
  }

}


/* =========================================================
   LOTUS OUTLINE
   ========================================================= */

.lotus-outline {
  fill: none;

  stroke: #eee7d8;

  stroke-width: 3;

  stroke-linejoin: round;

  stroke-linecap: round;

  vector-effect: non-scaling-stroke;

  pointer-events: none;
}


/* =========================================================
   COMPLETION
   ========================================================= */

.completion {
  position: absolute;

  left: 50%;

  bottom: 30px;

  width: min(430px, 80%);

  z-index: 10;

  padding: 20px;

  transform: translateX(-50%);

  text-align: center;

  border: 1px solid #444038;

  background:
    rgba(16, 16, 15, 0.96);

  backdrop-filter: blur(10px);

  animation:
    completionIn 0.6s ease both;
}

@keyframes completionIn {

  from {
    opacity: 0;

    transform:
      translate(-50%, 15px);
  }

  to {
    opacity: 1;

    transform:
      translate(-50%, 0);
  }

}

.completion-small {
  margin-bottom: 7px;

  color: #898174;

  font-size: 8px;

  letter-spacing: 4px;
}

.completion h2 {
  margin: 0 0 7px;

  color: #eee7d8;

  font-family: Georgia, serif;

  font-size: 30px;

  font-weight: 400;
}

.completion p {
  margin: 0;

  color: #817a70;

  font-size: 11px;
}


/* =========================================================
   FRAGMENTS SECTION
   ========================================================= */

.fragments-section {
  margin-top: 27px;
}


/* =========================================================
   FRAGMENT HEADER
   ========================================================= */

.fragments-header {
  display: flex;

  align-items: center;

  justify-content: space-between;

  margin-bottom: 14px;
}

.fragment-title {
  display: flex;

  align-items: center;

  gap: 20px;
}

.fragment-title span {
  color: #eee7d8;

  font-size: 9px;

  letter-spacing: 5px;
}

.fragment-title small {
  color: #756f66;

  font-size: 10px;
}

.remaining {
  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}


/* =========================================================
   FRAGMENT GRID
   ========================================================= */

.fragment-grid {
  display: grid;

  grid-template-columns:
    repeat(5, 1fr);

  gap: 12px;
}


/* =========================================================
   FRAGMENT CARD
   ========================================================= */

.fragment-card {
  position: relative;

  height: 185px;

  overflow: hidden;

  border: 1px solid #35332e;

  background: #121210;

  cursor: grab;

  user-select: none;

  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    background 0.25s ease,
    box-shadow 0.25s ease;
}

.fragment-card:hover {
  transform: translateY(-4px);

  border-color: #6d665b;

  background: #171614;

  box-shadow:
    0 15px 35px rgba(0, 0, 0, 0.35);
}

.fragment-card:active {
  cursor: grabbing;
}

.fragment-card.selected {
  transform: translateY(-5px);

  border-color: #b8ae9c;

  background: #191816;

  box-shadow:
    0 18px 40px rgba(0, 0, 0, 0.4);
}


/* =========================================================
   NUMBER
   ========================================================= */

.fragment-number {
  position: absolute;

  top: 13px;
  left: 14px;

  z-index: 2;

  color: #b9aa8d;

  font-family: Georgia, serif;

  font-size: 11px;
}


/* =========================================================
   FRAGMENT PREVIEW
   ========================================================= */

.fragment-preview {
  position: absolute;

  top: 27px;
  right: 15px;
  bottom: 30px;
  left: 15px;
}

.fragment-preview svg {
  width: 100%;
  height: 100%;

  overflow: visible;
}

.preview-shape {
  stroke: none;

  transition:
    filter 0.25s ease,
    transform 0.25s ease;
}

.fragment-card:hover .preview-shape {
  filter:
    drop-shadow(
      0 8px 10px rgba(0, 0, 0, 0.3)
    );
}


/* =========================================================
   FRAGMENT NAME
   ========================================================= */

.fragment-name {
  position: absolute;

  right: 0;
  bottom: 12px;
  left: 0;

  text-align: center;

  color: #81796c;

  font-size: 8px;

  letter-spacing: 3px;
}


/* =========================================================
   BOTTOM ROW
   ========================================================= */

.bottom-row {
  display: flex;

  justify-content: space-between;

  align-items: center;

  margin-top: 18px;
}

.reset-button {
  padding: 0;

  border: none;

  background: transparent;

  color: #81796c;

  font-size: 10px;

  cursor: pointer;

  transition: color 0.2s ease;
}

.reset-button:hover {
  color: #eee7d8;
}

.bottom-row span {
  color: #5d5951;

  font-size: 8px;

  letter-spacing: 3px;
}


/* =========================================================
   =========================================================
   LANDING PAGE
   =========================================================
   ========================================================= */

.landing-page {
  position: relative;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  padding: 70px 24px;

  background:
    radial-gradient(
      ellipse at center,
      #191816 0%,
      #11110f 48%,
      #0d0d0c 100%
    );
}

.landing-glow {
  position: absolute;

  width: 700px;
  height: 700px;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(221, 212, 190, 0.055) 0%,
      rgba(221, 212, 190, 0.018) 35%,
      transparent 70%
    );

  pointer-events: none;
}

.landing-content {
  position: relative;

  z-index: 2;

  width: min(760px, 100%);

  text-align: center;

  animation:
    landingIn 1s ease both;
}

@keyframes landingIn {

  from {
    opacity: 0;

    transform: translateY(18px);
  }

  to {
    opacity: 1;

    transform: translateY(0);
  }

}

.landing-eyebrow {
  margin-bottom: 30px;

  color: #81796c;

  font-size: 9px;

  letter-spacing: 6px;
}

.landing-symbol {
  margin-bottom: 16px;

  color: #c7bda9;

  font-size: 19px;

  opacity: 0.8;
}

.landing-title {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(58px, 9vw, 105px);

  line-height: 0.9;

  font-weight: 400;

  letter-spacing: -4px;
}

.landing-title em {
  color: #c7bfd0;

  font-style: italic;
}

.landing-divider {
  display: flex;

  align-items: center;

  justify-content: center;

  gap: 12px;

  width: 160px;

  margin: 35px auto 27px;
}

.landing-divider span:not(:nth-child(2)) {
  height: 1px;

  flex: 1;

  background: #3b3934;
}

.landing-divider span:nth-child(2) {
  color: #8f8779;

  font-size: 9px;
}

.landing-intro {
  margin: 0 auto 38px;

  color: #817a70;

  font-size: 13px;

  line-height: 1.8;

  letter-spacing: 0.3px;
}


/* =========================================================
   INSTRUCTIONS
   ========================================================= */

.instructions-card {
  width: min(620px, 100%);

  margin: 0 auto 35px;

  padding: 27px 35px 30px;

  border-top: 1px solid #35332e;

  border-bottom: 1px solid #35332e;

  background:
    rgba(255, 255, 255, 0.008);
}

.instruction-label {
  margin-bottom: 20px;

  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}

.poem {
  color: #d4cdbf;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 16px;

  line-height: 1.75;

  font-style: italic;
}

.poem p {
  margin: 0;
}


/* =========================================================
   START BUTTON
   ========================================================= */

.start-button {
  display: inline-flex;

  align-items: center;

  justify-content: space-between;

  gap: 35px;

  min-width: 245px;

  padding: 14px 18px;

  border: 1px solid #625b50;

  background: transparent;

  color: #e5ddcf;

  font-size: 9px;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition:
    background 0.3s ease,
    color 0.3s ease,
    border-color 0.3s ease,
    transform 0.3s ease;
}

.start-button:hover {
  background: #eee7d8;

  color: #10100f;

  border-color: #eee7d8;

  transform: translateY(-2px);
}

.button-arrow {
  font-size: 15px;

  transition:
    transform 0.3s ease;
}

.start-button:hover .button-arrow {
  transform: translateX(5px);
}

.landing-footer {
  margin-top: 45px;

  color: #4f4b45;

  font-size: 7px;

  letter-spacing: 4px;
}


/* =========================================================
   =========================================================
   WIN PAGE
   =========================================================
   ========================================================= */

.win-page {
  position: relative;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  padding: 60px 24px;

  background:
    radial-gradient(
      ellipse at center,
      #1a1917 0%,
      #11110f 50%,
      #0d0d0c 100%
    );
}

.win-glow {
  position: absolute;

  width: 800px;
  height: 800px;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(221, 212, 190, 0.065) 0%,
      rgba(221, 212, 190, 0.02) 35%,
      transparent 70%
    );

  pointer-events: none;
}

.win-content {
  position: relative;

  z-index: 2;

  width: min(720px, 100%);

  text-align: center;

  animation:
    winIn 0.9s ease both;
}

@keyframes winIn {

  from {
    opacity: 0;

    transform: translateY(25px);
  }

  to {
    opacity: 1;

    transform: translateY(0);
  }

}

.win-eyebrow {
  margin-bottom: 22px;

  color: #81796c;

  font-size: 8px;

  letter-spacing: 5px;
}

.win-mark {
  margin-bottom: 15px;

  color: #d8cfbc;

  font-size: 23px;
}

.win-title {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(55px, 8vw, 88px);

  line-height: 0.9;

  font-weight: 400;

  letter-spacing: -3px;
}

.win-title em {
  color: #c7bfd0;

  font-style: italic;
}

.win-message {
  margin: 24px 0 30px;

  color: #817a70;

  font-size: 12px;

  letter-spacing: 0.3px;
}

.win-line {
  width: 100px;

  margin: 0 auto 32px;
}

.win-line span {
  display: block;

  height: 1px;

  background: #403d37;
}


/* =========================================================
   RESULTS
   ========================================================= */

.results-label {
  margin-bottom: 15px;

  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}

.results-grid {
  display: grid;

  grid-template-columns:
    repeat(4, 1fr);

  gap: 10px;

  margin-bottom: 28px;
}

.result-card {
  padding: 20px 10px;

  border: 1px solid #34322e;

  background:
    rgba(255, 255, 255, 0.012);

  transition:
    transform 0.25s ease,
    border-color 0.25s ease;
}

.result-card:hover {
  transform: translateY(-3px);

  border-color: #5a554c;
}

.result-card span {
  display: block;

  margin-bottom: 9px;

  color: #716b62;

  font-size: 7px;

  letter-spacing: 3px;
}

.result-card strong {
  color: #e1d8c8;

  font-family: Georgia, serif;

  font-size: 23px;

  font-weight: 400;
}

.completion-quote {
  margin-bottom: 32px;

  color: #70695f;

  font-family: Georgia, serif;

  font-size: 12px;

  font-style: italic;
}


/* =========================================================
   WIN ACTIONS
   ========================================================= */

.win-actions {
  display: flex;

  flex-direction: column;

  align-items: center;

  gap: 18px;
}

.secondary-button {
  padding: 0;

  border: none;

  background: transparent;

  color: #686259;

  font-size: 9px;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition: color 0.2s ease;
}

.secondary-button:hover {
  color: #d5cdbf;
}


/* =========================================================
   TABLET
   ========================================================= */

@media (max-width: 900px) {

  .app {
    width: calc(100% - 30px);

    padding-top: 45px;
  }

  .header-row {
    flex-direction: column;

    align-items: flex-start;
  }

  .stats {
    align-self: flex-start;
  }

  .lotus-board {
    height: 560px;
  }

  .lotus-container {
    width: 88%;
  }

  .fragment-grid {
    grid-template-columns:
      repeat(3, 1fr);
  }

}


/* =========================================================
   MOBILE
   ========================================================= */

@media (max-width: 600px) {

  .app {
    width: calc(100% - 24px);

    padding-top: 32px;
  }

  h1 {
    font-size: 43px;
  }

  .lotus-board {
    height: 470px;
  }

  .lotus-container {
    width: 98%;
  }

  .fragment-grid {
    grid-template-columns:
      repeat(2, 1fr);
  }

  .fragment-card {
    height: 165px;
  }

  .fragment-title {
    flex-direction: column;

    align-items: flex-start;

    gap: 5px;
  }

  /* Landing */

  .landing-page {
    padding: 45px 18px;
  }

  .landing-title {
    font-size: 59px;

    letter-spacing: -3px;
  }

  .landing-intro {
    font-size: 11px;
  }

  .instructions-card {
    padding:
      23px 17px 25px;
  }

  .poem {
    font-size: 14px;
  }

  /* Win */

  .win-page {
    padding: 40px 18px;
  }

  .win-title {
    font-size: 58px;
  }

  .results-grid {
    grid-template-columns:
      repeat(2, 1fr);
  }

}


/* =========================================================
   SMALL MOBILE
   ========================================================= */

@media (max-width: 420px) {

  .lotus-board {
    height: 410px;
  }

  .fragment-grid {
    grid-template-columns: 1fr;
  }

  .fragment-card {
    height: 145px;
  }

  .landing-title {
    font-size: 49px;
  }

  .poem {
    font-size: 13px;
  }

  .start-button {
    min-width: 220px;

    gap: 20px;
  }

}
`}</style>
        <main className="landing-page">

        <div className="landing-glow" />

        <div className="landing-content">

          <div className="landing-eyebrow">
            THE FIVE FRAGMENTS
          </div>

          <div className="landing-symbol">
            ✦
          </div>

          <h1 className="landing-title">
            Reconstruct
            <br />
            <em>the Lotus</em>
          </h1>

          <div className="landing-divider">
            <span />
            <span>✦</span>
            <span />
          </div>

          <p className="landing-intro">
            Five fragments. One forgotten form.
            <br />
            Can you return each piece to where it belongs?
          </p>

          <div className="instructions-card">

            <div className="instruction-label">
              THE INSTRUCTIONS
            </div>

            <div className="poem">
              <p>
                Five fragments, born from places far apart,
              </p>

              <p>
                Now return each piece into the heart,
              </p>

              <p>
                Let petal find petal, as fate once decreed,
              </p>

              <p>
                What truth shall unfold, and what shall mislead?
              </p>
            </div>

          </div>

          <button
            className="start-button"
            onClick={startGame}
          >
            <span>Begin the Reconstruction</span>
            <span className="button-arrow">→</span>
          </button>

          <div className="landing-footer">
            FIVE FRAGMENTS&nbsp;&nbsp;•&nbsp;&nbsp;ONE LOTUS
          </div>

        </div>

      </main>
      </>
    );
  }

  // =====================================================
  // WIN PAGE
  // =====================================================

  if (screen === "win") {
    return (
      <>
        <style>{`
/* =========================================================
   RESET
   ========================================================= */

* {
  box-sizing: border-box;
}

html,
body,
#root {
  margin: 0;
  min-height: 100%;
}

body {
  background: #10100f;
  color: #eee7d8;

  font-family:
    Inter,
    Arial,
    sans-serif;
}

button {
  font-family: inherit;
}


/* =========================================================
   APP
   ========================================================= */

.app {
  width: min(1220px, calc(100% - 48px));

  margin: 0 auto;

  padding: 65px 0 80px;
}


/* =========================================================
   HEADER
   ========================================================= */

.header {
  margin-bottom: 28px;
}

.eyebrow {
  margin-bottom: 13px;

  color: #81796c;

  font-size: 9px;

  letter-spacing: 5px;

  text-transform: uppercase;
}

.header-row {
  display: flex;

  justify-content: space-between;

  align-items: flex-end;

  gap: 30px;
}

h1 {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(48px, 6vw, 72px);

  font-weight: 400;

  line-height: 0.95;

  letter-spacing: -2px;
}

.game-subtitle {
  margin: 16px 0 0;

  color: #716b62;

  font-size: 11px;

  letter-spacing: 0.4px;
}


/* =========================================================
   STATS
   ========================================================= */

.stats {
  display: flex;

  gap: 42px;
}

.stat {
  display: flex;

  flex-direction: column;

  align-items: flex-end;

  gap: 7px;
}

.stat span {
  color: #777065;

  font-size: 8px;

  letter-spacing: 4px;
}

.stat strong {
  color: #e6ddcc;

  font-family: Georgia, serif;

  font-size: 23px;

  font-weight: 400;
}


/* =========================================================
   GAME BOARD
   ========================================================= */

.lotus-board {
  position: relative;

  height: 610px;

  overflow: hidden;

  border: 1px solid #34322e;

  background:
    radial-gradient(
      ellipse at center,
      #181715 0%,
      #141412 52%,
      #10100f 100%
    );

  transition:
    border-color 0.3s ease,
    box-shadow 0.3s ease;
}

.lotus-board.drag-active {
  border-color: #777064;

  box-shadow:
    inset 0 0 100px rgba(255, 255, 255, 0.025);
}

.lotus-board.finished {
  border-color: #9b907c;
}


/* =========================================================
   BOARD INSTRUCTION
   ========================================================= */

.board-instruction {
  position: absolute;

  top: 27px;

  left: 0;
  right: 0;

  z-index: 5;

  text-align: center;

  color: #777065;

  font-size: 8px;

  letter-spacing: 4px;

  pointer-events: none;
}


/* =========================================================
   LOTUS CONTAINER
   ========================================================= */

.lotus-container {
  position: absolute;

  left: 50%;

  top: 50%;

  width: min(650px, 78%);

  aspect-ratio: 600 / 500;

  transform:
    translate(-50%, -44%);
}


/* =========================================================
   LOTUS SVG
   ========================================================= */

.lotus {
  width: 100%;
  height: 100%;

  display: block;

  overflow: visible;

  pointer-events: none;
}


/* =========================================================
   PLACED FRAGMENTS
   ========================================================= */

.placed-fragment {
  stroke: none;

  pointer-events: none;

  animation:
    fragmentReveal 0.55s ease-out both;
}

@keyframes fragmentReveal {

  0% {
    opacity: 0;

    filter:
      brightness(1.5)
      blur(2px);
  }

  100% {
    opacity: 1;

    filter:
      brightness(1)
      blur(0);
  }

}


/* =========================================================
   LOTUS OUTLINE
   ========================================================= */

.lotus-outline {
  fill: none;

  stroke: #eee7d8;

  stroke-width: 3;

  stroke-linejoin: round;

  stroke-linecap: round;

  vector-effect: non-scaling-stroke;

  pointer-events: none;
}


/* =========================================================
   COMPLETION
   ========================================================= */

.completion {
  position: absolute;

  left: 50%;

  bottom: 30px;

  width: min(430px, 80%);

  z-index: 10;

  padding: 20px;

  transform: translateX(-50%);

  text-align: center;

  border: 1px solid #444038;

  background:
    rgba(16, 16, 15, 0.96);

  backdrop-filter: blur(10px);

  animation:
    completionIn 0.6s ease both;
}

@keyframes completionIn {

  from {
    opacity: 0;

    transform:
      translate(-50%, 15px);
  }

  to {
    opacity: 1;

    transform:
      translate(-50%, 0);
  }

}

.completion-small {
  margin-bottom: 7px;

  color: #898174;

  font-size: 8px;

  letter-spacing: 4px;
}

.completion h2 {
  margin: 0 0 7px;

  color: #eee7d8;

  font-family: Georgia, serif;

  font-size: 30px;

  font-weight: 400;
}

.completion p {
  margin: 0;

  color: #817a70;

  font-size: 11px;
}


/* =========================================================
   FRAGMENTS SECTION
   ========================================================= */

.fragments-section {
  margin-top: 27px;
}


/* =========================================================
   FRAGMENT HEADER
   ========================================================= */

.fragments-header {
  display: flex;

  align-items: center;

  justify-content: space-between;

  margin-bottom: 14px;
}

.fragment-title {
  display: flex;

  align-items: center;

  gap: 20px;
}

.fragment-title span {
  color: #eee7d8;

  font-size: 9px;

  letter-spacing: 5px;
}

.fragment-title small {
  color: #756f66;

  font-size: 10px;
}

.remaining {
  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}


/* =========================================================
   FRAGMENT GRID
   ========================================================= */

.fragment-grid {
  display: grid;

  grid-template-columns:
    repeat(5, 1fr);

  gap: 12px;
}


/* =========================================================
   FRAGMENT CARD
   ========================================================= */

.fragment-card {
  position: relative;

  height: 185px;

  overflow: hidden;

  border: 1px solid #35332e;

  background: #121210;

  cursor: grab;

  user-select: none;

  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    background 0.25s ease,
    box-shadow 0.25s ease;
}

.fragment-card:hover {
  transform: translateY(-4px);

  border-color: #6d665b;

  background: #171614;

  box-shadow:
    0 15px 35px rgba(0, 0, 0, 0.35);
}

.fragment-card:active {
  cursor: grabbing;
}

.fragment-card.selected {
  transform: translateY(-5px);

  border-color: #b8ae9c;

  background: #191816;

  box-shadow:
    0 18px 40px rgba(0, 0, 0, 0.4);
}


/* =========================================================
   NUMBER
   ========================================================= */

.fragment-number {
  position: absolute;

  top: 13px;
  left: 14px;

  z-index: 2;

  color: #b9aa8d;

  font-family: Georgia, serif;

  font-size: 11px;
}


/* =========================================================
   FRAGMENT PREVIEW
   ========================================================= */

.fragment-preview {
  position: absolute;

  top: 27px;
  right: 15px;
  bottom: 30px;
  left: 15px;
}

.fragment-preview svg {
  width: 100%;
  height: 100%;

  overflow: visible;
}

.preview-shape {
  stroke: none;

  transition:
    filter 0.25s ease,
    transform 0.25s ease;
}

.fragment-card:hover .preview-shape {
  filter:
    drop-shadow(
      0 8px 10px rgba(0, 0, 0, 0.3)
    );
}


/* =========================================================
   FRAGMENT NAME
   ========================================================= */

.fragment-name {
  position: absolute;

  right: 0;
  bottom: 12px;
  left: 0;

  text-align: center;

  color: #81796c;

  font-size: 8px;

  letter-spacing: 3px;
}


/* =========================================================
   BOTTOM ROW
   ========================================================= */

.bottom-row {
  display: flex;

  justify-content: space-between;

  align-items: center;

  margin-top: 18px;
}

.reset-button {
  padding: 0;

  border: none;

  background: transparent;

  color: #81796c;

  font-size: 10px;

  cursor: pointer;

  transition: color 0.2s ease;
}

.reset-button:hover {
  color: #eee7d8;
}

.bottom-row span {
  color: #5d5951;

  font-size: 8px;

  letter-spacing: 3px;
}


/* =========================================================
   =========================================================
   LANDING PAGE
   =========================================================
   ========================================================= */

.landing-page {
  position: relative;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  padding: 70px 24px;

  background:
    radial-gradient(
      ellipse at center,
      #191816 0%,
      #11110f 48%,
      #0d0d0c 100%
    );
}

.landing-glow {
  position: absolute;

  width: 700px;
  height: 700px;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(221, 212, 190, 0.055) 0%,
      rgba(221, 212, 190, 0.018) 35%,
      transparent 70%
    );

  pointer-events: none;
}

.landing-content {
  position: relative;

  z-index: 2;

  width: min(760px, 100%);

  text-align: center;

  animation:
    landingIn 1s ease both;
}

@keyframes landingIn {

  from {
    opacity: 0;

    transform: translateY(18px);
  }

  to {
    opacity: 1;

    transform: translateY(0);
  }

}

.landing-eyebrow {
  margin-bottom: 30px;

  color: #81796c;

  font-size: 9px;

  letter-spacing: 6px;
}

.landing-symbol {
  margin-bottom: 16px;

  color: #c7bda9;

  font-size: 19px;

  opacity: 0.8;
}

.landing-title {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(58px, 9vw, 105px);

  line-height: 0.9;

  font-weight: 400;

  letter-spacing: -4px;
}

.landing-title em {
  color: #c7bfd0;

  font-style: italic;
}

.landing-divider {
  display: flex;

  align-items: center;

  justify-content: center;

  gap: 12px;

  width: 160px;

  margin: 35px auto 27px;
}

.landing-divider span:not(:nth-child(2)) {
  height: 1px;

  flex: 1;

  background: #3b3934;
}

.landing-divider span:nth-child(2) {
  color: #8f8779;

  font-size: 9px;
}

.landing-intro {
  margin: 0 auto 38px;

  color: #817a70;

  font-size: 13px;

  line-height: 1.8;

  letter-spacing: 0.3px;
}


/* =========================================================
   INSTRUCTIONS
   ========================================================= */

.instructions-card {
  width: min(620px, 100%);

  margin: 0 auto 35px;

  padding: 27px 35px 30px;

  border-top: 1px solid #35332e;

  border-bottom: 1px solid #35332e;

  background:
    rgba(255, 255, 255, 0.008);
}

.instruction-label {
  margin-bottom: 20px;

  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}

.poem {
  color: #d4cdbf;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 16px;

  line-height: 1.75;

  font-style: italic;
}

.poem p {
  margin: 0;
}


/* =========================================================
   START BUTTON
   ========================================================= */

.start-button {
  display: inline-flex;

  align-items: center;

  justify-content: space-between;

  gap: 35px;

  min-width: 245px;

  padding: 14px 18px;

  border: 1px solid #625b50;

  background: transparent;

  color: #e5ddcf;

  font-size: 9px;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition:
    background 0.3s ease,
    color 0.3s ease,
    border-color 0.3s ease,
    transform 0.3s ease;
}

.start-button:hover {
  background: #eee7d8;

  color: #10100f;

  border-color: #eee7d8;

  transform: translateY(-2px);
}

.button-arrow {
  font-size: 15px;

  transition:
    transform 0.3s ease;
}

.start-button:hover .button-arrow {
  transform: translateX(5px);
}

.landing-footer {
  margin-top: 45px;

  color: #4f4b45;

  font-size: 7px;

  letter-spacing: 4px;
}


/* =========================================================
   =========================================================
   WIN PAGE
   =========================================================
   ========================================================= */

.win-page {
  position: relative;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  padding: 60px 24px;

  background:
    radial-gradient(
      ellipse at center,
      #1a1917 0%,
      #11110f 50%,
      #0d0d0c 100%
    );
}

.win-glow {
  position: absolute;

  width: 800px;
  height: 800px;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(221, 212, 190, 0.065) 0%,
      rgba(221, 212, 190, 0.02) 35%,
      transparent 70%
    );

  pointer-events: none;
}

.win-content {
  position: relative;

  z-index: 2;

  width: min(720px, 100%);

  text-align: center;

  animation:
    winIn 0.9s ease both;
}

@keyframes winIn {

  from {
    opacity: 0;

    transform: translateY(25px);
  }

  to {
    opacity: 1;

    transform: translateY(0);
  }

}

.win-eyebrow {
  margin-bottom: 22px;

  color: #81796c;

  font-size: 8px;

  letter-spacing: 5px;
}

.win-mark {
  margin-bottom: 15px;

  color: #d8cfbc;

  font-size: 23px;
}

.win-title {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(55px, 8vw, 88px);

  line-height: 0.9;

  font-weight: 400;

  letter-spacing: -3px;
}

.win-title em {
  color: #c7bfd0;

  font-style: italic;
}

.win-message {
  margin: 24px 0 30px;

  color: #817a70;

  font-size: 12px;

  letter-spacing: 0.3px;
}

.win-line {
  width: 100px;

  margin: 0 auto 32px;
}

.win-line span {
  display: block;

  height: 1px;

  background: #403d37;
}


/* =========================================================
   RESULTS
   ========================================================= */

.results-label {
  margin-bottom: 15px;

  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}

.results-grid {
  display: grid;

  grid-template-columns:
    repeat(4, 1fr);

  gap: 10px;

  margin-bottom: 28px;
}

.result-card {
  padding: 20px 10px;

  border: 1px solid #34322e;

  background:
    rgba(255, 255, 255, 0.012);

  transition:
    transform 0.25s ease,
    border-color 0.25s ease;
}

.result-card:hover {
  transform: translateY(-3px);

  border-color: #5a554c;
}

.result-card span {
  display: block;

  margin-bottom: 9px;

  color: #716b62;

  font-size: 7px;

  letter-spacing: 3px;
}

.result-card strong {
  color: #e1d8c8;

  font-family: Georgia, serif;

  font-size: 23px;

  font-weight: 400;
}

.completion-quote {
  margin-bottom: 32px;

  color: #70695f;

  font-family: Georgia, serif;

  font-size: 12px;

  font-style: italic;
}


/* =========================================================
   WIN ACTIONS
   ========================================================= */

.win-actions {
  display: flex;

  flex-direction: column;

  align-items: center;

  gap: 18px;
}

.secondary-button {
  padding: 0;

  border: none;

  background: transparent;

  color: #686259;

  font-size: 9px;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition: color 0.2s ease;
}

.secondary-button:hover {
  color: #d5cdbf;
}


/* =========================================================
   TABLET
   ========================================================= */

@media (max-width: 900px) {

  .app {
    width: calc(100% - 30px);

    padding-top: 45px;
  }

  .header-row {
    flex-direction: column;

    align-items: flex-start;
  }

  .stats {
    align-self: flex-start;
  }

  .lotus-board {
    height: 560px;
  }

  .lotus-container {
    width: 88%;
  }

  .fragment-grid {
    grid-template-columns:
      repeat(3, 1fr);
  }

}


/* =========================================================
   MOBILE
   ========================================================= */

@media (max-width: 600px) {

  .app {
    width: calc(100% - 24px);

    padding-top: 32px;
  }

  h1 {
    font-size: 43px;
  }

  .lotus-board {
    height: 470px;
  }

  .lotus-container {
    width: 98%;
  }

  .fragment-grid {
    grid-template-columns:
      repeat(2, 1fr);
  }

  .fragment-card {
    height: 165px;
  }

  .fragment-title {
    flex-direction: column;

    align-items: flex-start;

    gap: 5px;
  }

  /* Landing */

  .landing-page {
    padding: 45px 18px;
  }

  .landing-title {
    font-size: 59px;

    letter-spacing: -3px;
  }

  .landing-intro {
    font-size: 11px;
  }

  .instructions-card {
    padding:
      23px 17px 25px;
  }

  .poem {
    font-size: 14px;
  }

  /* Win */

  .win-page {
    padding: 40px 18px;
  }

  .win-title {
    font-size: 58px;
  }

  .results-grid {
    grid-template-columns:
      repeat(2, 1fr);
  }

}


/* =========================================================
   SMALL MOBILE
   ========================================================= */

@media (max-width: 420px) {

  .lotus-board {
    height: 410px;
  }

  .fragment-grid {
    grid-template-columns: 1fr;
  }

  .fragment-card {
    height: 145px;
  }

  .landing-title {
    font-size: 49px;
  }

  .poem {
    font-size: 13px;
  }

  .start-button {
    min-width: 220px;

    gap: 20px;
  }

}
`}</style>
        <main className="win-page">

        <div className="win-glow" />

        <div className="win-content">

          <div className="win-eyebrow">
            FIVE FRAGMENTS • ONE LOTUS
          </div>

          <div className="win-mark">
            ✦
          </div>

          <h1 className="win-title">
            The Lotus
            <br />
            <em>is Whole.</em>
          </h1>

          <p className="win-message">
            What was scattered has found its place.
          </p>

          <div className="win-line">
            <span />
          </div>

          <div className="results-label">
            YOUR RECONSTRUCTION
          </div>

          <div className="results-grid">

            <div className="result-card">
              <span>TIME</span>
              <strong>{formatTime()}</strong>
            </div>

            <div className="result-card">
              <span>MOVES</span>
              <strong>{moves}</strong>
            </div>

            <div className="result-card">
              <span>FRAGMENTS</span>
              <strong>5 / 5</strong>
            </div>

            <div className="result-card">
              <span>COMPLETION</span>
              <strong>100%</strong>
            </div>

          </div>

          <div className="completion-quote">
            “Every fragment knew where it belonged.”
          </div>

          <div className="win-actions">

            <button
              className="start-button"
              onClick={playAgain}
            >
              <span>Reconstruct Again</span>
              <span className="button-arrow">↻</span>
            </button>

            <button
              className="secondary-button"
              onClick={backToLanding}
            >
              Return to beginning
            </button>

          </div>

        </div>

      </main>
      </>
    );
  }

  // =====================================================
  // GAME PAGE
  // =====================================================

  return (
    <>
      <style>{`
/* =========================================================
   RESET
   ========================================================= */

* {
  box-sizing: border-box;
}

html,
body,
#root {
  margin: 0;
  min-height: 100%;
}

body {
  background: #10100f;
  color: #eee7d8;

  font-family:
    Inter,
    Arial,
    sans-serif;
}

button {
  font-family: inherit;
}


/* =========================================================
   APP
   ========================================================= */

.app {
  width: min(1220px, calc(100% - 48px));

  margin: 0 auto;

  padding: 65px 0 80px;
}


/* =========================================================
   HEADER
   ========================================================= */

.header {
  margin-bottom: 28px;
}

.eyebrow {
  margin-bottom: 13px;

  color: #81796c;

  font-size: 9px;

  letter-spacing: 5px;

  text-transform: uppercase;
}

.header-row {
  display: flex;

  justify-content: space-between;

  align-items: flex-end;

  gap: 30px;
}

h1 {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(48px, 6vw, 72px);

  font-weight: 400;

  line-height: 0.95;

  letter-spacing: -2px;
}

.game-subtitle {
  margin: 16px 0 0;

  color: #716b62;

  font-size: 11px;

  letter-spacing: 0.4px;
}


/* =========================================================
   STATS
   ========================================================= */

.stats {
  display: flex;

  gap: 42px;
}

.stat {
  display: flex;

  flex-direction: column;

  align-items: flex-end;

  gap: 7px;
}

.stat span {
  color: #777065;

  font-size: 8px;

  letter-spacing: 4px;
}

.stat strong {
  color: #e6ddcc;

  font-family: Georgia, serif;

  font-size: 23px;

  font-weight: 400;
}


/* =========================================================
   GAME BOARD
   ========================================================= */

.lotus-board {
  position: relative;

  height: 610px;

  overflow: hidden;

  border: 1px solid #34322e;

  background:
    radial-gradient(
      ellipse at center,
      #181715 0%,
      #141412 52%,
      #10100f 100%
    );

  transition:
    border-color 0.3s ease,
    box-shadow 0.3s ease;
}

.lotus-board.drag-active {
  border-color: #777064;

  box-shadow:
    inset 0 0 100px rgba(255, 255, 255, 0.025);
}

.lotus-board.finished {
  border-color: #9b907c;
}


/* =========================================================
   BOARD INSTRUCTION
   ========================================================= */

.board-instruction {
  position: absolute;

  top: 27px;

  left: 0;
  right: 0;

  z-index: 5;

  text-align: center;

  color: #777065;

  font-size: 8px;

  letter-spacing: 4px;

  pointer-events: none;
}


/* =========================================================
   LOTUS CONTAINER
   ========================================================= */

.lotus-container {
  position: absolute;

  left: 50%;

  top: 50%;

  width: min(650px, 78%);

  aspect-ratio: 600 / 500;

  transform:
    translate(-50%, -44%);
}


/* =========================================================
   LOTUS SVG
   ========================================================= */

.lotus {
  width: 100%;
  height: 100%;

  display: block;

  overflow: visible;

  pointer-events: none;
}


/* =========================================================
   PLACED FRAGMENTS
   ========================================================= */

.placed-fragment {
  stroke: none;

  pointer-events: none;

  animation:
    fragmentReveal 0.55s ease-out both;
}

@keyframes fragmentReveal {

  0% {
    opacity: 0;

    filter:
      brightness(1.5)
      blur(2px);
  }

  100% {
    opacity: 1;

    filter:
      brightness(1)
      blur(0);
  }

}


/* =========================================================
   LOTUS OUTLINE
   ========================================================= */

.lotus-outline {
  fill: none;

  stroke: #eee7d8;

  stroke-width: 3;

  stroke-linejoin: round;

  stroke-linecap: round;

  vector-effect: non-scaling-stroke;

  pointer-events: none;
}


/* =========================================================
   COMPLETION
   ========================================================= */

.completion {
  position: absolute;

  left: 50%;

  bottom: 30px;

  width: min(430px, 80%);

  z-index: 10;

  padding: 20px;

  transform: translateX(-50%);

  text-align: center;

  border: 1px solid #444038;

  background:
    rgba(16, 16, 15, 0.96);

  backdrop-filter: blur(10px);

  animation:
    completionIn 0.6s ease both;
}

@keyframes completionIn {

  from {
    opacity: 0;

    transform:
      translate(-50%, 15px);
  }

  to {
    opacity: 1;

    transform:
      translate(-50%, 0);
  }

}

.completion-small {
  margin-bottom: 7px;

  color: #898174;

  font-size: 8px;

  letter-spacing: 4px;
}

.completion h2 {
  margin: 0 0 7px;

  color: #eee7d8;

  font-family: Georgia, serif;

  font-size: 30px;

  font-weight: 400;
}

.completion p {
  margin: 0;

  color: #817a70;

  font-size: 11px;
}


/* =========================================================
   FRAGMENTS SECTION
   ========================================================= */

.fragments-section {
  margin-top: 27px;
}


/* =========================================================
   FRAGMENT HEADER
   ========================================================= */

.fragments-header {
  display: flex;

  align-items: center;

  justify-content: space-between;

  margin-bottom: 14px;
}

.fragment-title {
  display: flex;

  align-items: center;

  gap: 20px;
}

.fragment-title span {
  color: #eee7d8;

  font-size: 9px;

  letter-spacing: 5px;
}

.fragment-title small {
  color: #756f66;

  font-size: 10px;
}

.remaining {
  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}


/* =========================================================
   FRAGMENT GRID
   ========================================================= */

.fragment-grid {
  display: grid;

  grid-template-columns:
    repeat(5, 1fr);

  gap: 12px;
}


/* =========================================================
   FRAGMENT CARD
   ========================================================= */

.fragment-card {
  position: relative;

  height: 185px;

  overflow: hidden;

  border: 1px solid #35332e;

  background: #121210;

  cursor: grab;

  user-select: none;

  transition:
    transform 0.25s ease,
    border-color 0.25s ease,
    background 0.25s ease,
    box-shadow 0.25s ease;
}

.fragment-card:hover {
  transform: translateY(-4px);

  border-color: #6d665b;

  background: #171614;

  box-shadow:
    0 15px 35px rgba(0, 0, 0, 0.35);
}

.fragment-card:active {
  cursor: grabbing;
}

.fragment-card.selected {
  transform: translateY(-5px);

  border-color: #b8ae9c;

  background: #191816;

  box-shadow:
    0 18px 40px rgba(0, 0, 0, 0.4);
}


/* =========================================================
   NUMBER
   ========================================================= */

.fragment-number {
  position: absolute;

  top: 13px;
  left: 14px;

  z-index: 2;

  color: #b9aa8d;

  font-family: Georgia, serif;

  font-size: 11px;
}


/* =========================================================
   FRAGMENT PREVIEW
   ========================================================= */

.fragment-preview {
  position: absolute;

  top: 27px;
  right: 15px;
  bottom: 30px;
  left: 15px;
}

.fragment-preview svg {
  width: 100%;
  height: 100%;

  overflow: visible;
}

.preview-shape {
  stroke: none;

  transition:
    filter 0.25s ease,
    transform 0.25s ease;
}

.fragment-card:hover .preview-shape {
  filter:
    drop-shadow(
      0 8px 10px rgba(0, 0, 0, 0.3)
    );
}


/* =========================================================
   FRAGMENT NAME
   ========================================================= */

.fragment-name {
  position: absolute;

  right: 0;
  bottom: 12px;
  left: 0;

  text-align: center;

  color: #81796c;

  font-size: 8px;

  letter-spacing: 3px;
}


/* =========================================================
   BOTTOM ROW
   ========================================================= */

.bottom-row {
  display: flex;

  justify-content: space-between;

  align-items: center;

  margin-top: 18px;
}

.reset-button {
  padding: 0;

  border: none;

  background: transparent;

  color: #81796c;

  font-size: 10px;

  cursor: pointer;

  transition: color 0.2s ease;
}

.reset-button:hover {
  color: #eee7d8;
}

.bottom-row span {
  color: #5d5951;

  font-size: 8px;

  letter-spacing: 3px;
}


/* =========================================================
   =========================================================
   LANDING PAGE
   =========================================================
   ========================================================= */

.landing-page {
  position: relative;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  padding: 70px 24px;

  background:
    radial-gradient(
      ellipse at center,
      #191816 0%,
      #11110f 48%,
      #0d0d0c 100%
    );
}

.landing-glow {
  position: absolute;

  width: 700px;
  height: 700px;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(221, 212, 190, 0.055) 0%,
      rgba(221, 212, 190, 0.018) 35%,
      transparent 70%
    );

  pointer-events: none;
}

.landing-content {
  position: relative;

  z-index: 2;

  width: min(760px, 100%);

  text-align: center;

  animation:
    landingIn 1s ease both;
}

@keyframes landingIn {

  from {
    opacity: 0;

    transform: translateY(18px);
  }

  to {
    opacity: 1;

    transform: translateY(0);
  }

}

.landing-eyebrow {
  margin-bottom: 30px;

  color: #81796c;

  font-size: 9px;

  letter-spacing: 6px;
}

.landing-symbol {
  margin-bottom: 16px;

  color: #c7bda9;

  font-size: 19px;

  opacity: 0.8;
}

.landing-title {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(58px, 9vw, 105px);

  line-height: 0.9;

  font-weight: 400;

  letter-spacing: -4px;
}

.landing-title em {
  color: #c7bfd0;

  font-style: italic;
}

.landing-divider {
  display: flex;

  align-items: center;

  justify-content: center;

  gap: 12px;

  width: 160px;

  margin: 35px auto 27px;
}

.landing-divider span:not(:nth-child(2)) {
  height: 1px;

  flex: 1;

  background: #3b3934;
}

.landing-divider span:nth-child(2) {
  color: #8f8779;

  font-size: 9px;
}

.landing-intro {
  margin: 0 auto 38px;

  color: #817a70;

  font-size: 13px;

  line-height: 1.8;

  letter-spacing: 0.3px;
}


/* =========================================================
   INSTRUCTIONS
   ========================================================= */

.instructions-card {
  width: min(620px, 100%);

  margin: 0 auto 35px;

  padding: 27px 35px 30px;

  border-top: 1px solid #35332e;

  border-bottom: 1px solid #35332e;

  background:
    rgba(255, 255, 255, 0.008);
}

.instruction-label {
  margin-bottom: 20px;

  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}

.poem {
  color: #d4cdbf;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: 16px;

  line-height: 1.75;

  font-style: italic;
}

.poem p {
  margin: 0;
}


/* =========================================================
   START BUTTON
   ========================================================= */

.start-button {
  display: inline-flex;

  align-items: center;

  justify-content: space-between;

  gap: 35px;

  min-width: 245px;

  padding: 14px 18px;

  border: 1px solid #625b50;

  background: transparent;

  color: #e5ddcf;

  font-size: 9px;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition:
    background 0.3s ease,
    color 0.3s ease,
    border-color 0.3s ease,
    transform 0.3s ease;
}

.start-button:hover {
  background: #eee7d8;

  color: #10100f;

  border-color: #eee7d8;

  transform: translateY(-2px);
}

.button-arrow {
  font-size: 15px;

  transition:
    transform 0.3s ease;
}

.start-button:hover .button-arrow {
  transform: translateX(5px);
}

.landing-footer {
  margin-top: 45px;

  color: #4f4b45;

  font-size: 7px;

  letter-spacing: 4px;
}


/* =========================================================
   =========================================================
   WIN PAGE
   =========================================================
   ========================================================= */

.win-page {
  position: relative;

  min-height: 100vh;

  display: flex;

  align-items: center;

  justify-content: center;

  overflow: hidden;

  padding: 60px 24px;

  background:
    radial-gradient(
      ellipse at center,
      #1a1917 0%,
      #11110f 50%,
      #0d0d0c 100%
    );
}

.win-glow {
  position: absolute;

  width: 800px;
  height: 800px;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(221, 212, 190, 0.065) 0%,
      rgba(221, 212, 190, 0.02) 35%,
      transparent 70%
    );

  pointer-events: none;
}

.win-content {
  position: relative;

  z-index: 2;

  width: min(720px, 100%);

  text-align: center;

  animation:
    winIn 0.9s ease both;
}

@keyframes winIn {

  from {
    opacity: 0;

    transform: translateY(25px);
  }

  to {
    opacity: 1;

    transform: translateY(0);
  }

}

.win-eyebrow {
  margin-bottom: 22px;

  color: #81796c;

  font-size: 8px;

  letter-spacing: 5px;
}

.win-mark {
  margin-bottom: 15px;

  color: #d8cfbc;

  font-size: 23px;
}

.win-title {
  margin: 0;

  color: #eee7d8;

  font-family:
    Georgia,
    "Times New Roman",
    serif;

  font-size: clamp(55px, 8vw, 88px);

  line-height: 0.9;

  font-weight: 400;

  letter-spacing: -3px;
}

.win-title em {
  color: #c7bfd0;

  font-style: italic;
}

.win-message {
  margin: 24px 0 30px;

  color: #817a70;

  font-size: 12px;

  letter-spacing: 0.3px;
}

.win-line {
  width: 100px;

  margin: 0 auto 32px;
}

.win-line span {
  display: block;

  height: 1px;

  background: #403d37;
}


/* =========================================================
   RESULTS
   ========================================================= */

.results-label {
  margin-bottom: 15px;

  color: #756f66;

  font-size: 8px;

  letter-spacing: 4px;
}

.results-grid {
  display: grid;

  grid-template-columns:
    repeat(4, 1fr);

  gap: 10px;

  margin-bottom: 28px;
}

.result-card {
  padding: 20px 10px;

  border: 1px solid #34322e;

  background:
    rgba(255, 255, 255, 0.012);

  transition:
    transform 0.25s ease,
    border-color 0.25s ease;
}

.result-card:hover {
  transform: translateY(-3px);

  border-color: #5a554c;
}

.result-card span {
  display: block;

  margin-bottom: 9px;

  color: #716b62;

  font-size: 7px;

  letter-spacing: 3px;
}

.result-card strong {
  color: #e1d8c8;

  font-family: Georgia, serif;

  font-size: 23px;

  font-weight: 400;
}

.completion-quote {
  margin-bottom: 32px;

  color: #70695f;

  font-family: Georgia, serif;

  font-size: 12px;

  font-style: italic;
}


/* =========================================================
   WIN ACTIONS
   ========================================================= */

.win-actions {
  display: flex;

  flex-direction: column;

  align-items: center;

  gap: 18px;
}

.secondary-button {
  padding: 0;

  border: none;

  background: transparent;

  color: #686259;

  font-size: 9px;

  letter-spacing: 2px;

  text-transform: uppercase;

  cursor: pointer;

  transition: color 0.2s ease;
}

.secondary-button:hover {
  color: #d5cdbf;
}


/* =========================================================
   TABLET
   ========================================================= */

@media (max-width: 900px) {

  .app {
    width: calc(100% - 30px);

    padding-top: 45px;
  }

  .header-row {
    flex-direction: column;

    align-items: flex-start;
  }

  .stats {
    align-self: flex-start;
  }

  .lotus-board {
    height: 560px;
  }

  .lotus-container {
    width: 88%;
  }

  .fragment-grid {
    grid-template-columns:
      repeat(3, 1fr);
  }

}


/* =========================================================
   MOBILE
   ========================================================= */

@media (max-width: 600px) {

  .app {
    width: calc(100% - 24px);

    padding-top: 32px;
  }

  h1 {
    font-size: 43px;
  }

  .lotus-board {
    height: 470px;
  }

  .lotus-container {
    width: 98%;
  }

  .fragment-grid {
    grid-template-columns:
      repeat(2, 1fr);
  }

  .fragment-card {
    height: 165px;
  }

  .fragment-title {
    flex-direction: column;

    align-items: flex-start;

    gap: 5px;
  }

  /* Landing */

  .landing-page {
    padding: 45px 18px;
  }

  .landing-title {
    font-size: 59px;

    letter-spacing: -3px;
  }

  .landing-intro {
    font-size: 11px;
  }

  .instructions-card {
    padding:
      23px 17px 25px;
  }

  .poem {
    font-size: 14px;
  }

  /* Win */

  .win-page {
    padding: 40px 18px;
  }

  .win-title {
    font-size: 58px;
  }

  .results-grid {
    grid-template-columns:
      repeat(2, 1fr);
  }

}


/* =========================================================
   SMALL MOBILE
   ========================================================= */

@media (max-width: 420px) {

  .lotus-board {
    height: 410px;
  }

  .fragment-grid {
    grid-template-columns: 1fr;
  }

  .fragment-card {
    height: 145px;
  }

  .landing-title {
    font-size: 49px;
  }

  .poem {
    font-size: 13px;
  }

  .start-button {
    min-width: 220px;

    gap: 20px;
  }

}
`}</style>
      <main className="app">

      {/* =================================================
          HEADER
          ================================================= */}

      <header className="header">

        <div className="eyebrow">
          THE FIVE FRAGMENTS
        </div>

        <div className="header-row">

          <div>
            <h1>
              Reconstruct the Lotus
            </h1>

            <p className="game-subtitle">
              Return each fragment to its rightful place.
            </p>
          </div>

          <div className="stats">

            <div className="stat">
              <span>TIME</span>

              <strong>
                {formatTime()}
              </strong>
            </div>

            <div className="stat">
              <span>MOVES</span>

              <strong>
                {moves}
              </strong>
            </div>

          </div>

        </div>

      </header>

      {/* =================================================
          GAME BOARD
          ================================================= */}

      <section
        className={`lotus-board ${
          dragging ? "drag-active" : ""
        } ${complete ? "finished" : ""}`}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={handleBoardClick}
      >

        <div className="board-instruction">

          {dragging
            ? "RELEASE TO PLACE THE FRAGMENT"
            : "DRAG EACH FRAGMENT INTO THE LOTUS"}

        </div>

        <div className="lotus-container">

          <svg
            className="lotus"
            viewBox="0 0 600 500"
            preserveAspectRatio="xMidYMid meet"
          >

            {/* =========================================
                PLACED FRAGMENTS
                ========================================= */}

            {placed.map((id) => {

              const fragment = FRAGMENTS.find(
                (item) => item.id === id
              );

              return (
                <path
                  key={fragment.id}
                  d={fragment.path}
                  fill={fragment.color}
                  className="placed-fragment"
                />
              );
            })}

            {/* =========================================
                OUTER LOTUS SILHOUETTE
                ========================================= */}

            <path
              d={LOTUS_OUTLINE}
              className="lotus-outline"
            />

          </svg>

        </div>

        {/* =================================================
            COMPLETION MESSAGE
            ================================================= */}

        {complete && (

          <div className="completion">

            <div className="completion-small">
              FIVE FRAGMENTS • ONE LOTUS
            </div>

            <h2>
              Reconstructed.
            </h2>

            <p>
              What was scattered has found its place.
            </p>

          </div>

        )}

      </section>

      {/* =================================================
          FRAGMENTS
          ================================================= */}

      <section className="fragments-section">

        <div className="fragments-header">

          <div className="fragment-title">

            <span>
              FRAGMENTS
            </span>

            <small>
              Drag a fragment into the lotus
            </small>

          </div>

          <div className="remaining">
            {remaining.length} REMAINING
          </div>

        </div>

        <div className="fragment-grid">

          {remaining.map((fragment) => (

            <div
              key={fragment.id}
              className={`fragment-card ${
                dragging === fragment.id
                  ? "selected"
                  : ""
              }`}
              draggable
              onDragStart={(event) =>
                handleDragStart(
                  event,
                  fragment.id
                )
              }
              onClick={() =>
                handleFragmentClick(
                  fragment.id
                )
              }
            >

              <div className="fragment-number">
                {String(fragment.id).padStart(2, "0")}
              </div>

              <div className="fragment-preview">

                <svg
                  viewBox="0 0 600 500"
                  preserveAspectRatio="xMidYMid meet"
                >

                  <path
                    d={fragment.path}
                    fill={fragment.color}
                    className="preview-shape"
                  />

                </svg>

              </div>

              <div className="fragment-name">
                {fragment.name}
              </div>

            </div>

          ))}

        </div>

        {/* =================================================
            FOOTER
            ================================================= */}

        <div className="bottom-row">

          <button
            className="reset-button"
            onClick={resetGame}
          >
            ↻ Reset puzzle
          </button>

          <span>
            FIVE FRAGMENTS • ONE LOTUS
          </span>

        </div>

      </section>

    </main>
    </>
  );
}

export default App;