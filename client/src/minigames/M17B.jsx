import { useEffect, useMemo, useRef, useState } from "react";
import { useMinigameOutcome } from "../useMinigameOutcome";
import MinigameEndCard from "../components/MinigameEndCard.jsx";
import { api } from "../lib/api.js";
import { beginMinigame } from "../lib/beginMinigame.js";

import assetMap from "../story/cloudinaryAssetMap.json";

const backgroundImage = assetMap["assets/M17B/M17B_background.png"] || assetMap["M17B/M17B_background.png"];
const boardImage = assetMap["assets/M17B/M17B_board.png"] || assetMap["M17B/M17B_board.png"];
const lotusImage = assetMap["assets/M17B/M17B_lotus.png"] || assetMap["M17B/M17B_lotus.png"];
const swordsImage = assetMap["assets/M17B/M17B_swords.png"] || assetMap["M17B/M17B_swords.png"];

const SIZE = 7;
const TIMER_SECONDS = 5 * 60;

const STORAGE_KEY = "m17b_lotus_session";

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

/*
  Region of every cell, matching M17B_board.png:
  P purple moon, O tan sun, B blue wave, G green tree,
  W fleur-de-lis tile, R red peacock, Y pink border.
*/
const board = [
  ["P", "P", "P", "O", "O", "O", "O"],
  ["P", "P", "P", "P", "B", "B", "O"],
  ["P", "P", "P", "B", "B", "B", "O"],
  ["P", "P", "G", "W", "B", "R", "O"],
  ["P", "G", "G", "G", "R", "R", "O"],
  ["P", "G", "G", "R", "R", "R", "O"],
  ["P", "Y", "Y", "Y", "Y", "Y", "Y"],
];

/*
  Cell states, as in LinkedIn Queens:
  EMPTY → SWORDS (the player's "X" note) → LOTUS (the queen) → EMPTY
*/
const EMPTY = 0;
const SWORDS = 1;
const LOTUS = 2;

const emptyCells = () =>
  Array.from({ length: SIZE }, () => Array(SIZE).fill(EMPTY));

const nextState = (state) => (state + 1) % 3;

// Undo steps kept (and saved with the board); older ones are dropped.
const MAX_UNDO = 100;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(
    2,
    "0"
  )}`;
}

function getCellBorders(row, col) {
  const current = board[row][col];

  const borders = {};

  if (row === 0 || board[row - 1][col] !== current) {
    borders.borderTop = "3px solid rgba(31, 20, 12, 0.95)";
  } else {
    borders.borderTop = "1px solid rgba(30, 20, 12, 0.5)";
  }

  if (row === SIZE - 1 || board[row + 1][col] !== current) {
    borders.borderBottom = "3px solid rgba(31, 20, 12, 0.95)";
  } else {
    borders.borderBottom = "1px solid rgba(30, 20, 12, 0.5)";
  }

  if (col === 0 || board[row][col - 1] !== current) {
    borders.borderLeft = "3px solid rgba(31, 20, 12, 0.95)";
  } else {
    borders.borderLeft = "1px solid rgba(30, 20, 12, 0.5)";
  }

  if (col === SIZE - 1 || board[row][col + 1] !== current) {
    borders.borderRight = "3px solid rgba(31, 20, 12, 0.95)";
  } else {
    borders.borderRight = "1px solid rgba(30, 20, 12, 0.5)";
  }

  return borders;
}

/*
  Any move is allowed; clashes are shown instead of blocked.
  Returns the lotuses that break a rule, and the row, column
  or realm cells to stripe red because they hold two lotuses.
*/
function findConflicts(cells) {
  const lotuses = [];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (cells[r][c] === LOTUS) lotuses.push([r, c]);
    }
  }

  const clashing = new Set();
  const striped = new Set();

  const stripe = (test) => {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (test(r, c)) striped.add(`${r}-${c}`);
      }
    }
  };

  for (let i = 0; i < lotuses.length; i++) {
    for (let j = i + 1; j < lotuses.length; j++) {
      const [r1, c1] = lotuses[i];
      const [r2, c2] = lotuses[j];
      const sameRow = r1 === r2;
      const sameCol = c1 === c2;
      const sameRealm = board[r1][c1] === board[r2][c2];
      const touching =
        Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1;

      if (!sameRow && !sameCol && !sameRealm && !touching) continue;

      clashing.add(`${r1}-${c1}`);
      clashing.add(`${r2}-${c2}`);

      if (sameRow) stripe((r) => r === r1);
      if (sameCol) stripe((_, c) => c === c1);
      if (sameRealm) stripe((r, c) => board[r][c] === board[r1][c1]);
    }
  }

  return { lotusCount: lotuses.length, clashing, striped };
}

const isSolved = (cells) => {
  const { lotusCount, clashing } = findConflicts(cells);
  return lotusCount === SIZE && clashing.size === 0;
};

const CLASH_STRIPES =
  "repeating-linear-gradient(45deg, rgba(190,40,30,0.38) 0 5px, transparent 5px 11px)";

export default function M17B({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG17B";
  const [cells, setCells] = useState(emptyCells);
  const [history, setHistory] = useState([]);

  /*
    Active drag: { pointerId, start, last, mode, before, moved, crossed }.
    mode "mark" lays swords on empty cells, "erase" lifts them, null
    (started on a lotus) changes nothing. Only one pointer drags at a time.
  */
  const dragRef = useRef(null);

  // Set when a drag crosses into another cell, so the click the browser
  // fires on release is not taken as a tap on the starting cell.
  const suppressClickRef = useRef(false);

  // The timer re-renders every second; only rescan when the board changes.
  const conflicts = useMemo(() => findConflicts(cells), [cells]);

  const [gameStarted, setGameStarted] = useState(false);
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || TIMER_SECONDS
  );
  const [timeLeft, setTimeLeft] = useState(
    session?.timerSeconds || TIMER_SECONDS
  );
  const [gameComplete, setGameComplete] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retries, setRetries] = useState(session?.retries ?? 0);
  const [skipped, setSkipped] = useState(false);

  const outcome = useMemo(() => {
    if (skipped) {
      return { won: false, skipped: true, retries, timeTakenSeconds: timerDurationSeconds - timeLeft };
    }
    if (gameComplete) {
      return { won: true, retries, timeTakenSeconds: timerDurationSeconds - timeLeft };
    }
    if (failed) {
      return { won: false, retries, timeTakenSeconds: timerDurationSeconds };
    }
    return null;
  }, [skipped, gameComplete, failed, retries, timeLeft, timerDurationSeconds]);

  useMinigameOutcome(outcome, onComplete);

  const sessionInitRef = useRef(false);
  const endPostedRef = useRef(false);

  /* Authoritative sync once (StrictMode-safe): server timer via startedAt,
     retries from server, board from sessionStorage. Skips instructions on reload. */
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (!data?.game) return;
        const game = data.game;
        const total = game.timerSeconds || data.rules?.timerSeconds || TIMER_SECONDS;
        setTimerDurationSeconds(total);
        if (game.retries !== undefined) setRetries(game.retries);

        if (game.completed) {
          clearLocalSession();
          setGameStarted(true);
          endPostedRef.current = true;
          if (game.won) setGameComplete(true);
          else if (game.skipped) setSkipped(true);
          else setFailed(true);
          return;
        }

        // The loader's session only allocates; begunAt (Start pressed) or a
        // saved board marks a returning player. Otherwise keep the instructions up.
        if (game.startedAt && (game.begunAt || loadLocalSession())) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
          );
          const remaining = Math.max(0, total - elapsed);
          setTimeLeft(remaining);
          if (remaining <= 0) {
            clearLocalSession();
            setGameStarted(true);
            setFailed(true);
          } else {
            const saved = loadLocalSession();
            if (saved && Array.isArray(saved.cells) && saved.cells.length === SIZE) {
              setCells(saved.cells);
            }
            if (Array.isArray(saved?.history)) setHistory(saved.history);
            if (typeof saved?.retries === "number") setRetries(game.retries ?? saved.retries);
            // Backend says started -> skip instructions, resume timer
            setGameStarted(true);
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId]);

  /* Persist board locally (timer stays server-authoritative via startedAt) */
  useEffect(() => {
    if (!gameStarted || gameComplete || failed || skipped) return;
    saveLocalSession({ cells, history, retries });
  }, [gameStarted, gameComplete, failed, skipped, cells, history, retries]);

  /* Loss: timer expiry posts once */
  useEffect(() => {
    if (!failed || endPostedRef.current) return;
    endPostedRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", { minigameId, won: false, retries })
      .catch((err) => {
        console.warn("Could not record loss on server:", err);
      });
  }, [failed, minigameId, retries]);

  useEffect(() => {
    if (gameComplete && onComplete) {
      const timer = setTimeout(() => {
        onComplete(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [gameComplete, onComplete]);

  /* =========================================================
     LOCK PAGE SCROLL
     ========================================================= */

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, []);

  /* =========================================================
     TIMER
     ========================================================= */

  useEffect(() => {
    if (!gameStarted || gameComplete || failed || skipped) return;

    const timer = setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          setFailed(true);
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, gameComplete, failed, skipped]);

  const startGame = async () => {
    setGameStarted(true);
    // Starts the server clock now (once per session), so the countdown and the
    // elapsed-time score exclude the time spent on the instructions.
    const game = await beginMinigame(minigameId);
    if (game) {
      const total = game.timerSeconds || timerDurationSeconds;
      setTimerDurationSeconds(total);
      if (game.retries !== undefined) setRetries(game.retries);
      if (game.startedAt) {
        const elapsed = Math.max(
          0,
          Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
        );
        setTimeLeft(Math.max(0, total - elapsed));
      } else {
        setTimeLeft(total);
      }
      onSessionUpdate?.(game);
    }
    saveLocalSession({ cells, history, retries });
  };

  const handleSkip = async () => {
    if (gameComplete || failed || skipped) return;
    setSkipped(true);
    clearLocalSession();
    try {
      await api.post("/minigames/skip", { minigameId });
    } catch (err) {
      console.warn("Could not skip minigame on server:", err);
    }
  };

  /* =========================================================
     MOVES (LinkedIn Queens style)
     ---------------------------------------------------------
     Tap:  empty → swords → lotus → empty. Nothing is blocked;
           clashing lotuses are shown in red instead.
     Drag: starting on an empty cell lays swords on every empty
           cell crossed; starting on swords lifts them.
     ========================================================= */

  const locked = !gameStarted || gameComplete || failed || skipped;

  const pushHistory = (before) =>
    setHistory((previous) => [...previous, before].slice(-MAX_UNDO));

  const recordWin = () => {
    clearLocalSession();
    const timeTaken = timerDurationSeconds - timeLeft;
    api
      .post("/minigames/complete", { minigameId, won: true, retries, timeTakenSeconds: timeTaken })
      .catch((err) => {
        console.warn("Could not record win on server:", err);
      });
    endPostedRef.current = true;
    setGameComplete(true);
  };

  // Only a tap can place a lotus, so only a tap can complete the board.
  const cycleCell = (row, col) => {
    if (locked) return;

    const next = cells.map((r) => [...r]);
    next[row][col] = nextState(next[row][col]);

    pushHistory(cells);
    setCells(next);

    if (isSolved(next)) recordWin();
  };

  // Cells on the straight line from one cell to another (both included), so a
  // fast drag that skips cells between two pointermove events still covers them.
  const cellsBetween = ([r0, c0], [r1, c1]) => {
    const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    const line = [];

    for (let i = 0; i <= steps; i++) {
      const t = steps === 0 ? 0 : i / steps;
      line.push([Math.round(r0 + (r1 - r0) * t), Math.round(c0 + (c1 - c0) * t)]);
    }

    return line;
  };

  const dragOver = (row, col) => {
    const drag = dragRef.current;
    if (!drag?.mode) return;

    const from = drag.mode === "mark" ? EMPTY : SWORDS;
    const to = drag.mode === "mark" ? SWORDS : EMPTY;

    // The path from the last cell includes the cell the drag began on.
    const targets = cellsBetween(drag.last, [row, col]);

    setCells((previous) => {
      let next = previous;

      targets.forEach(([r, c]) => {
        if (next[r][c] !== from) return;
        if (next === previous) next = previous.map((line) => [...line]);
        next[r][c] = to;
      });

      return next;
    });

    if (!drag.moved) {
      drag.moved = true;
      pushHistory(drag.before);
    }

    drag.last = [row, col];
  };

  const cellFromPoint = (x, y) => {
    const element = document
      .elementFromPoint(x, y)
      ?.closest("[data-cell]");

    if (!element) return null;

    return element.dataset.cell.split("-").map(Number);
  };

  const handlePointerDown = (event, row, col) => {
    // A new press starts fresh; a leftover flag must not eat this tap.
    suppressClickRef.current = false;

    if (locked) return;
    if (event.button !== undefined && event.button !== 0) return;
    // One drag at a time: a second finger must not replace the first
    // finger's drag (and its undo snapshot).
    if (!event.isPrimary || dragRef.current) return;

    const state = cells[row][col];

    dragRef.current = {
      pointerId: event.pointerId,
      start: [row, col],
      last: [row, col],
      mode:
        state === EMPTY ? "mark" : state === SWORDS ? "erase" : null,
      before: cells,
      moved: false,
      crossed: false,
    };
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;

    // Time ran out (or the game ended) mid-drag: stop painting.
    if (locked) {
      dragRef.current = null;
      return;
    }

    const cell = cellFromPoint(event.clientX, event.clientY);
    if (!cell) return;

    const [row, col] = cell;
    const [lastRow, lastCol] = drag.last;

    if (row === lastRow && col === lastCol) return;

    // Once the pointer leaves its first cell this is a drag, not a tap,
    // even when it began on a lotus and paints nothing.
    drag.crossed = true;
    dragOver(row, col);
  };

  const endDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;

    dragRef.current = null;

    if (drag.crossed) {
      // The browser fires click right after pointerup, in the same task;
      // clear the flag afterwards in case no click follows.
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  };

  // Every tap (mouse, touch, or Enter / Space on a focused cell) arrives as a
  // click. Drags only paint swords; only a tap can place a lotus.
  const handleCellClick = (row, col) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    cycleCell(row, col);
  };

  const undo = () => {
    if (!history.length || locked) return;

    setCells(history[history.length - 1]);
    setHistory((previous) => previous.slice(0, -1));
  };

  /* =========================================================
     RESET
     ========================================================= */

  const resetGame = async () => {
    if (!gameStarted || gameComplete || failed || skipped) return;
    dragRef.current = null;
    setCells(emptyCells());
    setHistory([]);

    const next = retries + 1;
    setRetries(next);
    setGameComplete(false);

    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) setRetries(data.retries);
      onSessionUpdate?.({ retries: data?.retries ?? next });
    } catch (err) {
      console.warn("Could not record reset on server:", err);
    }
  };

  /* =========================================================
     INSTRUCTIONS SCREEN
     ========================================================= */

  if (!gameStarted) {
    return (
      <div
        className="
          fixed
          inset-0
          w-full
          overflow-hidden
          flex
          items-center
          justify-center
          p-3
        "
        style={{
          backgroundImage: `url(${backgroundImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div
          className="
            absolute
            inset-0
            bg-black/25
            pointer-events-none
          "
        />

        <div
          className="
            relative
            z-10
            w-[min(92vw,440px)]
            rounded-[10px]
            p-5
            sm:p-7
            border-[3px]
            border-[#7B5529]
            shadow-[0_15px_50px_rgba(0,0,0,0.65)]
          "
          style={{
            background:
              "linear-gradient(145deg, rgba(49,28,16,0.96), rgba(30,18,11,0.97))",
          }}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="h-[2px] flex-1 bg-[#A67A3F]" />

            <div className="text-[#D8A957] text-[16px]">
              ✦
            </div>

            <div className="h-[2px] flex-1 bg-[#A67A3F]" />
          </div>

          <div className="text-center">
            <div
              className="
                text-[10px]
                sm:text-[11px]
                tracking-[0.3em]
                uppercase
                font-semibold
                text-[#D7B273]
              "
            >
              The Royal Archive
            </div>

            <h1
              className="
                mt-1
                text-[27px]
                sm:text-[31px]
                font-serif
                font-bold
                text-[#F0D39A]
                tracking-wide
              "
            >
              The Lotus Trial
            </h1>

            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="text-[#B98A4B]">
                ❦
              </span>

              <span
                className="
                  text-[11px]
                  italic
                  text-[#C9A873]
                  font-serif
                "
              >
                A Trial of the Seven Realms
              </span>

              <span className="text-[#B98A4B]">
                ❦
              </span>
            </div>
          </div>

          <div className="flex justify-center mt-4 mb-3">
            <img
              src={lotusImage}
              alt="Golden lotus"
              className="
                w-[65px]
                h-[65px]
                object-contain
                mix-blend-screen
                drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]
              "
            />
          </div>

          <div
            className="
              p-4
              rounded-[6px]
              border
              border-[#8D6636]
              bg-[#3A2415]/80
            "
          >
            <div
              className="
                text-center
                font-serif
                font-bold
                text-[17px]
                text-[#E4C78F]
                mb-3
              "
            >
              ⚜ Game Instructions ⚜
            </div>

            <div
              className="
                text-[13px]
                sm:text-[14px]
                leading-relaxed
                text-[#D8C09A]
                font-serif
              "
            >
              <p className="mb-2">
                <b className="text-[#E8C887]">
                  ✦
                </b>{" "}
                Find <b>one lotus in every row</b>.
              </p>

              <p className="mb-2">
                <b className="text-[#E8C887]">
                  ✦
                </b>{" "}
                Find <b>one lotus in every column</b>.
              </p>

              <p className="mb-2">
                <b className="text-[#E8C887]">
                  ✦
                </b>{" "}
                Find <b>one lotus in every realm</b>.
              </p>

              <p className="mb-2">
                <b className="text-[#E8C887]">
                  ⚔
                </b>{" "}
                Lotuses <b>cannot touch each other</b>,
                even diagonally.
              </p>

              <p>
                <b className="text-[#E8C887]">
                  ✦
                </b>{" "}
                Tap once for{" "}
                <b className="text-[#E8C887]">
                  crossed swords
                </b>{" "}
                (a tile you have ruled out), twice for a{" "}
                <b className="text-[#E8C887]">
                  lotus
                </b>
                , and again to clear it.
              </p>

              <p className="mt-2">
                <b className="text-[#E8C887]">
                  ✦
                </b>{" "}
                Drag across tiles to lay swords on many at
                once. Lotuses that break a rule glow{" "}
                <b className="text-[#E07A62]">red</b>.
              </p>
            </div>
          </div>

          <div
            className="
              mt-4
              text-center
              text-[12px]
              italic
              text-[#BFA06D]
              font-serif
            "
          >
            Restore the seven sacred lotuses and unlock
            the ancient realm.
          </div>

          <button
            type="button"
            onClick={startGame}
            className="
              w-full
              mt-5
              py-3
              rounded-[5px]
              border-2
              border-[#A77A3C]
              bg-gradient-to-b
              from-[#9A6D32]
              to-[#67451F]
              text-[#F6E4BB]
              font-serif
              font-bold
              text-[17px]
              tracking-wide
              shadow-[0_5px_12px_rgba(0,0,0,0.4)]
              hover:brightness-110
              active:scale-95
              transition
            "
          >
            ✦ &nbsp; Enter the Trial &nbsp; ✦
          </button>

          <div className="flex items-center gap-3 mt-5">
            <div className="h-[2px] flex-1 bg-[#8A6032]" />

            <div className="text-[#C1914B] text-[12px]">
              ❧
            </div>

            <div className="h-[2px] flex-1 bg-[#8A6032]" />
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     GAME SCREEN
     ========================================================= */

  return (
    <div
      className="
        fixed
        inset-0
        w-full
        overflow-hidden
        flex
        items-center
        justify-center
      "
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div
        className="
          absolute
          inset-0
          bg-black/20
          pointer-events-none
        "
      />

      {/* MAIN GAME PANEL */}

      <div
        className="
          relative
          z-10
          h-[96vh]
          max-h-[96vh]
          w-[min(94vw,650px)]
          flex
          flex-col
          justify-center
          overflow-hidden
          rounded-[10px]
          px-3
          py-3
          sm:px-5
          sm:py-4
          border-[3px]
          border-[#70491F]
          shadow-[0_15px_50px_rgba(0,0,0,0.65)]
        "
        style={{
          background:
            "linear-gradient(145deg, rgba(47,27,15,0.94), rgba(27,16,9,0.96))",
        }}
      >
        {/* TOP ORNAMENT */}

        <div className="flex items-center gap-3 mb-2 shrink-0">
          <div className="h-[2px] flex-1 bg-[#8D6030]" />

          <div className="text-[#C5944E] text-[14px]">
            ✦
          </div>

          <div className="h-[2px] flex-1 bg-[#8D6030]" />
        </div>

        {/* HEADER */}

        <div className="text-center mb-2 shrink-0">
          <div
            className="
              text-[9px]
              sm:text-[10px]
              tracking-[0.3em]
              uppercase
              font-semibold
              text-[#C69A58]
            "
          >
            The Royal Archive
          </div>

          <div
            className="
              mt-0.5
              text-[22px]
              sm:text-[27px]
              font-serif
              font-bold
              text-[#E5C68B]
              tracking-wide
            "
          >
            The Lotus Trial
          </div>

          <div className="flex items-center justify-center gap-2 mt-0.5">
            <span className="text-[#A9783C] text-[10px]">
              ❦
            </span>

            <div className="text-[9px] sm:text-[10px] italic text-[#B99765]">
              A Trial of the Seven Realms
            </div>

            <span className="text-[#A9783C] text-[10px]">
              ❦
            </span>
          </div>
        </div>

        {/* TIMER */}

        <div
          className="
            flex
            items-center
            justify-between
            mb-2
            px-3
            py-1.5
            rounded-[5px]
            border
            border-[#75502A]
            bg-[#24160D]/80
            shrink-0
          "
        >
          <div className="flex items-center gap-2">
            <span className="text-[18px] text-[#D1A35D]">
              ◷
            </span>

            <span
              className={`
                text-[16px]
                sm:text-[18px]
                font-serif
                font-bold
                tracking-wider
                ${timeLeft <= 30 ? "text-red-500 animate-pulse" : "text-[#E3C88F]"}
              `}
            >
              {formatTime(timeLeft)}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={undo}
              type="button"
              disabled={!history.length || locked}
              className="
                border
                border-[#A67A3F]
                rounded-[4px]
                px-3
                py-1
                bg-[#3E2814]
                text-[#EBD4A4]
                text-[12px]
                sm:text-[13px]
                font-serif
                font-semibold
                tracking-wide
                hover:bg-[#5A3B1E]
                active:scale-95
                transition
                disabled:opacity-40
                disabled:pointer-events-none
              "
            >
              ↶ Undo
            </button>
            <button
              onClick={handleSkip}
              type="button"
              className="
                border
                border-[#A67A3F]
                rounded-[4px]
                px-3
                py-1
                bg-[#704D28]
                text-[#EBD4A4]
                text-[12px]
                sm:text-[13px]
                font-serif
                font-semibold
                tracking-wide
                hover:bg-[#866036]
                active:scale-95
                transition
              "
            >
              Skip
            </button>
            <button
              onClick={resetGame}
              type="button"
              className="
                border
                border-[#A67A3F]
                rounded-[4px]
                px-4
                py-1
                bg-[#704D28]
                text-[#EBD4A4]
                text-[12px]
                sm:text-[13px]
                font-serif
                font-semibold
                tracking-wide
                hover:bg-[#866036]
                active:scale-95
                transition
              "
            >
              Reset
            </button>
          </div>
        </div>

        {/* =====================================================
            BOARD
            ===================================================== */}

        <div
          className="
            flex-1
            min-h-0
            min-w-0
            w-full
            flex
            items-center
            justify-center
            overflow-hidden
          "
        >
          <div
            className="
              relative
              h-full
              max-h-full
              aspect-square
              max-w-full
              shrink-0
            "
          >
            {/* BOARD IMAGE */}

            <img
              src={boardImage}
              alt="Ancient seven realm board"
              className="
                absolute
                inset-0
                w-full
                h-full
                object-contain
                pointer-events-none
                select-none
              "
            />

            {/* CLICKABLE GRID */}

            <div
              className="
                absolute
                inset-0
                grid
                grid-cols-7
                grid-rows-7
                touch-none
              "
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onPointerLeave={endDrag}
            >
              {board.map((row, rowIndex) =>
                row.map((region, colIndex) => {
                  const key = `${rowIndex}-${colIndex}`;
                  const state = cells[rowIndex][colIndex];
                  const isClashing =
                    state === LOTUS && conflicts.clashing.has(key);
                  const isStriped = conflicts.striped.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      data-cell={key}
                      onPointerDown={(event) =>
                        handlePointerDown(
                          event,
                          rowIndex,
                          colIndex
                        )
                      }
                      onClick={() =>
                        handleCellClick(rowIndex, colIndex)
                      }
                      aria-label={`Row ${
                        rowIndex + 1
                      }, Column ${colIndex + 1}${
                        state === LOTUS
                          ? isClashing
                            ? ", lotus, clashing"
                            : ", lotus"
                          : state === SWORDS
                            ? ", swords"
                            : ""
                      }`}
                      className="
                        relative
                        flex
                        items-center
                        justify-center
                        w-full
                        h-full
                        p-0
                        m-0
                        bg-transparent
                        border-none
                        outline-none
                        focus:outline-none
                        cursor-pointer
                        select-none
                        hover:bg-white/[0.04]
                        transition
                      "
                      style={{
                        ...getCellBorders(
                          rowIndex,
                          colIndex
                        ),

                        backgroundColor: isClashing
                          ? "rgba(170,30,20,0.55)"
                          : undefined,
                        backgroundImage:
                          isStriped && !isClashing
                            ? CLASH_STRIPES
                            : undefined,
                        boxShadow: isClashing
                          ? "inset 0 0 0 2px rgba(255,90,70,0.85)"
                          : gameComplete && state === LOTUS
                            ? "inset 0 0 0 2px rgba(244,196,91,0.7)"
                            : "none",
                      }}
                    >
                      {/* SWORDS */}

                      {state === 1 && (
                        <img
                          src={swordsImage}
                          alt="Crossed swords"
                          className="
                            pointer-events-none
                            select-none
                            object-contain
                            w-[72%]
                            h-[72%]
                            sm:w-[76%]
                            sm:h-[76%]
                            drop-shadow-[0_3px_4px_rgba(0,0,0,0.75)]
                          "
                        />
                      )}

                      {/* LOTUS */}

                      {state === 2 && (
                        <img
                          src={lotusImage}
                          alt="Golden lotus"
                          className="
                            pointer-events-none
                            select-none
                            object-contain
                            w-[78%]
                            h-[78%]
                            sm:w-[82%]
                            sm:h-[82%]
                            mix-blend-screen
                            drop-shadow-[0_3px_5px_rgba(0,0,0,0.8)]
                          "
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* COMPLETION MESSAGE */}

        <div
          className="
            h-[38px]
            shrink-0
            flex
            items-center
            justify-center
          "
        >
          {gameComplete && (
            <div
              className="
                flex items-center gap-3
                px-4
                py-1.5
                border
                border-[#A3783E]
                bg-[#382313]
                rounded-[4px]
                text-[#E7C98C]
                font-serif
                font-semibold
                text-[12px]
                sm:text-[13px]
                tracking-wide
                shadow-[0_2px_8px_rgba(0,0,0,0.35)]
              "
            >
              <span>✦ The Seven Sacred Lotuses Have Been Restored ✦</span>
              {onComplete && (
                <button
                  type="button"
                  onClick={() => onComplete(true)}
                  className="px-2.5 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-sans font-bold text-xs uppercase cursor-pointer transition shadow"
                >
                  Continue →
                </button>
              )}
            </div>
          )}
        </div>

        {gameComplete && (
          <MinigameEndCard tone="win" title="The Lotuses Bloom" message="All seven lotuses are restored and the door releases.">
            {onComplete && (
              <button
                type="button"
                onClick={() => onComplete(true)}
                className="mt-4 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-6 py-2 font-bold text-[#211508] shadow transition hover:brightness-110"
              >
                Continue
              </button>
            )}
          </MinigameEndCard>
        )}
        {failed && !gameComplete && (
          <MinigameEndCard tone="lose" title="Time's Up" message="The archive seals itself before the last lotus blooms." />
        )}

        {/* BOTTOM ORNAMENT */}

        <div className="flex items-center gap-3 mt-1 shrink-0">
          <div className="h-[2px] flex-1 bg-[#76502A]" />

          <div className="text-[#B78343] text-[11px]">
            ❧
          </div>

          <div className="h-[2px] flex-1 bg-[#76502A]" />
        </div>
      </div>
    </div>
  );
}