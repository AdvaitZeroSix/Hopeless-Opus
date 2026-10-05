import { useState, useEffect } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";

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

export default function KnightPuzzleGame({ onComplete }) {
  // GAME STATE
  const [knight, setKnight] = useState([0, 0]);
  const [turn, setTurn] = useState(0);
  const [enemyTurn, setEnemyTurn] = useState(0);
  const [captured, setCaptured] = useState({ Ra: false, Rb: false, B: false });
  const [attempts, setAttempts] = useState(1);
  const [timeLeft, setTimeLeft] = useState(() => {
    const savedTime = localStorage.getItem("knightPuzzleTime");
    return savedTime !== null ? parseInt(savedTime, 10) : 15 * 60;
  });
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isKnightSelected, setIsKnightSelected] = useState(false);
  useMinigameOutcome(gameWon ? true : gameOver ? false : null, onComplete);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);

  // NEW: State-driven animation handler instead of refs
  const [pendingAnimation, setPendingAnimation] = useState(null);

  // PERSIST TIMER TO STORAGE
  useEffect(() => {
    localStorage.setItem("knightPuzzleTime", timeLeft.toString());
  }, [timeLeft]);

  // GAME TIMER
  useEffect(() => {
    if (gameOver || gameWon || timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const newTime = prev - 1;

        // Check for game over right as the timer updates
        if (newTime <= 0) {
          setGameOver(true);
        }

        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [gameOver, gameWon, timeLeft]);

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
          setGameWon(true);
        } else if (pendingAnimation.willBecomeUnderAttack) {
          setGameOver(true);
        }
        setPendingAnimation(null);
      }, 400);
    }, 400);

    // This cleanup function replaces clearMoveTimeouts
    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [pendingAnimation]);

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
    if (gameOver || gameWon || isAnimating) return;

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
      setGameOver(true);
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
  const resetGame = () => {
    // Only reset if a move has been made to prevent spamming
    if (turn === 0 && !gameOver && !gameWon) return;

    setKnight([0, 0]);
    setTurn(0);
    setEnemyTurn(0);
    setCaptured({ Ra: false, Rb: false, B: false });
    setGameOver(false);
    setGameWon(false);
    setIsKnightSelected(false);
    setIsAnimating(false);
    setPendingAnimation(null); // Setting this to null automatically clears any active timeouts!
    setAttempts((prev) => prev + 1);
  };

  const rows = [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = [0, 1, 2, 3, 4, 5, 6, 7];

  const currentEnemyPieces = getActivePiecesAtTurn(enemyTurn, captured);
  const { Ra: activeRa, Rb: activeRb, B: activeB } = currentEnemyPieces;

  // NEW: Collect only the specific landing coordinates from PATHS for alive pieces, excluding their current spot.
  const currentPathSquares = new Set();
  Object.keys(PATHS).forEach((pieceKey) => {
    if (!captured[pieceKey]) {
      const currentPos = currentEnemyPieces[pieceKey];
      PATHS[pieceKey].forEach((pos) => {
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

  const timerPercentage = (timeLeft / (15 * 60)) * 100;

  const renderPieceIcon = (assetUrl, text, subText) => {
    if (assetUrl) {
      return <img src={assetUrl} className="w-[130%] h-[110%]" alt={text} />;
    }
    return (
      <span
        className={
          text === "♘"
            ? "text-[100px] text-white [text-shadow:0_0_4px_#000,0_0_4px_#000] leading-none"
            : "text-[60px] text-black [text-shadow:0_0_2px_#fff] leading-none relative"
        }
      >
        {text}
        {subText && (
          <sub className="text-[14px] absolute -bottom-[2px] -right-[12px] font-bold bg-white/90 py-[2px] px-1 rounded border border-black">
            {subText}
          </sub>
        )}
      </span>
    );
  };

  return (
    <div
      className="flex flex-col items-center w-full min-h-screen relative bg-cover bg-center bg-no-repeat font-serif"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      {/* OVERRIDE DEFAULT VITE STYLES */}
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

      {/* INSTRUCTIONS MODAL */}
      {showInstructions && (
        <div className="fixed top-0 left-0 w-screen h-screen bg-black/60 flex justify-center items-center z-[1000]">
          <div className="bg-white py-[30px] px-[40px] rounded-[12px] max-w-[500px] w-[90%] shadow-[0_8px_24px_rgba(0,0,0,0.3)] text-center flex flex-col gap-5">
            <h2 className="m-0 text-[2rem] text-[#333]">Game Instructions</h2>
            <div className="text-left text-[#555] text-[1.1rem] leading-[1.6] min-h-[100px]">
              <p>Welcome to Knight&apos;s Passage!</p>
              <ul className="list-disc pl-5">
                <li>Move the white Swan from bottom-left to top-right.</li>
                <li>Avoid attacked squares and obstacles.</li>
                <li>Capture pieces by landing on them.</li>
              </ul>
            </div>
            <button
              className="bg-[#333] text-white border-none py-3 px-5 text-[1.1rem] font-bold rounded-lg cursor-pointer self-center"
              onClick={() => setShowInstructions(false)}
            >
              Start Game / Got It
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="flex w-full max-w-[1200px] justify-between py-5 px-10 box-border">
        <div
          className="text-[1rem] font-bold bg-[#3e2723] text-[#d7ccc8] py-2.5 px-5 rounded-sm border-2 border-[#5d4037] cursor-pointer self-start shadow-[inset_0_0_5px_#000,4px_4px_0_rgba(0,0,0,0.5)] uppercase tracking-[2px] font-serif"
          onClick={() => setShowInstructions(true)}
        >
          ℹ️ Info Tab
        </div>
        <div className="flex flex-col items-center flex-1">
          <h1 className="text-[3rem] m-0 mb-[10px] text-[#E6C280] [text-shadow:2px_2px_4px_rgba(0,0,0,0.8)]">
            Knight&apos;s Passage
          </h1>
        </div>
        <div className="w-[100px]" />
      </div>

      {/* GAME MESSAGE */}
      <div className="min-h-[40px] text-center">
        {gameOver && (
          <h3 className="text-[#f44336] m-0 text-[1.5rem] [text-shadow:1px_1px_2px_#000]">
            {timeLeft === 0 ? "Time's Up!" : "Game Over! Illegal Move."}
          </h3>
        )}
        {gameWon && (
          <h3 className="text-[#4caf50] m-0 text-[1.5rem] [text-shadow:1px_1px_2px_#000]">
            You Win! Knight reached h8.
          </h3>
        )}
      </div>

      {/* MAIN GAME AREA */}
      <div className="flex flex-row items-center justify-center gap-10 mt-[10px] w-full box-border">
        {/* LEFT SIDEBAR WITH TIMER */}
        <div className="flex flex-col items-center gap-5 w-[150px]">
          <div className="text-[1.5rem] font-bold text-[#E6C280] [text-shadow:2px_2px_4px_#000]">
            Turns: {turn}
          </div>

          <div className="flex flex-col items-center gap-[2px] drop-shadow-[3px_5px_6px_rgba(0,0,0,0.7)]">
            <div className="w-[70px] h-[6px] bg-[#3e2723] border border-[#1a0f0b] rounded-sm" />
            <div className="flex flex-col items-center w-[60px]">
              <div className="w-[56px] h-[60px] bg-[rgba(215,204,200,0.15)] [clip-path:polygon(5%_0,95%_0,50%_100%)] relative flex items-end justify-center">
                <div
                  className="w-full bg-[#d7ccc8] transition-[height] duration-1000 ease-linear"
                  style={{ height: `${timerPercentage}%` }}
                />
              </div>
              <div className="w-[56px] h-[60px] bg-[rgba(215,204,200,0.15)] [clip-path:polygon(50%_0,5%_100%,95%_100%)] relative flex items-end justify-center">
                <div
                  className="w-full bg-[#d7ccc8] transition-[height] duration-1000 ease-linear"
                  style={{ height: `${100 - timerPercentage}%` }}
                />
              </div>
            </div>
            <div className="w-[70px] h-[6px] bg-[#3e2723] border border-[#1a0f0b] rounded-sm" />
          </div>

          <div className="text-[1.2rem] text-[#E6C280] font-bold [text-shadow:2px_2px_3px_#000] tracking-[1px]">
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
          </div>
        </div>

        {/* CHESSBOARD */}
        <div className="w-[800px] aspect-[1246/1262] relative overflow-hidden rounded-lg shadow-[0_12px_24px_rgba(0,0,0,0.7)] shrink-0">
          <img
            src={chessImage}
            alt="Chess Board"
            className="absolute top-0 left-0 w-full h-full object-fill pointer-events-none z-0"
          />

          <div className="absolute left-[13.54%] top-[12.76%] w-[72.07%] h-[71.16%] grid grid-cols-8 grid-rows-8 z-[1]">
            {/* ENEMY PATHS & NEXT MOVE INDICATORS */}
            <svg className="absolute top-0 left-0 w-full h-full pointer-events-none z-[5]">
              {Object.entries(PATHS).map(([pieceKey, path]) => {
                if (captured[pieceKey]) return null;

                const nextTurnIndex = (enemyTurn + 1) % path.length;

                return (
                  <g key={`path-group-${pieceKey}`}>
                    {/* Draw Dotted Lines for the Full Path */}
                    {path.map((point, index) => {
                      const nextPoint = path[(index + 1) % path.length];

                      // Convert coordinates to center percentages (12.5% per square, centered at +6.25%)
                      const x1 = `${point[0] * 12.5 + 6.25}%`;
                      const y1 = `${(7 - point[1]) * 12.5 + 6.25}%`;
                      const x2 = `${nextPoint[0] * 12.5 + 6.25}%`;
                      const y2 = `${(7 - nextPoint[1]) * 12.5 + 6.25}%`;

                      return (
                        <line
                          key={`line-${pieceKey}-${index}`}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="white"
                          strokeWidth="3"
                          strokeDasharray="3, 3"
                          opacity="0.6"
                        />
                      );
                    })}

                    {/* Draw Big Red Dot on the Next Spot */}
                    <circle
                      cx={`${path[nextTurnIndex][0] * 12.5 + 6.25}%`}
                      cy={`${(7 - path[nextTurnIndex][1]) * 12.5 + 6.25}%`}
                      r="10"
                      fill="white"
                      opacity="0.85"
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

                // NEW: Check if this grid coordinate is one of the designated PATH landing spots
                const isPathSquare = currentPathSquares.has(`${x},${y}`);

                return (
                  <div
                    key={`${x}-${y}`}
                    onClick={() => handleSquareClick(x, y)}
                    className={`w-full h-full flex justify-center items-center select-none relative bg-transparent border-none shadow-none box-border ${
                      isPossibleMove || (isKnightSquare && !isAnimating)
                        ? "cursor-pointer"
                        : "cursor-default"
                    } ${isKnightSquare && isKnightSelected ? "ring-4 ring-inset ring-[#ffea00]" : "outline-none"}`}
                  >
                    {isPossibleMove && !hasEnemy && (
                      <div className="absolute w-[25px] h-[25px] bg-[rgba(0,0,0,0.35)] rounded-full z-[5] pointer-events-none" />
                    )}
                    {isPossibleMove && hasEnemy && (
                      <div className="absolute w-[70%] h-[70%] border-[6px] border-[rgba(0,0,0,0.30)] rounded-full z-[5] pointer-events-none box-border" />
                    )}

                    {/* Render white dot on path landing squares, excluding the piece's own square */}
                    {isPathSquare && !hasEnemy && (
                      <div className="absolute w-[14px] h-[14px] bg-[#ffffff] rounded-full z-[4] pointer-events-none opacity-75 shadow-[0_0_4px_rgba(0,0,0,0.5)]" />
                    )}

                    {isGoal && !isKnightSquare && (
                      <span className="opacity-100 text-[40px] pointer-events-none">
                        <img
                          src={PIECE_ASSETS.Goal}
                          alt="Goal"
                          className="w-[80%] h-[80%] pointer-events-none translate-x-[12px]"
                        />
                      </span>
                    )}
                  </div>
                );
              }),
            )}

            {/* KNIGHT */}
            <div
              className="absolute w-[12.5%] h-[12.5%] flex justify-center items-center pointer-events-none transition-all duration-400 ease-in-out z-[10]"
              style={{
                left: `${knight[0] * 12.5}%`,
                top: `${(7 - knight[1]) * 12.5}%`,
              }}
            >
              {renderPieceIcon(PIECE_ASSETS.Knight, "♘")}
            </div>

            {/* ENEMIES */}
            {activeRa && (
              <div
                className="absolute w-[12.5%] h-[12.5%] flex justify-center items-center pointer-events-none transition-all duration-400 ease-in-out z-[10]"
                style={{
                  left: `${activeRa[0] * 12.5}%`,
                  top: `${(7 - activeRa[1]) * 12.5}%`,
                }}
              >
                {renderPieceIcon(PIECE_ASSETS.RookA, "♜", "Ra")}
              </div>
            )}
            {activeRb && (
              <div
                className="absolute w-[12.5%] h-[12.5%] flex justify-center items-center pointer-events-none transition-all duration-400 ease-in-out z-[10]"
                style={{
                  left: `${activeRb[0] * 12.5}%`,
                  top: `${(7 - activeRb[1]) * 12.5}%`,
                }}
              >
                {renderPieceIcon(PIECE_ASSETS.RookB, "♜", "Rb")}
              </div>
            )}
            {activeB && (
              <div
                className="absolute w-[12.5%] h-[12.5%] flex justify-center items-center pointer-events-none transition-all duration-400 ease-in-out z-[10]"
                style={{
                  left: `${activeB[0] * 12.5}%`,
                  top: `${(7 - activeB[1]) * 12.5}%`,
                }}
              >
                {renderPieceIcon(PIECE_ASSETS.Bishop, "♝", "B")}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="flex flex-col items-center gap-5 w-[150px]">
          <div className="flex flex-col items-center bg-[#3e2723] py-[15px] px-[30px] rounded shadow-[inset_0_0_5px_#000,4px_4px_0_rgba(0,0,0,0.5)] border-2 border-[#5d4037]">
            <span className="text-[1rem] text-[#d7ccc8] uppercase tracking-[1px]">
              Attempts
            </span>
            <span className="text-[2rem] font-bold text-[#E6C280]">
              {attempts}
            </span>
          </div>
          <button
            className="bg-[#d32f2f] text-white py-3 px-6 text-[1rem] font-bold rounded-sm cursor-pointer shadow-[inset_0_0_5px_#000,4px_4px_0_rgba(0,0,0,0.5)] uppercase tracking-[1px] border-2 border-[#8e0000] transition-transform duration-100 hover:scale-[0.98]"
            onClick={resetGame}
          >
            Reset Game
          </button>
        </div>
      </div>
    </div>
  );
}
