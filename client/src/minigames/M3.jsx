import { useState, useEffect } from 'react';

import rookImg from "../assets/M3/M3_rook.png";
import bishopImg from "../assets/M3/M3_bishop.png";
import knightImg from "../assets/M3/M3_knight.png";
import chessImage from "../assets/M3/chessboard.png";
import backgroundImage from "../assets/M3/M3_background.png";
import lotusImg from "../assets/M3/M3_lotus.png"; 

// PIECE ASSETS
const PIECE_ASSETS = {
  Knight: knightImg,
  RookA: rookImg,
  RookB: rookImg,
  Bishop: bishopImg,
  Goal: lotusImg
};

// ENEMY PIECE PATHS
const PATHS = {
  Ra: [[4, 4], [4, 7], [1, 7], [1, 4]],
  Rb: [[6, 3], [5, 3], [5, 2], [6, 2]],
  B: [[4, 6], [3, 5], [0, 2], [2, 0], [6, 4]]
};

export default function KnightPuzzleGame() {
  // GAME STATE
  const [knight, setKnight] = useState([0, 0]);
  const [turn, setTurn] = useState(0);
  const [enemyTurn, setEnemyTurn] = useState(0);
  const [captured, setCaptured] = useState({ Ra: false, Rb: false, B: false });
  const [attempts, setAttempts] = useState(1);
  const [timeLeft, setTimeLeft] = useState(() => {
    const savedTime = localStorage.getItem('knightPuzzleTime');
    return savedTime !== null ? parseInt(savedTime, 10) : 15 * 60;
  });
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isKnightSelected, setIsKnightSelected] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  
  // NEW: State-driven animation handler instead of refs
  const [pendingAnimation, setPendingAnimation] = useState(null);
  // PERSIST TIMER TO STORAGE
  useEffect(() => {
    localStorage.setItem('knightPuzzleTime', timeLeft.toString());
  }, [timeLeft]);
  
  // GAME TIMER
  useEffect(() => {
    if (gameOver || gameWon || timeLeft <= 0) return;
    
    const interval = setInterval(() => {
      setTimeLeft(prev => {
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
      B: currentCaptured.B ? null : PATHS.B[t % PATHS.B.length]
    };
  };

  // GET ATTACKED SQUARES
  const getAttackedSquares = (t, currentCaptured) => {
    if (t < 0) return new Set();
    const activePieces = getActivePiecesAtTurn(t, currentCaptured);
    const pieces = [activePieces.Ra, activePieces.Rb, activePieces.B].filter(Boolean);
    const isPiece = (x, y) => pieces.some(p => p[0] === x && p[1] === y);
    const attacked = new Set();

    pieces.forEach(p => attacked.add(`${p[0]},${p[1]}`));

    if (activePieces.Ra || activePieces.Rb) {
      [activePieces.Ra, activePieces.Rb].filter(Boolean).forEach(rook => {
        const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
        dirs.forEach(d => {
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
      const bDirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      bDirs.forEach(d => {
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

    if (currentEnemyPieces.Ra && currentEnemyPieces.Ra[0] === tx && currentEnemyPieces.Ra[1] === ty) newlyCaptured.Ra = true;
    if (currentEnemyPieces.Rb && currentEnemyPieces.Rb[0] === tx && currentEnemyPieces.Rb[1] === ty) newlyCaptured.Rb = true;
    if (currentEnemyPieces.B && currentEnemyPieces.B[0] === tx && currentEnemyPieces.B[1] === ty) newlyCaptured.B = true;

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
      willBecomeUnderAttack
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
    setAttempts(prev => prev + 1);
  };

  const rows = [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = [0, 1, 2, 3, 4, 5, 6, 7];

  const currentEnemyPieces = getActivePiecesAtTurn(enemyTurn, captured);
  const { Ra: activeRa, Rb: activeRb, B: activeB } = currentEnemyPieces;

  // NEW: Collect only the specific landing coordinates from PATHS for alive pieces, excluding their current spot.
  const currentPathSquares = new Set();
  Object.keys(PATHS).forEach(pieceKey => {
    if (!captured[pieceKey]) {
      const currentPos = currentEnemyPieces[pieceKey];
      PATHS[pieceKey].forEach(pos => {
        // Add to set if it's not the exact coordinate the piece is currently on
        if (!currentPos || pos[0] !== currentPos[0] || pos[1] !== currentPos[1]) {
          currentPathSquares.add(`${pos[0]},${pos[1]}`);
        }
      });
    }
  });

  const timerPercentage = (timeLeft / (15 * 60)) * 100;

  const renderPieceIcon = (assetUrl, text, subText) => {
    if (assetUrl) {
      return <img src={assetUrl} style={styles.imgPiece} alt={text} />;
    }
    return (
      <span style={text === '♘' ? styles.pieceKn : styles.pieceBk}>
        {text}
        {subText && <sub style={styles.pieceSub}>{subText}</sub>}
      </span>
    );
  };

  return (
    <div style={styles.page}>
      {/* OVERRIDE DEFAULT VITE STYLES */}
      <style>
        {`
          body, html, #root {
            margin: 0 !important;
            padding: 0 !important;
            max-width: none !important;
            width: 100%;
            min-height: 100vh;
          }
        `}
      </style>

      {/* INSTRUCTIONS MODAL */}
      {showInstructions && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h2 style={styles.modalTitle}>Game Instructions</h2>
            <div style={styles.modalBody}>
              <p>Welcome to Knight&apos;s Passage!</p>
              <ul>
                <li>Move the white Swan from bottom-left to top-right.</li>
                <li>Avoid attacked squares and obstacles.</li>
                <li>Capture pieces by landing on them.</li>
              </ul>
            </div>
            <button style={styles.modalCloseBtn} onClick={() => setShowInstructions(false)}>
              Start Game / Got It
            </button>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={styles.headerBar}>
        <div style={styles.infoTab} onClick={() => setShowInstructions(true)}>
          ℹ️ Info Tab
        </div>
        <div style={styles.titleArea}>
          <h1 style={styles.title}>Knight&apos;s Passage</h1>
        </div>
        <div style={{ width: '100px' }} />
      </div>

      {/* GAME MESSAGE */}
      <div style={styles.messages}>
        {gameOver && <h3 style={styles.dangerText}>{timeLeft === 0 ? "Time's Up!" : "Game Over! Illegal Move."}</h3>}
        {gameWon && <h3 style={styles.successText}>You Win! Knight reached h8.</h3>}
      </div>

      {/* MAIN GAME AREA */}
      <div style={styles.mainArea}>
        {/* LEFT SIDEBAR WITH TIMER */}
        <div style={styles.leftSidebar}>
          <div style={styles.turnCounter}>Turns: {turn}</div>
          
          <div style={styles.sandDialWrapper}>
             <div style={styles.dialWoodCap} />
             <div style={styles.sandDialContainer}>
               <div style={styles.glassTop}>
                 <div style={{ ...styles.sandTop, height: `${timerPercentage}%` }} />
               </div>
               <div style={styles.glassBottom}>
                 <div style={{ ...styles.sandBottom, height: `${100 - timerPercentage}%` }} />
               </div>
             </div>
             <div style={styles.dialWoodCap} />
          </div>

          <div style={styles.timerTextEarthy}>
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
          </div>
        </div>

        {/* CHESSBOARD */}
        <div style={styles.boardWrapper}>
          <img src={chessImage} alt="Chess Board" style={styles.boardImage} />

          <div style={styles.playableBoard}>
            {/* ENEMY PATHS & NEXT MOVE INDICATORS */}
            <svg style={styles.svgOverlay}>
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
            {rows.map(y =>
              cols.map(x => {
                const isKnightSquare = knight[0] === x && knight[1] === y;
                const isGoal = x === 7 && y === 7;
                const isPossibleMove = isKnightSelected && !isAnimating && isValidKnightMove(knight[0], knight[1], x, y);
                const hasEnemy =
                  (activeRa && activeRa[0] === x && activeRa[1] === y) ||
                  (activeRb && activeRb[0] === x && activeRb[1] === y) ||
                  (activeB && activeB[0] === x && activeB[1] === y);
                  
                // NEW: Check if this grid coordinate is one of the designated PATH landing spots
                const isPathSquare = currentPathSquares.has(`${x},${y}`);

                return (
                  <div
                    key={`${x}-${y}`}
                    onClick={() => handleSquareClick(x, y)}
                    style={{
                      ...styles.square,
                      cursor: (isPossibleMove || (isKnightSquare && !isAnimating)) ? 'pointer' : 'default',
                      outline: (isKnightSquare && isKnightSelected) ? '4px solid #ffea00 inset' : 'none'
                    }}
                  >
                    {isPossibleMove && !hasEnemy && <div style={styles.highlightDot} />}
                    {isPossibleMove && hasEnemy && <div style={styles.captureRing} />}
                    
                    {/* Render white dot on path landing squares, excluding the piece's own square */}
                    {isPathSquare && !hasEnemy && <div style={styles.pathDot} />}

                    {isGoal && !isKnightSquare && <span style={styles.goal}>
                      <img 
                          src={PIECE_ASSETS.Goal} 
                          alt="Goal" 
                          style={{ 
                            width: '80%', 
                            height: '80%', 
                            pointerEvents: 'none',
                            transform: 'translateX(12px)' 
                          }} 
                        />
                      </span>}
                  </div>
                );
              })
            )}

            {/* KNIGHT */}
            <div style={{ ...styles.overlayPiece, left: `${knight[0] * 12.5}%`, top: `${(7 - knight[1]) * 12.5}%` }}>
              {renderPieceIcon(PIECE_ASSETS.Knight, '♘')}
            </div>

            {/* ENEMIES */}
            {activeRa && (
              <div style={{ ...styles.overlayPiece, left: `${activeRa[0] * 12.5}%`, top: `${(7 - activeRa[1]) * 12.5}%` }}>
                {renderPieceIcon(PIECE_ASSETS.RookA, '♜', 'Ra')}
              </div>
            )}
            {activeRb && (
              <div style={{ ...styles.overlayPiece, left: `${activeRb[0] * 12.5}%`, top: `${(7 - activeRb[1]) * 12.5}%` }}>
                {renderPieceIcon(PIECE_ASSETS.RookB, '♜', 'Rb')}
              </div>
            )}
            {activeB && (
              <div style={{ ...styles.overlayPiece, left: `${activeB[0] * 12.5}%`, top: `${(7 - activeB[1]) * 12.5}%` }}>
                {renderPieceIcon(PIECE_ASSETS.Bishop, '♝', 'B')}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div style={styles.rightSidebar}>
          <div style={styles.attemptsBox}>
            <span style={styles.attemptsLabel}>Attempts</span>
            <span style={styles.attemptsCount}>{attempts}</span>
          </div>
          <button style={styles.redResetBtn} onClick={resetGame}>
            Reset Game
          </button>
        </div>
      </div>
    </div>
  );
}

// STYLES
const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
    minHeight: '100vh',
    position: 'relative',
    backgroundImage: `url(${backgroundImage})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    fontFamily: 'serif',
    overflowX: 'hidden'
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: '30px 40px',
    borderRadius: '12px',
    maxWidth: '500px',
    width: '90%',
    boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px'
  },
  modalTitle: {
    margin: 0,
    fontSize: '2rem',
    color: '#333'
  },
  modalBody: {
    textAlign: 'left',
    color: '#555',
    fontSize: '1.1rem',
    lineHeight: '1.6',
    minHeight: '100px'
  },
  modalCloseBtn: {
    backgroundColor: '#333',
    color: '#fff',
    border: 'none',
    padding: '12px 20px',
    fontSize: '1.1rem',
    fontWeight: 'bold',
    borderRadius: '8px',
    cursor: 'pointer',
    alignSelf: 'center'
  },
  headerBar: {
    display: 'flex',
    width: '100%',
    maxWidth: '1200px',
    justifyContent: 'space-between',
    padding: '20px 40px',
    boxSizing: 'border-box'
  },
  infoTab: {
    fontSize: '1rem',
    fontWeight: 'bold',
    backgroundColor: '#3e2723', 
    color: '#d7ccc8', 
    padding: '10px 20px',
    borderRadius: '2px', 
    border: '2px solid #5d4037', 
    cursor: 'pointer',
    alignSelf: 'flex-start',
    boxShadow: 'inset 0 0 5px #000, 4px 4px 0px rgba(0,0,0,0.5)',
    textTransform: 'uppercase',
    letterSpacing: '2px',
    fontFamily: 'serif'
  },
  titleArea: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1
  },
  title: {
    fontSize: '3rem',
    margin: '0 0 10px 0',
    color: '#E6C280',
    textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
  },
  messages: {
    minHeight: '40px',
    textAlign: 'center'
  },
  dangerText: {
    color: '#f44336',
    margin: 0,
    fontSize: '1.5rem',
    textShadow: '1px 1px 2px #000'
  },
  successText: {
    color: '#4caf50',
    margin: 0,
    fontSize: '1.5rem',
    textShadow: '1px 1px 2px #000'
  },
  mainArea: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '40px',
    marginTop: '10px',
    width: '100%',
    boxSizing: 'border-box'
  },
  leftSidebar: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
    width: '150px'
  },
  turnCounter: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#E6C280',
    textShadow: '2px 2px 4px #000'
  },
  sandDialWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
    filter: 'drop-shadow(3px 5px 6px rgba(0,0,0,0.7))',
  },
  dialWoodCap: {
    width: '70px',
    height: '6px',
    backgroundColor: '#3e2723',
    border: '1px solid #1a0f0b',
    borderRadius: '2px',
  },
  sandDialContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '60px',
  },
  glassTop: {
    width: '56px',
    height: '60px',
    backgroundColor: 'rgba(215, 204, 200, 0.15)',
    clipPath: 'polygon(5% 0, 95% 0, 50% 100%)',
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sandTop: {
    width: '100%',
    backgroundColor: '#d7ccc8',
    transition: 'height 1s linear',
  },
  glassBottom: {
    width: '56px',
    height: '60px',
    backgroundColor: 'rgba(215, 204, 200, 0.15)',
    clipPath: 'polygon(50% 0, 5% 100%, 95% 100%)',
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sandBottom: {
    width: '100%',
    backgroundColor: '#d7ccc8',
    transition: 'height 1s linear',
  },
  timerTextEarthy: {
    fontSize: '1.2rem',
    color: '#E6C280',
    fontWeight: 'bold',
    textShadow: '2px 2px 3px #000',
    letterSpacing: '1px'
  },
  rightSidebar: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
    width: '150px'
  },
  attemptsBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    backgroundColor: '#3e2723',
    padding: '15px 30px',
    borderRadius: '4px',
    boxShadow: 'inset 0 0 5px #000, 4px 4px 0px rgba(0,0,0,0.5)',
    border: '2px solid #5d4037'
  },
  attemptsLabel: {
    fontSize: '1rem',
    color: '#d7ccc8',
    textTransform: 'uppercase',
    letterSpacing: '1px'
  },
  attemptsCount: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#E6C280'
  },
  redResetBtn: {
    backgroundColor: '#d32f2f',
    color: '#fff',
    padding: '12px 24px',
    fontSize: '1rem',
    fontWeight: 'bold',
    borderRadius: '2px',
    cursor: 'pointer',
    boxShadow: 'inset 0 0 5px #000, 4px 4px 0px rgba(0,0,0,0.5)',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    border: '2px solid #8e0000',
    transition: 'transform 0.1s'
  },
  boardWrapper: {
    width: '800px',
    aspectRatio: '1246 / 1262',
    position: 'relative',
    overflow: 'hidden',
    borderRadius: '8px',
    boxShadow: '0 12px 24px rgba(0,0,0,0.7)',
    flexShrink: 0
  },
  boardImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'fill',
    pointerEvents: 'none',
    zIndex: 0
  },
  playableBoard: {
    position: 'absolute',
    left: '13.54%',
    top: '12.76%',
    width: '72.07%',
    height: '71.16%',
    display: 'grid',
    gridTemplateColumns: 'repeat(8, 1fr)',
    gridTemplateRows: 'repeat(8, 1fr)',
    zIndex: 1
  },
  square: {
    width: '100%',
    height: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    userSelect: 'none',
    position: 'relative',
    backgroundColor: 'transparent',
    border: 'none',
    boxShadow: 'none',
    boxSizing: 'border-box'
  },
  overlayPiece: {
    position: 'absolute',
    width: '12.5%',
    height: '12.5%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
    transition: 'top 0.4s ease-in-out, left 0.4s ease-in-out',
    zIndex: 10
  },
  imgPiece: {
    width: '130%',
    height: '110%',
  },
  pieceKn: {
    fontSize: '100px',
    color: '#fff',
    textShadow: '0 0 4px #000, 0 0 4px #000',
    lineHeight: 1
  },
  pieceBk: {
    fontSize: '60px',
    color: '#000',
    textShadow: '0 0 2px #fff',
    lineHeight: 1,
    position: 'relative'
  },
  pieceSub: {
    fontSize: '14px',
    position: 'absolute',
    bottom: '-2px',
    right: '-12px',
    fontWeight: 'bold',
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: '2px 4px',
    borderRadius: '4px',
    border: '1px solid #000'
  },
  highlightDot: {
    position: 'absolute',
    width: '25px',
    height: '25px',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    borderRadius: '50%',
    zIndex: 5,
    pointerEvents: 'none'
  },
  captureRing: {
    position: 'absolute',
    width: '70%',
    height: '70%',
    border: '6px solid rgba(0, 0, 0, 0.30)',
    borderRadius: '50%',
    zIndex: 5,
    pointerEvents: 'none',
    boxSizing: 'border-box'
  },
  goal: {
    opacity: 1,
    fontSize: '40px',
    pointerEvents: 'none'
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: 5,
  },
  pathDot: {
    position: 'absolute',
    width: '14px',
    height: '14px',
    backgroundColor: '#ffffff',
    borderRadius: '50%',
    zIndex: 4,
    pointerEvents: 'none',
    opacity: 0.75,
    boxShadow: '0 0 4px rgba(0,0,0,0.5)'
  }
};