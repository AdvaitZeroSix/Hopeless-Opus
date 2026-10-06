import { useEffect, useRef, useState } from "react";

const SIZE = 7;

/* =========================================================
   THE ROYAL BOARD

   P = Purple
   O = Orange
   B = Blue
   G = Green
   W = White
   R = Red
   Y = Yellow
   ========================================================= */

const board = [
  ["P", "P", "P", "O", "O", "O", "O"],
  ["P", "P", "P", "P", "B", "B", "O"],
  ["P", "P", "P", "B", "B", "B", "O"],
  ["P", "P", "G", "W", "B", "R", "O"],
  ["P", "G", "G", "G", "R", "R", "O"],
  ["P", "G", "G", "R", "R", "O", "O"],
  ["P", "Y", "Y", "Y", "Y", "Y", "Y"],
];

/* =========================================================
   HISTORIC / MEDIEVAL COLOUR PALETTE
   ========================================================= */

const regionColors = {
  P: "#B8A2D8",
  O: "#F3C58F",
  B: "#8EB4ED",
  G: "#A9D594",
  W: "#D8D8D8",
  R: "#FF765F",
  Y: "#E5F27D",
};

/* =========================================================
   CORRECT SOLUTION

   Row 1 → Column 7
   Row 2 → Column 1
   Row 3 → Column 6
   Row 4 → Column 4
   Row 5 → Column 2
   Row 6 → Column 5
   Row 7 → Column 3
   ========================================================= */

const solution = new Set([
  "0-6",
  "1-0",
  "2-5",
  "3-3",
  "4-1",
  "5-4",
  "6-2",
]);

/* =========================================================
   TIMER
   ========================================================= */

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(
    2,
    "0"
  )}`;
}

/* =========================================================
   REGION BORDER LOGIC
   ========================================================= */

function getCellBorders(row, col) {
  const current = board[row][col];

  const borders = {};

  if (row === 0 || board[row - 1][col] !== current) {
    borders.borderTop = "3px solid #241A12";
  } else {
    borders.borderTop = "1px solid rgba(36,26,18,0.45)";
  }

  if (row === SIZE - 1 || board[row + 1][col] !== current) {
    borders.borderBottom = "3px solid #241A12";
  } else {
    borders.borderBottom = "1px solid rgba(36,26,18,0.45)";
  }

  if (col === 0 || board[row][col - 1] !== current) {
    borders.borderLeft = "3px solid #241A12";
  } else {
    borders.borderLeft = "1px solid rgba(36,26,18,0.45)";
  }

  if (col === SIZE - 1 || board[row][col + 1] !== current) {
    borders.borderRight = "3px solid #241A12";
  } else {
    borders.borderRight = "1px solid rgba(36,26,18,0.45)";
  }

  return borders;
}

/* =========================================================
   MAIN GAME
   ========================================================= */

export default function QueensHistoric() {
  /*
    0 = Empty
    1 = X
    2 = Crown
  */

  const [cells, setCells] = useState(() =>
    Array.from({ length: SIZE }, () => Array(SIZE).fill(0))
  );

  /* NEW:
     Controls whether the game has started.
  */
  const [gameStarted, setGameStarted] = useState(false);

  const [elapsedTime, setElapsedTime] = useState(0);

  const [gameComplete, setGameComplete] = useState(false);

  const [showInvalidPopup, setShowInvalidPopup] = useState(false);

  const popupTimerRef = useRef(null);

  /* =======================================================
     TIMER

     Timer starts ONLY after Play Game is clicked.
     ======================================================= */

  useEffect(() => {
    if (!gameStarted || gameComplete) return;

    const timer = setInterval(() => {
      setElapsedTime((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [gameStarted, gameComplete]);

  /* =======================================================
     CLEAN POPUP TIMER
     ======================================================= */

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) {
        clearTimeout(popupTimerRef.current);
      }
    };
  }, []);

  /* =======================================================
     START GAME
     ======================================================= */

  const startGame = () => {
    setGameStarted(true);
  };

  /* =======================================================
     CHECK IF CROWN CAN BE PLACED
     ======================================================= */

  const canPlaceCrown = (row, col) => {
    /*
      RULE 1:
      One crown per row
    */

    for (let c = 0; c < SIZE; c++) {
      if (c !== col && cells[row][c] === 2) {
        return false;
      }
    }

    /*
      RULE 2:
      One crown per column
    */

    for (let r = 0; r < SIZE; r++) {
      if (r !== row && cells[r][col] === 2) {
        return false;
      }
    }

    /*
      RULE 3:
      One crown per coloured region
    */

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

    /*
      RULE 4:
      Crowns cannot touch.

      Checks all 8 neighbouring cells,
      including diagonals.
    */

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;

        const newRow = row + dr;
        const newCol = col + dc;

        if (
          newRow >= 0 &&
          newRow < SIZE &&
          newCol >= 0 &&
          newCol < SIZE
        ) {
          if (cells[newRow][newCol] === 2) {
            return false;
          }
        }
      }
    }

    return true;
  };

  /* =======================================================
     CHECK WHETHER PUZZLE IS COMPLETE
     ======================================================= */

  const checkComplete = (updatedCells) => {
    let crownCount = 0;

    /* Count crowns */

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (updatedCells[r][c] === 2) {
          crownCount++;
        }
      }
    }

    if (crownCount !== SIZE) {
      return false;
    }

    /* One crown per row */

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

    /* One crown per column */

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

    /* One crown per region */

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

    /* No crowns touching */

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

  /* =======================================================
     INVALID MOVE POPUP
     ======================================================= */

  const triggerInvalidPopup = () => {
    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
    }

    setShowInvalidPopup(true);

    popupTimerRef.current = setTimeout(() => {
      setShowInvalidPopup(false);
    }, 700);
  };

  /* =======================================================
     CELL CLICK

     EMPTY → X
     X → CROWN
     CROWN → EMPTY
     ======================================================= */

  const handleCellClick = (row, col) => {
    if (!gameStarted || gameComplete) return;

    const current = cells[row][col];

    /* EMPTY → X */

    if (current === 0) {
      const updated = cells.map((r) => [...r]);

      updated[row][col] = 1;

      setCells(updated);

      return;
    }

    /* X → CROWN */

    if (current === 1) {
      if (!canPlaceCrown(row, col)) {
        triggerInvalidPopup();
        return;
      }

      const updated = cells.map((r) => [...r]);

      updated[row][col] = 2;

      setCells(updated);

      if (checkComplete(updated)) {
        setGameComplete(true);
      }

      return;
    }

    /* CROWN → EMPTY */

    if (current === 2) {
      const updated = cells.map((r) => [...r]);

      updated[row][col] = 0;

      setCells(updated);

      setGameComplete(false);
    }
  };

  /* =======================================================
     RESET GAME
     ======================================================= */

  const resetGame = () => {
    setCells(
      Array.from(
        { length: SIZE },
        () => Array(SIZE).fill(0)
      )
    );

    setElapsedTime(0);
    setGameComplete(false);
    setGameStarted(false);
    setShowInvalidPopup(false);

    if (popupTimerRef.current) {
      clearTimeout(popupTimerRef.current);
    }
  };

  /* =======================================================
     INSTRUCTIONS SCREEN
     ======================================================= */

  if (!gameStarted) {
    return (
      <div
        className="
          relative
          min-h-screen
          w-full
          flex
          items-center
          justify-center
          px-4
          py-7
          overflow-hidden
        "
        style={{
          background:
            "radial-gradient(circle at center, #E4D4B1 0%, #BFA477 55%, #7C6240 100%)",
        }}
      >

        {/* Old paper texture */}

        <div
          className="
            pointer-events-none
            fixed
            inset-0
            opacity-[0.10]
            z-0
          "
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(55,39,22,0.4) 0px, rgba(55,39,22,0.4) 1px, transparent 1px, transparent 5px)",
          }}
        />

        {/* Instruction card */}

        <div
          className="
            relative
            z-10
            w-full
            max-w-[430px]
            rounded-[10px]
            p-5
            sm:p-7
            border-[3px]
            border-[#39291C]
            shadow-[0_12px_35px_rgba(48,34,21,0.42)]
          "
          style={{
            background:
              "linear-gradient(135deg, #F1E3C4 0%, #DCC79B 48%, #C4A970 100%)",
          }}
        >

          {/* Top decoration */}

          <div className="flex items-center gap-3 mb-4">

            <div className="h-[2px] flex-1 bg-[#57402A]" />

            <div className="text-[#57402A] text-[15px]">
              ✦
            </div>

            <div className="h-[2px] flex-1 bg-[#57402A]" />

          </div>

          {/* Title */}

          <div className="text-center">

            <div
              className="
                text-[11px]
                tracking-[0.3em]
                uppercase
                font-semibold
                text-[#60452B]
              "
            >
              The Royal Archive
            </div>

            <h1
              className="
                mt-1
                text-[28px]
                sm:text-[31px]
                font-serif
                font-bold
                text-[#2D2118]
                tracking-wide
              "
            >
              The Crown Puzzle
            </h1>

            <div className="flex items-center justify-center gap-2 mt-1">

              <span className="text-[#705536]">
                ❦
              </span>

              <span
                className="
                  text-[11px]
                  italic
                  text-[#705536]
                "
              >
                A Trial of the Seven Realms
              </span>

              <span className="text-[#705536]">
                ❦
              </span>

            </div>

          </div>

          {/* Instructions box */}

          <div
            className="
              mt-6
              p-4
              rounded-[6px]
              border-2
              border-[#8A6B43]
              bg-[#E9D8AF]/75
            "
          >

            <div
              className="
                text-center
                font-serif
                font-bold
                text-[17px]
                text-[#35261A]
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
                text-[#4A3623]
                font-serif
              "
            >

              <p className="mb-2">
                👑 Place <b>one crown in every row</b>.
              </p>

              <p className="mb-2">
                👑 Place <b>one crown in every column</b>.
              </p>

              <p className="mb-2">
                👑 Place <b>one crown in every coloured region</b>.
              </p>

              <p className="mb-2">
                ⚔ Crowns <b>cannot touch each other</b>, even diagonally.
              </p>

              <p>
                ✦ Click a cell once for an <b>✕</b>, again to place a
                <b> 👑</b>, and once more to clear it.
              </p>

            </div>

          </div>

          {/* Royal warning / objective */}

          <div
            className="
              mt-4
              text-center
              text-[12px]
              italic
              text-[#705536]
              font-serif
            "
          >
            Restore all seven crowns to reclaim the kingdom.
          </div>

          {/* Play button */}

          <button
            type="button"
            onClick={startGame}
            className="
              w-full
              mt-5
              py-3
              rounded-[5px]
              border-2
              border-[#59412A]
              bg-[#8A6B43]
              text-[#F8EED5]
              font-serif
              font-bold
              text-[17px]
              tracking-wide
              shadow-[0_4px_8px_rgba(44,30,18,0.25)]
              hover:bg-[#765536]
              hover:scale-[1.01]
              active:scale-95
              transition
            "
          >
            👑 &nbsp; Play Game &nbsp; 👑
          </button>

          {/* Bottom decoration */}

          <div className="flex items-center gap-3 mt-5">

            <div className="h-[2px] flex-1 bg-[#57402A]" />

            <div className="text-[#57402A] text-[12px]">
              ❧
            </div>

            <div className="h-[2px] flex-1 bg-[#57402A]" />

          </div>

        </div>

      </div>
    );
  }

  /* =======================================================
     ACTUAL GAME SCREEN
     ======================================================= */

  return (
    <div
      className="
        relative
        min-h-screen
        w-full
        flex
        justify-center
        items-center
        px-4
        py-7
        overflow-hidden
      "
      style={{
        background:
          "radial-gradient(circle at center, #E4D4B1 0%, #BFA477 55%, #7C6240 100%)",
      }}
    >

      {/* ===================================================
          OLD PAPER TEXTURE
          =================================================== */}

      <div
        className="
          pointer-events-none
          fixed
          inset-0
          opacity-[0.10]
          z-0
        "
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, rgba(55,39,22,0.4) 0px, rgba(55,39,22,0.4) 1px, transparent 1px, transparent 5px)",
        }}
      />

      {/* ===================================================
          INVALID MOVE POPUP
          =================================================== */}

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
              bg-[#24170d]/25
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
              bg-[#8F241C]
              border-[6px]
              border-[#F4E7C5]
              shadow-[0_10px_40px_rgba(0,0,0,0.45)]
              animate-bounce
            "
          >

            <span
              className="
                text-[#F8EED5]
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

      {/* ===================================================
          GAME CONTAINER
          =================================================== */}

      <div
        className="
          relative
          z-10
          w-full
          max-w-[490px]
          rounded-[10px]
          p-4
          sm:p-5
          border-[3px]
          border-[#39291C]
          shadow-[0_12px_35px_rgba(48,34,21,0.42)]
        "
        style={{
          background:
            "linear-gradient(135deg, #F1E3C4 0%, #DCC79B 48%, #C4A970 100%)",
        }}
      >

        {/* TOP DECORATION */}

        <div className="flex items-center gap-3 mb-3">

          <div className="h-[2px] flex-1 bg-[#57402A]" />

          <div className="text-[#57402A] text-[15px]">
            ✦
          </div>

          <div className="h-[2px] flex-1 bg-[#57402A]" />

        </div>

        {/* TITLE */}

        <div className="text-center mb-4">

          <div
            className="
              text-[11px]
              sm:text-[12px]
              tracking-[0.3em]
              uppercase
              font-semibold
              text-[#60452B]
            "
          >
            The Royal Archive
          </div>

          <div
            className="
              mt-1
              text-[26px]
              sm:text-[29px]
              font-serif
              font-bold
              text-[#2D2118]
              tracking-wide
            "
          >
            The Crown Puzzle
          </div>

          <div className="flex items-center justify-center gap-2 mt-1">

            <span className="text-[#705536] text-[11px]">
              ❦
            </span>

            <div className="text-[11px] italic text-[#705536]">
              A Trial of the Seven Realms
            </div>

            <span className="text-[#705536] text-[11px]">
              ❦
            </span>

          </div>

        </div>

        {/* TIMER + RESET */}

        <div
          className="
            flex
            items-center
            justify-between
            mb-3
            px-2
            py-2
            rounded-[5px]
            border
            border-[#715537]
            bg-[#E9D8AF]/70
          "
        >

          <div className="flex items-center gap-2">

            <span
              className="
                text-[20px]
                text-[#4B3522]
              "
            >
              ◷
            </span>

            <span
              className="
                text-[18px]
                font-serif
                font-bold
                tracking-wider
                text-[#35261A]
              "
            >
              {formatTime(elapsedTime)}
            </span>

          </div>

          <button
            onClick={resetGame}
            type="button"
            className="
              border-2
              border-[#59412A]
              rounded-[4px]
              px-5
              py-1.5
              bg-[#E8D4A7]
              text-[#35261A]
              text-[14px]
              font-serif
              font-semibold
              tracking-wide
              hover:bg-[#D8BE8B]
              active:scale-95
              transition
            "
          >
            Reset
          </button>

        </div>

        {/* =================================================
            BOARD FRAME
            ================================================= */}

        <div
          className="
            rounded-[6px]
            p-[7px]
            border-[3px]
            border-[#302219]
            shadow-[inset_0_0_0_2px_#92754B,0_5px_15px_rgba(44,30,18,0.35)]
          "
          style={{
            background:
              "linear-gradient(135deg, #8A6B43, #C19C62, #745536)",
          }}
        >

          <div
            className="
              w-full
              aspect-square
              grid
              grid-cols-7
              border-[3px]
              border-[#2D2118]
              overflow-hidden
              rounded-[2px]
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
                    className="
                      relative
                      flex
                      items-center
                      justify-center
                      aspect-square
                      p-0
                      m-0
                      select-none
                      outline-none
                      focus:outline-none
                      cursor-pointer
                      transition-all
                      duration-100
                      hover:brightness-110
                      active:brightness-95
                    "
                    style={{
                      backgroundColor:
                        regionColors[region],

                      ...getCellBorders(
                        rowIndex,
                        colIndex
                      ),

                      boxShadow:
                        isSolutionCell && state === 2
                          ? "inset 0 0 0 2px rgba(246,218,139,0.65)"
                          : "inset 0 0 8px rgba(40,25,15,0.10)",
                    }}
                  >

                    {/* X MARK */}

                    {state === 1 && (
                      <span
                        className="
                          absolute
                          inset-0
                          flex
                          items-center
                          justify-center
                          text-[25px]
                          sm:text-[27px]
                          font-serif
                          font-bold
                          text-[#34261B]
                          leading-none
                          pointer-events-none
                        "
                      >
                        ×
                      </span>
                    )}

                    {/* CROWN */}

                    {state === 2 && (
                      <span
                        className="
                          absolute
                          inset-0
                          flex
                          items-center
                          justify-center
                          text-[27px]
                          sm:text-[31px]
                          leading-none
                          pointer-events-none
                          select-none
                          drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]
                        "
                      >
                        👑
                      </span>
                    )}

                  </button>
                );
              })
            )}

          </div>

        </div>

        {/* =================================================
            COMPLETION MESSAGE
            ================================================= */}

        <div className="h-[58px] flex items-center justify-center">

          {gameComplete && (
            <div
              className="
                px-5
                py-2
                border
                border-[#765631]
                bg-[#E8D5A9]
                rounded-[4px]
                text-[#3B2A1C]
                font-serif
                font-semibold
                text-[14px]
                tracking-wide
                shadow-[0_2px_5px_rgba(44,29,17,0.18)]
              "
            >
              ✦ The Seven Crowns Have Been Restored ✦
            </div>
          )}

        </div>

        {/* =================================================
            BOTTOM DECORATIVE LINE
            ================================================= */}

        <div className="flex items-center gap-3 mt-2">

          <div className="h-[2px] flex-1 bg-[#57402A]" />

          <div className="text-[#57402A] text-[12px]">
            ❧
          </div>

          <div className="h-[2px] flex-1 bg-[#57402A]" />

        </div>

      </div>

    </div>
  );
}