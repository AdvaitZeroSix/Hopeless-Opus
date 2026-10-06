/**
 * TileMatchGame.jsx — drop-in 3x3 edge-matching mini-game.
 * Stack: React 18+ and Tailwind CSS only (no external CSS, no TypeScript).
 *
 * On load the Instructions dialog opens; the game (and timer) starts when it is closed
 * with "Got it". Re-opening Instructions later pauses the timer until it is closed.
 *
 *   <TileMatchGame duration={600} onWin={({ timeLeft }) => {}} onLose={() => {}} />
 *
 * Props:
 *   duration  seconds on the clock (default 600 = 10 min)
 *   onWin     called once when the board is solved -> { timeLeft }
 *   onLose    called once when the timer reaches zero
 *   className extra classes for the outer wrapper
 *
 * Note: this file only exports the component (keeps Vite Fast Refresh happy).
 */
import { useCallback, useEffect, useRef, useState } from "react";

/* ----------------------------- Game data ----------------------------- */

// Edge order: [top, right, bottom, left]. Each edge is "<colourKey><number>".
const COLORS = {
  b: "#c0804f", // brown
  w: "#f4f4f4", // white
  k: "#222222", // black
  l: "#9cc3e0", // light blue
  o: "#f29a2e", // orange
  u: "#1c62b8", // blue
  r: "#d8161c", // red
  y: "#e8c20a", // yellow
  g: "#12b36b", // green
};
const LIGHT_TEXT_ON = new Set(["k", "u", "r", "b"]);

const TILES = {
  A1: ["b5", "w9", "k0", "l6"],
  A2: ["k0", "u7", "o2", "w9"],
  A3: ["o2", "l6", "w9", "l6"],
  B1: ["r1", "o2", "b5", "y3"],
  B2: ["y3", "l6", "r1", "b5"],
  B3: ["w9", "g4", "k0", "o2"],
  C1: ["r1", "w9", "w9", "u7"],
  C2: ["g4", "y3", "y3", "b5"],
  C3: ["k0", "l6", "l6", "w9"],
};

// Reference solution (row-major). Any arrangement with all edges matching also wins.
const SOLUTION = ["C2", "B1", "B3", "B2", "A1", "A2", "C1", "C3", "A3"];

const GRID = 3;
const CELLS = GRID * GRID;

/* ----------------------------- Pure helpers ----------------------------- */

const freshSlots = () => {
  const ids = Object.keys(TILES);
  let tray;
  do {
    tray = [...ids].sort(() => Math.random() - 0.5);
  } while (tray.join() === SOLUTION.join());
  return [...Array(CELLS).fill(null), ...tray]; // 0-8 board, 9-17 tray
};

/** True when the board is full and every touching edge matches. */
const isSolved = (slots) => {
  const b = slots.slice(0, CELLS);
  if (b.some((id) => !id)) return false;
  for (let i = 0; i < CELLS; i++) {
    const col = i % GRID;
    if (col < GRID - 1 && TILES[b[i]][1] !== TILES[b[i + 1]][3]) return false;
    if (i < CELLS - GRID && TILES[b[i]][2] !== TILES[b[i + GRID]][0]) return false;
  }
  return true;
};

const formatTime = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/* ----------------------------- Hooks ----------------------------- */

/** Ticks once per second while `active`. State updaters stay pure (StrictMode-safe). */
function useCountdown(duration, active) {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [active]);

  const reset = useCallback(() => setTimeLeft(duration), [duration]);
  return [timeLeft, reset];
}

/**
 * Pointer-based drag & drop (mouse + touch).
 * Drag info lives in a ref (source of truth for the drop) and in state (for rendering the ghost).
 * The drop side-effect runs outside any state updater, so it fires exactly once.
 */
function useTileDrag(enabled, onDrop) {
  const [drag, setDrag] = useState(null); // { from, id, x, y, size }
  const dragRef = useRef(null);
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;

  const start = (e, from, id) => {
    if (!enabled) return;
    e.preventDefault();
    e.stopPropagation(); // keep parent swipe/slide handlers from stealing the gesture
    const size = e.currentTarget.getBoundingClientRect().width;
    dragRef.current = { from, id, x: e.clientX, y: e.clientY, size };
    setDrag(dragRef.current);
  };

  const active = drag !== null;
  useEffect(() => {
    if (!active) return undefined;

    const move = (e) => {
      if (!dragRef.current) return;
      dragRef.current = { ...dragRef.current, x: e.clientX, y: e.clientY };
      setDrag(dragRef.current);
    };
    const up = (e) => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-slot]");
      if (target) dropRef.current(d.from, Number(target.dataset.slot));
    };
    const cancel = () => {
      dragRef.current = null;
      setDrag(null);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [active]);

  return { drag, start };
}

/* ----------------------------- UI pieces ----------------------------- */

const POLYS = ["0,0 100,0 50,50", "100,0 100,100 50,50", "0,100 100,100 50,50", "0,0 0,100 50,50"];
const LABEL_POS = [[50, 22], [80, 56], [50, 90], [20, 56]];

function Tile({ id, className = "", style, ...rest }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`block rounded-lg shadow ${className}`}
      style={style}
      draggable={false}
      {...rest}
    >
      {TILES[id].map((edge, i) => (
        <g key={i}>
          <polygon points={POLYS[i]} fill={COLORS[edge[0]]} stroke="rgba(0,0,0,.2)" strokeWidth=".6" />
          <text
            x={LABEL_POS[i][0]}
            y={LABEL_POS[i][1]}
            textAnchor="middle"
            fontSize="19"
            fontWeight="700"
            fill={LIGHT_TEXT_ON.has(edge[0]) ? "#fff" : "#111"}
          >
            {edge.slice(1)}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Slot({ index, tileId, dragging, onDragStart }) {
  return (
    <div
      data-slot={index}
      className="aspect-square w-24 rounded-lg bg-stone-300 dark:bg-stone-700 sm:w-28"
    >
      {tileId && (
        <Tile
          id={tileId}
          onPointerDown={(e) => onDragStart(e, index, tileId)}
          className={`h-full w-full cursor-grab touch-none select-none active:cursor-grabbing ${
            dragging ? "opacity-30" : ""
          }`}
        />
      )}
    </div>
  );
}

function Grid({ label, offset, slots, dragFrom, onDragStart }) {
  return (
    <div className="touch-none">
      <div className="mb-1 text-sm opacity-70">{label}</div>
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: CELLS }, (_, i) => (
          <Slot
            key={offset + i}
            index={offset + i}
            tileId={slots[offset + i]}
            dragging={dragFrom === offset + i}
            onDragStart={onDragStart}
          />
        ))}
      </div>
    </div>
  );
}

function Modal({ open, title, children, actions }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl bg-white p-5 text-left text-stone-900 shadow-xl dark:bg-stone-800 dark:text-stone-100"
      >
        <h2 className="mb-2 text-lg font-semibold">{title}</h2>
        <div className="text-sm leading-relaxed">{children}</div>
        <div className="mt-4 flex justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}

function Btn({ primary, className = "", ...p }) {
  return (
    <button
      className={`rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium transition disabled:opacity-40 ${
        primary
          ? "bg-blue-600 text-white hover:bg-blue-700"
          : "bg-white text-stone-900 hover:bg-blue-50 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
      } ${className}`}
      {...p}
    />
  );
}

/* ----------------------------- Main component ----------------------------- */

export default function TileMatchGame({ duration = 600, onWin, onLose, className = "" }) {
  const [slots, setSlots] = useState(freshSlots);
  const [status, setStatus] = useState("idle"); // idle | running | won | lost
  const [showHelp, setShowHelp] = useState(true); // instructions pop up on load

  const running = status === "running";
  const [timeLeft, resetClock] = useCountdown(duration, running && !showHelp); // paused whenever help is open

  // Keep latest callbacks without re-triggering effects
  const cb = useRef({ onWin, onLose });
  cb.current = { onWin, onLose };

  const swap = useCallback((from, to) => {
    if (from === to) return;
    setSlots((s) => {
      const n = [...s];
      [n[from], n[to]] = [n[to], n[from]];
      return n;
    });
  }, []);
  const { drag, start } = useTileDrag(running && !showHelp, swap);

  // Win detection
  useEffect(() => {
    if (running && isSolved(slots)) {
      setStatus("won");
      cb.current.onWin?.({ timeLeft });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots]);

  // Time-out detection
  useEffect(() => {
    if (running && timeLeft === 0) {
      setStatus("lost");
      cb.current.onLose?.();
    }
  }, [running, timeLeft]);

  // Closing the dialog starts the game the first time; afterwards it just resumes
  const closeHelp = () => {
    setShowHelp(false);
    setStatus((s) => (s === "idle" ? "running" : s));
  };

  // Reset = reshuffle and restart the clock immediately
  const reset = () => {
    setSlots(freshSlots());
    resetClock();
    setShowHelp(false);
    setStatus("running");
  };

  const message = {
    idle: "Read the instructions, then press Got it to start.",
    running: "Drag tiles onto the board. Touching edges must match.",
    won: `🎉 Solved with ${formatTime(timeLeft)} left!`,
    lost: "⏰ Time's up! Press Reset to try again.",
  }[status];

  return (
    <div className={`mx-auto w-full max-w-3xl p-3 text-center text-stone-900 dark:text-stone-100 ${className}`}>
      <h1 className="text-xl font-semibold">Tile Match Puzzle</h1>

      <div className="my-3 flex flex-wrap items-center justify-center gap-2">
        <span
          className={`min-w-[5rem] text-2xl font-bold tabular-nums ${
            running && timeLeft <= 60 ? "text-red-600" : ""
          }`}
        >
          {formatTime(timeLeft)}
        </span>
        <Btn onClick={reset}>Reset</Btn>
        <Btn onClick={() => setShowHelp(true)}>Instructions</Btn>
      </div>

      <div className="flex flex-wrap justify-center gap-5">
        <Grid label="Board" offset={0} slots={slots} dragFrom={drag?.from} onDragStart={start} />
        <Grid label="Tiles" offset={CELLS} slots={slots} dragFrom={drag?.from} onDragStart={start} />
      </div>

      <p className="mt-4 min-h-[1.5rem] text-sm font-semibold" role="status">
        {message}
      </p>

      {/* Drag ghost follows the pointer */}
      {drag && (
        <Tile
          id={drag.id}
          className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-1/2 scale-105 opacity-90"
          style={{ left: drag.x, top: drag.y, width: drag.size, height: drag.size }}
        />
      )}

      <Modal
        open={showHelp}
        title="Instructions"
        actions={<Btn primary onClick={closeHelp}>Got it</Btn>}
      >
        <ul className="list-disc space-y-1 pl-5">
          <li>Drag each square tile from the Tiles area onto the Board.</li>
          <li>Where two tiles touch, the colour and number on the touching sides must match.</li>
          <li>Dropping on an occupied cell swaps the two tiles. Tiles cannot be rotated.</li>
          <li>Complete the 3×3 board before the timer runs out.</li>
          <li>The 10-minute timer starts when you press Got it. Reset reshuffles the tiles and restarts the timer. The timer pauses while this dialog is open.</li>
        </ul>
      </Modal>
    </div>
  );
}