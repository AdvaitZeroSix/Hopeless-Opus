import React, { useState, useRef, useEffect } from 'react';

// ==========================================
// IMAGE CONFIGURATION
// To use images instead of text placeholders, 
// replace `null` with your image URL or import path.
// ==========================================
const PIECE_ASSETS = {
  Knight: "https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fstatic.vecteezy.com%2Fsystem%2Fresources%2Fthumbnails%2F045%2F686%2F343%2Fsmall_2x%2Fwhite-knight-chess-piece-3d-design-free-png.png&f=1&nofb=1&ipt=b2fb86c54a5768e5aee0aeaf96d7192623aa6363dfdf14d147d2063a8641ce9d", 
  RookA: null,  
  RookB: null,  
  Bishop: null, 
  Goal: null    
};

// Coordinates represent [x, y] where x is file (0-7 for a-h) and y is rank (0-7 for 1-8).
const PATHS = {
  Ra: [[4, 4], [4, 7], [1, 7], [1, 4]], // b8 -> b5 -> e5 -> e8
  Rb: [[6, 3], [5, 3], [5, 2], [6, 2]], // g4 -> f4 -> f3 -> g3
  B:  [[4, 6], [3, 5], [0, 2], [2, 0], [6, 4]]  // e7 -> d6 -> a3 -> c1 -> g5
};

let resetAllowed = false;
export default function KnightPuzzleGame() {

  const [knight, setKnight] = useState([0, 0]); // Starts at a1 (0, 0)
  const [turn, setTurn] = useState(0); 
  const [enemyTurn, setEnemyTurn] = useState(0); 
  
  const [captured, setCaptured] = useState({ Ra: false, Rb: false, B: false });
  const [attempts, setAttempts] = useState(1);
  const [timeLeft, setTimeLeft] = useState(15 * 60); // 15 Minutes in seconds
  
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [isKnightSelected, setIsKnightSelected] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false); 
  
  // Instructions modal state (Defaults to true so it shows up before the game starts)
  const [showInstructions, setShowInstructions] = useState(true);

  const timerRef1 = useRef(null);
  const timerRef2 = useRef(null);

  const clearMoveTimeouts = () => {
    if (timerRef1.current) clearTimeout(timerRef1.current);
    if (timerRef2.current) clearTimeout(timerRef2.current);
  };

  // Global 15 Minute Timer Logic (Unaffected by instruction modal toggling)
  useEffect(() => {
    if (gameOver || gameWon || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gameOver, gameWon, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !gameOver && !gameWon) {
      setGameOver(true);
    }
  }, [timeLeft, gameOver, gameWon]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => clearMoveTimeouts();
  }, []);

  // Filter out captured pieces
  const getActivePiecesAtTurn = (t, currentCaptured) => {
    if (t < 0) return {};
    return {
      Ra: currentCaptured.Ra ? null : PATHS.Ra[t % PATHS.Ra.length],
      Rb: currentCaptured.Rb ? null : PATHS.Rb[t % PATHS.Rb.length],
      B: currentCaptured.B ? null : PATHS.B[t % PATHS.B.length]
    };
  };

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

  const isValidKnightMove = (sx, sy, tx, ty) => {
    const dx = Math.abs(sx - tx);
    const dy = Math.abs(sy - ty);
    return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  };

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

    // 1. Calculate captures BEFORE executing knight move
    const currentEnemyPieces = getActivePiecesAtTurn(enemyTurn, captured);
    let newlyCaptured = { ...captured };
    
    if (currentEnemyPieces.Ra && currentEnemyPieces.Ra[0] === tx && currentEnemyPieces.Ra[1] === ty) newlyCaptured.Ra = true;
    if (currentEnemyPieces.Rb && currentEnemyPieces.Rb[0] === tx && currentEnemyPieces.Rb[1] === ty) newlyCaptured.Rb = true;
    if (currentEnemyPieces.B && currentEnemyPieces.B[0] === tx && currentEnemyPieces.B[1] === ty) newlyCaptured.B = true;

    const nextTurn = turn + 1;
    const targetKey = `${tx},${ty}`;
    const isGoalSquare = tx === 7 && ty === 7;

    // Danger checks:
    // A) Is the square ALREADY under attack right now?
    const previousAttacks = getAttackedSquares(turn, newlyCaptured);
    const isDirectlyUnderAttack = previousAttacks.has(targetKey);

    // B) Will the square become under attack once enemy pieces complete their step?
    const nextAttacks = getAttackedSquares(nextTurn, newlyCaptured);
    const willBecomeUnderAttack = nextAttacks.has(targetKey);

    // Visually move the knight
    setKnight([tx, ty]);
    setTurn(nextTurn);
    resetAllowed = true;
    setCaptured(newlyCaptured);
    setIsKnightSelected(false);

    // CASE 1: DIRECTLY MOVES INTO DANGER
    // Declare illegal move immediately, DO NOT move enemy pieces
    // We ignore this if the move is to the winning goal square
    if (isDirectlyUnderAttack && !isGoalSquare) {
      setGameOver(true);
      return;
    }

    // CASE 2: CURRENT SQUARE IS SAFE (Enemy pieces will move)
    setIsAnimating(true); // Lock the board interactions

    // Step 1: Allow knight movement animation (400ms)
    timerRef1.current = setTimeout(() => {
      // Step 2: Trigger enemy pieces walk
      setEnemyTurn(nextTurn);

      // Step 3: Wait for enemy pieces walk animation (400ms)
      timerRef2.current = setTimeout(() => {
        setIsAnimating(false);

        // Check if the square became unsafe due to enemy movements
        // Bypassed if we just reached the goal square
        if (isGoalSquare) {
          setGameWon(true);
        } else if (willBecomeUnderAttack) {
          setGameOver(true);
        }
      }, 400);
    }, 400);
  };

  const resetGame = () => {
    if(resetAllowed === true){
      clearMoveTimeouts();
      setKnight([0, 0]);
      setTurn(0);
      setEnemyTurn(0);
      setCaptured({ Ra: false, Rb: false, B: false });
      setGameOver(false);
      resetAllowed = false;
      setGameWon(false);
      setIsKnightSelected(false);
      setIsAnimating(false);
      // Note: Timer persists across resets
      setAttempts(prev => prev + 1);
    }
  };

  // Rendering Helpers
  const rows = [7, 6, 5, 4, 3, 2, 1, 0]; 
  const cols = [0, 1, 2, 3, 4, 5, 6, 7]; 
  
  const currentEnemyPieces = getActivePiecesAtTurn(enemyTurn, captured);
  const activeRa = currentEnemyPieces.Ra;
  const activeRb = currentEnemyPieces.Rb;
  const activeB = currentEnemyPieces.B;

  // Calculates timer bar color (Green -> Yellow -> Red)
  const timerPercentage = (timeLeft / (15 * 60)) * 100;
  const timerColor = timerPercentage > 50 ? '#4caf50' : timerPercentage > 20 ? '#ff9800' : '#f44336';

  const renderPieceIcon = (assetUrl, text, subText) => {
    if (assetUrl) return <img src={assetUrl} style={styles.imgPiece} alt={text} />;
    return (
      <span style={text === '♘' ? styles.pieceKn : styles.pieceBk}>
        {text}
        {subText && <sub style={styles.pieceSub}>{subText}</sub>}
      </span>
    );
  };

  return (
    <div style={styles.page}>
      
      {/* Instructions Modal / Overlay */}
      {showInstructions && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h2 style={styles.modalTitle}>Game Instructions</h2>
            <div style={styles.modalBody}>
              {/* EDITABLE INSTRUCTIONS AREA */}
              <p>Welcome to Knight's Passage! Add your custom gameplay instructions here.</p>
              <ul>
                <li>Move the white knight from bottom-left to top-right.</li>
                <li>Avoid attacked squares and obstacles.</li>
                <li>Capture pieces by landing on them.</li>
              </ul>
            </div>
            <button 
              style={styles.modalCloseBtn} 
              onClick={() => setShowInstructions(false)}
            >
              Start Game / Got It
            </button>
          </div>
        </div>
      )}

      {/* Top Header Section */}
      <div style={styles.headerBar}>
        <div 
          style={styles.infoTab} 
          onClick={() => setShowInstructions(true)}
        >
          ℹ️ Info Tab
        </div>
        <div style={styles.titleArea}>
          <h1 style={styles.title}>Knight's Passage</h1>
          <div style={styles.timerContainer}>
            <div style={{ ...styles.timerBar, width: `${timerPercentage}%`, backgroundColor: timerColor }}></div>
          </div>
          <span style={styles.timerText}>{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')} remaining</span>
        </div>
        <div style={{ width: '100px' }}>{/* Placeholder for header balance */}</div>
      </div>

      <div style={styles.messages}>
        {gameOver && <h3 style={styles.dangerText}>{timeLeft === 0 ? "Time's Up!" : "Game Over! Illegal Move."}</h3>}
        {gameWon && <h3 style={styles.successText}>You Win! Knight reached h8.</h3>}
      </div>

      {/* Main Game Area */}
      <div style={styles.mainArea}>
        
        {/* Left Sidebar */}
        <div style={styles.leftSidebar}>
          No of turns {turn}
        </div>

        {/* Center Board */}
        <div style={styles.boardWrapper}>
          <div style={styles.board}>
            
            {/* Grid Cells Rendering */}
            {rows.map(y => 
              cols.map(x => {
                const isDark = (x + y) % 2 === 0;
                const isKnightSquare = knight[0] === x && knight[1] === y;
                const isGoal = x === 7 && y === 7;
                
                // Allow click cues on grid cells
                const isPossibleMove = isKnightSelected && !isAnimating && isValidKnightMove(knight[0], knight[1], x, y);
                
                // Determine if a piece is visually on this square for the capture ring
                const hasEnemy = (activeRa && activeRa[0] === x && activeRa[1] === y) ||
                                 (activeRb && activeRb[0] === x && activeRb[1] === y) ||
                                 (activeB && activeB[0] === x && activeB[1] === y);

                return (
                  <div 
                    key={`${x}-${y}`} 
                    onClick={() => handleSquareClick(x, y)}
                    style={{
                      ...styles.square,
                      backgroundColor: isDark ? '#a87b5a' : '#eadaab',
                      cursor: (isPossibleMove || (isKnightSquare && !isAnimating)) ? 'pointer' : 'default',
                      outline: isKnightSquare && isKnightSelected ? '4px solid #ffea00 inset' : 'none'
                    }}
                  >
                    {isPossibleMove && !hasEnemy && <div style={styles.highlightDot}></div>}
                    {isPossibleMove && hasEnemy && <div style={styles.captureRing}></div>}
                    
                    {isGoal && !isKnightSquare && (
                       PIECE_ASSETS.Goal 
                        ? <img src={PIECE_ASSETS.Goal} style={{...styles.imgPiece, opacity: 0.4}} alt="Goal" /> 
                        : <span style={{opacity: 0.3, fontSize: '40px', pointerEvents: 'none'}}>♕</span>
                    )}
                  </div>
                );
              })
            )}

            {/* Overlays for sliding piece animations (pointerEvents: none passes clicks to the grid below) */}
            
            {/* Player Knight */}
            <div style={{...styles.overlayPiece, top: `${(7 - knight[1]) * 90}px`, left: `${knight[0] * 90}px`}}>
              {renderPieceIcon(PIECE_ASSETS.Knight, '♘')}
            </div>

            {/* Enemy Pieces */}
            {activeRa && (
              <div style={{...styles.overlayPiece, top: `${(7 - activeRa[1]) * 90}px`, left: `${activeRa[0] * 90}px`}}>
                {renderPieceIcon(PIECE_ASSETS.RookA, '♜', 'Ra')}
              </div>
            )}
            {activeRb && (
              <div style={{...styles.overlayPiece, top: `${(7 - activeRb[1]) * 90}px`, left: `${activeRb[0] * 90}px`}}>
                {renderPieceIcon(PIECE_ASSETS.RookB, '♜', 'Rb')}
              </div>
            )}
            {activeB && (
              <div style={{...styles.overlayPiece, top: `${(7 - activeB[1]) * 90}px`, left: `${activeB[0] * 90}px`}}>
                {renderPieceIcon(PIECE_ASSETS.Bishop, '♝', 'B')}
              </div>
            )}

          </div>
        </div>

        {/* Right Sidebar */}
        <div style={styles.rightSidebar}>
          <div style={styles.attemptsBox}>
            <span style={styles.attemptsLabel}>Attempts</span>
            <span style={styles.attemptsCount}>{attempts}</span>
          </div>
          <button style={styles.redResetBtn} onClick={resetGame}>Reset Game</button>
        </div>

      </div>
    </div>
  );
}

// Inline CSS for single-file portability
const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
    fontFamily: 'sans-serif',
    backgroundColor: '#f9f9f9',
    minHeight: '100vh',
    position: 'relative'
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
    fontSize: '1.2rem',
    fontWeight: 'bold',
    backgroundColor: '#333',
    color: '#fff',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    alignSelf: 'flex-start',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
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
    color: '#222'
  },
  timerContainer: {
    width: '100%',
    maxWidth: '400px',
    height: '20px',
    backgroundColor: '#ddd',
    borderRadius: '10px',
    overflow: 'hidden',
    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
  },
  timerBar: {
    height: '100%',
    transition: 'width 1s linear, background-color 1s linear'
  },
  timerText: {
    marginTop: '5px',
    fontSize: '1rem',
    color: '#666',
    fontWeight: 'bold'
  },
  messages: {
    minHeight: '40px',
    textAlign: 'center'
  },
  mainArea: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '60px',
    marginTop: '10px'
  },
  leftSidebar: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    color: '#333',
    width: '150px',
    textAlign: 'right'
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
    backgroundColor: '#fff',
    padding: '15px 30px',
    borderRadius: '8px',
    boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
    border: '1px solid #ccc'
  },
  attemptsLabel: {
    fontSize: '1.2rem',
    color: '#666'
  },
  attemptsCount: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#333'
  },
  redResetBtn: {
    backgroundColor: '#d32f2f',
    color: '#fff',
    border: 'none',
    padding: '12px 24px',
    fontSize: '1.2rem',
    fontWeight: 'bold',
    borderRadius: '8px',
    cursor: 'pointer',
    boxShadow: '0 4px 6px rgba(0,0,0,0.2)',
    transition: 'transform 0.1s'
  },
  boardWrapper: {
    padding: '10px',
    backgroundColor: '#444',
    borderRadius: '8px',
    boxShadow: '0 8px 16px rgba(0,0,0,0.4)'
  },
  board: {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: 'repeat(8, 90px)',
    gridTemplateRows: 'repeat(8, 90px)',
    border: '2px solid #222'
  },
  square: {
    width: '90px',
    height: '90px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    userSelect: 'none',
    position: 'relative'
  },
  overlayPiece: {
    position: 'absolute',
    width: '90px',
    height: '90px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none', 
    transition: 'top 0.4s ease-in-out, left 0.4s ease-in-out',
    zIndex: 10
  },
  pieceKn: {
    fontSize: '60px',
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
  imgPiece: {
    width: '70px',
    height: '70px',
    objectFit: 'contain'
  },
  highlightDot: {
    position: 'absolute',
    width: '25px',
    height: '25px',
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: '50%',
    zIndex: 1
  },
  captureRing: {
    position: 'absolute',
    width: '70px',
    height: '70px',
    border: '6px solid rgba(0, 0, 0, 0.25)',
    borderRadius: '50%',
    zIndex: 1
  },
  dangerText: {
    color: '#d32f2f',
    margin: '0',
    fontSize: '1.5rem'
  },
  successText: {
    color: '#2e7d32',
    margin: '0',
    fontSize: '1.5rem'
  }
};