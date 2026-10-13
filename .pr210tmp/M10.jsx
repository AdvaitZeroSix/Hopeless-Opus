import { useState, useEffect, useRef } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { beginMinigame } from "../lib/beginMinigame.js";
import { M10_ASSETS } from "./minigameAssets.js";

// ==========================================
//  IMAGE IMPORTS & PLACEHOLDERS
// ==========================================
const IMAGE_ASSETS = {
  background: M10_ASSETS.background,
  moonWeight: M10_ASSETS.moonWeight,
  diamondWeight: M10_ASSETS.diamondWeight,
  balanceTargetHeavier: M10_ASSETS.balanceTargetHeavier,
  balanceUserHeavier: M10_ASSETS.balanceUserHeavier,
  balanceEqual: M10_ASSETS.balanceEqual,
  ruleScroll: M10_ASSETS.scrollImg,
};

const STAGE_ASPECT = 16 / 9;

// ==========================================
//  UI POSITIONING & SCALING CONSTANTS
// ==========================================

const UI_POSITIONS = {
  beamBalance: {
    top: "53%",
    left: "30%",
    width: "55cqw",
  },
  weights: {
    tableSize: "6cqw",
    traySize: "4cqw",
  },
  tableWeights: {
    moon1: { top: "70%", left: "34%" },
    moon2: { top: "70%", left: "41%" },
    moon3: { top: "70%", left: "48%" },
    moon4: { top: "70%", left: "55%" },
    diamond1: { top: "78%", left: "34%" },
    diamond2: { top: "78%", left: "41%" },
    diamond3: { top: "78%", left: "48%" },
    diamond4: { top: "78%", left: "55%" },
  },
  balanceTray: {
    baseTop: 47.2,
    left: "39%",
    stackOffsetX: 3.3,
    stackOffsetY: -4.1,
    row2Offset: 2.25,
    row3Offset: 5.75,
    stateOffsets: {
      targetHeavier: { top: 1, left: 0 },
      equal: { top: 8, left: 0.5 },
      userHeavier: { top: 15.3, left: 1.2 },
    },
    spacingCorrections: {
      "diamond-moon": -0.3,
      "moon-diamond": 0,
      "diamond-diamond": 0,
      "moon-moon": 0,
    },
  },
  errorComponent: {
    top: "45%",
    left: "60%", 
  },
};

// How close (as a fraction of the stage width) the cursor must be to the tray
// slot the weight WOULD land in, for the drop to snap. Smaller = stricter.
const SNAP_RADIUS = 0.07;

// Fine-tune where the snap target sits, in cqw (1cqw = 1% of stage width).
// Positive x moves it right, positive y moves it down. Use this if the target
// feels slightly off from the visual centre of the slot.
const SNAP_TARGET_OFFSET = { x: 0, y: 0 };

// The tray lays out 4 + 3 + 1 weights (see getTrayPosition).
const MAX_TRAY_WEIGHTS = 8;

// Buttons scale with the stage (laptop/desktop sizes only).
const BUTTON_STYLE = {
  fontSize: "max(11px, 1.1cqw)",
  padding: "max(5px, 0.55cqw) max(12px, 1.4cqw)",
  fontFamily: "'Cinzel', serif",
};

// Desktop-only guard: phones / tablets / tiny windows see a notice instead.
const UNSUPPORTED_QUERY =
  "(max-width: 899px), (pointer: coarse) and (hover: none)";
function useUnsupportedDevice() {
  const [unsupported, setUnsupported] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(UNSUPPORTED_QUERY).matches
      : false,
  );
  useEffect(() => {
    const mq = window.matchMedia(UNSUPPORTED_QUERY);
    const update = () => setUnsupported(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return unsupported;
}

// ==========================================
//  GAME LOGIC CONSTANTS
// ==========================================
const TARGET_WEIGHT = 7;
const MOON_VALUE = 2;
const DIAMOND_VALUE = 3;

// Numeric layout of a tray slot. Shared by rendering (getTrayPosition) and by
// the snap check, so both always agree on where a weight will land.
// Returns the slot's top-left corner as: % of stage + cqw of stage width.
function getTrayOffsets(index, currentState, weightsArray) {
  const {
    baseTop,
    left,
    stackOffsetX,
    stackOffsetY,
    row2Offset,
    row3Offset,
    stateOffsets,
    spacingCorrections,
  } = UI_POSITIONS.balanceTray;
  let r;
  let c;
  let rowOffset;
  let rowStartIndex;

  if (index < 4) {
    r = 0;
    c = index;
    rowOffset = 0;
    rowStartIndex = 0;
  } else if (index < 7) {
    r = 1;
    c = index - 4;
    rowOffset = row2Offset;
    rowStartIndex = 4;
  } else {
    r = 2;
    c = 0;
    rowOffset = row3Offset;
    rowStartIndex = 7;
  }

  let cumulativeCorrection = 0;
  for (let i = rowStartIndex + 1; i <= index; i++) {
    const prevType = weightsArray[i - 1]?.type;
    const currType = weightsArray[i]?.type;

    if (prevType && currType) {
      const sequenceKey = `${prevType}-${currType}`;
      if (spacingCorrections[sequenceKey]) {
        cumulativeCorrection += spacingCorrections[sequenceKey];
      }
    }
  }

  const currentVerticalOffset = stateOffsets[currentState]?.top || 0;
  const currentHorizontalOffset = stateOffsets[currentState]?.left || 0;

  return {
    topPct: baseTop + currentVerticalOffset,
    topCqw: r * stackOffsetY,
    leftPct: parseFloat(left),
    leftCqw:
      c * stackOffsetX
      + rowOffset
      + cumulativeCorrection
      + currentHorizontalOffset,
  };
}

function WrongWeightBanner({ errorType, balanceState }) {
  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 z-50 rounded-xl border-2 border-[#d4af37] shadow-[0_16px_36px_rgba(0,0,0,0.8),inset_0_0_24px_rgba(0,0,0,0.22)] bg-[#FF474C] px-6 sm:px-8 py-2.5 sm:py-3.5 flex flex-col items-center text-center animate-[banner-drop_0.4s_cubic-bezier(0.16,1,0.3,1)_both]"
      style={{
        top: "7.5cqw",
        fontFamily: "'Cinzel', serif",
      }}
    >
      {/* Inner golden border with matte finish */}
      <div className="absolute inset-1 rounded-lg border border-[#fde047]/70 pointer-events-none shadow-[inset_0_0_12px_rgba(0,0,0,0.18)]" />

      <div className="flex items-center gap-2 mb-1">
        <span className="text-[#fef08a] text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">❖</span>
        <span className="text-[10px] sm:text-xs tracking-[0.3em] uppercase font-bold text-[#fef08a] drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
          {errorType === "empty" ? "Empty Tray" : "Imbalance Detected"}
        </span>
        <span className="text-[#fef08a] text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">❖</span>
      </div>

      <h3 className="text-base sm:text-xl font-bold tracking-[0.14em] uppercase text-black">
        {errorType === "empty"
          ? "Tray Is Empty"
          : balanceState === "userHeavier"
          ? "Scale Overburdened"
          : "Counterweight Prevails"}
      </h3>

      <p className="text-xs sm:text-sm font-semibold tracking-[0.03em] text-black mt-1 max-w-sm sm:max-w-md leading-relaxed">
        {errorType === "empty"
          ? "Your tray is empty, retry."
          : balanceState === "userHeavier"
          ? "The scale tips downward — your tray is too heavy. Remove or reduce weights."
          : "The counterweight drops — your tray is too light. Add more weight to the tray."}
      </p>
    </div>
  );
}

function GameOverBanner() {
  return (
    <div
      className="absolute z-50 pointer-events-none"
      style={{
        top: UI_POSITIONS.errorComponent.top,
        left: UI_POSITIONS.errorComponent.left,
        transform: "translate(-50%, -50%)",
      }}
    >
      <div
        className="relative rounded-xl border-2 border-[#d4af37] shadow-[0_16px_36px_rgba(0,0,0,0.8),inset_0_0_24px_rgba(0,0,0,0.22)] bg-[#FF474C] px-8 sm:px-10 py-4 sm:py-5 flex flex-col items-center text-center animate-[banner-drop_0.4s_cubic-bezier(0.16,1,0.3,1)_both]"
        style={{ fontFamily: "'Cinzel', serif" }}
      >
        {/* Inner golden border with matte finish */}
        <div className="absolute inset-1 rounded-lg border border-[#fde047]/70 pointer-events-none shadow-[inset_0_0_12px_rgba(0,0,0,0.18)]" />

        <div className="flex items-center gap-2 mb-1">
          <span className="text-[#fef08a] text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">❖</span>
          <span className="text-[10px] sm:text-xs tracking-[0.3em] uppercase font-bold text-[#fef08a] drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            Game Over
          </span>
          <span className="text-[#fef08a] text-xs drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">❖</span>
        </div>

        <h3 className="text-base sm:text-xl font-bold tracking-[0.14em] uppercase text-black">
          You ran out of attempts
        </h3>
      </div>
    </div>
  );
}

export default function BeamBalanceGame({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG10";
  const STORAGE_KEY = `m10_balance_session_${minigameId}`;

  const saveLocalSession = (state) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  };

  const loadLocalSession = () => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Ignore storage errors
    }
    return null;
  };

  const clearLocalSession = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const [placedWeights, setPlacedWeights] = useState([]);

  // Drag state: { id, type, x, y } where x / y are pixels relative to the
  // stage's top-left corner (the centre of the weight follows the cursor).
  const [drag, setDrag] = useState(null);
  const [isOverBalance, setIsOverBalance] = useState(false);

  const [balanceState, setBalanceState] = useState("targetHeavier");
  const [hasWon, setHasWon] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [checkKey, setCheckKey] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [errorType, setErrorType] = useState(null);

  // Server-synced session state (MG10: timerSeconds 0 = no timer, maxLives 3).
  const [started, setStarted] = useState(false);
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [retries, setRetries] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const [isInfoOpen, setIsInfoOpen] = useState(true);
  const unsupported = useUnsupportedDevice();

  const stageRef = useRef(null);
  const latestRef = useRef({ placed: [], balanceState: "targetHeavier" });
  const sessionInitRef = useRef(false);
  const handleLoseRef = useRef(false);

  const dragId = drag?.id ?? null;
  const dragType = drag?.type ?? null;

  // Lets the window-level drag listeners read current values without going stale.
  useEffect(() => {
    latestRef.current = { placed: placedWeights, balanceState };
  }, [placedWeights, balanceState]);

  const timeUp = started && timerDurationSeconds > 0 && seconds <= 0;
  const isLoss = started && !hasWon && (attemptsLeft <= 0 || timeUp || gameOver);
  const isGameEnd = hasWon || isLoss || attemptsLeft <= 0 || gameOver;

  // Reports a win, or failure when attempts run out.
  const outcome = hasWon
    ? { won: true, retries }
    : isLoss
    ? { won: false, retries }
    : null;
  useMinigameOutcome(outcome, onComplete);

  // Mount sync: 1 backend hit. Restores timer from startedAt + local board.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const duration = game.timerSeconds ?? data.rules?.timerSeconds ?? 0;
          setTimerDurationSeconds(duration);
          if (game.retries !== undefined) setRetries(game.retries);
          if (game.livesLeft !== undefined) {
            setAttemptsLeft(game.livesLeft);
          } else if (data.rules?.maxLives !== undefined && data.rules.maxLives !== null) {
            setAttemptsLeft(data.rules.maxLives);
          }

          if (game.completed) {
            clearLocalSession();
            setStarted(true);
            if (game.won) {
              setHasWon(true);
              setBalanceState("equal");
            } else {
              handleLoseRef.current = true;
              setGameOver(true);
            }
            return;
          }

          // The loader's session only allocates; begunAt (Start pressed) or a
          // saved board marks a returning player. Otherwise keep the instructions up.
          if (game.startedAt && (game.begunAt || loadLocalSession())) {
            // Returning player: timer keeps running from server startedAt.
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
            );
            const remaining = duration > 0 ? Math.max(0, duration - elapsed) : 0;
            setSeconds(remaining);
            setStarted(true);
            if (duration > 0 && remaining <= 0) {
              clearLocalSession();
              setGameOver(true);
              return;
            }
            const saved = loadLocalSession();
            if (saved) {
              if (Array.isArray(saved.placedWeights)) setPlacedWeights(saved.placedWeights);
              if (typeof saved.balanceState === "string") setBalanceState(saved.balanceState);
            }
          }
        } else if (data?.rules) {
          if (data.rules.timerSeconds !== undefined) {
            setTimerDurationSeconds(data.rules.timerSeconds);
            setSeconds(data.rules.timerSeconds);
          }
          if (data.rules.maxLives !== undefined && data.rules.maxLives !== null) {
            setAttemptsLeft(data.rules.maxLives);
          }
        }
      } catch {
        // Ignore sync errors — game stays playable offline, syncs on action
      }
    }

    syncSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minigameId]);

  // Local countdown (skipped when timerSeconds is 0). Survives reload via startedAt math above.
  useEffect(() => {
    if (!started || hasWon || isLoss || timerDurationSeconds <= 0) return undefined;
    const interval = window.setInterval(() => {
      setSeconds((rem) => {
        if (rem <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return rem - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [started, hasWon, isLoss, timerDurationSeconds]);

  // Loss: single POST, then local cleared so reload shows end state.
  useEffect(() => {
    if (!isLoss || handleLoseRef.current) return;
    handleLoseRef.current = true;
    clearLocalSession();
    api.post("/minigames/complete", { minigameId, won: false, retries }).catch(() => {
      // Ignore loss-record errors
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoss, minigameId]);

  // Frontend persistence: board + lives survive reload, server stays source of truth.
  useEffect(() => {
    if (!started || hasWon || isLoss) return;
    saveLocalSession({ placedWeights, balanceState, attemptsLeft, retries });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedWeights, balanceState, attemptsLeft, started]);

  const handleStart = async () => {
    let duration = timerDurationSeconds;
    // Starts the server clock now (once per session), so any countdown and the
    // elapsed-time score exclude the time spent on the instructions.
    const game = await beginMinigame(minigameId);
    if (game) {
      if (game.timerSeconds !== undefined) {
        duration = game.timerSeconds;
        setTimerDurationSeconds(duration);
      }
      if (game.retries !== undefined) setRetries(game.retries);
      if (game.livesLeft !== undefined) setAttemptsLeft(game.livesLeft);
      onSessionUpdate?.(game);
    }
    setSeconds(duration);
    setStarted(true);
    setIsInfoOpen(false);
    saveLocalSession({ placedWeights, balanceState, attemptsLeft, retries });
  };

  // --- Drag helpers ---
  const getStageRect = () => stageRef.current?.getBoundingClientRect();

  // True when the pointer is within SNAP_RADIUS of the tray slot this weight
  // would actually snap into (the next free slot, at the balance's current tilt).
  const isNearTray = (clientX, clientY, dragType) => {
    const stageRect = getStageRect();
    const { placed, balanceState: state } = latestRef.current;
    if (!stageRect || !dragType || placed.length >= MAX_TRAY_WEIGHTS) {
      return false;
    }

    const slot = getTrayOffsets(placed.length, state, [
      ...placed,
      { type: dragType },
    ]);

    // Slot corner -> slot centre (tray weights are drawn at traySize wide;
    // height is assumed roughly equal to width).
    const cqw = stageRect.width / 100;
    const half = parseFloat(UI_POSITIONS.weights.traySize) / 2;
    const targetX =
      (slot.leftPct / 100) * stageRect.width
      + (slot.leftCqw + half + SNAP_TARGET_OFFSET.x) * cqw;
    const targetY =
      (slot.topPct / 100) * stageRect.height
      + (slot.topCqw + half + SNAP_TARGET_OFFSET.y) * cqw;

    const dx = clientX - stageRect.left - targetX;
    const dy = clientY - stageRect.top - targetY;
    return Math.hypot(dx, dy) <= SNAP_RADIUS * stageRect.width;
  };

  // --- Handlers ---
  const handleWeightPointerDown = (e, weightObj) => {
    // Left mouse button (or touch / pen) only; disallow if game finished
    if (isGameEnd) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();

    // The stage is the weight's positioned parent; reading it from the event
    // keeps this render-time handler free of ref access.
    const stageRect = e.currentTarget.offsetParent?.getBoundingClientRect();
    if (!stageRect) return;

    setHasChecked(false);
    setErrorType(null);
    setIsOverBalance(false);
    setDrag({
      ...weightObj,
      x: e.clientX - stageRect.left,
      y: e.clientY - stageRect.top,
    });
  };

  // Window-level listeners so the drag keeps working even if the cursor leaves
  // the weight (or the stage) while the button is held down.
  useEffect(() => {
    if (!dragId) return;
    const info = { id: dragId, type: dragType };

    const onMove = (e) => {
      const stageRect = getStageRect();
      if (!stageRect) return;
      setDrag((d) =>
        d
          ? {
              ...d,
              x: e.clientX - stageRect.left,
              y: e.clientY - stageRect.top,
            }
          : d,
      );
      setIsOverBalance(
        isNearTray(e.clientX, e.clientY, info.type),
      );
    };

    const finishDrag = (e, allowDrop) => {
      if (allowDrop && isNearTray(e.clientX, e.clientY, info.type)) {
        // Snap into the tray: position comes from getTrayPosition, not the cursor.
        setPlacedWeights((prev) => {
          if (prev.length >= MAX_TRAY_WEIGHTS) return prev;
          if (prev.some((w) => w.id === info.id)) return prev;
          return [...prev, { id: info.id, type: info.type }];
        });
      }
      // If dropped away from the balance, the weight simply returns to the table.

      setDrag(null);
      setIsOverBalance(false);
    };

    const onUp = (e) => finishDrag(e, true);
    const onCancel = (e) => finishDrag(e, false);

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragId, dragType]);

  const handleCheck = async () => {
    if (hasWon || attemptsLeft <= 0) return;

    setHasChecked(true);
    setCheckKey((k) => k + 1);

    if (placedWeights.length === 0) {
      // Empty tray: DO NOT reduce attempt
      setErrorType("empty");
      setBalanceState("targetHeavier");
      setHasWon(false);
      return;
    }

    const mCount = placedWeights.filter((w) => w.type === "moon").length;
    const dCount = placedWeights.filter((w) => w.type === "diamond").length;
    const totalUserWeight = mCount * MOON_VALUE + dCount * DIAMOND_VALUE;

    if (totalUserWeight === TARGET_WEIGHT) {
      setErrorType(null);
      setBalanceState("equal");
      clearLocalSession();
      try {
        await api.post("/minigames/complete", { minigameId, won: true, retries });
      } catch {
        // Ignore win-record errors
      }
      setHasWon(true);
    } else {
      setErrorType("wrongWeight");
      const nextAttempts = Math.max(0, attemptsLeft - 1);
      const nextRetries = retries + 1;

      // Record the retry on the server BEFORE updating local attempts:
      // setting attemptsLeft to 0 here would flip `isLoss` immediately,
      // firing the loss effect's /minigames/complete while this
      // retry-reset call (which may be the one deducting the final life)
      // is still in flight — a race that can 500 and leave the session's
      // retries/livesLeft out of sync.
      try {
        const { data } = await api.post("/minigames/retry-reset", {
          minigameId,
          deductLife: true,
        });
        setRetries(data?.retries ?? nextRetries);
        setAttemptsLeft(data?.livesLeft ?? nextAttempts);
        onSessionUpdate?.({ retries: data?.retries ?? nextRetries, livesLeft: data?.livesLeft ?? nextAttempts });
      } catch {
        // Ignore retry-record errors — fall back to the optimistic values
        setRetries(nextRetries);
        setAttemptsLeft(nextAttempts);
      }

      if (totalUserWeight > TARGET_WEIGHT) {
        setBalanceState("userHeavier");
      } else {
        setBalanceState("targetHeavier");
      }
      setHasWon(false);
    }
  };

  const handleReset = () => {
    if (isGameEnd) return;
    setDrag(null);
    setIsOverBalance(false);
    setPlacedWeights([]);
    setBalanceState("targetHeavier");
    setHasWon(false);
    setHasChecked(false);
    setCheckKey(0);
    setErrorType(null);
  };

  const getCurrentBalanceImage = () => {
    if (balanceState === "equal") return IMAGE_ASSETS.balanceEqual;
    if (balanceState === "userHeavier") return IMAGE_ASSETS.balanceUserHeavier;
    return IMAGE_ASSETS.balanceTargetHeavier;
  };

  const getTrayPosition = (index, currentState, weightsArray) => {
    const o = getTrayOffsets(index, currentState, weightsArray);
    return {
      top: `calc(${o.topPct}% + ${o.topCqw}cqw)`,
      left: `calc(${o.leftPct}% + ${o.leftCqw}cqw)`,
    };
  };

  if (unsupported) {
    return (
      <div className="h-dvh w-screen flex items-center justify-center bg-[#1c1917] p-8 text-center">
        <p className="font-serif text-xl text-[#fef3c7] max-w-md leading-relaxed">
          This game is built for laptops and desktops. Please open it on a
          computer, or widen your browser window.
        </p>
      </div>
    );
  }

  const weightSrc = (type) =>
    type === "moon" ? IMAGE_ASSETS.moonWeight : IMAGE_ASSETS.diamondWeight;

  return (
    // OUTER SCREEN: fills any device with the full background image without blur bars.
    <div className="relative h-dvh w-screen overflow-hidden flex items-center justify-center bg-black select-none">
      <style>{`
        @keyframes weight-fall {
          0% { transform: translateY(-16px) scale(1.08); opacity: 0.85; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes banner-drop {
          0% { opacity: 0; transform: translate(-50%, -28px) scale(0.9); }
          60% { opacity: 1; transform: translate(-50%, 4px) scale(1.03); }
          100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        @keyframes float-particle {
          0% { transform: translateY(0) scale(0.6); opacity: 0; }
          25% { opacity: 1; }
          75% { opacity: 0.85; }
          100% { transform: translateY(-75px) scale(1.25); opacity: 0; }
        }
      `}</style>

      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${IMAGE_ASSETS.background})` }}
      />

      {/* INFO OVERLAY MODAL */}
      {isInfoOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[999] flex flex-col items-center justify-center p-4">
          <img
            src={IMAGE_ASSETS.ruleScroll}
            alt="Rules Scroll"
            draggable={false}
            className="max-w-full max-h-[55vh] sm:max-h-[58vh] object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.8)]"
          />

          <ul
            className="mt-3 sm:mt-4 space-y-2 text-center text-sm sm:text-base md:text-lg font-large text-[#fef3c7] tracking-wide"
            style={{ fontFamily: "'Cinzel', serif" }}
          >
            <li>• Check the background for equations</li>
            <li>• Drag the weights and drop them near the balance</li>
          </ul>

          <button
            onClick={() => (started ? setIsInfoOpen(false) : handleStart())}
            className="mt-4 sm:mt-5 bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] tracking-wider font-bold py-2 px-8 text-xs sm:text-sm rounded-sm border-2 border-[#b45309] shadow-[0_0_15px_rgba(180,83,9,0.4)] transition-all cursor-pointer"
            style={{ fontFamily: "'Cinzel', serif" }}
          >
            Close
          </button>
        </div>
      )}

      {/* STAGE: largest box of the fixed aspect ratio that fits the screen.
          container-type: size makes "cqw" units = % of THIS box's width.
          Contains only the interactive game elements; background spans fullscreen. */}
      <div
        ref={stageRef}
        className={`relative ${drag ? "cursor-grabbing" : ""}`}
        style={{
          width: `min(100vw, calc(100dvh * ${STAGE_ASPECT}))`,
          height: `min(100dvh, calc(100vw / ${STAGE_ASPECT}))`,
          containerType: "size",
        }}
      >
        {/* Wrong Weight Banner (Imbalance or Empty Tray) */}
        {hasChecked && !hasWon && attemptsLeft > 0 && (
          <WrongWeightBanner
            key={`fail-banner-${checkKey}`}
            errorType={errorType}
            balanceState={balanceState}
          />
        )}

        {/* Game Over Banner (Centered when attempts run out, shifted left for visual equilibrium) */}
        {attemptsLeft <= 0 && !hasWon && (
          <GameOverBanner />
        )}

        {/* Win Celestial Halo & Aura */}
        {hasWon && (
          <div
            className="pointer-events-none absolute z-20 flex items-center justify-center"
            style={{
              top: UI_POSITIONS.beamBalance.top,
              left: UI_POSITIONS.beamBalance.left,
              width: "55cqw",
              height: "35cqw",
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className="absolute w-[46cqw] h-[46cqw] rounded-full border-2 border-amber-400/40 animate-ping [animation-duration:2.8s]" />
            <div className="absolute w-[36cqw] h-[36cqw] rounded-full border border-yellow-300/35 animate-ping [animation-duration:3.4s] [animation-delay:600ms]" />
            <div className="absolute w-[52cqw] h-[52cqw] rounded-full border border-dashed border-amber-400/30 animate-[spin_24s_linear_infinite]" />
            <div className="absolute w-[42cqw] h-[42cqw] rounded-full bg-[radial-gradient(circle,rgba(251,191,36,0.35)_0%,rgba(217,119,6,0.12)_50%,transparent_75%)] animate-pulse" />
          </div>
        )}

        {/* Win Floating Sparkles / Stardust */}
        {hasWon && (
          <div className="pointer-events-none absolute inset-0 z-35 overflow-hidden">
            {Array.from({ length: 28 }).map((_, i) => {
              const left = 14 + (i * 2.7) + ((i % 5) * 1.8);
              const top = 36 + ((i % 4) * 5.5);
              const delay = (i * 0.1).toFixed(2);
              const size = 3 + (i % 4) * 2;
              return (
                <div
                  key={`sparkle-${i}`}
                  className="absolute rounded-full bg-gradient-to-t from-amber-400 to-yellow-200 shadow-[0_0_10px_#f59e0b]"
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    width: `${size}px`,
                    height: `${size}px`,
                    animation: `float-particle 2.4s ease-out infinite`,
                    animationDelay: `${delay}s`,
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Win Heraldic Victory Banner */}
        {hasWon && (
          <div
            key={`win-banner-${checkKey}`}
            className="absolute left-1/2 -translate-x-1/2 z-50 rounded-xl px-8 sm:px-10 py-4 sm:py-5 flex flex-col items-center text-center border-2 border-[#d4af37] bg-[#cf4444] shadow-[0_16px_36px_rgba(0,0,0,0.8),inset_0_0_24px_rgba(0,0,0,0.22)] animate-[banner-drop_0.5s_cubic-bezier(0.16,1,0.3,1)_both]"
            style={{
              top: "7.5cqw",
              fontFamily: "'Cinzel', serif",
            }}
          >
            {/* Inner golden border with matte finish */}
            <div className="absolute inset-1.5 rounded-lg border border-[#fde047]/60 pointer-events-none shadow-[inset_0_0_12px_rgba(0,0,0,0.18)]" />

            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[#fef08a] text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">✦</span>
              <span className="text-[11px] sm:text-xs uppercase tracking-[0.3em] font-bold text-[#fef08a] drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                Sacred Equilibrium
              </span>
              <span className="text-[#fef08a] text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">✦</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-bold tracking-[0.14em] uppercase text-[#fffbeb] drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
              Perfect Balance Achieved
            </h3>
            <p className="text-xs sm:text-sm font-medium text-[#fef3c7] mt-1.5 max-w-md leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
              The divine scales rest in harmony. Unlocking chamber...
            </p>
          </div>
        )}

        {/* Rules button (top left) */}
        <div
          className="absolute z-50"
          style={{ top: "2.5cqw", left: "2.5cqw" }}
        >
          <button
            onClick={() => setIsInfoOpen(true)}
            className="bg-[#292524] hover:bg-[#44403c] text-[#d6d3d1] tracking-wider font-bold rounded-sm border-2 border-[#57534e] shadow-[0_4px_6px_rgba(0,0,0,0.5)] transition-all cursor-pointer"
            style={BUTTON_STYLE}
          >
            Instructions
          </button>
        </div>

        {/* Attempts Counter (top middle) */}
        <div
          className="absolute z-50 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-sm border-2 border-[#57534e] bg-[#292524]/95 shadow-[0_4px_6px_rgba(0,0,0,0.5)]"
          style={{
            top: "2.5cqw",
            fontFamily: "'Cinzel', serif",
            fontSize: "max(11px, 1.1cqw)",
          }}
        >
          <span className="text-[#d6d3d1] font-bold tracking-wider">
            Attempts:
          </span>
          <span
            className={`font-bold tracking-wider ${
              attemptsLeft === 1
                ? "text-rose-400 animate-pulse"
                : attemptsLeft === 0
                ? "text-rose-500"
                : "text-amber-300"
            }`}
          >
            {attemptsLeft} / 3
          </span>
          <div className="flex items-center gap-1 ml-0.5">
            {[1, 2, 3].map((num) => (
              <span
                key={num}
                className={`text-[10px] sm:text-xs transition-colors ${
                  num <= attemptsLeft
                    ? "text-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.8)]"
                    : "text-stone-600"
                }`}
              >
                ◆
              </span>
            ))}
          </div>
        </div>

        {/* Action Controls (top right) */}
        <div
          className="absolute flex z-50"
          style={{ top: "2.5cqw", right: "2.5cqw", gap: "1cqw" }}
        >
          <button
            onClick={handleCheck}
            disabled={isGameEnd}
            className={`bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] tracking-wider font-bold rounded-sm border-2 border-[#b45309] shadow-[0_0_15px_rgba(180,83,9,0.4)] transition-all ${
              isGameEnd
                ? "opacity-40 cursor-not-allowed pointer-events-none"
                : "cursor-pointer"
            }`}
            style={BUTTON_STYLE}
          >
            Check Balance
          </button>
          <button
            onClick={handleReset}
            disabled={isGameEnd}
            className={`bg-[#292524] hover:bg-[#44403c] text-[#d6d3d1] tracking-wider font-bold rounded-sm border-2 border-[#57534e] shadow-[0_4px_6px_rgba(0,0,0,0.5)] transition-all ${
              isGameEnd
                ? "opacity-40 cursor-not-allowed pointer-events-none"
                : "cursor-pointer"
            }`}
            style={BUTTON_STYLE}
          >
            Reset
          </button>
        </div>

        {/* Beam Balance Image */}
        <div
          className="absolute flex items-center justify-center transition-all"
          style={{
            top: UI_POSITIONS.beamBalance.top,
            left: UI_POSITIONS.beamBalance.left,
            width: UI_POSITIONS.beamBalance.width,
            transform: "translate(-50%, -50%)",
          }}
        >
          <img
            src={getCurrentBalanceImage()}
            alt="Beam Balance"
            draggable={false}
            className={`w-full object-contain transition-all duration-300 ${
              hasWon
                ? "drop-shadow-[0_0_35px_rgba(251,191,36,0.9)] brightness-110"
                : isOverBalance
                  ? "drop-shadow-[0_0_20px_rgba(251,191,36,0.6)]"
                  : "drop-shadow-[0_20px_30px_rgba(0,0,0,0.7)]"
            }`}
          />
        </div>

        {/* Weights placed ON the balance (smoothly falling with tray tilt) */}
        <div className="pointer-events-none absolute inset-0">
          {placedWeights.map((weight, index) => {
            const pos = getTrayPosition(index, balanceState, placedWeights);
            return (
              <img
                key={`tray-${weight.id}`}
                src={weightSrc(weight.type)}
                alt={`Placed ${weight.type}`}
                draggable={false}
                className={`absolute object-contain animate-[weight-fall_0.35s_cubic-bezier(0.25,1,0.5,1)_both] ${
                  hasWon
                    ? "drop-shadow-[0_0_15px_rgba(251,191,36,0.8)] brightness-110"
                    : "drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)]"
                }`}
                style={{
                  width: UI_POSITIONS.weights.traySize,
                  top: pos.top,
                  left: pos.left,
                  transition: "top 0.65s cubic-bezier(0.34, 1.25, 0.64, 1), left 0.65s cubic-bezier(0.34, 1.25, 0.64, 1)",
                }}
              />
            );
          })}
        </div>

        {/* INTERACTIVE TABLE WEIGHTS (press and hold to drag) */}
        {["moon", "diamond"].map((type) =>
          [1, 2, 3, 4].map((num) => {
            const weightId = `${type}${num}`;

            if (placedWeights.some((w) => w.id === weightId)) return null;

            const isBeingDragged = dragId === weightId;

            return (
              <img
                key={weightId}
                src={weightSrc(type)}
                alt={`${type} Weight ${num}`}
                draggable={false}
                onPointerDown={(e) =>
                  handleWeightPointerDown(e, { id: weightId, type })
                }
                className={`absolute object-contain cursor-grab transition-[transform,opacity,filter] duration-150 ${
                  isBeingDragged
                    ? "opacity-30"
                    : "hover:scale-110 drop-shadow-[0_15px_15px_rgba(0,0,0,0.9)]"
                }`}
                style={{
                  width: UI_POSITIONS.weights.tableSize,
                  top: UI_POSITIONS.tableWeights[weightId].top,
                  left: UI_POSITIONS.tableWeights[weightId].left,
                  touchAction: "none",
                }}
              />
            );
          }),
        )}

        {/* DRAGGED WEIGHT: follows the cursor, centred on it */}
        {drag && (
          <img
            src={weightSrc(drag.type)}
            alt={`Dragging ${drag.type}`}
            draggable={false}
            className="absolute object-contain pointer-events-none z-40 scale-110 brightness-125 drop-shadow-[0_0_20px_rgba(251,191,36,1)]"
            style={{
              width: UI_POSITIONS.weights.tableSize,
              left: `${drag.x}px`,
              top: `${drag.y}px`,
              transform: "translate(-50%, -50%)",
            }}
          />
        )}
      </div>
    </div>
  );
}
