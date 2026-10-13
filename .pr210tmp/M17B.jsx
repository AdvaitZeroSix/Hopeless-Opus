import { useEffect, useMemo, useRef, useState } from "react";
import { useMinigameOutcome } from "../useMinigameOutcome";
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

const board = [
  ["P", "P", "P", "O", "O", "O", "O"],
  ["P", "P", "P", "P", "B", "B", "O"],
  ["P", "P", "P", "B", "B", "B", "O"],
  ["P", "P", "G", "W", "B", "R", "O"],
  ["P", "G", "G", "G", "R", "R", "O"],
  ["P", "G", "G", "R", "R", "O", "O"],
  ["P", "Y", "Y", "Y", "Y", "Y", "Y"],
];

const solution = new Set([
  "0-6",
  "1-0",
  "2-5",
  "3-3",
  "4-1",
  "5-4",
  "6-2",
]);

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

export default function M17B({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG17B";
  /*
    0 = Empty
    1 = Swords
    2 = Lotus
  */

  const [cells, setCells] = useState(() =>
    Array.from({ length: SIZE }, () => Array(SIZE).fill(0))
  );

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
  const [showInvalidPopup, setShowInvalidPopup] = useState(false);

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

  const popupTimerRef = useRef(null);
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
    saveLocalSession({ cells, retries });
  }, [gameStarted, gameComplete, failed, skipped, cells, retries]);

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

  /* =========================================================
     CLEANUP
     ========================================================= */

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
      }
    };
  }, []);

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
    saveLocalSession({ cells, retries });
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
     LOTUS VALIDATION
     ========================================================= */

  const canPlaceLotus = (row, col) => {
    // Same row
    for (let c = 0; c < SIZE; c++) {
      if (c !== col && cells[row][c] === 2) {
        return false;
      }
    }

    // Same column
    for (let r = 0; r < SIZE; r++) {
      if (r !== row && cells[r][col] === 2) {
        return false;
      }
    }

    // Same region
    const region = board[row][col];

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (
          !(r === row && c === col) &&
          board[r][c] === region &&
          cells[r][c] === 2
        ) {
          return false;
        }
      }
    }

    // Adjacent / diagonal
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;

        const newRow = row + dr;
        const newCol = col + dc;

        if (
          newRow >= 0 &&
          newRow < SIZE &&
          newCol >= 0 &&
          newCol < SIZE &&
          cells[newRow][newCol] === 2
        ) {
          return false;
        }
      }
    }

    return true;
  };

  /* =========================================================
     CHECK COMPLETION
     ========================================================= */

  const checkComplete = (updatedCells) => {
    let lotusCount = 0;

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (updatedCells[r][c] === 2) {
          lotusCount++;
        }
      }
    }

    if (lotusCount !== SIZE) {
      return false;
    }

    // One lotus per row
    for (let r = 0; r < SIZE; r++) {
      let count = 0;

      for (let c = 0; c < SIZE; c++) {
        if (updatedCells[r][c] === 2) {
          count++;
        }
      }

      if (count !== 1) {
        return false;
      }
    }

    // One lotus per column
    for (let c = 0; c < SIZE; c++) {
      let count = 0;

      for (let r = 0; r < SIZE; r++) {
        if (updatedCells[r][c] === 2) {
          count++;
        }
      }

      if (count !== 1) {
        return false;
      }
    }

    // One lotus per region
    const regions = ["P", "O", "B", "G", "R", "Y", "W"];

    for (const region of regions) {
      let count = 0;

      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (
            board[r][c] === region &&
            updatedCells[r][c] === 2
          ) {
            count++;
          }
        }
      }

      if (count !== 1) {
        return false;
      }
    }

    // No lotuses touching
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (updatedCells[r][c] !== 2) continue;

        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;

            const nr = r + dr;
            const nc = c + dc;

            if (
              nr >= 0 &&
              nr < SIZE &&
              nc >= 0 &&
              nc < SIZE &&
              updatedCells[nr][nc] === 2
            ) {
              return false;
            }
          }
        }
      }
    }

    return true;
  };

  /* =========================================================
     INVALID POPUP
     ========================================================= */

  const triggerInvalidPopup = () => {
    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
    }

    setShowInvalidPopup(true);

    popupTimerRef.current = setTimeout(() => {
      setShowInvalidPopup(false);
    }, 700);
  };

  /* =========================================================
     CELL CLICK
     ========================================================= */

  const handleCellClick = (row, col) => {
    // `failed` must also block clicks: once the timer reaches 0 the loss is
    // already posted (see the TIMER effect below), so letting the board stay
    // clickable lets a late move post a win that overrides the recorded loss.
    if (!gameStarted || gameComplete || failed) return;

    const current = cells[row][col];

    // Empty → Swords
    if (current === 0) {
      const updated = cells.map((r) => [...r]);

      updated[row][col] = 1;

      setCells(updated);

      return;
    }

    // Swords → Lotus
    if (current === 1) {
      if (!canPlaceLotus(row, col)) {
        triggerInvalidPopup();
        return;
      }

      const updated = cells.map((r) => [...r]);

      updated[row][col] = 2;

      setCells(updated);

      if (checkComplete(updated)) {
        clearLocalSession();
        const timeTaken = timerDurationSeconds - timeLeft;
        api
          .post("/minigames/complete", { minigameId, won: true, retries, timeTakenSeconds: timeTaken })
          .catch((err) => {
            console.warn("Could not record win on server:", err);
          });
        endPostedRef.current = true;
        setGameComplete(true);
      }

      return;
    }

    // Lotus → Empty
    if (current === 2) {
      const updated = cells.map((r) => [...r]);

      updated[row][col] = 0;

      setCells(updated);
      setGameComplete(false);
    }
  };

  /* =========================================================
     RESET
     ========================================================= */

  const resetGame = async () => {
    if (!gameStarted || gameComplete || failed || skipped) return;
    const empty = Array.from(
      { length: SIZE },
      () => Array(SIZE).fill(0)
    );
    setCells(empty);

    const next = retries + 1;
    setRetries(next);
    setGameComplete(false);
    setShowInvalidPopup(false);

    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
    }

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
                Click once for the{" "}
                <b className="text-[#E8C887]">
                  crossed swords
                </b>
                , again to place the{" "}
                <b className="text-[#E8C887]">
                  lotus
                </b>
                , and once more to clear it.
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

      {/* INVALID MOVE POPUP */}

      {showInvalidPopup && (
        <div
          className="
            fixed
            inset-0
            z-[999]
            flex
            items-center
            justify-center
            pointer-events-none
          "
        >
          <div
            className="
              absolute
              inset-0
              bg-black/40
              backdrop-blur-[2px]
            "
          />

          <div
            className="
              relative
              z-10
              flex
              items-center
              justify-center
              w-[105px]
              h-[105px]
              sm:w-[125px]
              sm:h-[125px]
              rounded-full
              bg-[#7B1E18]
              border-[6px]
              border-[#D9B16A]
              shadow-[0_10px_40px_rgba(0,0,0,0.7)]
              animate-bounce
            "
          >
            <span
              className="
                text-[#F7E6BE]
                text-[72px]
                sm:text-[88px]
                font-black
                leading-none
              "
            >
              !
            </span>
          </div>
        </div>
      )}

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
              "
            >
              {board.map((row, rowIndex) =>
                row.map((region, colIndex) => {
                  const key = `${rowIndex}-${colIndex}`;
                  const state = cells[rowIndex][colIndex];
                  const isSolutionCell = solution.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        handleCellClick(
                          rowIndex,
                          colIndex
                        )
                      }
                      aria-label={`Row ${
                        rowIndex + 1
                      }, Column ${colIndex + 1}`}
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

                        boxShadow:
                          isSolutionCell &&
                          state === 2
                            ? "inset 0 0 0 2px rgba(244,196,91,0.45)"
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