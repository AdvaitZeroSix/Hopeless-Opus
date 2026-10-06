import { useEffect, useState } from "react";

const solvedPuzzle = [1, 2, 3, 4, 5, 6, 7, 8, 0];

function isAdjacent(index1, index2) {
  const row1 = Math.floor(index1 / 3);
  const col1 = index1 % 3;

  const row2 = Math.floor(index2 / 3);
  const col2 = index2 % 3;

  return Math.abs(row1 - row2) + Math.abs(col1 - col2) === 1;
}

function createShuffledPuzzle() {
  let puzzle = [...solvedPuzzle];
  let previousEmpty = -1;

  // Make 100 legal moves so the puzzle stays solvable
  for (let i = 0; i < 100; i++) {
    const emptyIndex = puzzle.indexOf(0);

    const possibleMoves = [];

    for (let j = 0; j < 9; j++) {
      if (
        j !== previousEmpty &&
        isAdjacent(j, emptyIndex)
      ) {
        possibleMoves.push(j);
      }
    }

    const randomMove =
      possibleMoves[
        Math.floor(Math.random() * possibleMoves.length)
      ];

    [puzzle[randomMove], puzzle[emptyIndex]] = [
      puzzle[emptyIndex],
      puzzle[randomMove],
    ];

    previousEmpty = emptyIndex;
  }

  return puzzle;
}

function App() {
  const [puzzle, setPuzzle] = useState(createShuffledPuzzle);
  const [moves, setMoves] = useState(0);
  const [time, setTime] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [won, setWon] = useState(false);

  // Timer
  useEffect(() => {
    if (!gameStarted || won) return;

    const interval = setInterval(() => {
      setTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [gameStarted, won]);

  function moveTile(index) {
    if (won) return;

    const emptyIndex = puzzle.indexOf(0);

    if (!isAdjacent(index, emptyIndex)) {
      return;
    }

    const newPuzzle = [...puzzle];

    [newPuzzle[index], newPuzzle[emptyIndex]] = [
      newPuzzle[emptyIndex],
      newPuzzle[index],
    ];

    setPuzzle(newPuzzle);
    setMoves((prev) => prev + 1);

    if (!gameStarted) {
      setGameStarted(true);
    }

    // Check win
    if (
      newPuzzle.every(
        (value, index) => value === solvedPuzzle[index]
      )
    ) {
      setWon(true);
    }
  }

  function shufflePuzzle() {
    setPuzzle(createShuffledPuzzle());
    setMoves(0);
    setTime(0);
    setGameStarted(false);
    setWon(false);
  }

  function resetPuzzle() {
    setPuzzle([...solvedPuzzle]);
    setMoves(0);
    setTime(0);
    setGameStarted(false);
    setWon(false);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">

      <div className="w-full max-w-lg">

        {/* Header */}
        <div className="text-center mb-8">

          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            Sliding Puzzle
          </h1>

          <p className="text-slate-400 mt-3">
            Arrange the tiles from 1 to 8
          </p>

        </div>


        {/* Stats */}
        <div className="flex justify-between mb-4">

          <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-3">
            <p className="text-xs text-slate-500 uppercase">
              Moves
            </p>

            <p className="text-xl font-bold">
              {moves}
            </p>
          </div>


          <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 text-right">
            <p className="text-xs text-slate-500 uppercase">
              Time
            </p>

            <p className="text-xl font-bold">
              {time}s
            </p>
          </div>

        </div>


        {/* Puzzle */}
        <div className="grid grid-cols-3 gap-3 bg-slate-900 border border-slate-800 p-3 rounded-2xl">

          {puzzle.map((number, index) => {

            const isEmpty = number === 0;

            return (
              <button
                key={index}
                onClick={() => moveTile(index)}
                disabled={isEmpty || won}
                className={`
                  aspect-square rounded-xl
                  flex flex-col items-center justify-center
                  transition-all duration-150

                  ${
                    isEmpty
                      ? "bg-transparent cursor-default"
                      : "bg-blue-600 hover:bg-blue-500 hover:scale-[0.97] active:scale-95"
                  }
                `}
              >

                {!isEmpty && (
                  <>
                    <span className="text-4xl sm:text-5xl font-bold">
                      {number}
                    </span>

                    <span className="text-xs text-blue-200 mt-1">
                      IMAGE {number}
                    </span>
                  </>
                )}

              </button>
            );
          })}

        </div>


        {/* Win message */}
        <div className="h-12 flex items-center justify-center">

          {won && (
            <p className="text-green-400 font-bold text-lg">
              🎉 Puzzle Solved!
            </p>
          )}

        </div>


        {/* Controls */}
        <div className="grid grid-cols-2 gap-3">

          <button
            onClick={shufflePuzzle}
            className="
              py-3 rounded-xl
              bg-blue-600 hover:bg-blue-500
              font-semibold
              transition
            "
          >
            🔀 Shuffle
          </button>


          <button
            onClick={resetPuzzle}
            className="
              py-3 rounded-xl
              bg-slate-800 hover:bg-slate-700
              font-semibold
              transition
            "
          >
            ↩ Reset
          </button>

        </div>

      </div>

    </div>
  );
}

export default App;