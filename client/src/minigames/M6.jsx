import { useEffect, useState } from "react";
import useMinigameOutcome from '../useMinigameOutcome.js'

/*
=========================================================
M6 - LOTUS RECONSTRUCTION GAME
=========================================================

Tailwind CSS version.

Game logic:
- 5 lotus fragments
- Drag and drop
- Click to select + click board to place
- Timer
- Move counter
- Completion state
- Landing -> Game -> Win
- Reset
- Replay
*/

const CENTER = `
M 300 430
C 270 400 250 340 255 285
C 250 205 270 110 300 65
C 330 110 350 205 345 285
C 350 340 330 400 300 430
Z
`;

const LEFT_INNER = `
M 300 430
C 270 400 250 340 255 285
C 225 240 185 205 130 190
C 128 230 140 265 175 300
C 200 345 245 400 300 430
Z
`;

const RIGHT_INNER = `
M 300 430
C 330 400 350 340 345 285
C 375 240 415 205 470 190
C 472 230 460 265 425 300
C 400 345 355 400 300 430
Z
`;

const LEFT_OUTER = `
M 300 430
C 245 400 200 345 175 300
C 135 280 95 270 50 270
C 53 315 70 360 105 385
C 160 425 235 440 300 430
Z
`;

const RIGHT_OUTER = `
M 300 430
C 355 400 400 345 425 300
C 465 280 505 270 550 270
C 547 315 530 360 495 385
C 440 425 365 440 300 430
Z
`;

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

function App({ onComplete }) {
  // =====================================================
  // SCREEN
  // landing -> game -> win
  // =====================================================

  const [screen, setScreen] = useState("landing");
  useMinigameOutcome(screen === "win" ? true : null, onComplete);

  // =====================================================
  // GAME STATE
  // =====================================================

  const [placed, setPlaced] = useState([]);
  const [dragging, setDragging] = useState(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [complete, setComplete] = useState(false);

  // =====================================================
  // TIMER
  // =====================================================

  useEffect(() => {
    if (screen !== "game" || complete) return;

    const timer = setInterval(() => {
      setSeconds((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [screen, complete]);

  // =====================================================
  // FORMAT TIME
  // =====================================================

  const formatTime = (value = seconds) => {
    const minutes = Math.floor(value / 60);
    const secs = value % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      secs
    ).padStart(2, "0")}`;
  };

  // =====================================================
  // START GAME
  // =====================================================

  const startGame = () => {
    setPlaced([]);
    setDragging(null);
    setMoves(0);
    setSeconds(0);
    setComplete(false);
    setScreen("game");
  };

  // =====================================================
  // START DRAG
  // =====================================================

  const handleDragStart = (event, id) => {
    if (placed.includes(id)) return;

    setDragging(id);

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(id));
  };

  // =====================================================
  // DRAG OVER
  // =====================================================

  const handleDragOver = (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  // =====================================================
  // DROP
  // =====================================================

  const handleDrop = (event) => {
    event.preventDefault();

    const id = Number(
      event.dataTransfer.getData("text/plain")
    );

    if (!id) return;

    placeFragment(id);
  };

  // =====================================================
  // PLACE FRAGMENT
  // =====================================================

  const placeFragment = (id) => {
    if (!id) return;

    if (placed.includes(id)) return;

    const newPlaced = [...placed, id];

    setPlaced(newPlaced);
    setMoves((previous) => previous + 1);
    setDragging(null);

    if (newPlaced.length === FRAGMENTS.length) {
      setComplete(true);

      setTimeout(() => {
        setScreen("win");
      }, 900);
    }
  };

  // =====================================================
  // CLICK FRAGMENT
  // =====================================================

  const handleFragmentClick = (id) => {
    if (placed.includes(id)) return;

    setDragging(id);
  };

  // =====================================================
  // CLICK BOARD
  // =====================================================

  const handleBoardClick = () => {
    if (!dragging) return;

    placeFragment(dragging);
  };

  // =====================================================
  // RESET GAME
  // =====================================================

  const resetGame = () => {
    setPlaced([]);
    setDragging(null);
    setMoves(0);
    setSeconds(0);
    setComplete(false);
  };

  // =====================================================
  // PLAY AGAIN
  // =====================================================

  const playAgain = () => {
    resetGame();
    setScreen("game");
  };

  // =====================================================
  // BACK TO LANDING
  // =====================================================

  const backToLanding = () => {
    resetGame();
    setScreen("landing");
  };

  // =====================================================
  // REMAINING FRAGMENTS
  // =====================================================

  const remaining = FRAGMENTS.filter(
    (fragment) => !placed.includes(fragment.id)
  );

  // =====================================================
  // LANDING PAGE
  // =====================================================

  if (screen === "landing") {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#10100f] text-[#eee7d8]">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(221,212,190,0.08),transparent_48%)]" />

        <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16">
          <div className="flex w-full max-w-3xl flex-col items-center text-center">

            {/* Eyebrow */}
            <div className="mb-[13px] text-[9px] uppercase tracking-[5px] text-[#81796c]">
              THE FIVE FRAGMENTS
            </div>

            {/* Symbol */}
            <div className="mb-4 text-3xl text-[#ddd4be]">
              ✦
            </div>

            {/* Title */}
            <h1 className="m-0 font-serif text-6xl font-normal leading-[0.9] tracking-[-2px] text-[#eee7d8] sm:text-7xl">
              Reconstruct
              <br />
              <em>the Lotus</em>
            </h1>

            {/* Divider */}
            <div className="my-8 flex w-64 items-center gap-4">
              <span className="h-px flex-1 bg-[#81796c]/40" />
              <span className="text-xs text-[#81796c]">
                ✦
              </span>
              <span className="h-px flex-1 bg-[#81796c]/40" />
            </div>

            {/* Intro */}
            <p className="mb-10 text-sm leading-7 tracking-wide text-[#aaa396]">
              Five fragments. One forgotten form.
              <br />
              Can you return each piece to where it belongs?
            </p>

            {/* Instructions */}
            <div className="mb-10 w-full max-w-xl border border-[#81796c]/25 bg-[#171715]/80 px-8 py-8 backdrop-blur-sm">
              <div className="mb-6 text-[9px] uppercase tracking-[4px] text-[#81796c]">
                THE INSTRUCTIONS
              </div>

              <div className="font-serif text-base italic leading-8 text-[#c9c2b4]">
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

            {/* Start button */}
            <button
              type="button"
              onClick={startGame}
              className="group flex min-w-[260px] items-center justify-between gap-8 border border-[#ddd4be]/50 bg-[#ddd4be] px-6 py-4 text-[11px] font-semibold uppercase tracking-[2px] text-[#171715] transition-all duration-300 hover:bg-[#eee7d8] hover:tracking-[2.5px]"
            >
              <span>
                Begin the Reconstruction
              </span>

              <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">
                →
              </span>
            </button>

            {/* Footer */}
            <div className="mt-12 text-[8px] uppercase tracking-[4px] text-[#5f5a52]">
              FIVE FRAGMENTS&nbsp;&nbsp;•&nbsp;&nbsp;ONE LOTUS
            </div>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // WIN PAGE
  // =====================================================

  if (screen === "win") {
    return (
      <main className="relative min-h-screen overflow-hidden bg-[#10100f] text-[#eee7d8]">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(221,212,190,0.1),transparent_45%)]" />

        <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16">
          <div className="flex w-full max-w-2xl flex-col items-center text-center">

            {/* Eyebrow */}
            <div className="mb-7 text-[9px] uppercase tracking-[5px] text-[#81796c]">
              FIVE FRAGMENTS • ONE LOTUS
            </div>

            {/* Mark */}
            <div className="mb-4 text-3xl text-[#ddd4be]">
              ✦
            </div>

            {/* Title */}
            <h1 className="m-0 font-serif text-6xl font-normal leading-[0.9] tracking-[-2px] text-[#eee7d8] sm:text-7xl">
              The Lotus
              <br />
              <em>is Whole.</em>
            </h1>

            {/* Message */}
            <p className="mt-7 text-sm tracking-wide text-[#aaa396]">
              What was scattered has found its place.
            </p>

            {/* Divider */}
            <div className="my-9 h-px w-24 bg-[#81796c]/50" />

            {/* Results label */}
            <div className="mb-5 text-[9px] uppercase tracking-[4px] text-[#81796c]">
              YOUR RECONSTRUCTION
            </div>

            {/* Results */}
            <div className="grid w-full max-w-xl grid-cols-2 border border-[#81796c]/25">

              <div className="border-b border-r border-[#81796c]/20 px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#81796c]">
                  TIME
                </span>

                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ddd4be]">
                  {formatTime()}
                </strong>
              </div>

              <div className="border-b border-[#81796c]/20 px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#81796c]">
                  MOVES
                </span>

                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ddd4be]">
                  {moves}
                </strong>
              </div>

              <div className="border-r border-[#81796c]/20 px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#81796c]">
                  FRAGMENTS
                </span>

                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ddd4be]">
                  5 / 5
                </strong>
              </div>

              <div className="px-6 py-6">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#81796c]">
                  COMPLETION
                </span>

                <strong className="mt-2 block font-serif text-2xl font-normal text-[#ddd4be]">
                  100%
                </strong>
              </div>
            </div>

            {/* Quote */}
            <div className="mt-9 font-serif text-sm italic text-[#81796c]">
              “Every fragment knew where it belonged.”
            </div>

            {/* Actions */}
            <div className="mt-10 flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center">

              <button
                type="button"
                onClick={playAgain}
                className="group flex min-w-[230px] items-center justify-between gap-7 border border-[#ddd4be]/50 bg-[#ddd4be] px-6 py-4 text-[10px] font-semibold uppercase tracking-[2px] text-[#171715] transition-all duration-300 hover:bg-[#eee7d8]"
              >
                <span>
                  Reconstruct Again
                </span>

                <span className="text-lg transition-transform duration-300 group-hover:rotate-[-45deg]">
                  ↻
                </span>
              </button>

              <button
                type="button"
                onClick={backToLanding}
                className="min-w-[230px] border border-[#81796c]/30 px-6 py-4 text-[10px] uppercase tracking-[2px] text-[#aaa396] transition-all duration-300 hover:border-[#81796c]/70 hover:text-[#eee7d8]"
              >
                Return to beginning
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // =====================================================
  // GAME PAGE
  // =====================================================

  return (
    <main className="min-h-screen bg-[#10100f] px-6 py-12 text-[#eee7d8] sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto w-full max-w-[1220px]">

        {/* =================================================
            HEADER
            ================================================= */}

        <header className="mb-7">

          {/* Eyebrow */}
          <div className="mb-[13px] text-[9px] uppercase tracking-[5px] text-[#81796c]">
            THE FIVE FRAGMENTS
          </div>

          <div className="flex flex-col items-start justify-between gap-7 md:flex-row md:items-end">

            <div>
              <h1 className="m-0 font-serif text-5xl font-normal leading-[0.95] tracking-[-2px] text-[#eee7d8] sm:text-6xl lg:text-7xl">
                Reconstruct the Lotus
              </h1>

              <p className="mt-4 text-xs tracking-wide text-[#81796c]">
                Return each fragment to its rightful place.
              </p>
            </div>

            {/* Stats */}
            <div className="flex gap-8 border-t border-[#81796c]/25 pt-4 md:border-t-0 md:pt-0">

              <div className="text-right">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#81796c]">
                  TIME
                </span>

                <strong className="mt-1 block font-serif text-2xl font-normal">
                  {formatTime()}
                </strong>
              </div>

              <div className="text-right">
                <span className="block text-[8px] uppercase tracking-[3px] text-[#81796c]">
                  MOVES
                </span>

                <strong className="mt-1 block font-serif text-2xl font-normal">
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
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={handleBoardClick}
          className={[
            "relative flex min-h-[440px] items-center justify-center overflow-hidden border bg-[#131311] transition-all duration-500 sm:min-h-[500px]",

            dragging
              ? "border-[#ddd4be]/60 shadow-[0_0_80px_rgba(221,212,190,0.08)]"
              : "border-[#81796c]/20",

            complete
              ? "shadow-[0_0_120px_rgba(221,212,190,0.1)]"
              : "",
          ].join(" ")}
        >

          {/* Board background */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(221,212,190,0.035),transparent_58%)]" />

          {/* Instruction */}
          <div className="absolute left-1/2 top-6 z-10 -translate-x-1/2 text-center text-[8px] uppercase tracking-[3px] text-[#81796c]">
            {dragging
              ? "RELEASE TO PLACE THE FRAGMENT"
              : "DRAG EACH FRAGMENT INTO THE LOTUS"}
          </div>

          {/* Lotus */}
          <div className="relative aspect-[6/5] w-[min(90vw,700px)]">

            <svg
              viewBox="0 0 600 500"
              preserveAspectRatio="xMidYMid meet"
              className="h-full w-full"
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
                    className="transition-all duration-300"
                  />
                );
              })}

              {/* =========================================
                  OUTER LOTUS SILHOUETTE
                  ========================================= */}

              <path
                d={LOTUS_OUTLINE}
                fill="none"
                stroke="#81796c"
                strokeWidth="1.15"
                vectorEffect="non-scaling-stroke"
                className="opacity-90"
              />

            </svg>

          </div>

          {/* =================================================
              COMPLETION MESSAGE
              ================================================= */}

          {complete && (
            <div className="absolute bottom-10 left-1/2 z-10 -translate-x-1/2 text-center">

              <div className="text-[8px] uppercase tracking-[4px] text-[#81796c]">
                FIVE FRAGMENTS • ONE LOTUS
              </div>

              <h2 className="mt-2 font-serif text-3xl font-normal italic text-[#eee7d8]">
                Reconstructed.
              </h2>

              <p className="mt-2 text-xs text-[#81796c]">
                What was scattered has found its place.
              </p>

            </div>
          )}

        </section>

        {/* =================================================
            FRAGMENTS
            ================================================= */}

        <section className="pt-8">

          {/* Fragment header */}
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">

            <div>
              <span className="block text-[10px] uppercase tracking-[4px] text-[#ddd4be]">
                FRAGMENTS
              </span>

              <small className="mt-2 block text-[10px] text-[#81796c]">
                Drag a fragment into the lotus
              </small>
            </div>

            <div className="text-[8px] uppercase tracking-[3px] text-[#81796c]">
              {remaining.length} REMAINING
            </div>

          </div>

          {/* Fragment cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">

            {remaining.map((fragment) => (
              <div
                key={fragment.id}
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
                className={[
                  "group cursor-grab border bg-[#141412] p-4 transition-all duration-300 active:cursor-grabbing",

                  dragging === fragment.id
                    ? "border-[#ddd4be]/70 bg-[#1b1a17] shadow-[0_0_35px_rgba(221,212,190,0.07)]"
                    : "border-[#81796c]/20 hover:border-[#81796c]/50 hover:bg-[#181815]",
                ].join(" ")}
              >

                {/* Number */}
                <div className="mb-2 text-[8px] tracking-[2px] text-[#81796c]">
                  {String(fragment.id).padStart(2, "0")}
                </div>

                {/* Preview */}
                <div className="aspect-[6/5] w-full">

                  <svg
                    viewBox="0 0 600 500"
                    preserveAspectRatio="xMidYMid meet"
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  >

                    <path
                      d={fragment.path}
                      fill={fragment.color}
                      className="opacity-90"
                    />

                  </svg>

                </div>

                {/* Name */}
                <div className="mt-2 text-[8px] uppercase tracking-[2px] text-[#aaa396]">
                  {fragment.name}
                </div>

              </div>
            ))}

          </div>

          {/* =================================================
              FOOTER
              ================================================= */}

          <div className="mt-7 flex flex-col-reverse items-start justify-between gap-4 border-t border-[#81796c]/20 pt-5 sm:flex-row sm:items-center">

            <button
              type="button"
              onClick={resetGame}
              className="text-[9px] uppercase tracking-[2px] text-[#81796c] transition-colors duration-300 hover:text-[#eee7d8]"
            >
              ↻ Reset puzzle
            </button>

            <span className="text-[8px] uppercase tracking-[3px] text-[#5f5a52]">
              FIVE FRAGMENTS • ONE LOTUS
            </span>

          </div>

        </section>
      </div>
    </main>
  );
}

export default App;