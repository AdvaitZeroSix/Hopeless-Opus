import { useState, useEffect, useRef } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";

/**
 * Tower of Hanoi — Color Twist (M9F)
 * -------------------------------------
 * ASSETS: only the background, the 6 pot images, and the peg come from
 * M9F_ASSETS (./minigameAssets.js) — the old button pill images are no
 * longer used. All buttons/UI chrome below are plain Tailwind, styled to
 * match the warm terracotta/wood background instead.
 *
 *   M9F_ASSETS.bgImage
 *   M9F_ASSETS.bluePot1Img / bluePot2Img / bluePot3Img   (small / medium / large)
 *   M9F_ASSETS.redPot1Img  / redPot2Img  / redPot3Img    (small / medium / large)
 *   M9F_ASSETS.stickImg
 *
 * NOTE on the "bottom two pots look identical" issue: POT_IMAGE below is
 * indexed as POT_IMAGE[color][diskIndex], so the medium pot always
 * requests *Pot2Img and the large pot always requests *Pot3Img — distinct
 * keys for distinct art. If two sizes still render identically, the
 * image files themselves (as uploaded to Cloudinary under those keys)
 * are most likely duplicates of each other — worth checking the actual
 * uploaded bluepot2/bluepot3_bottom (and redpot2/redpot3_bottom) files,
 * since the code is already requesting the right asset per size.
 *
 * Game rules
 * -----------
 * 3 towers, 3 pots (small, medium, large). Each pot has two painted
 * sides — "blue" and "pink". You can flip which side is showing, but
 * only while the pot is lifted in your hand, never while it rests on a
 * stack.
 *
 *  - You may only lift the TOP pot of a tower.
 *  - You may never place a pot on a smaller pot.
 *  - You may never place a pot on another pot whose CURRENT VISIBLE
 *    COLOR matches the held pot's color.
 *
 * Goal (all 3 pots on Tower 3): either pink/blue/pink OR blue/pink/blue,
 * bottom to top (either fully-alternating pattern counts as solved).
 *
 * There's a 10-minute countdown timer that starts once the player closes
 * the opening instructions modal. The "i" button reopens the
 * instructions at any time WITHOUT pausing the timer.
 */

import { M9F_ASSETS } from "./minigameAssets.js";

const { bgImage, bluePot1Img, bluePot2Img, bluePot3Img, redPot1Img, redPot2Img, redPot3Img, stickImg } =
  M9F_ASSETS;

// ---------- Static config ----------

const DISK_COUNT = 3;
const DISK_LABELS = ["Small", "Medium", "Large"];

// Rendered canvas width per pot size (height follows automatically).
// Blue and pink art of the same size always share the same width, so a
// pot never changes size when it's rotated. To resize, scale all three.
const DISK_SIZE = [
  "w-[120px]", // small
  "w-[175px]", // medium
  "w-[225px]", // large
];
const TOWER_COUNT = 3;

const INITIAL_TOWER_OF = [0, 0, 0];
const INITIAL_COLOR = ["blue", "blue", "blue"];

// Either fully-alternating pattern on Tower 3 counts as solved.
const GOAL_COLORS = [
  ["pink", "blue", "pink"],
  ["blue", "pink", "blue"],
];

// POT_IMAGE[color][disk] — disk 0 = small, 1 = medium, 2 = large.
const POT_IMAGE = {
  blue: [bluePot1Img, bluePot2Img, bluePot3Img],
  pink: [redPot1Img, redPot2Img, redPot3Img],
};

const DEFAULT_DURATION = 300; // MG9F rule: timerSeconds 300, maxHints 3
const STORAGE_KEY = "m9f_hanoi_session";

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

// ---------- Pure game-state helpers (shared by the game and the solver) ----------

function topDiskOfTower(towerOf, t) {
  let top = null;
  for (let d = 0; d < DISK_COUNT; d++) {
    if (towerOf[d] === t) {
      if (top === null || d < top) top = d;
    }
  }
  return top;
}

function canPlace(towerOf, color, disk, toTower) {
  const targetTop = topDiskOfTower(towerOf, toTower);
  if (targetTop === null) return true;
  const sizeOk = disk < targetTop;
  const colorOk = color[disk] !== color[targetTop];
  return sizeOk && colorOk;
}

function isGoal(towerOf, color) {
  for (let d = 0; d < DISK_COUNT; d++) {
    if (towerOf[d] !== 2) return false;
  }
  return GOAL_COLORS.some((goalColor) => goalColor.every((c, d) => color[d] === c));
}

function stateKey(towerOf, color) {
  return towerOf.join("") + "|" + color.join(",");
}

// BFS solver: shortest sequence of pot placements from the current state
// to either goal pattern. A pot may be flipped while it is lifted, so a
// rotation is bundled with that pot's placement instead of becoming a
// separate, unhelpful hint.
function findNextHintAction(towerOf, color) {
  const startKey = stateKey(towerOf, color);
  if (isGoal(towerOf, color)) return null;

  const visited = new Set([startKey]);
  const queue = [{ towerOf, color, firstAction: null }];

  while (queue.length > 0) {
    const cur = queue.shift();
    const { towerOf: to, color: co } = cur;

    for (let i = 0; i < TOWER_COUNT; i++) {
      const d = topDiskOfTower(to, i);
      if (d === null) continue;
      for (let j = 0; j < TOWER_COUNT; j++) {
        if (j === i) continue;
        // Try placing the lifted pot as-is, then try flipping it before
        // placement. Both alternatives are one player move/hint.
        for (const rotate of [false, true]) {
          const newColor = rotate ? co.slice() : co;
          if (rotate) newColor[d] = newColor[d] === "blue" ? "pink" : "blue";
          if (!canPlace(to, newColor, d, j)) continue;

          const newTowerOf = to.slice();
          newTowerOf[d] = j;
          const key = stateKey(newTowerOf, newColor);
          if (!visited.has(key)) {
            visited.add(key);
            const action = cur.firstAction || { type: "move", from: i, to: j, disk: d, rotate };
            if (isGoal(newTowerOf, newColor)) return action;
            queue.push({ towerOf: newTowerOf, color: newColor, firstAction: action });
          }
        }
      }
    }
  }
  return null;
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ---------- Themed UI primitives ----------
// Soft, weathered "old wooden sign" look — light terracotta/tan planks,
// gently rounded corners (not full pills), muted borders. Nothing too
// dark or saturated.

// weathered clay/wood plank button
function ClayButton({ children, onClick, disabled, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`px-5 py-2.5 rounded-xl font-bold text-[#5a2e14] shadow-md
        bg-gradient-to-b from-[#e3a06a] to-[#cf7f46] border-2 border-[#a9662f]
        hover:from-[#e8ab7a] hover:to-[#d88c53]
        disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-95 transition-all cursor-pointer ${className}`}
    >
      {children}
    </button>
  );
}

// Larger square "i" button — soft slate-teal, prominent and toggleable
function InfoButton({ onClick, disabled, isActive = false, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-2xl font-black text-[#17333a] shadow-lg
        bg-gradient-to-b from-[#9bc6cc] to-[#78abb2] border-2 border-[#558489]
        hover:from-[#a8d0d5] hover:to-[#85b5bb]
        disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none
        ${isActive ? "ring-4 ring-amber-400 brightness-110 shadow-amber-300/50" : ""}
        active:scale-95 transition-all flex items-center justify-center cursor-pointer ${className}`}
      aria-label="Instructions"
      title="Instructions"
    >
      i
    </button>
  );
}

// ---------- Instructions modal (plain parchment card, stays open until turned off) ----------

function InstructionsModal({ onClose, buttonLabel }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative max-w-md w-full bg-[#f6ead2] border-2 border-[#c89b5c] rounded-2xl shadow-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 h-8 w-8 rounded-full border border-[#a9662f] bg-[#e3a06a] text-lg font-bold text-[#5a2e14] hover:bg-[#e8ab7a] flex items-center justify-center cursor-pointer transition-all"
          aria-label="Close instructions"
        >
          ×
        </button>
        <h2 className="text-xl font-extrabold text-[#6b4423] mb-3">How to play</h2>
        <ul className="text-sm text-stone-800 space-y-2 leading-relaxed list-disc pl-5">
          <li>
            Move all 3 pots onto Tower 3 so their colors fully alternate:{" "}
            <b className="text-[#a35a3a]">pink / blue / pink</b> or{" "}
            <b className="text-[#3f6b78]">blue / pink / blue</b>, bottom to top.
          </li>
          <li>Tap a pot to pick it up, tap a tower to set it down.</li>
          <li>You can only pick up the top pot of a tower, and only place a pot on an empty tower or a larger pot.</li>
          <li>Each pot has two painted sides. Same-colored pots repel — you can't stack them together. Rotate the pot in your hand to flip its color.</li>
          <li>
            You have <b>5 minutes</b> to solve it — the timer starts as soon as you close this.
          </li>
        </ul>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-xl font-bold text-[#5a2e14] shadow-md
            bg-gradient-to-b from-[#e3a06a] to-[#cf7f46] hover:from-[#e8ab7a] hover:to-[#d88c53]
            border-2 border-[#a9662f] active:scale-95 transition-all cursor-pointer"
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}

// ---------- React component ----------

export default function TowerOfHanoi({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG9F";
  const [towerOf, setTowerOf] = useState(INITIAL_TOWER_OF.slice());
  const [color, setColor] = useState(INITIAL_COLOR.slice());
  const [heldDisk, setHeldDisk] = useState(null);
  const [moves, setMoves] = useState(0);
  const [hintTower, setHintTower] = useState(null);

  const [toast, setToast] = useState(null); // { text, type } | null
  const toastTimer = useRef(null);

  const [hintPopup, setHintPopup] = useState(null);

  const [showInstructions, setShowInstructions] = useState(true);
  const [timerStarted, setTimerStarted] = useState(false);
  const [timerDuration, setTimerDuration] = useState(
    session?.timerSeconds || DEFAULT_DURATION
  );
  const [secondsLeft, setSecondsLeft] = useState(
    session?.timerSeconds || DEFAULT_DURATION
  );
  const [timeUp, setTimeUp] = useState(false);

  const [maxHints, setMaxHints] = useState(3);
  const [hintsUsed, setHintsUsed] = useState(session?.hintsUsed ?? 0);
  const [resets, setResets] = useState(session?.retries ?? 0);
  const [skipped, setSkipped] = useState(false);
  const [result, setResult] = useState(null); // "won" | "lost" | null

  const sessionInitRef = useRef(false);
  const needsStartRef = useRef(true);
  const finishRef = useRef(false);

  const won = result === "won" || (!result && isGoal(towerOf, color) && timerStarted);
  const gameOver = Boolean(result) || won || timeUp || skipped;
  const timeTakenSeconds = Math.max(0, timerDuration - secondsLeft);
  const hintsRemaining = Math.max(0, maxHints - hintsUsed);

  const outcome = skipped
    ? { won: false, skipped: true, hintsUsed, retries: resets, timeTakenSeconds }
    : result === "won" || won
    ? { won: true, hintsUsed, retries: resets, timeTakenSeconds }
    : result === "lost" || timeUp
    ? { won: false, hintsUsed, retries: resets, timeTakenSeconds }
    : null;

  useMinigameOutcome(outcome, onComplete);

  function finishGame(wonFlag, taken) {
    if (finishRef.current) return;
    finishRef.current = true;
    clearLocalSession();
    setResult(wonFlag ? "won" : "lost");
    api
      .post("/minigames/complete", {
        minigameId,
        won: wonFlag,
        retries: resets,
        hintsUsed,
        timeTakenSeconds: taken,
      })
      .then(({ data }) => {
        onSessionUpdate?.(data?.game);
      })
      .catch((err) => {
        console.warn("Could not record result on server:", err);
      });
  }

  // Mount sync (1 GET): server clock from startedAt, restore board, skip
  // instructions for returning players. First visit keeps the popup.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        const game = data?.game;
        if (!game) return;
        const duration =
          game.timerSeconds || data.rules?.timerSeconds || DEFAULT_DURATION;
        setTimerDuration(duration);
        if (data.rules?.maxHints !== undefined) setMaxHints(data.rules.maxHints);
        if (game.retries !== undefined) setResets(game.retries);
        if (game.hintsUsed !== undefined) setHintsUsed(game.hintsUsed);

        if (game.completed) {
          clearLocalSession();
          finishRef.current = true;
          setTimerStarted(true);
          setShowInstructions(false);
          if (game.skipped) setSkipped(true);
          else setResult(game.won ? "won" : "lost");
          if (game.won) setTimeUp(false);
          return;
        }

        if (game.startedAt) {
          needsStartRef.current = false;
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
          );
          const remaining = Math.max(0, duration - elapsed);
          setSecondsLeft(remaining);
          if (remaining <= 0) {
            setTimerStarted(true);
            setShowInstructions(false);
            setTimeUp(true);
            finishGame(false, duration);
          } else {
            const saved = loadLocalSession();
            if (saved) {
              if (Array.isArray(saved.towerOf)) setTowerOf(saved.towerOf);
              if (Array.isArray(saved.color)) setColor(saved.color);
              if (typeof saved.moves === "number") setMoves(saved.moves);
              setTimerStarted(true);
            }
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minigameId]);

  // Persist frontend board every change; timer recomputes from startedAt.
  useEffect(() => {
    if (!timerStarted || result || timeUp || skipped) return;
    saveLocalSession({ towerOf, color, moves });
  }, [towerOf, color, moves, timerStarted, result, timeUp, skipped]);

  // countdown (server-authoritative remaining, ticks locally)
  useEffect(() => {
    if (!timerStarted || gameOver) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(id);
          setTimeUp(true);
          finishGame(false, timerDuration);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerStarted, gameOver]);

  // Win posts exactly once when the goal pattern is reached.
  useEffect(() => {
    if (!timerStarted || result || skipped || timeUp) return;
    if (isGoal(towerOf, color)) {
      finishGame(true, Math.max(0, timerDuration - secondsLeft));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [towerOf, color, timerStarted]);

  async function closeInstructions() {
    setShowInstructions(false);
    if (!timerStarted) setTimerStarted(true);
    if (!needsStartRef.current) return;
    needsStartRef.current = false;
    try {
      const { data } = await api.post("/minigames/start", { minigameId });
      if (data?.game) {
        if (data.game.timerSeconds) {
          setTimerDuration(data.game.timerSeconds);
          // Fresh session: full clock; resumed session: remaining from startedAt.
          if (data.game.startedAt) {
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - new Date(data.game.startedAt).getTime()) / 1000)
            );
            setSecondsLeft(Math.max(0, data.game.timerSeconds - elapsed));
          } else {
            setSecondsLeft(data.game.timerSeconds);
          }
        }
        if (data.game.retries !== undefined) setResets(data.game.retries);
        if (data.game.hintsUsed !== undefined) setHintsUsed(data.game.hintsUsed);
        onSessionUpdate?.(data.game);
      }
    } catch (err) {
      console.warn("Could not start minigame on server:", err);
    }
  }

  function showToast(text, type = "info") {
    setToast({ text, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  function clearHint() {
    setHintTower(null);
    setHintPopup(null);
  }

  function handleTowerClick(t) {
    if (gameOver || showInstructions) return;
    clearHint();

    if (heldDisk === null) {
      const top = topDiskOfTower(towerOf, t);
      if (top === null) {
        showToast("That tower is empty.", "error");
        return;
      }
      setHeldDisk(top);
      showToast(`Picked up the ${DISK_LABELS[top]} pot.`, "info");
      return;
    }

    const origin = towerOf[heldDisk];
    if (t === origin) {
      setHeldDisk(null);
      showToast("Placed it back down.", "info");
      return;
    }

    if (!canPlace(towerOf, color, heldDisk, t)) {
      const targetTop = topDiskOfTower(towerOf, t);
      if (targetTop !== null && heldDisk > targetTop) {
        showToast("Can't place a larger pot on a smaller one.", "error");
      } else if (targetTop !== null && color[heldDisk] === color[targetTop]) {
        showToast("Same colors repel — rotate it first.", "error");
      } else {
        showToast("Invalid move.", "error");
      }
      return;
    }

    const newTowerOf = towerOf.slice();
    newTowerOf[heldDisk] = t;
    setTowerOf(newTowerOf);
    setMoves((m) => m + 1);
    const placedDisk = heldDisk;
    setHeldDisk(null);

    if (isGoal(newTowerOf, color)) {
      showToast("Solved! Great job.", "success");
    } else {
      showToast(`Placed the ${DISK_LABELS[placedDisk]} pot on Tower ${t + 1}.`, "success");
    }
  }

  function handleRotate() {
    if (gameOver || showInstructions) return;
    clearHint();
    if (heldDisk === null) {
      showToast("Pick up a pot first to rotate it.", "error");
      return;
    }
    const newColor = color.slice();
    newColor[heldDisk] = newColor[heldDisk] === "blue" ? "pink" : "blue";
    setColor(newColor);
    showToast(`Now showing ${newColor[heldDisk]}.`, "info");
  }

  function handleReset() {
    // Resets the board only — the countdown keeps running.
    const nextResets = resets + 1;
    setResets(nextResets);
    setTowerOf(INITIAL_TOWER_OF.slice());
    setColor(INITIAL_COLOR.slice());
    setHeldDisk(null);
    setMoves(0);
    clearHint();
    showToast("Board reset.", "info");
    api
      .post("/minigames/retry-reset", { minigameId, deductLife: false })
      .then(({ data }) => {
        if (data?.retries !== undefined) setResets(data.retries);
        onSessionUpdate?.({ retries: data?.retries ?? nextResets });
      })
      .catch((err) => {
        console.warn("Could not record reset on server:", err);
      });
  }

  function handleHint() {
    if (gameOver || showInstructions) return;

    const action = findNextHintAction(towerOf, color);
    if (!action) {
      setHintPopup("No hint available.");
      return;
    }

    const nextUsed = hintsUsed + 1;
    setHintsUsed(nextUsed);
    setHintTower(action.from);
    setHintPopup(
      action.rotate
        ? `Pick up the ${DISK_LABELS[action.disk]} pot on Tower ${action.from + 1}, rotate it, then place it on Tower ${action.to + 1}.`
        : `Pick up the ${DISK_LABELS[action.disk]} pot on Tower ${action.from + 1} and place it on Tower ${action.to + 1}.`
    );
    api
      .post("/minigames/hint", { minigameId })
      .then(({ data }) => {
        if (data?.hintsUsed !== undefined) setHintsUsed(data.hintsUsed);
        if (data?.maxHints !== undefined) setMaxHints(data.maxHints);
        onSessionUpdate?.({ hintsUsed: data?.hintsUsed ?? nextUsed });
      })
      .catch((err) => {
        console.warn("Could not record hint on server:", err);
      });
  }

  function handleSkip() {
    if (gameOver) return;
    clearLocalSession();
    setSkipped(true);
    api
      .post("/minigames/skip", { minigameId })
      .then(({ data }) => {
        onSessionUpdate?.(data?.game);
      })
      .catch((err) => {
        console.warn("Could not record skip on server:", err);
      });
  }

  // held disk stays in its natural spot in the stack — just highlighted
  const towerDisks = [0, 1, 2].map((t) =>
    [0, 1, 2].filter((d) => towerOf[d] === t).sort((a, b) => b - a)
  );

  const toastStyles = {
    info: "bg-[#f6ead2]/95 text-[#6b4423] border-[#c89b5c]",
    error: "bg-[#fbe8e1]/95 text-[#a35a3a] border-[#d19a7c]",
    success: "bg-[#e9f0e6]/95 text-[#4a6b3a] border-[#a3c293]",
  };

  const timerUrgent = timerStarted && !gameOver && secondsLeft <= 60;

  return (
    <div
      className="min-h-screen w-full relative bg-cover bg-center bg-no-repeat overflow-hidden select-none"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {showInstructions && !gameOver && (
        <InstructionsModal
          onClose={closeInstructions}
          buttonLabel={timerStarted ? "Close" : "Start playing"}
        />
      )}

      {/* ---- Top-left: Hint + Instructions ---- */}
      <div className="absolute left-[3%] top-[4%] flex items-center gap-3 z-20">
        <div className="relative">
          <ClayButton onClick={handleHint} disabled={gameOver || hintsRemaining === 0} className="text-sm md:text-base">
            Hints ({hintsRemaining})
          </ClayButton>

          {hintPopup && !gameOver && (
            <div className="absolute left-0 top-full mt-2 w-64 md:w-72 bg-[#f6ead2] border-2 border-[#c89b5c] rounded-xl shadow-lg px-4 py-3 text-sm text-[#6b4423] font-medium z-30">
              {hintPopup}
            </div>
          )}
        </div>

        <InfoButton
          onClick={() => {
            if (gameOver) return;
            if (showInstructions) {
              closeInstructions();
            } else {
              setShowInstructions(true);
            }
          }}
          disabled={gameOver}
          isActive={showInstructions}
          className="w-12 h-12 md:w-14 md:h-14 text-xl md:text-2xl"
        />
      </div>

      {/* ---- Top-right: Timer + Reset + Skip ---- */}
      <div className="absolute right-[3%] top-[4%] flex flex-col items-end gap-2 z-20">
        <div
          className={`px-5 py-2 rounded-xl font-extrabold text-base md:text-lg shadow-md border-2 tabular-nums ${
            timerUrgent
              ? "bg-gradient-to-b from-[#e8a28e] to-[#d47f66] text-[#5a2e14] border-[#b05f45] animate-pulse"
              : "bg-gradient-to-b from-[#e8c884] to-[#d1a455] text-[#5a3c12] border-[#a9823f]"
          }`}
        >
          {formatTime(secondsLeft)}
        </div>
        <div className="flex items-center gap-2">
          <ClayButton onClick={handleReset} disabled={gameOver} className="text-sm md:text-base">
            Reset
          </ClayButton>
          <ClayButton onClick={handleSkip} disabled={gameOver} className="text-sm md:text-base">
            Skip
          </ClayButton>
        </div>
      </div>

      {/* ---- Moves counter — top center ---- */}
      <div className="absolute top-[4%] left-1/2 -translate-x-1/2 z-10">
        <div className="px-5 py-2 rounded-xl font-extrabold text-sm md:text-base text-[#5a3c12] shadow-md border-2 border-[#a9823f] bg-gradient-to-b from-[#e8c884] to-[#d1a455] flex items-center gap-2">
          <span className="uppercase tracking-wide text-xs md:text-sm">Moves</span>
          <span className="tabular-nums">{moves}</span>
        </div>
      </div>

      {/* ---- Towers ---- */}
      <div className="absolute inset-0 flex items-center justify-center gap-4 md:gap-24 px-4">
        {[0, 1, 2].map((t) => {
          const isOrigin = heldDisk !== null && towerOf[heldDisk] === t;
          return (
            <div key={t} className="flex flex-col items-center">
              <div
                onClick={() => handleTowerClick(t)}
                className={`relative h-[26rem] md:h-[34rem] w-40 md:w-56 rounded-2xl transition-all
                  ${gameOver ? "pointer-events-none cursor-default" : "cursor-pointer"}
                  ${isOrigin ? "bg-yellow-200/10 ring-2 ring-yellow-300" : gameOver ? "" : "hover:bg-white/5"}
                  ${hintTower === t ? "ring-2 ring-emerald-400" : ""}
                `}
              >
                {/* wooden peg */}
                <img
                  src={stickImg}
                  alt=""
                  className="absolute left-1/2 -translate-x-1/2 bottom-2 h-80 md:h-[26rem] w-auto select-none pointer-events-none z-0"
                />

                {/* stacked pots, anchored to the bottom. w-max lets the
                    stack grow to the pot widths instead of being squeezed
                    by the narrow tower click-zone. */}
                <div className="absolute left-1/2 -translate-x-1/2 bottom-2 flex flex-col-reverse items-center w-max">
                  {towerDisks[t].map((d) => {
                    const isHeld = d === heldDisk;
                    return (
                      <img
                        key={d}
                        src={POT_IMAGE[color[d]][d]}
                        alt={`${DISK_LABELS[d]} pot — ${color[d]}${isHeld ? " (in hand)" : ""}`}
                        title={`${DISK_LABELS[d]} pot — showing ${color[d]}${isHeld ? " (in hand)" : ""}`}
                        className={`relative z-10 -mb-3 max-w-none h-auto select-none pointer-events-none drop-shadow-lg transition-transform ${DISK_SIZE[d]} ${
                          isHeld ? "scale-110 -translate-y-3 z-20" : ""
                        }`}
                        style={isHeld ? { filter: "drop-shadow(0 0 14px rgba(253,224,71,0.9))" } : undefined}
                      />
                    );
                  })}
                </div>
              </div>
              <span className="mt-2 text-xs md:text-sm font-bold text-slate-900/70">Tower {t + 1}</span>
            </div>
          );
        })}
      </div>

      {/* ---- Rotate — bottom left ---- */}
      <div className="absolute left-[4%] bottom-[8%] z-20">
        <ClayButton onClick={handleRotate} disabled={gameOver || heldDisk === null} className="text-sm md:text-base">
          Rotate
        </ClayButton>
      </div>

      {/* ---- Toast feedback ---- */}
      {toast && (
        <div className="absolute bottom-[8%] left-1/2 -translate-x-1/2 max-w-md w-[88%] z-20">
          <div className={`px-5 py-2.5 rounded-xl text-sm font-medium text-center border shadow-md ${toastStyles[toast.type]}`}>
            {toast.text}
          </div>
        </div>
      )}

      {/* ---- End states ---- */}
      {won && (
        <div className="absolute bottom-[22%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-lg md:text-xl font-extrabold text-[#4a6b3a] bg-[#f6ead2]/95 px-8 py-5 rounded-xl shadow-xl border-2 border-[#a3c293] z-20 pointer-events-none select-none">
          <div>🏆 You solved it in {moves} moves, with {formatTime(secondsLeft)} to spare!</div>
        </div>
      )}
      {timeUp && !won && (
        <div className="absolute bottom-[22%] left-1/2 -translate-x-1/2 text-lg md:text-xl font-extrabold text-[#a35a3a] bg-[#f6ead2]/95 px-8 py-4 rounded-xl shadow-lg border-2 border-[#d19a7c] z-20 pointer-events-none select-none">
          ⏰ Time&apos;s up!
        </div>
      )}
    </div>
  );
}
