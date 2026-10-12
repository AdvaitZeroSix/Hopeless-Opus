import { useState, useEffect, useRef } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { M9D_ASSETS } from "./minigameAssets.js";

const {
  backgroundImg,
  boatImg,
  boatsmanImg,
  priestImg,
  tribalImg,
} = M9D_ASSETS;


/*
  M9D — river crossing at sunset (v3).

  Ruleset (same relaxed leaving-bank-only idea as v2):
  - The docked bank may temporarily be unsafe (tribals > priests).
  - Boarding and disembarking never check safety.
  - Pressing a bank arrow checks ONLY the bank being left.
  - Unsafe leaving bank = the tribals attack: lose a life, popup, and
    everything snaps back to the last safe position (where the boat
    last docked, or the very start on the first trip).
  - The destination bank is never checked.
  - Empty boat cannot cross. Max 2 passengers.
  - trips increments only on a successful (allowed) crossing. An attack
    is NOT a crossing, so trips never moves because of one.

  New in v3:
  - 10 min timer, starts once the intro popup is closed.
  - 3 lives. Out of lives or out of time = game over.
  - "i" button reopens the rules without pausing the timer.
  - Cross river button is gone, each bank gets its own arrow instead.
  - The helper/solver feature is gone completely (no solver, no button).
  - Ancient temple look: carved stone, moss and terracotta only.

  State semantics:
  - boatSide is ALWAYS the current docked side.
  - During animation: boatSide = departure, crossingTo = destination,
    phase = "sailing". After 700ms: boatSide = crossingTo, phase = "docked".
  - phase "lost" means we ran out of lives (time-out is derived from the
    timer, so there's no extra state to keep in sync).
*/

const TOTAL_P = 3;
const TOTAL_T = 3;
const CAP = 2;
const SAIL_MS = 700;
const MAX_LIVES = 3;
const GAME_DURATION_SECONDS = 300;

// ---- Visual tuning values (positions/sizes only, no logic) ----
// The scene lives in a fixed-aspect "stage" that is letterboxed inside the
// viewport. Every percentage / cqw value below is relative to that stage, so
// banks, boat and sprites stay aligned with the artwork at any aspect ratio.
// Set STAGE_ASPECT to the background image's real width / height.
const STAGE_ASPECT = 16 / 9;
const BOAT_WIDTH = "w-[19%]";
const BOAT_BOTTOM = "bottom-[3%]";
// Boat's left edge when docked (replaces the old translate-x percentages).
const BOAT_DOCK_LEFT = "left-[29%]";
const BOAT_DOCK_RIGHT = "left-[55%]";
const BANK_BOTTOM = "bottom-[12%]";
// Sprite heights scale with stage width (cqw) and are clamped:
// ~150px on desktop, shrinking on small viewports.
const BANK_SPRITE = "h-[clamp(52px,11cqw,150px)] w-auto object-contain";
const BOAT_SPRITE = "h-[clamp(44px,9cqw,120px)] w-auto object-contain";
const FERRY_SPRITE = "h-[clamp(42px,8.6cqw,115px)] w-auto object-contain";
// Big chunky arrow buttons that sit above the people on each bank.
const ARROW_BTN = "size-[clamp(52px,6.5cqw,92px)]";

// A bank is safe if there are no priests, or priests >= tribals.
const bankOk = (p, t) => p === 0 || p >= t;

const other = (side) => (side === "right" ? "left" : "right");

const pad = (n) => String(n).padStart(2, "0");
const formatTime = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

function deriveRight(left, boat) {
  return {
    p: TOTAL_P - left.p - boat.p,
    t: TOTAL_T - left.t - boat.t,
  };
}

function bankCounts(left, boat, side) {
  return side === "left" ? left : deriveRight(left, boat);
}

// Boarding never checks safety: only capacity + availability.
function canBoard(left, boat, boatSide, kind) {
  if (boat.p + boat.t >= CAP) return false;
  const bank = bankCounts(left, boat, boatSide);
  return kind === "p" ? bank.p > 0 : bank.t > 0;
}

// The ONLY safety gate. Checks the leaving bank only; destination ignored.
function canCross(left, boat, boatSide) {
  const seats = boat.p + boat.t;
  if (seats === 0) return { ok: false, reason: "empty" };
  if (seats > CAP) return { ok: false, reason: "overloaded" };
  const leaving = bankCounts(left, boat, boatSide);
  if (!bankOk(leaving.p, leaving.t))
    return { ok: false, reason: "leaving-unsafe" };
  return { ok: true, reason: null };
}

function isWon(left, boat) {
  return (
    left.p === TOTAL_P &&
    left.t === TOTAL_T &&
    boat.p === 0 &&
    boat.t === 0
  );
}

// Shared look for the little stone plaques in the top bar. Everything here
// is carved stone, moss or baked clay, nothing bright.
const CHIP_BASE =
  "rounded-sm border-4 px-4 py-2 font-serif text-sm font-black uppercase tracking-[0.14em] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.2),0_4px_0_rgba(0,0,0,0.55)]";
const CHIP_STONE =
  "border-[#2b2722] bg-[linear-gradient(#cfc7b6,#b3a993)] text-[#241f19]";
const CHIP_WARN =
  "border-[#2e100b] bg-[linear-gradient(#d6b9ad,#b58f80)] text-[#5f2218]";

// Carved stone tablet buttons. stone = plain sandstone, moss = go/confirm,
// clay = the scary one (reset).
function TabletButton({ children, onClick, disabled, tone = "stone" }) {
  const tones = {
    stone:
      "border-[#2b2722] bg-[linear-gradient(#b8ae9c,#8c8374)] text-[#201c17]",
    moss: "border-[#1d2416] bg-[linear-gradient(#66764f,#3f4c30)] text-[#ece6d6]",
    clay: "border-[#2e100b] bg-[linear-gradient(#97402f,#5f2218)] text-[#efe4d3]",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-sm border-4 px-6 py-3 font-serif text-base font-black uppercase tracking-[0.18em] shadow-[inset_0_2px_0_rgba(255,255,255,0.28),inset_0_-3px_0_rgba(0,0,0,0.35),0_4px_0_rgba(0,0,0,0.65)] transition hover:brightness-110 active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

// Transparent ring with a < or > in it, replaces the old cross button.
// Lives on each bank, only the bank the boat is docked at is lit up.
function CrossArrow({ direction, enabled, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!enabled}
      aria-label={label}
      title={label}
      className={`grid ${ARROW_BTN} shrink-0 place-items-center rounded-full border-4 bg-transparent transition active:scale-95 ${
        enabled
          ? "cursor-pointer border-stone-100 text-stone-100 shadow-[0_0_0_2px_rgba(0,0,0,0.55),0_0_18px_rgba(0,0,0,0.55)] hover:bg-stone-100/20"
          : "cursor-not-allowed border-stone-300/40 text-stone-300/40"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={`h-[55%] w-[55%] drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] ${direction === "left" ? "-scale-x-100" : ""}`}
      >
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

// Rules popup. First time it blocks the game until the player hits Begin
// (that's what starts the timer). Opened again from the "i" button it's
// just a reminder, the clock keeps ticking behind it.
function InstructionsModal({ firstTime, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="How to play"
        className="w-full max-w-lg rounded-sm border-4 border-[#2b2722] bg-[linear-gradient(#cfc7b6,#b3a993)] p-6 font-serif text-[#241f19] shadow-[inset_0_0_0_3px_rgba(255,255,255,0.18),inset_0_0_40px_rgba(0,0,0,0.25),0_20px_60px_rgba(0,0,0,0.8)]"
      >
        <p className="text-xs font-black uppercase tracking-[0.3em] text-[#5b4a3a]">
          River crossing
        </p>
        <h2 className="mb-4 border-b-2 border-[#241f19]/40 pb-2 text-2xl font-black uppercase tracking-[0.12em]">
          How to play
        </h2>

        <ul className="space-y-2 text-sm leading-snug sm:text-base">
          <li>
            <b>Goal:</b> get all {TOTAL_P} priests and all {TOTAL_T} tribals to
            the temple bank (left) and walk them off the boat.
          </li>
          <li>
            <b>Boat:</b> seats {CAP} at most and the ferryman won&apos;t row it
            empty.
          </li>
          <li>
            <b>Seating:</b> tap a villager on the bank where the boat is docked
            to seat them. Tap a passenger in the boat to walk them ashore.
          </li>
          <li>
            <b>Sailing:</b> tap the ring on the bank where the boat is docked.
          </li>
          <li>
            <b>Danger:</b> if tribals outnumber the priests on the bank you are
            leaving, they attack! You lose a life and everyone goes back to the
            last safe position.
          </li>
          <li>
            <b>Limits:</b> you have {MAX_LIVES} lives and{" "}
            {GAME_DURATION_SECONDS / 60} minutes. Run out of either and the
            game is over.
          </li>
        </ul>

        <p className="mt-4 text-xs font-bold text-[#4a3f33]">
          {firstTime
            ? "The timer starts when you press Begin."
            : "The timer is still running while you read this."}
        </p>

        <div className="mt-5 flex justify-end">
          <TabletButton tone="moss" onClick={onClose}>
            {firstTime ? "Begin" : "Close"}
          </TabletButton>
        </div>
      </section>
    </div>
  );
}

function AttackModal({ livesLeft, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <section
        role="alertdialog"
        aria-modal="true"
        aria-label="Tribals attacked"
        className="w-full max-w-md rounded-sm border-4 border-[#2e100b] bg-[linear-gradient(#d2c4b8,#b09b8c)] p-6 text-center font-serif text-[#2e100b] shadow-[inset_0_0_0_3px_rgba(255,255,255,0.18),inset_0_0_40px_rgba(0,0,0,0.25),0_20px_60px_rgba(0,0,0,0.8)]"
      >
        <span className="block text-5xl text-[#5f2218]">⚔︎</span>
        <h2 className="my-2 text-2xl font-black uppercase tracking-[0.08em]">
          The tribals attacked the priests!
        </h2>
        <p className="text-sm sm:text-base">
          They outnumbered the priests on the bank you were leaving. Everyone
          is back at the last safe position.
        </p>
        <p className="mt-3 text-lg font-black">
          Lives left:{" "}
          <span className="text-[#9b2c1f]">{"♥".repeat(livesLeft)}</span>
          <span className="text-[#2e100b]/25">
            {"♥".repeat(MAX_LIVES - livesLeft)}
          </span>
        </p>
        <div className="mt-5 flex justify-center">
          <TabletButton tone="moss" onClick={onClose}>
            Regroup
          </TabletButton>
        </div>
      </section>
    </div>
  );
}

function GameOverModal({ reason, onComplete, onRestart }) {
  const attacked = reason === "attacked";
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4 backdrop-blur-sm">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-label="Game over"
        className="w-full max-w-md rounded-sm border-4 border-[#2e100b] bg-[linear-gradient(#3a3631,#1f1c19)] p-8 text-center font-serif text-stone-200 shadow-[inset_0_0_0_3px_rgba(255,255,255,0.08),0_20px_60px_rgba(0,0,0,0.9)]"
      >
        <span className="block text-5xl text-[#b4503c]">✕</span>
        <p className="my-2 text-xs font-black uppercase tracking-[0.3em] text-stone-400">
          {attacked ? "No lives left" : "The sun has set"}
        </p>
        <h2 className="mb-6 text-3xl font-black uppercase tracking-[0.08em]">
          {attacked ? "The priests have fallen" : "Time has run out"}
        </h2>
        <div className="flex justify-center">
          {onComplete ? (
            <TabletButton tone="moss" onClick={() => onComplete(false)}>
              Continue Story →
            </TabletButton>
          ) : (
            <TabletButton tone="moss" onClick={onRestart}>
              Play Again
            </TabletButton>
          )}
        </div>
      </section>
    </div>
  );
}

function WinModal() {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4 backdrop-blur-sm">
      <section
        role="status"
        aria-live="assertive"
        aria-label="River crossing complete"
        className="w-full max-w-md rounded-sm border-4 border-[#8d9b67] bg-[linear-gradient(#4d5a3d,#20291c)] p-8 text-center font-serif text-stone-100 shadow-[inset_0_0_0_3px_rgba(255,255,255,0.1),0_20px_60px_rgba(0,0,0,0.9)]"
      >
        <span className="block text-5xl text-[#d8cf85]">✦</span>
        <p className="my-2 text-xs font-black uppercase tracking-[0.3em] text-[#c5ce9a]">
          The crossing is complete
        </p>
        <h2 className="text-3xl font-black uppercase tracking-[0.08em]">
          The temple welcomes you
        </h2>
        <p className="mt-4 text-sm text-stone-300">
          All have reached the far bank. Continuing the story…
        </p>
      </section>
    </div>
  );
}

function Priest({ onClick, imgClass }) {
  return (
    <button
      onClick={onClick || undefined}
      disabled={!onClick}
      className={`group flex w-auto shrink-0 flex-col items-center ${
        onClick ? "cursor-pointer" : "cursor-default"
      }`}
    >
      <img
        src={priestImg}
        alt="priest"
        draggable={false}
        className={`${imgClass || BANK_SPRITE} transition-transform group-hover:-translate-y-1`}
      />
    </button>
  );
}

function Tribal({ onClick, imgClass }) {
  return (
    <button
      onClick={onClick || undefined}
      disabled={!onClick}
      className={`group flex w-auto shrink-0 flex-col items-center ${
        onClick ? "cursor-pointer" : "cursor-default"
      }`}
    >
      <img
        src={tribalImg}
        alt="tribal"
        draggable={false}
        className={`${imgClass || BANK_SPRITE} transition-transform group-hover:-translate-y-1`}
      />
    </button>
  );
}

function Ferryman() {
  return (
    <img
      src={boatsmanImg}
      alt="ferryman"
      draggable={false}
      className={FERRY_SPRITE}
    />
  );
}

function People({ priests, tribals, boatSide, side, boardable, onBoard }) {
  return (
    <div className="flex flex-nowrap items-end justify-center -space-x-2 sm:-space-x-4">
      {Array.from({ length: priests }).map((_, i) => (
        <Priest
          key={`p${side}${i}`}
          imgClass={`${BANK_SPRITE} ${
            i % 2 === 0 ? "translate-y-0" : "translate-y-2"
          }`}
          onClick={
            boatSide === side && boardable ? () => onBoard("p") : null
          }
        />
      ))}
      {Array.from({ length: tribals }).map((_, i) => (
        <Tribal
          key={`t${side}${i}`}
          onClick={
            boatSide === side && boardable ? () => onBoard("t") : null
          }
        />
      ))}
    </div>
  );
}

const START_LEFT = { p: 0, t: 0 };
const START_BOAT = { p: 0, t: 0 };
const START_MESSAGE = {
  text: "Tap a villager on the forest bank to seat them.",
  tone: "info",
};

// Anti-wipe frontend persistence: board restores on reload, but the timer and
// lives stay server-authoritative (synced from startedAt / livesLeft).
const STORAGE_KEY = "m9d_river_session";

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

export default function M9D({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG9D";
  // Canonical state: left bank + boat only; right bank is derived.
  const [left, setLeft] = useState(START_LEFT);
  const [boat, setBoat] = useState(START_BOAT);
  // boatSide is ALWAYS the current docked side (never mid-river).
  const [boatSide, setBoatSide] = useState("right");
  // "docked" | "sailing" | "won" | "lost" (lost = out of lives).
  const [phase, setPhase] = useState("docked");
  // Destination while sailing; null otherwise.
  const [crossingTo, setCrossingTo] = useState(null);
  const [trips, setTrips] = useState(0);
  const [message, setMessage] = useState(START_MESSAGE);
  // Lives + clock. Duration comes from the server rules; the countdown only
  // starts after the intro popup (Begin = POST /start).
  const [lives, setLives] = useState(MAX_LIVES);
  const [resets, setResets] = useState(0);
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    GAME_DURATION_SECONDS
  );
  const [timeRemaining, setTimeRemaining] = useState(GAME_DURATION_SECONDS);
  const [started, setStarted] = useState(false);
  const [instructionsAcknowledged, setInstructionsAcknowledged] = useState(
    () => Boolean(loadLocalSession()?.instructionsAcknowledged)
  );
  const [showInstructions, setShowInstructions] = useState(
    () => !loadLocalSession()?.instructionsAcknowledged
  );
  const [attackOpen, setAttackOpen] = useState(false);
  // StrictMode-safe guards: one status sync, one win post, one loss post.
  const sessionInitRef = useRef(false);
  const serverStartedRef = useRef(false);
  const serverStartedAtRef = useRef(null);
  const winPostedRef = useRef(false);
  const losePostedRef = useRef(false);
  // Last safe position, saved every time the boat docks. An attack snaps
  // the board back to this. Starts as the very beginning of the game.
  const checkpointRef = useRef({
    left: START_LEFT,
    boat: START_BOAT,
    boatSide: "right",
  });
  // UI-only presentation state (not game state).
  // UI-only: stage aspect ratio, replaced by the background's real
  // width / height as soon as it loads (STAGE_ASPECT is just the fallback).
  const [aspect, setAspect] = useState(STAGE_ASPECT);
  // Measure the background via an Image object (also fires for cached images).
  useEffect(() => {
    const im = new Image();
    im.onload = () => {
      if (im.naturalWidth && im.naturalHeight)
        setAspect(im.naturalWidth / im.naturalHeight);
    };
    im.src = backgroundImg;
  }, []);
  // Transient visual projection of `message`: the toast shows the latest
  // message until its timer dismisses it. Game logic is untouched.
  const [dismissed, setDismissed] = useState(null);
  const toast = dismissed === message ? null : message;

  // Mirror `message` into a self-dismissing toast. The underlying
  // `message` state and all game logic stay untouched.
  useEffect(() => {
    if (message.tone === "win") return undefined;
    const id = setTimeout(
      () => setDismissed(message),
      message.tone === "warn" ? 3500 : 2200
    );
    return () => clearTimeout(id);
  }, [message]);

  const right = deriveRight(left, boat);
  const seats = boat.p + boat.t;
  const won = phase === "won";
  const attackedOut = phase === "lost";
  // Time-out is derived from the clock so there's nothing to keep in sync.
  const timedOut = !won && timeRemaining === 0;
  const lost = attackedOut || timedOut;
  const over = won || lost;
  // Any popup that should freeze the board (the clock still runs though).
  const blocked = showInstructions || attackOpen;
  const live = phase === "docked" && !blocked && !lost;
  const boardable = live && seats < CAP;

  const timeTakenSeconds = timerDurationSeconds - timeRemaining;

  useMinigameOutcome(
    won
      ? { won: true, retries: resets, timeTakenSeconds }
      : lost
        ? { won: false, retries: resets, timeTakenSeconds }
        : null,
    onComplete
  );

  // Mount sync (StrictMode-safe, one backend hit): timer derives from
  // server startedAt so reload never resets the clock; lives/retries sync
  // from the session; instructions only show when never started server-side.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        const game = data?.game;
        if (!game) return;
        const duration =
          game.timerSeconds || data.rules?.timerSeconds || GAME_DURATION_SECONDS;
        setTimerDurationSeconds(duration);
        if (game.retries !== undefined) setResets(game.retries);
        if (game.livesLeft !== undefined) setLives(game.livesLeft);
        if (game.completed) {
          clearLocalSession();
          setStarted(true);
          setInstructionsAcknowledged(true);
          setShowInstructions(false);
          if (game.won) setPhase("won");
          else {
            losePostedRef.current = true;
            setPhase("lost");
          }
          setTimeRemaining(0);
          return;
        }
        if (game.startedAt) {
          serverStartedRef.current = true;
          serverStartedAtRef.current = game.startedAt;
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000)
          );
          const remaining = Math.max(0, duration - elapsed);
          setTimeRemaining(remaining);
          const saved = loadLocalSession();
          // Only a player who explicitly pressed Begin has acknowledged the
          // briefing. A server session alone must not dismiss it.
          const hasAcknowledgedInstructions = Boolean(
            saved?.instructionsAcknowledged
          );
          setStarted(hasAcknowledgedInstructions);
          setInstructionsAcknowledged(hasAcknowledgedInstructions);
          setShowInstructions(!hasAcknowledgedInstructions);
          if (saved) {
            if (saved.left) setLeft(saved.left);
            if (saved.boat) setBoat(saved.boat);
            if (saved.boatSide) setBoatSide(saved.boatSide);
            if (typeof saved.trips === "number") setTrips(saved.trips);
            if (typeof saved.lives === "number") setLives(saved.lives);
            if (saved.checkpoint) checkpointRef.current = saved.checkpoint;
          }
          if (remaining <= 0) {
            clearLocalSession();
            setPhase((p) => (p === "won" ? p : "lost"));
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId]);

  // Persist frontend board (lives/trips/positions) every move; timer itself
  // is never trusted from here — it recomputes from server startedAt.
  useEffect(() => {
    if (!started || won || lost) return;
    saveLocalSession({
      left,
      boat,
      boatSide,
      trips,
      lives,
      checkpoint: checkpointRef.current,
      instructionsAcknowledged,
    });
  }, [
    started,
    won,
    lost,
    left,
    boat,
    boatSide,
    trips,
    lives,
    instructionsAcknowledged,
  ]);

  // Loss post: exactly one POST /complete (won:false) on timeout or wipe-out.
  useEffect(() => {
    if (!lost || losePostedRef.current) return;
    losePostedRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", {
        minigameId,
        won: false,
        retries: resets,
        timeTakenSeconds,
      })
      .catch((err) => {
        console.warn("Could not record loss on server:", err);
      });
  }, [lost, minigameId, resets, timeTakenSeconds]);

  // The countdown. Only runs after the intro popup, and stops once the game
  // is over. Depends on `over` (not phase) so sailing doesn't restart it.
  useEffect(() => {
    if (!started || over) return undefined;
    const id = setInterval(
      () => setTimeRemaining((t) => (t > 0 ? t - 1 : 0)),
      1000
    );
    return () => clearInterval(id);
  }, [started, over]);

  // Board reset only. Lives and the clock are NOT touched; the reset itself
  // is tracked as a retry (no life deducted).
  function reset() {
    const nextRetries = resets + 1;
    setResets(nextRetries);
    api
      .post("/minigames/retry-reset", { minigameId, deductLife: false })
      .then(({ data }) => {
        if (data?.retries !== undefined) setResets(data.retries);
        onSessionUpdate?.({ retries: data?.retries ?? nextRetries });
      })
      .catch((err) => {
        console.warn("Could not record reset on server:", err);
      });
    setLeft(START_LEFT);
    setBoat(START_BOAT);
    setBoatSide("right");
    setPhase("docked");
    setCrossingTo(null);
    setTrips(0);
    setMessage(START_MESSAGE);
    checkpointRef.current = {
      left: START_LEFT,
      boat: START_BOAT,
      boatSide: "right",
    };
  }

  // Full restart (standalone Play Again): board + lives + clock.
  function restart() {
    reset();
    setLives(MAX_LIVES);
    setTimeRemaining(timerDurationSeconds);
    setAttackOpen(false);
  }

  // Begin creates/acknowledges the initial session. Reopening the rules is
  // informational only: it must never alter the already-running clock.
  async function closeInstructions() {
    if (instructionsAcknowledged) {
      setShowInstructions(false);
      return;
    }

    let duration = timerDurationSeconds;
    if (!serverStartedRef.current) {
      serverStartedRef.current = true;
      try {
        const { data } = await api.post("/minigames/start", { minigameId });
        if (data?.game) {
          if (data.game.timerSeconds) {
            duration = data.game.timerSeconds;
            setTimerDurationSeconds(duration);
          }
          // A session can already have been created before this component
          // mounts. In that case preserve its real elapsed time instead of
          // presenting a fresh full-duration clock after the briefing.
          if (data.game.startedAt) {
            serverStartedAtRef.current = data.game.startedAt;
          }
          if (data.game.retries !== undefined) setResets(data.game.retries);
          if (data.game.livesLeft !== undefined) setLives(data.game.livesLeft);
          onSessionUpdate?.(data.game);
        }
      } catch (err) {
        serverStartedRef.current = false;
        console.warn("Could not start minigame on server:", err);
        return;
      }
    }

    const remaining = serverStartedAtRef.current
      ? Math.max(
          0,
          duration -
            Math.floor(
              (Date.now() - new Date(serverStartedAtRef.current).getTime()) /
                1000
            )
        )
      : duration;

    setInstructionsAcknowledged(true);
    saveLocalSession({
      left,
      boat,
      boatSide,
      trips,
      lives,
      checkpoint: checkpointRef.current,
      instructionsAcknowledged: true,
    });
    setTimeRemaining(remaining);
    setShowInstructions(false);
    setStarted(true);
  }

  // Boarding: no safety check, capacity + availability only.
  function board(kind) {
    if (!live) return;
    if (!canBoard(left, boat, boatSide, kind)) return;
    if (boatSide === "left") {
      setLeft((l) => ({
        p: l.p - (kind === "p" ? 1 : 0),
        t: l.t - (kind === "t" ? 1 : 0),
      }));
    }
    // Right bank is derived, so no explicit update needed for it.
    setBoat((b) => ({
      p: b.p + (kind === "p" ? 1 : 0),
      t: b.t + (kind === "t" ? 1 : 0),
    }));
    setMessage({
      text: "Seated. Add one more, or tap the arrow to send the boat.",
      tone: "info",
    });
  }

  // Disembarking: no safety check. Win checked here (empty boat on temple).
  // Score is awaited on the server BEFORE flipping to won (avoids 403 race).
  async function disembark(kind) {
    if (!live) return;
    if (kind === "p" && boat.p === 0) return;
    if (kind === "t" && boat.t === 0) return;
    const nextBoat = {
      p: boat.p - (kind === "p" ? 1 : 0),
      t: boat.t - (kind === "t" ? 1 : 0),
    };
    const nextLeft =
      boatSide === "left"
        ? {
            p: left.p + (kind === "p" ? 1 : 0),
            t: left.t + (kind === "t" ? 1 : 0),
          }
        : left;
    setBoat(nextBoat);
    if (boatSide === "left") setLeft(nextLeft);
    if (isWon(nextLeft, nextBoat)) {
      if (!winPostedRef.current) {
        winPostedRef.current = true;
        clearLocalSession();
        try {
          await api.post("/minigames/complete", {
            minigameId,
            won: true,
            retries: resets,
            timeTakenSeconds,
          });
        } catch (err) {
          console.warn("Could not record win on server:", err);
        }
      }
      setPhase("won");
      setMessage({
        text: `All six reached the temple in ${trips} trips.`,
        tone: "win",
      });
    } else {
      setMessage({
        text:
          nextBoat.p + nextBoat.t === 0
            ? "Boat's clear. Load it up again."
            : "Who else gets off?",
        tone: "info",
      });
    }
  }

  // Crossing: the ONLY safety gate — leaving bank only, destination ignored.
  // Unsafe leaving bank used to just block the trip, now the tribals attack.
  function cross() {
    if (!live) return;
    const check = canCross(left, boat, boatSide);
    if (!check.ok) {
      if (check.reason === "empty") {
        setMessage({
          text: "The ferryman won't row an empty boat. Seat at least one person.",
          tone: "warn",
        });
        return;
      }
      if (check.reason !== "leaving-unsafe") return;

      // Attack! Costs a life + one retry on the server. Trips is NOT touched.
      const nextLives = lives - 1;
      const nextRetries = resets + 1;
      setLives(nextLives);
      setResets(nextRetries);
      api
        .post("/minigames/retry-reset", { minigameId, deductLife: true })
        .then(({ data }) => {
          if (data?.retries !== undefined) setResets(data.retries);
          if (data?.livesLeft !== undefined) setLives(data.livesLeft);
          onSessionUpdate?.({
            retries: data?.retries ?? nextRetries,
            livesLeft: data?.livesLeft ?? nextLives,
          });
        })
        .catch((err) => {
          console.warn("Could not record retry on server:", err);
        });
      if (nextLives <= 0) {
        setPhase("lost");
        return;
      }
      const safe = checkpointRef.current;
      setLeft(safe.left);
      setBoat(safe.boat);
      setBoatSide(safe.boatSide);
      setMessage({
        text: "Back at the last safe position.",
        tone: "info",
      });
      setAttackOpen(true);
      return;
    }
    // boatSide stays the departure side; destination goes to crossingTo.
    setCrossingTo(other(boatSide));
    setPhase("sailing");
    setTrips((t) => t + 1);
    setMessage({ text: "Crossing now.", tone: "info" });
  }

  // End of animation: dock at the destination.
  useEffect(() => {
    if (phase !== "sailing") return undefined;
    const id = setTimeout(() => {
      // Save this docked spot as the new safe position before anything
      // else moves. left/boat don't change while sailing, so the values
      // captured here are exactly what the player sees on landing.
      checkpointRef.current = { left, boat, boatSide: other(boatSide) };
      setBoatSide((departed) => other(departed));
      setCrossingTo(null);
      setPhase("docked");
      setMessage({
        text: "Landed. Tap passengers in the boat to walk them ashore, or add more from this bank.",
        tone: "info",
      });
    }, SAIL_MS);
    return () => clearTimeout(id);
  }, [phase, left, boat, boatSide]);

  const toastColor =
    !toast || toast.tone === "info"
      ? "text-stone-100"
      : toast.tone === "warn"
        ? "text-rose-200"
        : "text-emerald-200";

  // Visual position: while sailing the boat animates toward crossingTo;
  // boatSide itself remains the departure side until docking.
  const visualSide = phase === "sailing" ? crossingTo : boatSide;

  return (
    <div className="relative h-dvh w-dvw overflow-hidden bg-black">
      {/* Fixed-aspect stage, letterboxed in the viewport. All scene
          elements are positioned relative to it. */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Stage always spans the full viewport width (no side bars) and is
            anchored to the bottom, so the banks/river stay in view and any
            extra height is trimmed from the sky at the top. */}
        <div
          className="absolute inset-x-0 bottom-0 overflow-hidden [container-type:inline-size]"
          style={{ aspectRatio: String(aspect), width: "100%" }}
        >
          <img
            src={backgroundImg}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover"
          />

          <div
            className={`absolute ${BANK_BOTTOM} left-[0%] z-10 flex w-[26%] flex-col items-center gap-[clamp(6px,1.2cqw,16px)]`}
          >
            <CrossArrow
              direction="right"
              enabled={live && boatSide === "left"}
              onClick={cross}
              label="Send the boat to the forest bank"
            />
            <People
              priests={left.p}
              tribals={left.t}
              boatSide={boatSide}
              side="left"
              boardable={boardable}
              onBoard={board}
            />
          </div>

          <div
            className={`absolute ${BOAT_BOTTOM} ${BOAT_WIDTH} z-20 transition-[left] duration-700 ease-in-out ${
              visualSide === "right" ? BOAT_DOCK_RIGHT : BOAT_DOCK_LEFT
            }`}
          >
            <div className="relative">
              <img
                src={boatImg}
                alt="boat"
                draggable={false}
                className="w-full select-none"
              />
              <div className="absolute inset-x-[20%] bottom-[50%] z-10 flex flex-nowrap items-end justify-center gap-1">
                {Array.from({ length: boat.p }).map((_, i) => (
                  <Priest
                    key={`bp${i}`}
                    imgClass={BOAT_SPRITE}
                    onClick={live ? () => disembark("p") : null}
                  />
                ))}
                {Array.from({ length: boat.t }).map((_, i) => (
                  <Tribal
                    key={`bt${i}`}
                    imgClass={BOAT_SPRITE}
                    onClick={live ? () => disembark("t") : null}
                  />
                ))}
              </div>
              <div className="absolute bottom-[45%] left-[8%] z-0">
                <Ferryman />
              </div>
            </div>
          </div>

          <div
            className={`absolute ${BANK_BOTTOM} right-[2%] z-10 flex w-[26%] flex-col items-center gap-[clamp(6px,1.2cqw,16px)]`}
          >
            <CrossArrow
              direction="left"
              enabled={live && boatSide === "right"}
              onClick={cross}
              label="Send the boat to the temple bank"
            />
            <People
              priests={right.p}
              tribals={right.t}
              boatSide={boatSide}
              side="right"
              boardable={boardable}
              onBoard={board}
            />
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 z-30 flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-2">
          {/* Rules medallion, top left. Reopens the instructions without
              pausing the clock. */}
          <button
            type="button"
            onClick={() => setShowInstructions(true)}
            disabled={over}
            aria-label="How to play"
            title="How to play"
            className="grid size-14 shrink-0 place-items-center rounded-full border-4 border-[#2b2722] bg-[linear-gradient(#b8ae9c,#8c8374)] font-serif text-3xl font-black italic text-[#201c17] shadow-[inset_0_2px_0_rgba(255,255,255,0.28),inset_0_-3px_0_rgba(0,0,0,0.35),0_4px_0_rgba(0,0,0,0.65)] transition hover:brightness-110 active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
          >
            i
          </button>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className={`flex items-center gap-2 ${CHIP_BASE} ${CHIP_STONE}`}>
              LIVES
              <span className="text-xl leading-none tracking-wider">
                <span className="text-[#9b2c1f]">{"♥".repeat(lives)}</span>
                <span className="text-[#241f19]/25">
                  {"♥".repeat(MAX_LIVES - lives)}
                </span>
              </span>
            </span>
            <span className={`${CHIP_BASE} ${CHIP_STONE}`}>TRIPS {trips}</span>
            <span
              className={`tabular-nums ${CHIP_BASE} ${
                started && !over && timeRemaining <= 60 ? CHIP_WARN : CHIP_STONE
              }`}
            >
              TIME {formatTime(timeRemaining)}
            </span>
          </div>

          <TabletButton onClick={reset} disabled={over || blocked} tone="clay">
            RESET
          </TabletButton>
        </div>
      </div>

      {toast && (
        <div className="pointer-events-none absolute left-1/2 top-[22%] z-50 max-w-sm -translate-x-1/2 rounded-xl bg-black/75 px-4 py-2 text-center backdrop-blur">
          <p className={`text-sm font-bold ${toastColor}`}>{toast.text}</p>
        </div>
      )}

      {showInstructions && (
        <InstructionsModal firstTime={!started} onClose={closeInstructions} />
      )}

      {attackOpen && !lost && (
        <AttackModal livesLeft={lives} onClose={() => setAttackOpen(false)} />
      )}

      {lost && (
        <GameOverModal
          reason={attackedOut ? "attacked" : "timeout"}
          onComplete={onComplete}
          onRestart={restart}
        />
      )}

      {won && <WinModal />}
    </div>
  );
}
