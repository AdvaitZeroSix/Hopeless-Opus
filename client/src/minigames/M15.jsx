import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { beginMinigame } from "../lib/beginMinigame.js";

import assetMap from "../story/cloudinaryAssetMap.json";

const tile1 = assetMap["assets/M15/1.png"] || assetMap["M15/1.png"];
const tile2 = assetMap["assets/M15/2.png"] || assetMap["M15/2.png"];
const tile3 = assetMap["assets/M15/3.png"] || assetMap["M15/3.png"];
const tile4 = assetMap["assets/M15/4.png"] || assetMap["M15/4.png"];
const tile5 = assetMap["assets/M15/5.png"] || assetMap["M15/5.png"];
const tile6 = assetMap["assets/M15/6.png"] || assetMap["M15/6.png"];
const tile7 = assetMap["assets/M15/7.png"] || assetMap["M15/7.png"];
const tile8 = assetMap["assets/M15/8.png"] || assetMap["M15/8.png"];

const overallSetting = assetMap["assets/M15/overall setting.png"] || assetMap["M15/overall setting.png"];
const drawerOpen = assetMap["assets/M15/drawer open.png"] || assetMap["M15/drawer open.png"];
const emptyTopSymbolsSheet = assetMap["assets/M15/empty top w symbols sheet.png"] || assetMap["M15/empty top w symbols sheet.png"];
const codeParchment = assetMap["assets/M15/symbolsWcorrespondingNos.png"] || assetMap["M15/symbolsWcorrespondingNos.png"];
const finalSolution = assetMap["assets/M15/final solution.png"] || assetMap["M15/final solution.png"];

const LETTER_PAGES = Array.from({ length: 18 }, (_, i) => {
  const pageNum = i + 1;
  return (
    assetMap[`assets/Old Woman Letter/${pageNum}.png`] ||
    assetMap[`Old Woman Letter/${pageNum}.png`] ||
    assetMap[`assets/Old_Woman_Letter/${pageNum}.png`] ||
    assetMap[`Old_Woman_Letter/${pageNum}.png`]
  );
});

const TILES = {
  1: tile1,
  2: tile2,
  3: tile3,
  4: tile4,
  5: tile5,
  6: tile6,
  7: tile7,
  8: tile8,
};

const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0];
const FIVE_MINUTES = 300; // 5 minutes in seconds (must match MG15 rules.timerSeconds)
const STORAGE_KEY = "m15_sliding_session";

function saveLocalSession(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function clearLocalSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return null;
}

/* =========================================================
   SLIDING PUZZLE HELPERS
========================================================= */

function getNeighbors(index) {
  const row = Math.floor(index / 3);
  const col = index % 3;

  const neighbors = [];

  if (row > 0) neighbors.push(index - 3);
  if (row < 2) neighbors.push(index + 3);
  if (col > 0) neighbors.push(index - 1);
  if (col < 2) neighbors.push(index + 1);

  return neighbors;
}

function isSolved(board) {
  return board.every((value, index) => value === SOLVED[index]);
}

function shuffleBoard() {
  let board = [...SOLVED];

  let empty = 8;
  let previous = -1;

  for (let i = 0; i < 180; i++) {
    const possibleMoves = getNeighbors(empty).filter(
      (index) => index !== previous
    );

    const selected =
      possibleMoves[Math.floor(Math.random() * possibleMoves.length)];

    [board[empty], board[selected]] = [board[selected], board[empty]];

    previous = empty;
    empty = selected;
  }

  if (isSolved(board)) {
    return shuffleBoard();
  }

  return board;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");

  const secs = (seconds % 60)
    .toString()
    .padStart(2, "0");

  return `${minutes}:${secs}`;
}

/* =========================================================
   OLD WOMAN'S LETTER — TWO-PAGE FLIPBOOK
========================================================= */

// ponytail: object-right / object-left pushes each page against the spine, so
// the two sheets meet in the middle instead of floating in their own half
function Page({ src, label, side, onAspect }) {
  return (
    <div className="h-full w-1/2 overflow-hidden bg-[#0d0703]">
      {src && (
        <img
          src={src}
          alt={label}
          draggable="false"
          onLoad={(event) =>
            onAspect?.(
              src,
              event.currentTarget.naturalWidth / event.currentTarget.naturalHeight
            )
          }
          className={`h-full w-full select-none object-contain ${
            side === "left" ? "object-right" : "object-left"
          }`}
        />
      )}
    </div>
  );
}

const FLIP_MS = 1100; // ponytail: one knob for the turn; keyframes read it too

// ponytail: hand-laced long stitch. Thin dull cord, never a striped tube —
// the jitter is a sine so it looks tied by hand without a table of values.
const STITCHES = Array.from({ length: 12 }, (_, i) => ({
  width: 7.4 + Math.sin(i * 2.3) * 1.1,
  tilt: Math.sin(i * 1.7) * 2.4,
  shift: Math.cos(i * 2.9) * 0.4,
  knot: 42 + Math.sin(i * 3.1) * 14,
}));

function Binding({ height }) {
  return (
    <div
      className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ height }}
    >
      {/* pages falling into the gutter */}
      <div className="absolute inset-y-0 left-1/2 w-[6vw] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(10,5,2,.7)_0%,rgba(10,5,2,.3)_50%,transparent_100%)]" />

      <div
        className="relative flex h-full flex-col justify-between"
        style={{ paddingBlock: height * 0.04 }}
      >
        {STITCHES.map((stitch, index) => (
          <div
            key={index}
            className="relative"
            style={{
              width: `${stitch.width}vw`,
              minWidth: "58px",
              transform: `translateY(${stitch.shift}vh) rotate(${stitch.tilt}deg)`,
            }}
          >
            {/* the cord itself — thin, dull, lit from above */}
            <div
              className="h-[0.55vh] min-h-[4px] w-full rounded-full shadow-[0_1px_2px_rgba(0,0,0,.8)]"
              style={{
                background:
                  "linear-gradient(to bottom, #8a7046 0%, #6a5330 45%, #42301a 75%, #241a0d 100%)",
              }}
            />

            {/* where it sinks into the gutter it goes dark */}
            <div className="absolute inset-y-0 left-1/2 h-full w-[26%] -translate-x-1/2 rounded-full bg-[#1a1208]/70" />

            {/* the wrap knot sits off-centre, as a tied one does */}
            <div
              className="absolute top-1/2 h-[1.05vh] min-h-[7px] w-[0.75vw] min-w-[6px] -translate-y-1/2 rounded-[45%] shadow-[0_1px_2px_rgba(0,0,0,.85)]"
              style={{
                left: `${stitch.knot}%`,
                background:
                  "linear-gradient(to bottom, #7d6440 0%, #523d22 55%, #241a0d 100%)",
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function LetterBook({ onClose, onFinish }) {
  const [spread, setSpread] = useState(0);
  const [flip, setFlip] = useState(null); // { dir: 1 | -1, going: boolean }
  const [aspects, setAspects] = useState({});
  const [viewport, setViewport] = useState(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }));

  useEffect(() => {
    const onResize = () =>
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const noteAspect = useCallback((src, aspect) => {
    setAspects((current) =>
      current[src] ? current : { ...current, [src]: aspect }
    );
  }, []);

  // the pages vary in aspect, so the lacing has to follow whatever object-contain
  // actually renders rather than the full viewport
  const renderedHeight = (src) => {
    const aspect = aspects[src];
    return aspect ? Math.min(viewport.h, viewport.w / 2 / aspect) : viewport.h;
  };

  const go = useCallback(
    (dir) => {
      if (flip) return;
      if (dir === 1 && spread + 2 >= LETTER_PAGES.length) {
        onFinish();
        return;
      }
      if (dir === -1 && spread === 0) return;
      setFlip({ dir, going: false });
    },
    [flip, onFinish, spread]
  );

  // start at the untransformed angle for one frame so the transition runs
  useEffect(() => {
    if (!flip || flip.going) return;
    const id = requestAnimationFrame(() =>
      setFlip((current) => current && { ...current, going: true })
    );
    return () => cancelAnimationFrame(id);
  }, [flip]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      }
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [go, onClose]);

  // pages that stay put; the flipping sheet covers whichever half is mid-turn
  const staticLeft = flip?.dir === -1 ? LETTER_PAGES[spread - 2] : LETTER_PAGES[spread];
  const staticRight = flip?.dir === 1 ? LETTER_PAGES[spread + 3] : LETTER_PAGES[spread + 1];

  const front = flip
    ? LETTER_PAGES[flip.dir === 1 ? spread + 1 : spread - 1]
    : null;
  const back = flip ? LETTER_PAGES[flip.dir === 1 ? spread + 2 : spread] : null;

  const angle = flip
    ? flip.dir === 1
      ? flip.going
        ? -180
        : 0
      : flip.going
      ? 0
      : -180
    : 0;

  const endFlip = () => {
    if (!flip) return;
    setSpread(spread + 2 * flip.dir);
    setFlip(null);
  };

  return (
    <div
      className="fixed inset-0 z-60 overflow-hidden bg-[#0d0703]"
      style={{ perspective: "2600px" }}
    >
      <style>{`
        @keyframes m15-page-sway {
          0%   { transform: skewY(0deg) translateZ(0); }
          30%  { transform: skewY(2.6deg) translateZ(28px); }
          60%  { transform: skewY(-2deg) translateZ(34px); }
          85%  { transform: skewY(.8deg) translateZ(10px); }
          100% { transform: skewY(0deg) translateZ(0); }
        }
        /* light rakes across the sheet as it stands up, then flattens out */
        @keyframes m15-page-shade {
          0%   { opacity: 0; }
          45%  { opacity: .55; }
          70%  { opacity: .35; }
          100% { opacity: 0; }
        }
      `}</style>

      <div className="flex h-full w-full">
        <Page src={staticLeft} label="Letter page" side="left" onAspect={noteAspect} />
        <Page src={staticRight} label="Letter page" side="right" onAspect={noteAspect} />
      </div>

      {/* FLIPPING SHEET */}
      {flip && (
        <div
          onTransitionEnd={endFlip}
          className="absolute inset-y-0 left-1/2 z-20 w-1/2"
          style={{
            transformStyle: "preserve-3d",
            transformOrigin: "left center",
            transform: `rotateY(${angle}deg)`,
            transition: `transform ${FLIP_MS}ms cubic-bezier(.42,.02,.35,1)`,
          }}
        >
          {/* sway: the sheet lifts, bends and settles while it swings */}
          <div
            className="absolute inset-0"
            style={{
              transformStyle: "preserve-3d",
              transformOrigin: "left center",
              animation: `m15-page-sway ${FLIP_MS}ms ease-in-out`,
            }}
          >
            <div
              className="absolute inset-0 shadow-[0_0_28px_rgba(0,0,0,.65)]"
              style={{ backfaceVisibility: "hidden" }}
            >
              <img
                src={front}
                alt=""
                draggable="false"
                className="h-full w-full select-none bg-[#0d0703] object-contain object-left"
              />
              <span
                className="pointer-events-none absolute inset-0 bg-linear-to-l from-black/70 via-black/20 to-transparent"
                style={{ animation: `m15-page-shade ${FLIP_MS}ms ease-in-out` }}
              />
            </div>

            <div
              className="absolute inset-0 shadow-[0_0_28px_rgba(0,0,0,.65)]"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <img
                src={back}
                alt=""
                draggable="false"
                className="h-full w-full select-none bg-[#0d0703] object-contain object-right"
              />
              <span
                className="pointer-events-none absolute inset-0 bg-linear-to-l from-transparent via-black/20 to-black/70"
                style={{ animation: `m15-page-shade ${FLIP_MS}ms ease-in-out` }}
              />
            </div>
          </div>
        </div>
      )}

      <Binding
        height={Math.min(renderedHeight(staticLeft), renderedHeight(staticRight))}
      />

      <div className="absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-4 border border-[#bd8442]/50 bg-[#1b0d05]/90 px-5 py-2.5 font-cinzel text-[11px] tracking-[.2em] text-[#cda66f] shadow-[0_10px_35px_rgba(0,0,0,.6)] backdrop-blur-sm">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={spread === 0}
          className="border border-[#815629] bg-[#2a1508] px-6 py-2 text-[#f1d09a] transition hover:bg-[#633812] disabled:opacity-30 disabled:hover:bg-[#2a1508]"
        >
          PREVIOUS
        </button>

        <span className="text-[#a8824f]">
          {spread + 1}–{Math.min(spread + 2, LETTER_PAGES.length)} / {LETTER_PAGES.length}
        </span>

        <button
          type="button"
          onClick={() => go(1)}
          className="border border-[#815629] bg-[#2a1508] px-6 py-2 text-[#f1d09a] transition hover:bg-[#633812]"
        >
          NEXT
        </button>
      </div>

      <p className="absolute top-4 left-1/2 z-40 -translate-x-1/2 font-cinzel text-[10px] tracking-[.3em] text-[#8d6841]">
        USE THE ARROW KEYS TO TURN THE PAGES
      </p>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function M15({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG15";
  const [scene, setScene] = useState(() => loadLocalSession()?.scene || "intro");
  const [showParchment, setShowParchment] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [board, setBoard] = useState(() => {
    const saved = loadLocalSession()?.board;
    return Array.isArray(saved) && saved.length === 9 ? saved : shuffleBoard();
  });
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || FIVE_MINUTES
  );
  const [timeLeft, setTimeLeft] = useState(timerDurationSeconds);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [showLetter, setShowLetter] = useState(false);

  const sessionInitRef = useRef(false);
  const startPostedRef = useRef(false);
  const endPostedRef = useRef(false);

  /* Server sync on mount: remaining time from startedAt, restore board/scene */
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const duration =
            game.timerSeconds || data.rules?.timerSeconds || FIVE_MINUTES;
          setTimerDurationSeconds(duration);

          const saved = loadLocalSession();

          // Only restore timer and resume puzzle if player previously started playing in this session
          if (saved?.started && !saved?.completed && game.startedAt) {
            startPostedRef.current = true;
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
            );
            const remaining = Math.max(0, duration - elapsed);
            setTimeLeft(remaining);
            if (remaining <= 0) {
              clearLocalSession();
              setStarted(true);
              setScene("puzzle");
              setGameOver(true);
              setShowLetter(true);
            } else {
              if (saved?.board) setBoard(saved.board);
              if (saved?.scene) setScene(saved.scene);
              setStarted(true);
            }
          }

          onSessionUpdate?.(game);
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId, onSessionUpdate]);

  /* Persist board + scene across reloads (timer itself comes from server startedAt) */
  useEffect(() => {
    if (!started || completed || gameOver) return;
    saveLocalSession({ board, scene, started: true });
  }, [board, scene, started, completed, gameOver]);

  /*
   * =======================================================
   * OPEN DRAWER
   * =======================================================
   */

  const openDrawer = () => {
    setScene("drawer");
    setShowParchment(true);
  };

  /*
   * =======================================================
   * CONTINUE TO PUZZLE
   * =======================================================
   */

  const continueToPuzzle = () => {
    setShowParchment(false);
    setScene("puzzle");
    // Show the rules first; the session and timer start once they are closed
    if (!started) setShowInstructions(true);
  };

  const closeInstructions = async () => {
    setShowInstructions(false);
    if (started) return;
    // Single backend hit: open the server session so the timer survives reloads
    if (!startPostedRef.current) {
      startPostedRef.current = true;
      // Starts the server clock now (once per session), so reloads and the
      // elapsed-time score exclude the time spent on the instructions.
      const game = await beginMinigame(minigameId);
      if (game) {
        if (game.timerSeconds) {
          setTimerDurationSeconds(game.timerSeconds);
          setTimeLeft((prev) => (started ? prev : game.timerSeconds));
        }
        onSessionUpdate?.(game);
      } else {
        startPostedRef.current = false;
      }
    }
    setStarted(true);
    saveLocalSession({ board, scene: "puzzle", started: true });
  };

  /*
   * =======================================================
   * RESET / SHUFFLE
   * =======================================================
   */

  const resetGame = useCallback(() => {
    clearLocalSession();
    setBoard(shuffleBoard());
    setTimeLeft(timerDurationSeconds);
    setStarted(false);
    setCompleted(false);
    setGameOver(false);
    setShowLetter(false);
    endPostedRef.current = false;
    startPostedRef.current = false;
  }, [timerDurationSeconds]);

  /* Record win / loss on the server only after letter is played or player continues */
  const recordCompletion = useCallback(
    async (won) => {
      if (endPostedRef.current) return;
      endPostedRef.current = true;
      clearLocalSession();
      try {
        const timeTaken = won
          ? Math.max(0, timerDurationSeconds - timeLeft)
          : timerDurationSeconds;
        const { data } = await api.post("/minigames/complete", {
          minigameId,
          won,
          retries: 0,
          hintsUsed: 0,
          timeTakenSeconds: timeTaken,
        });
        if (data?.game) {
          onSessionUpdate?.(data.game);
        }
      } catch (err) {
        console.warn("Could not record completion on server:", err);
      }
    },
    [minigameId, timerDurationSeconds, timeLeft, onSessionUpdate]
  );

  const handleContinue = useCallback(
    async (won) => {
      await recordCompletion(won);
      if (onComplete) {
        onComplete(won);
      } else {
        resetGame();
      }
    },
    [recordCompletion, onComplete, resetGame]
  );

  /*
   * =======================================================
   * MOVE TILE
   * =======================================================
   */

  const finishLetter = useCallback(async () => {
    setShowLetter(false);
    const won = completed && !gameOver;
    await handleContinue(won);
  }, [completed, gameOver, handleContinue]);

  const moveTile = useCallback(
    (index) => {
      if (completed || gameOver) return;

      const emptyIndex = board.indexOf(0);

      if (!getNeighbors(emptyIndex).includes(index)) {
        return;
      }

      if (!started) {
        setStarted(true);
        saveLocalSession({ board, scene: "puzzle" });
        // Fallback: puzzle entered without a server session (e.g. failed start)
        if (!startPostedRef.current) {
          startPostedRef.current = true;
          api
            .post("/minigames/start", { minigameId })
            .then(({ data }) => onSessionUpdate?.(data.game))
            .catch((err) => {
              console.warn("Could not start minigame on server:", err);
              startPostedRef.current = false;
            });
        }
      }

      setBoard((currentBoard) => {
        const nextBoard = [...currentBoard];

        [nextBoard[index], nextBoard[emptyIndex]] = [
          nextBoard[emptyIndex],
          nextBoard[index],
        ];

        if (isSolved(nextBoard)) {
          setCompleted(true);
          setShowLetter(true);
        }

        return nextBoard;
      });
    },
    [board, completed, gameOver, started, minigameId, onSessionUpdate]
  );

  /*
   * =======================================================
   * COUNTDOWN TIMER
   * =======================================================
   */

  useEffect(() => {
    if (!started || completed || gameOver || scene !== "puzzle") {
      return undefined;
    }

    const timer = setInterval(() => {
      setTimeLeft((currentTime) => {
        if (currentTime <= 1) {
          clearInterval(timer);
          setGameOver(true);
          setShowLetter(true);
          return 0;
        }
        return currentTime - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [started, completed, gameOver, scene]);

  /*
   * =======================================================
   * KEYBOARD CONTROLS
   * =======================================================
   */

  useEffect(() => {
    if (scene !== "puzzle") return;

    const handleKeyDown = (event) => {
      if (completed || gameOver) return;

      const empty = board.indexOf(0);

      const row = Math.floor(empty / 3);
      const col = empty % 3;

      let target = null;

      if (event.key === "ArrowUp" && row < 2) {
        target = empty + 3;
      }

      if (event.key === "ArrowDown" && row > 0) {
        target = empty - 3;
      }

      if (event.key === "ArrowLeft" && col < 2) {
        target = empty + 1;
      }

      if (event.key === "ArrowRight" && col > 0) {
        target = empty - 1;
      }

      if (target !== null) {
        event.preventDefault();
        moveTile(target);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [board, completed, gameOver, moveTile, scene]);

  /*
   * =======================================================
   * INTRO / CLOSED DRAWER
   * =======================================================
   */

  if (scene === "intro") {
    return (
      <div className="relative h-screen w-full overflow-hidden bg-black">
        <img
          src={overallSetting}
          alt="Ancient box"
          draggable="false"
          className="absolute inset-0 h-full w-full select-none object-cover"
        />

        <div className="pointer-events-none absolute inset-0 bg-black/[0.05]" />

        {/* PRECISE DRAWER FACE HOTSPOT (PARALLELOGRAM) */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full z-20 cursor-pointer"
          onClick={openDrawer}
          aria-label="Open drawer"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") openDrawer();
          }}
        >
          <polygon
            points="28.5,66.2 50.2,81.5 50.2,94.2 28.5,78.8"
            className="fill-transparent stroke-transparent transition-all duration-300 hover:fill-[#d79c4e]/25 hover:stroke-[#d79c4e]/70"
          />
        </svg>

        {/* BOTTOM INSTRUCTION */}
        <div className="absolute bottom-7 left-1/2 z-20 -translate-x-1/2 border border-[#c18b48]/40 bg-[#160b05]/70 px-5 py-2.5 text-center text-[10px] tracking-[.18em] text-[#d2ac73] shadow-[0_5px_20px_rgba(0,0,0,.45)] pointer-events-none">
          CLICK THE DRAWER TO BEGIN
        </div>
      </div>
    );
  }

  /*
   * =======================================================
   * DRAWER OPEN SCREEN
   * =======================================================
   */

  if (scene === "drawer") {
    return (
      <div className="relative h-screen w-full overflow-hidden bg-black">
        <img
          src={drawerOpen}
          alt="Ancient box with drawer open"
          draggable="false"
          className="absolute inset-0 h-full w-full select-none object-cover"
        />

        <div className="pointer-events-none absolute inset-0 bg-black/[0.08]" />

        {/* PARCHMENT */}
        {showParchment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6 backdrop-blur-[2px]">
            <div className="relative max-h-[88vh] max-w-[850px] overflow-hidden shadow-[0_25px_90px_rgba(0,0,0,.85)]">
              <img
                src={codeParchment}
                alt="Number to code parchment"
                draggable="false"
                className="block max-h-[78vh] w-auto max-w-[90vw] object-contain"
              />

              {/* CONTINUE BUTTON */}
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
                <button
                  type="button"
                  onClick={continueToPuzzle}
                  className="border border-[#d09a50] bg-[#2a1508]/95 px-8 py-3 text-xs tracking-[.2em] text-[#f1d09a] shadow-[0_8px_25px_rgba(0,0,0,.6)] transition-all duration-200 hover:bg-[#633812] hover:scale-[1.03]"
                >
                  CONTINUE TO PUZZLE
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /*
   * =======================================================
   * NORMAL 2D SLIDING PUZZLE
   * =======================================================
   */

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black text-[#f0d19a]">
      {/* BACKGROUND */}
      <img
        src={emptyTopSymbolsSheet}
        alt="Ancient box with empty top and symbol sheet"
        draggable="false"
        className="absolute inset-0 h-full w-full select-none object-cover"
      />

      {/* Overlay */}
      <div className="pointer-events-none absolute inset-0 bg-black/[0.04]" />

      {/* HUD - 5 MINUTE COUNTDOWN TIMER */}
      <div className="absolute right-6 top-5 z-20 sm:right-10 sm:top-7">
        <div className="border border-[#b77d3d]/60 bg-[#180c05]/80 px-6 py-3 shadow-[0_10px_35px_rgba(0,0,0,.5)]">
          <div className="text-center">
            <p className="text-[8px] tracking-[.25em] text-[#997142]">TIME REMAINING</p>
            <p className={`font-mono text-xl ${timeLeft <= 30 ? "text-red-500 animate-pulse" : "text-[#e9c583]"}`}>
              {formatTime(timeLeft)}
            </p>
          </div>
        </div>
      </div>

      {/* PERFECTLY ALIGNED PUZZLE AREA */}
      <div className="absolute z-10 left-[11.7%] top-[13.8%] w-[38%] h-[67.5%] flex items-center justify-center portrait:left-[17%] portrait:w-[76%]">
        <div className="w-full h-full aspect-square border border-[#70441e]/80 bg-[#080403]/90 p-1.5 rounded-sm shadow-[inset_0_0_20px_rgba(0,0,0,0.9)] portrait:h-auto portrait:max-h-full">
          {/* 3x3 BOARD */}
          <div className="grid grid-cols-3 gap-1.5 w-full h-full">
            {board.map((tile, index) => {
              if (tile === 0) {
                return (
                  <div
                    key="empty"
                    className="w-full h-full rounded-sm border border-[#3d2412] bg-[#090503] shadow-[inset_0_0_25px_rgba(0,0,0,.85)]"
                  />
                );
              }

              const emptyIndex = board.indexOf(0);
              const movable = getNeighbors(emptyIndex).includes(index);

              return (
                <button
                  key={tile}
                  type="button"
                  onClick={() => moveTile(index)}
                  disabled={!movable || completed || gameOver}
                  className={`relative w-full h-full overflow-hidden rounded-sm border border-[#9b6129] bg-[#3b1d0c] shadow-[0_4px_8px_rgba(0,0,0,.5)] transition-all duration-150 ${
                    movable && !gameOver
                      ? "cursor-pointer hover:scale-[1.015] hover:brightness-110"
                      : "cursor-default"
                  }`}
                >
                  <img
                    src={TILES[tile]}
                    alt={`Symbol ${tile}`}
                    draggable="false"
                    className="absolute inset-0 h-full w-full select-none object-cover"
                  />

                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-black/[0.32]" />

                  <span className="pointer-events-none absolute inset-[2px] border border-[#e1a353]/25" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM LEFT CONTROLS */}
      <div className="absolute bottom-6 left-6 z-20 sm:bottom-9 sm:left-10">
        <button
          type="button"
          onClick={() => setShowInstructions(true)}
          className="border border-[#815629] bg-[#160a04]/90 px-7 py-2.5 text-xs tracking-[.16em] text-[#cda66f] transition hover:bg-[#2e1709]"
        >
          INSTRUCTIONS
        </button>
      </div>

      {/* INSTRUCTIONS MODAL */}
      {showInstructions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-5 backdrop-blur-sm"
          onClick={() => closeInstructions()}
        >
          <div
            className="w-full max-w-lg border border-[#bd8442] bg-[#1b0d05] p-8 shadow-[0_30px_100px_rgba(0,0,0,.8)]"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="font-serif text-3xl text-[#f0d09b]">
              Instructions
            </h2>

            <div className="mt-6 space-y-4 text-sm leading-7 text-[#c3a47a]">
              <p>Restore the eight sacred symbols to their original positions before time runs out.</p>

              {/* GOAL LAYOUT */}
              <div>
                <p className="text-[10px] tracking-[.25em] text-[#d29b54]">SOLVE IT LIKE THIS</p>
                <div className="mx-auto mt-3 grid w-fit grid-cols-3 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((tile) => (
                    <div key={tile} className="relative h-14 w-14 overflow-hidden border border-[#9b6129] bg-[#3b1d0c]">
                      <img src={TILES[tile]} alt={`Symbol ${tile}`} draggable="false" className="absolute inset-0 h-full w-full select-none object-cover" />
                      <span className="absolute left-1 top-0.5 font-mono text-[11px] font-bold text-[#f1d09a] [text-shadow:0_1px_3px_rgba(0,0,0,.9)]">
                        {tile}
                      </span>
                    </div>
                  ))}
                  <div className="h-14 w-14 border border-[#3d2412] bg-[#090503] shadow-[inset_0_0_15px_rgba(0,0,0,.85)]" />
                </div>
                <p className="mt-2 text-center font-mono text-xs tracking-[.2em] text-[#8d6841]">1 2 3 / 4 5 6 / 7 8 ☐</p>
              </div>

              <p>A symbol can move only when it is directly beside the empty space.</p>
              <p>Click a symbol to slide it into the empty position.</p>
              <p>You can also use the arrow keys to control the puzzle.</p>
              <p>Solve the puzzle before the timer ends. The timer starts when you press START.</p>
            </div>

            <button
              type="button"
              onClick={() => closeInstructions()}
              className="mt-7 w-full border border-[#bd8442] bg-[#6d3f17] px-6 py-3 text-xs tracking-[.2em] text-[#f1d29b] transition hover:bg-[#8a501d]"
            >
              {started ? "CLOSE" : "START"}
            </button>
          </div>
        </div>
      )}

      {/* WIN SCREEN — final solution backdrop + win message */}
      {completed && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black">
          <img
            src={finalSolution}
            alt="Restored box with symbols in place"
            draggable="false"
            className="absolute inset-0 h-full w-full select-none object-cover"
          />

          <div className="pointer-events-none absolute inset-0 bg-black/45" />

          <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="text-[10px] tracking-[.35em] text-[#d29b54]">
              RESTORATION COMPLETE
            </p>

            <h2 className="mt-3 font-serif text-4xl text-[#f2d49e] [text-shadow:0_2px_12px_rgba(0,0,0,.9)]">
              The Box Has Been Restored
            </h2>

            <p className="mt-4 max-w-md text-sm leading-6 text-[#e8cfa0] [text-shadow:0_1px_8px_rgba(0,0,0,.9)]">
              The eight symbols have returned to their rightful positions.
            </p>

            <div className="mt-6">
              <p className="text-[8px] tracking-[.25em] text-[#8d6841]">TIME REMAINING</p>
              <p className="font-mono text-2xl text-[#e4bb76] [text-shadow:0_1px_8px_rgba(0,0,0,.9)]">{formatTime(timeLeft)}</p>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLetter(true)}
                className="border border-[#cf9447] bg-[#2a1508]/95 px-9 py-3 text-xs tracking-[.2em] text-[#f2d39d] transition hover:bg-[#633812]"
              >
                READ THE LETTER
              </button>

              <button
                type="button"
                onClick={() => handleContinue(true)}
                className="border border-[#cf9447] bg-[#704017]/95 px-9 py-3 text-xs tracking-[.2em] text-[#f2d39d] transition hover:bg-[#8c531e]"
              >
                {onComplete ? "CONTINUE" : "PLAY AGAIN"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOSE SCREEN — empty box backdrop + lose message, then the fail path */}
      {gameOver && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black">
          <img
            src={emptyTopSymbolsSheet}
            alt="Empty box with scattered symbols"
            draggable="false"
            className="absolute inset-0 h-full w-full select-none object-cover"
          />

          <div className="pointer-events-none absolute inset-0 bg-black/45" />

          <div className="relative z-10 flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="text-[10px] tracking-[.35em] text-[#d25454]">
              TIME HAS EXPIRED
            </p>

            <h2 className="mt-3 font-serif text-4xl text-[#f29e9e] [text-shadow:0_2px_12px_rgba(0,0,0,.9)]">
              Restoration Failed
            </h2>

            <p className="mt-4 max-w-md text-sm leading-6 text-[#e0a3a3] [text-shadow:0_1px_8px_rgba(0,0,0,.9)]">
              You ran out of time before the ancient box could be restored.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLetter(true)}
                className="border border-[#a83737] bg-[#2a0d0d]/95 px-9 py-3 text-xs tracking-[.2em] text-[#f29d9d] transition hover:bg-[#4a1515]"
              >
                READ THE LETTER
              </button>

              {/* <button
                type="button"
                onClick={() => handleContinue(false)}
                className="border border-[#a83737] bg-[#5c1919] px-9 py-3 text-xs tracking-[.2em] text-[#f29d9d] transition hover:bg-[#7a2222]"
              >
                {onComplete ? "CONTINUE" : "TRY AGAIN"}
              </button> */}
            </div>
          </div>
        </div>
      )}

      {/* OLD WOMAN'S LETTER */}
      {showLetter && (
        <LetterBook
          onClose={() => setShowLetter(false)}
          onFinish={finishLetter}
        />
      )}
    </div>
  );
}