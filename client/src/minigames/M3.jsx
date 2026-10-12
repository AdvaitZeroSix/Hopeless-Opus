import { useState, useEffect, useRef, useCallback } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";

import { M3_ASSETS } from "./minigameAssets.js";

const {
  rook: rookImg,
  bishop: bishopImg,
  knight: knightImg,
  chessboard: chessImage,
  background: backgroundImage,
  lotus: lotusImg,
} = M3_ASSETS;

// PIECE ASSETS
const PIECE_ASSETS = {
  Knight: knightImg,
  RookA: rookImg,
  RookB: rookImg,
  Bishop: bishopImg,
  Goal: lotusImg,
};

// ENEMY PIECE PATHS
const PATHS = {
  Ra: [
    [4, 4],
    [4, 7],
    [1, 7],
    [1, 4],
  ],
  Rb: [
    [6, 3],
    [5, 3],
    [5, 2],
    [6, 2],
  ],
  B: [
    [4, 6],
    [3, 5],
    [0, 2],
    [2, 0],
    [6, 4],
  ],
};

// The interactive game lives inside a fixed-aspect "stage" (16:9) scaled to the
// largest size fitting the window. Every size inside uses cqw units (1cqw = 1% of
// the stage width). The background image spans fullscreen without blur lines.
const STAGE_ASPECT = 16 / 9;
const DEFAULT_GAME_SECONDS = 15 * 60;
const STORAGE_KEY = "m3_chess_session";

function saveLocalSession(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in private browsing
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

function getInitialAttempts(session) {
  const saved = loadLocalSession();
  if (typeof saved?.attempts === "number") {
    return saved.attempts;
  }
  if (typeof saved?.retries === "number") {
    return saved.retries + 1;
  }
  if (typeof session?.retries === "number") {
    return session.retries + 1;
  }
  return 1;
}

function getInitialTimeLeft(session, duration = DEFAULT_GAME_SECONDS) {
  const saved = loadLocalSession();
  const startedAt = saved?.startedAt || (session?.begunAt ? session.startedAt : null);
  const gameDuration = session?.timerSeconds || duration;

  if (startedAt && (saved?.begun || session?.begunAt)) {
    const elapsed = Math.max(
      0,
      Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
    );
    return Math.max(0, gameDuration - elapsed);
  }
  return gameDuration;
}

export default function KnightPuzzleGame({
  onComplete,
  session,
  onSessionUpdate,
}) {
  const minigameId = session?.minigameId || "MG3";

  // GAME STATE
  const [knight, setKnight] = useState([0, 0]);
  const [turn, setTurn] = useState(0);
  const [enemyTurn, setEnemyTurn] = useState(0);
  const [captured, setCaptured] = useState({ Ra: false, Rb: false, B: false });
  const [attempts, setAttempts] = useState(() => getInitialAttempts(session));
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || DEFAULT_GAME_SECONDS
  );
  const [timeLeft, setTimeLeft] = useState(() =>
    getInitialTimeLeft(session, session?.timerSeconds || DEFAULT_GAME_SECONDS)
  );
  // gameOver = this attempt ended on an illegal move. It only locks the board
  // so the player can hit Reset and try again; it does NOT end the minigame.
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [skipped, setSkipped] = useState(false);

  const [started, setStarted] = useState(() =>
    Boolean(loadLocalSession()?.begun || session?.begunAt)
  );
  const [showInstructions, setShowInstructions] = useState(true);
  const [isStarting, setIsStarting] = useState(false);

  const sessionInitRef = useRef(false);
  const handleCompleteRef = useRef(false);
  const startedAtRef = useRef(session?.startedAt || loadLocalSession()?.startedAt || null);
  const begunRef = useRef(Boolean(loadLocalSession()?.begun || session?.begunAt));

  // timeUp is derived from the timer (no extra state/effect needed). It is the ONLY
  // failure that ends the minigame.
  const timeUp = timeLeft <= 0;
  const [isKnightSelected, setIsKnightSelected] = useState(false);

  const outcome = skipped
    ? { won: false, skipped: true }
    : gameWon
    ? { won: true, retries: Math.max(0, attempts - 1) }
    : timeUp
    ? { won: false, retries: Math.max(0, attempts - 1) }
    : null;

  useMinigameOutcome(outcome, onComplete);
  const [isAnimating, setIsAnimating] = useState(false);

  // NEW: State-driven animation handler instead of refs
  const [pendingAnimation, setPendingAnimation] = useState(null);

  // Synchronize with server status on mount
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const rules = data.rules;
          const duration =
            game.timerSeconds || rules?.timerSeconds || DEFAULT_GAME_SECONDS;
          setTimerDurationSeconds(duration);

          if (game.retries !== undefined) {
            setAttempts((prev) => Math.max(prev, game.retries + 1));
          }

          if (game.completed) {
            clearLocalSession();
            handleCompleteRef.current = true;
            setStarted(true);
            setShowInstructions(false);
            if (game.won) {
              setGameWon(true);
            } else if (game.skipped) {
              setSkipped(true);
            }
            return;
          }

          const hasBegun = Boolean(game.begunAt || loadLocalSession()?.begun);
          if (game.startedAt && hasBegun) {
            startedAtRef.current = game.startedAt;
            begunRef.current = true;
            setStarted(true);

            const elapsed = Math.max(
              0,
              Math.floor(
                (Date.now() - new Date(game.startedAt).getTime()) / 1000
              )
            );
            const remaining = Math.max(0, duration - elapsed);
            setTimeLeft(remaining);

            if (remaining <= 0) {
              clearLocalSession();
            } else {
              const saved = loadLocalSession();
              if (saved) {
                if (Array.isArray(saved.knight)) setKnight(saved.knight);
                if (typeof saved.turn === "number") setTurn(saved.turn);
                if (typeof saved.enemyTurn === "number")
                  setEnemyTurn(saved.enemyTurn);
                if (saved.captured) setCaptured(saved.captured);
                if (typeof saved.gameOver === "boolean")
                  setGameOver(saved.gameOver);
              }
            }
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId]);

  // Save in-progress puzzle state to sessionStorage
  useEffect(() => {
    if (!started || gameWon || timeUp || skipped) return;
    saveLocalSession({
      knight,
      turn,
      enemyTurn,
      captured,
      gameOver,
      attempts,
      startedAt: startedAtRef.current,
      begun: true,
    });
  }, [started, knight, turn, enemyTurn, captured, gameOver, gameWon, timeUp, skipped, attempts]);

  // GAME TIMER
  // Only runs when game has started; keeps running through an illegal-move game over; stops on win, skip, or time up.
  useEffect(() => {
    if (!started || gameWon || timeUp || skipped) return undefined;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [started, gameWon, timeUp, skipped]);

  // Record loss on server when time runs out
  useEffect(() => {
    if (!started || !timeUp || gameWon || skipped || handleCompleteRef.current) return;
    handleCompleteRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", {
        minigameId,
        won: false,
        retries: Math.max(0, attempts - 1),
      })
      .catch((err) => {
        console.warn("Could not record loss on server:", err);
      });
  }, [started, timeUp, gameWon, skipped, minigameId, attempts]);

  // Handler for Start Game button click / dismissing instructions
  const handleStartGame = async () => {
    setShowInstructions(false);
    setStarted(true);

    if (begunRef.current) return;
    begunRef.current = true;

    setIsStarting(true);
    try {
      let gameData = null;
      try {
        const { data } = await api.post("/minigames/begin", { minigameId });
        gameData = data?.game;
      } catch {
        const { data } = await api.post("/minigames/start", { minigameId });
        gameData = data?.game;
      }

      if (gameData) {
        const duration =
          gameData.timerSeconds || timerDurationSeconds || DEFAULT_GAME_SECONDS;
        setTimerDurationSeconds(duration);
        if (gameData.retries !== undefined) {
          setAttempts((prev) => Math.max(prev, gameData.retries + 1));
        }
        if (gameData.startedAt) {
          startedAtRef.current = gameData.startedAt;
          const elapsed = Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(gameData.startedAt).getTime()) / 1000
            )
          );
          setTimeLeft(Math.max(0, duration - elapsed));
        }
        onSessionUpdate?.(gameData);
      }
    } catch (err) {
      console.warn("Could not start minigame on server:", err);
    } finally {
      setIsStarting(false);
    }
  };

  // RECORD LOSS WHEN ATTEMPT FAILS (ILLEGAL MOVE / UNDER ATTACK)
  const recordAttemptLoss = useCallback(async () => {
    setGameOver(true);
    let nextAttempts;
    setAttempts((prev) => {
      nextAttempts = prev + 1;
      return nextAttempts;
    });

    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) {
        setAttempts(data.retries + 1);
      }
      onSessionUpdate?.({ retries: data?.retries ?? (nextAttempts - 1) });
    } catch (err) {
      console.warn("Could not record loss retry on server:", err);
    }
  }, [minigameId, onSessionUpdate]);

  // ANIMATION & MOVE EFFECT
  // Replaces the imperative timerRef setup
  useEffect(() => {
    if (!pendingAnimation) return;

    let t2;
    const t1 = setTimeout(() => {
      setEnemyTurn(pendingAnimation.turn);
      t2 = setTimeout(() => {
        setIsAnimating(false);
        if (pendingAnimation.isGoalSquare) {
          // A win only counts if the timer hasn't already run out
          if (!timeUp) {
            setGameWon(true);
            clearLocalSession();
            api
              .post("/minigames/complete", {
                minigameId,
                won: true,
                retries: Math.max(0, attempts - 1),
              })
              .catch((err) => {
                console.warn("Could not record win on server:", err);
              });
          }
        } else if (pendingAnimation.willBecomeUnderAttack) {
          recordAttemptLoss();
        }
        setPendingAnimation(null);
      }, 400);
    }, 400);

    // This cleanup function replaces clearMoveTimeouts
    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [pendingAnimation, timeUp, attempts, minigameId, recordAttemptLoss]);

  // GET ACTIVE ENEMY PIECES
  const getActivePiecesAtTurn = (t, currentCaptured) => {
    if (t < 0) return {};
    return {
      Ra: currentCaptured.Ra ? null : PATHS.Ra[t % PATHS.Ra.length],
      Rb: currentCaptured.Rb ? null : PATHS.Rb[t % PATHS.Rb.length],
      B: currentCaptured.B ? null : PATHS.B[t % PATHS.B.length],
    };
  };

  // GET ATTACKED SQUARES
  const getAttackedSquares = (t, currentCaptured) => {
    if (t < 0) return new Set();
    const activePieces = getActivePiecesAtTurn(t, currentCaptured);
    const pieces = [activePieces.Ra, activePieces.Rb, activePieces.B].filter(
      Boolean,
    );
    const isPiece = (x, y) => pieces.some((p) => p[0] === x && p[1] === y);
    const attacked = new Set();

    pieces.forEach((p) => attacked.add(`${p[0]},${p[1]}`));

    if (activePieces.Ra || activePieces.Rb) {
      [activePieces.Ra, activePieces.Rb].filter(Boolean).forEach((rook) => {
        const dirs = [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ];
        dirs.forEach((d) => {
          let cx = rook[0] + d[0];
          let cy = rook[1] + d[1];
          while (cx >= 0 && cx <= 7 && cy >= 0 && cy <= 7) {
            attacked.add(`${cx},${cy}`);
            if (isPiece(cx, cy)) break;
            cx += d[0];
            cy += d[1];
          }
        });
      });
    }

    if (activePieces.B) {
      const bDirs = [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ];
      bDirs.forEach((d) => {
        let cx = activePieces.B[0] + d[0];
        let cy = activePieces.B[1] + d[1];
        while (cx >= 0 && cx <= 7 && cy >= 0 && cy <= 7) {
          attacked.add(`${cx},${cy}`);
          if (isPiece(cx, cy)) break;
          cx += d[0];
          cy += d[1];
        }
      });
    }

    return attacked;
  };

  // KNIGHT MOVE VALIDATION
  const isValidKnightMove = (sx, sy, tx, ty) => {
    const dx = Math.abs(sx - tx);
    const dy = Math.abs(sy - ty);
    return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  };

  // HANDLE BOARD CLICK
  const handleSquareClick = (tx, ty) => {
    if (gameOver || gameWon || timeUp || isAnimating) return;

    const isCurrentKnightSquare = knight[0] === tx && knight[1] === ty;

    if (isCurrentKnightSquare) {
      setIsKnightSelected(!isKnightSelected);
      return;
    }

    if (!isKnightSelected || !isValidKnightMove(knight[0], knight[1], tx, ty)) {
      setIsKnightSelected(false);
      return;
    }

    const currentEnemyPieces = getActivePiecesAtTurn(enemyTurn, captured);
    let newlyCaptured = { ...captured };

    if (
      currentEnemyPieces.Ra
      && currentEnemyPieces.Ra[0] === tx
      && currentEnemyPieces.Ra[1] === ty
    )
      newlyCaptured.Ra = true;
    if (
      currentEnemyPieces.Rb
      && currentEnemyPieces.Rb[0] === tx
      && currentEnemyPieces.Rb[1] === ty
    )
      newlyCaptured.Rb = true;
    if (
      currentEnemyPieces.B
      && currentEnemyPieces.B[0] === tx
      && currentEnemyPieces.B[1] === ty
    )
      newlyCaptured.B = true;

    const nextTurn = turn + 1;
    const targetKey = `${tx},${ty}`;
    const isGoalSquare = tx === 7 && ty === 7;

    const previousAttacks = getAttackedSquares(turn, newlyCaptured);
    const isDirectlyUnderAttack = previousAttacks.has(targetKey);
    const nextAttacks = getAttackedSquares(nextTurn, newlyCaptured);
    const willBecomeUnderAttack = nextAttacks.has(targetKey);

    setKnight([tx, ty]);
    setTurn(nextTurn);
    setCaptured(newlyCaptured);
    setIsKnightSelected(false);

    if (isDirectlyUnderAttack && !isGoalSquare) {
      recordAttemptLoss();
      return;
    }

    // Hand off the timing orchestration to the useEffect
    setIsAnimating(true);
    setPendingAnimation({
      turn: nextTurn,
      isGoalSquare,
      willBecomeUnderAttack,
    });
  };

  // RESET GAME
  const resetGame = async () => {
    if (timeUp || gameWon || skipped) return; // minigame already ended or won
    // Only reset if a move has been made or game is in gameOver to prevent spamming
    if (turn === 0 && !gameOver) return;

    const wasGameOver = gameOver;

    setKnight([0, 0]);
    setTurn(0);
    setEnemyTurn(0);
    setCaptured({ Ra: false, Rb: false, B: false });
    setGameOver(false);
    setGameWon(false);
    setIsKnightSelected(false);
    setIsAnimating(false);
    setPendingAnimation(null); // Setting this to null automatically clears any active timeouts!

    let nextAttempts = attempts;
    // If the attempt was already lost, reset count was already incremented at the moment of loss.
    // Only increment when the player manually resets mid-game without having lost.
    if (!wasGameOver) {
      nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      try {
        const { data } = await api.post("/minigames/retry-reset", {
          minigameId,
          deductLife: false,
        });
        if (data?.retries !== undefined) {
          nextAttempts = data.retries + 1;
          setAttempts(nextAttempts);
        }
        onSessionUpdate?.({ retries: data?.retries ?? (nextAttempts - 1) });
      } catch (err) {
        console.warn("Could not record reset on server:", err);
      }
    }

    saveLocalSession({
      knight: [0, 0],
      turn: 0,
      enemyTurn: 0,
      captured: { Ra: false, Rb: false, B: false },
      gameOver: false,
      attempts: nextAttempts,
      startedAt: startedAtRef.current,
      begun: true,
    });
  };

  const handleSkip = async () => {
    if (gameWon || isAnimating || skipped || timeUp) return;
    setSkipped(true);
    clearLocalSession();

    try {
      await api.post("/minigames/skip", { minigameId });
    } catch (err) {
      console.warn("Could not skip minigame on server:", err);
    }
  };

  const rows = [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = [0, 1, 2, 3, 4, 5, 6, 7];

  const currentEnemyPieces = getActivePiecesAtTurn(enemyTurn, captured);
  const { Ra: activeRa, Rb: activeRb, B: activeB } = currentEnemyPieces;

  // NEW: Collect only the specific landing coordinates from PATHS for alive pieces, excluding their current spot.
  const currentPathSquares = new Set();
  const currentNextSquares = new Set();
  Object.entries(PATHS).forEach(([pieceKey, path]) => {
    if (!captured[pieceKey]) {
      const currentPos = currentEnemyPieces[pieceKey];
      const nextTurnIndex = (enemyTurn + 1) % path.length;
      const nextPos = path[nextTurnIndex];
      currentNextSquares.add(`${nextPos[0]},${nextPos[1]}`);

      path.forEach((pos) => {
        // Add to set if it's not the exact coordinate the piece is currently on
        if (
          !currentPos
          || pos[0] !== currentPos[0]
          || pos[1] !== currentPos[1]
        ) {
          currentPathSquares.add(`${pos[0]},${pos[1]}`);
        }
      });
    }
  });

  const timerPercentage = (timeLeft / timerDurationSeconds) * 100;

  const renderPieceIcon = (assetUrl, text, subText) => {
    if (assetUrl) {
      return (
        <img
          src={assetUrl}
          className="w-[130%] h-[110%] max-w-none"
          alt={text}
        />
      );
    }
    return (
      <span
        className={
          text === "♘"
            ? "text-[5.5cqw] text-white [text-shadow:0_0_4px_#000,0_0_4px_#000] leading-none"
            : "text-[3.3cqw] text-black [text-shadow:0_0_2px_#fff] leading-none relative"
        }
      >
        {text}
        {subText && (
          <sub className="text-[0.8cqw] absolute -bottom-[0.1cqw] -right-[0.7cqw] font-bold bg-white/90 py-[0.1cqw] px-[0.3cqw] rounded border border-black">
            {subText}
          </sub>
        )}
      </span>
    );
  };

  const pieceClass =
    "absolute w-[12.5%] h-[12.5%] flex justify-center items-center pointer-events-none transition-all duration-400 ease-in-out z-[10]";
  const pieceStyle = ([x, y]) => ({
    left: `${x * 12.5}%`,
    top: `${(7 - y) * 12.5}%`,
  });
  const panelClass =
    "bg-[#3e2723] border-[0.15cqw] border-[#5d4037] shadow-[inset_0_0_5px_#000,0.25cqw_0.25cqw_0_rgba(0,0,0,0.5)]";

  return (
    <div className="relative flex items-center justify-center w-full min-h-screen bg-black select-none font-serif overflow-hidden">
      {/* OVERRIDE DEFAULT VITE STYLES (same as the original version) */}
      <style>
        {`
          body, html, #root {
            margin: 0 !important;
            padding: 0 !important;
            max-width: none !important;
            width: 100%;
            min-height: 100vh;
            overflow: auto !important;
          }
        `}
      </style>

      {/* Fullscreen background without blur lines */}
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />

      {/* INSTRUCTIONS MODAL */}
      {showInstructions && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-[4px] flex justify-center items-center z-[1000] p-4 transition-all"
          onClick={handleStartGame}
        >
          <div
            className="relative bg-[radial-gradient(ellipse_at_top,#3a241c,#1c110d)] border-2 border-[#b88646] py-[30px] px-[32px] md:px-[40px] rounded-lg max-w-[500px] w-[92%] max-h-[90dvh] overflow-y-auto shadow-[0_20px_70px_rgba(0,0,0,0.9),inset_0_0_35px_rgba(0,0,0,0.7)] text-center flex flex-col gap-4 text-[#e0cfbe] font-serif"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="absolute top-3 right-4 text-[#c49853] hover:text-[#fff] text-2xl font-sans cursor-pointer bg-transparent border-none p-1 transition-colors leading-none"
              onClick={handleStartGame}
              aria-label="Close instructions"
            >
              ✕
            </button>

            <div className="flex flex-col items-center">
              <span className="text-[0.75rem] uppercase tracking-[0.2em] text-[#c49853] font-bold">
                Knight&apos;s Passage
              </span>
              <h2 className="m-0 mt-1 text-[2rem] text-[#E6C280] font-normal tracking-wide [text-shadow:2px_2px_4px_rgba(0,0,0,0.8)]">
                Game Instructions
              </h2>
              <div className="w-24 h-[1px] bg-gradient-to-r from-transparent via-[#c49853] to-transparent mt-2" />
            </div>

            <ul className="list-disc pl-5 text-left text-[#d7ccc8] text-[0.96rem] leading-[1.65] flex flex-col gap-2.5 my-2">
              <li>
                The goal of the game is to get the white knight to the lotus at the top right of the board.
              </li>
              <li>
                The rooks and bishops patrol along fixed paths.
              </li>
              <li>
                While making a move, ensure that you avoid the line of sight of the pieces in both their current positions and their next positions.
              </li>
              <li>
                The next position is highlighted in red, while the remaining white dots show the other patrol posts of the pieces.
              </li>
            </ul>

            <button
              type="button"
              className="mt-2 w-full cursor-pointer bg-[linear-gradient(180deg,#c99b50,#8a5c28)] hover:bg-[linear-gradient(180deg,#dcaf60,#9e6c32)] text-[#1a0f0b] font-bold py-3 px-6 text-[1rem] tracking-[1.5px] uppercase rounded border border-[#e3bd6d] shadow-[0_4px_14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.3)] transition-all duration-150 hover:brightness-105 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={handleStartGame}
              disabled={isStarting}
            >
              {isStarting ? "Starting..." : "Start Game"}
            </button>
          </div>
        </div>
      )}

      {/* STAGE: largest 16:9 box that fits the window.
          Contains only the game elements; background spans fullscreen. */}
      <div
        className="relative shrink-0 overflow-hidden"
        style={{
          width: `min(100%, calc(100dvh * ${STAGE_ASPECT}))`,
          aspectRatio: `${STAGE_ASPECT}`,
          containerType: "size",
        }}
      >
        {/* HEADER */}
        <div className="absolute top-[1.2cqw] left-0 w-full flex justify-center items-center">
          <div
            className={`absolute left-[2cqw] top-[0.3cqw] font-bold text-[#d7ccc8] cursor-pointer uppercase tracking-[0.15cqw] py-[0.6cqw] px-[1.2cqw] text-[1cqw] rounded-sm ${panelClass}`}
            onClick={() => setShowInstructions(true)}
          >
            Info Tab
          </div>
          <h1 className="m-0 text-[3.4cqw] leading-none text-[#E6C280] [text-shadow:0.15cqw_0.15cqw_0.3cqw_rgba(0,0,0,0.8)]">
            Knight&apos;s Passage
          </h1>
        </div>

        {/* GAME MESSAGE */}
        <div className="absolute top-[5.6cqw] left-0 w-full text-center h-[2.6cqw]">
          {(gameOver || timeUp) && (
            <h3 className="text-[#f44336] m-0 text-[1.8cqw] [text-shadow:1px_1px_2px_#000]">
              {timeUp ? "Time's Up!" : "Game Over! Illegal Move."}
            </h3>
          )}
          {gameWon && (
            <h3 className="text-[#4caf50] m-0 text-[1.8cqw] [text-shadow:1px_1px_2px_#000]">
              You Win! Knight reached h8.
            </h3>
          )}
        </div>

        {/* LEFT SIDEBAR WITH TIMER */}
        <div className="absolute left-[4.5cqw] top-[16cqw] w-[12cqw] flex flex-col items-center gap-[1.6cqw]">
          <div className="text-[1.7cqw] font-bold text-[#E6C280] [text-shadow:2px_2px_4px_#000]">
            Turns: {turn}
          </div>

          <div className="flex flex-col items-center gap-[0.15cqw] drop-shadow-[3px_5px_6px_rgba(0,0,0,0.7)]">
            <div className="w-[5cqw] h-[0.45cqw] bg-[#3e2723] border border-[#1a0f0b] rounded-sm" />
            <div className="flex flex-col items-center w-[4.3cqw]">
              <div className="w-full h-[4.2cqw] bg-[rgba(215,204,200,0.15)] [clip-path:polygon(5%_0,95%_0,50%_100%)] relative flex items-end justify-center">
                <div
                  className="w-full bg-[#d7ccc8] transition-[height] duration-1000 ease-linear"
                  style={{ height: `${timerPercentage}%` }}
                />
              </div>
              <div className="w-full h-[4.2cqw] bg-[rgba(215,204,200,0.15)] [clip-path:polygon(50%_0,5%_100%,95%_100%)] relative flex items-end justify-center">
                <div
                  className="w-full bg-[#d7ccc8] transition-[height] duration-1000 ease-linear"
                  style={{ height: `${100 - timerPercentage}%` }}
                />
              </div>
            </div>
            <div className="w-[5cqw] h-[0.45cqw] bg-[#3e2723] border border-[#1a0f0b] rounded-sm" />
          </div>

          <div className="text-[1.4cqw] text-[#E6C280] font-bold [text-shadow:2px_2px_3px_#000] tracking-[1px]">
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
          </div>
        </div>

        {/* CHESSBOARD (sized by the stage, never taller than the space under the header) */}
        <div className="absolute left-1/2 -translate-x-1/2 top-[8.6cqw] w-[45cqw] aspect-[1246/1262] rounded-lg shadow-[0_12px_24px_rgba(0,0,0,0.7)] overflow-hidden">
          <img
            src={chessImage}
            alt="Chess Board"
            className="absolute top-0 left-0 w-full h-full object-fill pointer-events-none z-0"
          />

          <div className="absolute left-[13.54%] top-[12.76%] w-[72.07%] h-[71.16%] grid grid-cols-8 grid-rows-8 z-[1]">
            {/* ENEMY PATHS & NEXT MOVE INDICATORS (drawn in a 0-100 coordinate space so they scale) */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute top-0 left-0 w-full h-full pointer-events-none z-[5]"
            >
              {Object.entries(PATHS).map(([pieceKey, path]) => {
                if (captured[pieceKey]) return null;
                const nextTurnIndex = (enemyTurn + 1) % path.length;
                return (
                  <g key={`path-group-${pieceKey}`}>
                    {path.map((point, index) => {
                      const nextPoint = path[(index + 1) % path.length];
                      return (
                        <line
                          key={`line-${pieceKey}-${index}`}
                          x1={point[0] * 12.5 + 6.25}
                          y1={(7 - point[1]) * 12.5 + 6.25}
                          x2={nextPoint[0] * 12.5 + 6.25}
                          y2={(7 - nextPoint[1]) * 12.5 + 6.25}
                          stroke="white"
                          strokeWidth="0.5"
                          strokeDasharray="0.5 0.5"
                          opacity="0.6"
                        />
                      );
                    })}
                    {/* Draw Big Red Dot on the Next Spot */}
                    <circle
                      cx={path[nextTurnIndex][0] * 12.5 + 6.25}
                      cy={(7 - path[nextTurnIndex][1]) * 12.5 + 6.25}
                      r="2.6"
                      fill="#ef4444"
                      stroke="#ffffff"
                      strokeWidth="0.4"
                      opacity="1"
                    />
                  </g>
                );
              })}
            </svg>

            {/* GRID CELLS */}
            {rows.map((y) =>
              cols.map((x) => {
                const isKnightSquare = knight[0] === x && knight[1] === y;
                const isGoal = x === 7 && y === 7;
                const isPossibleMove =
                  isKnightSelected
                  && !isAnimating
                  && isValidKnightMove(knight[0], knight[1], x, y);
                const hasEnemy =
                  (activeRa && activeRa[0] === x && activeRa[1] === y)
                  || (activeRb && activeRb[0] === x && activeRb[1] === y)
                  || (activeB && activeB[0] === x && activeB[1] === y);
                const isPathSquare =
                  currentPathSquares.has(`${x},${y}`)
                  && !currentNextSquares.has(`${x},${y}`);

                return (
                  <div
                    key={`${x}-${y}`}
                    onClick={() => handleSquareClick(x, y)}
                    className={`w-full h-full flex justify-center items-center select-none relative bg-transparent border-none shadow-none box-border ${
                      isPossibleMove || (isKnightSquare && !isAnimating)
                        ? "cursor-pointer"
                        : "cursor-default"
                    } ${isKnightSquare && isKnightSelected ? "ring-[0.25cqw] ring-inset ring-[#ffea00]" : "outline-none"}`}
                  >
                    {isPossibleMove && !hasEnemy && (
                      <div className="absolute w-[35%] h-[35%] bg-[rgba(0,0,0,0.35)] rounded-full z-[5] pointer-events-none" />
                    )}
                    {isPossibleMove && hasEnemy && (
                      <div className="absolute w-[70%] h-[70%] border-[0.35cqw] border-[rgba(0,0,0,0.30)] rounded-full z-[5] pointer-events-none box-border" />
                    )}
                    {isPathSquare && !hasEnemy && (
                      <div className="absolute w-[19%] h-[19%] bg-[#ffffff] rounded-full z-[4] pointer-events-none opacity-75 shadow-[0_0_4px_rgba(0,0,0,0.5)]" />
                    )}

                    {isGoal && !isKnightSquare && (
                      <img
                        src={PIECE_ASSETS.Goal}
                        alt="Goal"
                        className="w-[80%] h-[80%] pointer-events-none translate-x-[20%]"
                      />
                    )}
                  </div>
                );
              }),
            )}

            {/* KNIGHT */}
            <div className={pieceClass} style={pieceStyle(knight)}>
              {renderPieceIcon(PIECE_ASSETS.Knight, "♘")}
            </div>

            {/* ENEMIES */}
            {activeRa && (
              <div className={pieceClass} style={pieceStyle(activeRa)}>
                {renderPieceIcon(PIECE_ASSETS.RookA, "♜", "Ra")}
              </div>
            )}
            {activeRb && (
              <div className={pieceClass} style={pieceStyle(activeRb)}>
                {renderPieceIcon(PIECE_ASSETS.RookB, "♜", "Rb")}
              </div>
            )}
            {activeB && (
              <div className={pieceClass} style={pieceStyle(activeB)}>
                {renderPieceIcon(PIECE_ASSETS.Bishop, "♝", "B")}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="absolute right-[4.5cqw] top-[16cqw] w-[12cqw] flex flex-col items-center gap-[1.2cqw]">
          <div
            className={`w-full flex flex-col items-center py-[1cqw] px-[2cqw] rounded ${panelClass}`}
          >
            <span className="text-[1cqw] text-[#d7ccc8] uppercase tracking-[1px]">
              Attempts
            </span>
            <span className="text-[2.2cqw] font-bold text-[#E6C280]">
              {attempts}
            </span>
          </div>
          <button
            type="button"
            className="w-full bg-[#3e2723] hover:bg-[#52332c] text-[#E6C280] hover:text-[#fff2d6] py-[0.75cqw] px-[1cqw] text-[1.05cqw] font-bold rounded-sm cursor-pointer shadow-[inset_0_0_5px_#000,0.25cqw_0.25cqw_0_rgba(0,0,0,0.5)] uppercase tracking-[1px] border-[0.15cqw] border-[#5d4037] hover:border-[#b88646] transition-all duration-100 hover:scale-[0.98] text-center disabled:opacity-50 disabled:cursor-not-allowed"
            onClick={handleSkip}
            disabled={gameWon || isAnimating || skipped}
            title="Skip challenge (records as defeat)"
          >
            Skip Game
          </button>
          <button
            type="button"
            className="w-full bg-[#d32f2f] hover:bg-[#e53935] text-white py-[0.8cqw] px-[1cqw] text-[1.1cqw] font-bold rounded-sm cursor-pointer shadow-[inset_0_0_5px_#000,0.25cqw_0.25cqw_0_rgba(0,0,0,0.5)] uppercase tracking-[1px] border-[0.15cqw] border-[#8e0000] transition-all duration-100 hover:scale-[0.98] text-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-[#d32f2f]"
            onClick={resetGame}
            disabled={gameWon || timeUp || isAnimating}
            title={gameWon ? "Game already won" : "Reset Game"}
          >
            Reset Game
          </button>
        </div>
      </div>
    </div>
  );
}
