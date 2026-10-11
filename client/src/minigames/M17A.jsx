/**
 * TileMatchGame.jsx — 3x3 temple tile puzzle (React + Tailwind only, no external CSS, no TypeScript).
 *
 * Assets (imported from ../assets/M17A, adjust the extension if yours differ):
 *   tile1.png … tile9.png, background.png, instructions.png
 *
 * Flow:
 *   1. Instructions image pops up on load. The timer starts when "Got it" is pressed.
 *   2. Re-opening Instructions later does NOT pause the timer.
 *   3. Win = every tile sits in its correct cell (see SOLUTION).
 *
 *   <TileMatchGame duration={600} onWin={({ timeLeft }) => {}} onLose={() => {}} />
 *
 * Props: duration (seconds, default 600), onWin({ timeLeft }), onLose(), className
 *
 * This file exports only the component (keeps Vite Fast Refresh happy).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";

import assetMap from "../story/cloudinaryAssetMap.json";

const bgImg = assetMap["assets/M17A/background.png"] || assetMap["M17A/background.png"];
const instructionsImg = assetMap["assets/M17A/instructions.png"] || assetMap["M17A/instructions.png"];
const tile1 = assetMap["assets/M17A/tile1.png"] || assetMap["M17A/tile1.png"];
const tile2 = assetMap["assets/M17A/tile2.png"] || assetMap["M17A/tile2.png"];
const tile3 = assetMap["assets/M17A/tile3.png"] || assetMap["M17A/tile3.png"];
const tile4 = assetMap["assets/M17A/tile4.png"] || assetMap["M17A/tile4.png"];
const tile5 = assetMap["assets/M17A/tile5.png"] || assetMap["M17A/tile5.png"];
const tile6 = assetMap["assets/M17A/tile6.png"] || assetMap["M17A/tile6.png"];
const tile7 = assetMap["assets/M17A/tile7.png"] || assetMap["M17A/tile7.png"];
const tile8 = assetMap["assets/M17A/tile8.png"] || assetMap["M17A/tile8.png"];
const tile9 = assetMap["assets/M17A/tile9.png"] || assetMap["M17A/tile9.png"];

/* ----------------------------- Game data ----------------------------- */

const TILE_IMAGES = { tile1, tile2, tile3, tile4, tile5, tile6, tile7, tile8, tile9 };

// Correct sequence, row-major:  Row1: 1 5 6 | Row2: 8 4 7 | Row3: 2 3 9
const SOLUTION = ["tile1", "tile5", "tile6", "tile8", "tile4", "tile7", "tile2", "tile3", "tile9"];

// Tile size scales with BOTH viewport width and height so the whole game always fits on screen.
// (underscores = spaces inside Tailwind arbitrary values)
const TILE_SIZE = "w-[clamp(2.5rem,min(calc((100vw_-_7rem)/6),calc((100dvh_-_14rem)/3)),9rem)]";

const CELLS = SOLUTION.length; // 9; slots 0-8 = board, 9-17 = tray

// Clickable "GOT IT" area on instructions.png (percent of the 1536x1024 image)
const GOT_IT_HOTSPOT = "left-[36.5%] top-[79.5%] h-[9.5%] w-[27.3%]";

/* ----------------------------- Pure helpers ----------------------------- */

const freshSlots = () => {
  let tray;
  do {
    tray = [...SOLUTION].sort(() => Math.random() - 0.5);
  } while (tray.join() === SOLUTION.join());
  return [...Array(CELLS).fill(null), ...tray];
};

const isSolved = (slots) => SOLUTION.every((id, i) => slots[i] === id);

const formatTime = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const placeGhost = (el, d) => {
  if (el && d) {
    el.style.transform = `translate3d(${d.x - d.size / 2}px, ${d.y - d.size / 2}px, 0) scale(1.06)`;
  }
};

/* ----------------------------- Hooks ----------------------------- */

const STORAGE_KEY = "m17a_tiles_session";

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

/** Ticks once per second while `active`. Updaters are pure (StrictMode-safe). */
function useCountdown(duration, active) {
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [active]);

  const reset = useCallback(() => setTimeLeft(duration), [duration]);
  return [timeLeft, reset, setTimeLeft];
}

/**
 * Smooth pointer drag & drop (mouse + touch).
 * While dragging, the ghost tile is moved with a GPU transform inside requestAnimationFrame,
 * so React does not re-render on every pointer move. React state only changes when the drag
 * starts/ends or when the hovered slot changes.
 */
function useTileDrag(enabled, onDrop) {
  const [drag, setDrag] = useState(null); // { from, id, size } -> renders the ghost
  const [over, setOver] = useState(null); // hovered slot index
  const ref = useRef(null); // { from, id, size, x, y, over }
  const ghostEl = useRef(null);
  const raf = useRef(0);
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;

  const ghostRef = useCallback((el) => {
    ghostEl.current = el;
    placeGhost(el, ref.current);
  }, []);

  const start = (e, from, id) => {
    if (!enabled || ref.current || e.button > 0) return;
    e.preventDefault();
    e.stopPropagation(); // keep parent swipe/slide handlers from stealing the gesture
    const size = e.currentTarget.getBoundingClientRect().width;
    ref.current = { from, id, size, x: e.clientX, y: e.clientY, over: null };
    setDrag({ from, id, size });
  };

  const active = drag !== null;
  useEffect(() => {
    if (!active) return undefined;

    const frame = () => {
      raf.current = 0;
      const d = ref.current;
      if (!d) return;
      placeGhost(ghostEl.current, d);
      const el = document.elementFromPoint(d.x, d.y)?.closest("[data-slot]");
      const idx = el ? Number(el.dataset.slot) : null;
      if (idx !== d.over) {
        d.over = idx;
        setOver(idx);
      }
    };
    const move = (e) => {
      const d = ref.current;
      if (!d) return;
      d.x = e.clientX;
      d.y = e.clientY;
      if (!raf.current) raf.current = requestAnimationFrame(frame);
    };
    const finish = (e, drop) => {
      const d = ref.current;
      ref.current = null;
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      setDrag(null);
      setOver(null);
      if (!d || !drop) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-slot]");
      if (el) dropRef.current(d.from, Number(el.dataset.slot));
    };
    const up = (e) => finish(e, true);
    const cancel = (e) => finish(e, false);

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [active]);

  return { drag, over, start, ghostRef };
}

/* ----------------------------- UI pieces ----------------------------- */

function TileFace({ id, className = "" }) {
  return (
    <img
      src={TILE_IMAGES[id]}
      alt=""
      draggable={false}
      className={`h-full w-full select-none rounded-md object-cover ${className}`}
    />
  );
}

function Slot({ index, tileId, dragging, highlighted, onDragStart }) {
  return (
    <div
      data-slot={index}
      className={`aspect-square ${TILE_SIZE} rounded-md bg-black/40 ring-1 transition-shadow ${
        highlighted ? "ring-2 ring-amber-400" : "ring-amber-900/60"
      }`}
    >
      {tileId && (
        <div
          onPointerDown={(e) => onDragStart(e, index, tileId)}
          className={`h-full w-full cursor-grab touch-none select-none active:cursor-grabbing ${
            dragging ? "opacity-30" : ""
          }`}
        >
          <TileFace id={tileId} className="shadow-md shadow-black/60" />
        </div>
      )}
    </div>
  );
}

function Grid({ label, offset, slots, dragFrom, over, onDragStart }) {
  return (
    <div className="touch-none">
      <div className="mb-1 font-serif text-xs uppercase tracking-widest text-amber-200/70">{label}</div>
      <div className="grid grid-cols-3 gap-1.5 rounded-md border-2 border-amber-700/80 bg-stone-900/90 p-1.5 shadow-[inset_0_0_14px_rgba(0,0,0,0.85)]">
        {Array.from({ length: CELLS }, (_, i) => {
          const idx = offset + i;
          return (
            <Slot
              key={idx}
              index={idx}
              tileId={slots[idx]}
              dragging={dragFrom === idx}
              highlighted={over === idx && dragFrom !== idx}
              onDragStart={onDragStart}
            />
          );
        })}
      </div>
    </div>
  );
}

function Btn({ className = "", ...p }) {
  return (
    <button
      className={`rounded border border-amber-600/80 bg-gradient-to-b from-amber-800/80 to-amber-950 px-4 py-1.5 font-serif text-sm uppercase tracking-widest text-amber-100 shadow transition hover:from-amber-700 hover:to-amber-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${className}`}
      {...p}
    />
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-amber-300/80" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3 2" strokeLinecap="round" />
    </svg>
  );
}

/** Instructions image with an invisible button over its "GOT IT" area. Portalled to <body>. */
function InstructionsModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3">
      <div role="dialog" aria-modal="true" aria-label="Instructions" className="relative w-full max-w-3xl">
        <img src={instructionsImg} alt="Instructions" draggable={false} className="block w-full select-none" />
        <button
          type="button"
          aria-label="Got it"
          onClick={onClose}
          className={`absolute ${GOT_IT_HOTSPOT} cursor-pointer rounded hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300`}
        />
      </div>
    </div>,
    document.body
  );
}

/* ----------------------------- Main component ----------------------------- */

export default function TileMatchGame({ duration = 300, onWin, onLose, onComplete, session, onSessionUpdate, className = "" }) {
  const minigameId = session?.minigameId || "MG17A";
  const [slots, setSlots] = useState(freshSlots);
  const [status, setStatus] = useState("idle"); // idle | running | won | lost
  const [showHelp, setShowHelp] = useState(true); // instructions pop up on load
  const [resets, setResets] = useState(session?.retries ?? 0);
  const [skipped, setSkipped] = useState(false);
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || duration
  );

  const sessionInitRef = useRef(false);
  const handleLoseRef = useRef(false);

  const running = status === "running";
  // Timer depends only on game status: opening Instructions never pauses it.
  const [timeLeft, , setTimeLeft] = useCountdown(timerDurationSeconds, running);

  const outcome = useMemo(() => {
    if (skipped) {
      return { won: false, skipped: true, retries: resets, timeTakenSeconds: timerDurationSeconds - timeLeft };
    }
    if (status === "won") {
      return { won: true, retries: resets, timeTakenSeconds: timerDurationSeconds - timeLeft };
    }
    if (status === "lost") {
      return { won: false, retries: resets, timeTakenSeconds: timerDurationSeconds };
    }
    return null;
  }, [status, skipped, resets, timerDurationSeconds, timeLeft]);

  useMinigameOutcome(outcome, onComplete);

  const cb = useRef({ onWin, onLose });
  cb.current = { onWin, onLose };

  // Authoritative sync once (StrictMode-safe): server timer via startedAt,
  // retries from server, board from sessionStorage. Skips instructions on reload.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (!data?.game) return;
        const game = data.game;
        const total = game.timerSeconds || data.rules?.timerSeconds || duration;
        setTimerDurationSeconds(total);
        if (game.retries !== undefined) setResets(game.retries);

        if (game.completed) {
          clearLocalSession();
          setShowHelp(false);
          if (game.won) setStatus("won");
          else if (game.skipped) setSkipped(true);
          else {
            handleLoseRef.current = true;
            setTimeLeft(0);
            setStatus("lost");
          }
          return;
        }

        if (game.startedAt) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
          );
          const remaining = Math.max(0, total - elapsed);
          setTimeLeft(remaining);
          if (remaining <= 0) {
            clearLocalSession();
            setShowHelp(false);
            setStatus("lost");
          } else {
            const saved = loadLocalSession();
            if (saved && Array.isArray(saved.slots) && saved.slots.length === CELLS * 2) {
              setSlots(saved.slots);
            }
            // Backend says started -> skip instructions, resume timer
            setShowHelp(false);
            setStatus("running");
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId, duration, setTimeLeft]);

  // Persist board locally (timer stays server-authoritative via startedAt)
  useEffect(() => {
    if (!running) return;
    saveLocalSession({ slots });
  }, [running, slots]);

  const swap = useCallback((from, to) => {
    if (from === to) return;
    setSlots((s) => {
      const n = [...s];
      [n[from], n[to]] = [n[to], n[from]];
      return n;
    });
  }, []);
  const { drag, over, start, ghostRef } = useTileDrag(running, swap);

  useEffect(() => {
    if (running && isSolved(slots)) {
      clearLocalSession();
      api
        .post("/minigames/complete", { minigameId, won: true, retries: resets })
        .catch((err) => {
          console.warn("Could not record win on server:", err);
        });
      setStatus("won");
      cb.current.onWin?.({ timeLeft });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slots]);

  useEffect(() => {
    if (running && timeLeft === 0 && !handleLoseRef.current) {
      handleLoseRef.current = true;
      clearLocalSession();
      api
        .post("/minigames/complete", { minigameId, won: false, retries: resets })
        .catch((err) => {
          console.warn("Could not record loss on server:", err);
        });
      setStatus("lost");
      cb.current.onLose?.();
    }
  }, [running, timeLeft, minigameId, resets]);

  // First "Got it" starts the session on the server; later closes just hide the dialog.
  const closeHelp = useCallback(async () => {
    setShowHelp(false);
    if (status !== "idle") return;
    try {
      const { data } = await api.post("/minigames/start", { minigameId });
      if (data?.game) {
        const total = data.game.timerSeconds || timerDurationSeconds;
        setTimerDurationSeconds(total);
        if (data.game.retries !== undefined) setResets(data.game.retries);
        if (data.game.startedAt) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(data.game.startedAt).getTime()) / 1000)
          );
          setTimeLeft(Math.max(0, total - elapsed));
          const saved = loadLocalSession();
          if (saved && Array.isArray(saved.slots) && saved.slots.length === CELLS * 2) {
            setSlots(saved.slots);
            setStatus("running");
            onSessionUpdate?.(data.game);
            return;
          }
        }
        onSessionUpdate?.(data.game);
      }
    } catch (err) {
      console.warn("Could not start minigame on server:", err);
    }
    setStatus("running");
    saveLocalSession({ slots });
  }, [status, minigameId, timerDurationSeconds, setTimeLeft, onSessionUpdate, slots]);

  // Reset only reshuffles the tiles; the timer keeps running (or stays stopped if the game ended).
  const reset = async () => {
    if (status !== "running") return;
    const next = resets + 1;
    setResets(next);
    setSlots(freshSlots());
    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) setResets(data.retries);
      onSessionUpdate?.({ retries: data?.retries ?? next });
    } catch (err) {
      console.warn("Could not record reset on server:", err);
    }
  };

  const handleSkip = async () => {
    if (status === "won" || status === "lost" || skipped) return;
    setSkipped(true);
    clearLocalSession();
    try {
      await api.post("/minigames/skip", { minigameId });
    } catch (err) {
      console.warn("Could not skip minigame on server:", err);
    }
  };

  const message = {
    idle: "Read the instructions to begin.",
    running: "Drag tiles onto the board. Touching sides must match.",
    won: `The way is open! Solved with ${formatTime(timeLeft)} left.`,
    lost: "Time has run out.",
  }[status];

  return (
    <div
      className={`relative flex h-[100dvh] w-full items-center justify-center overflow-hidden bg-cover bg-center bg-no-repeat p-2 sm:p-3 ${className}`}
      style={{ backgroundImage: `url(${bgImg})` }}
    >
      <div className="absolute inset-0 bg-black/30" />

      <div className="relative z-10 w-fit max-w-full rounded-xl border border-amber-900/70 bg-stone-950/80 p-3 text-center shadow-2xl backdrop-blur-sm">
        {/* Timer bar */}
        <div className="mb-3 flex items-center justify-between gap-2 rounded-md border border-amber-900/70 bg-black/50 px-3 py-2">
          <div className="flex items-center gap-2">
            <ClockIcon />
            <span
              className={`font-mono text-xl font-bold tabular-nums tracking-wider ${
                running && timeLeft <= 60 ? "text-red-500" : "text-amber-200"
              }`}
            >
              {formatTime(timeLeft)}
            </span>
          </div>
          <div className="flex gap-2">
            <Btn onClick={handleSkip}>Skip</Btn>
            <Btn onClick={() => setShowHelp(true)}>Instructions</Btn>
            <Btn onClick={reset}>Reset</Btn>
          </div>
        </div>

        {/* Board + tray */}
        <div className="flex flex-nowrap items-start justify-center gap-3 sm:gap-5">
          <Grid label="Board" offset={0} slots={slots} dragFrom={drag?.from} over={over} onDragStart={start} />
          <Grid label="Tiles" offset={CELLS} slots={slots} dragFrom={drag?.from} over={over} onDragStart={start} />
        </div>

        <p role="status" className="mt-3 min-h-[1.5rem] font-serif text-sm text-amber-100/90">
          {message}
        </p>
      </div>

      {/* Drag ghost: portalled so `position: fixed` ignores transformed ancestors (e.g. slides) */}
      {drag &&
        createPortal(
          <div
            ref={ghostRef}
            className="pointer-events-none fixed left-0 top-0 z-[110] will-change-transform"
            style={{ width: drag.size, height: drag.size }}
          >
            <TileFace id={drag.id} className="shadow-2xl shadow-black ring-2 ring-amber-300/70" />
          </div>,
          document.body
        )}

      <InstructionsModal open={showHelp} onClose={closeHelp} />
    </div>
  );
}