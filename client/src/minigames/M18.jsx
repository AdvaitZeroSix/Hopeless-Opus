import { useState, useEffect, useRef, useMemo } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import assetMap from "../story/cloudinaryAssetMap.json";

const bgImg = assetMap["assets/M18/background.jpeg"] || assetMap["M18/background.jpeg"];
const layer1Img = assetMap["assets/M18/layer1.png"] || assetMap["M18/layer1.png"];
const layer2Img = assetMap["assets/M18/layer2.png"] || assetMap["M18/layer2.png"];
const layer3Img = assetMap["assets/M18/layer3.png"] || assetMap["M18/layer3.png"];
const layer4Img = assetMap["assets/M18/layer4.png"] || assetMap["M18/layer4.png"];

// Hardcoded valid configuration for a 3-layer puzzle.
// Layer 0 is the outermost fixed ring. Layers 1 and 2 are the rotatable inner rings.
const PUZZLE_DATA = [
  [8, 7, 9, 1, 5, 7, 6, 2, 3, 8, 4, 0], // L0 (Outer Base - Fixed)
  [2, 7, 8, 4, 3, 9, 0, 8, 1, 5, 9, 6], // L1 (Middle)
  [4, 3, 8, 6, 7, 0, 5, 9, 1, 2, 7, 6], // L2 (Inner)
];

const SECTORS = 12;
const ANGLE_PER_SECTOR = 360 / SECTORS;
const TARGET_SUM = 15;

// Fixed starting position
const INITIAL_OFFSETS = [0, 4, 9];

// Calibration helper: when true, draws 12 radial guide lines at multiples
// of 30 degrees plus circles at each measured radius over the wheel.
const DEBUG_CALIBRATION = false;

// Aspect ratio of background.jpeg (1024 x 572)
const STAGE_ASPECT = 1024 / 572;

const DEFAULT_DURATION = 600; // MG18 rules.timerSeconds
const STORAGE_KEY = "m18_wheel_session";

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

// =============================================================================
//  LAYER CONFIGURATION & CALIBRATION (Measured from image alpha channels)
// =============================================================================
// All 4 image artwork rings share an eccentric Y center at ~47.38% in their original
// frames. An offsetY of +2.62% centers the artwork concentric with the container (50%, 50%),
// ensuring rotation around (50%, 50%) has zero wobble and aligns with the SVG overlays.
// Scales for layer 3 (1.025) and layer 4 (1.08) guarantee a seamless 0.5% radial overlap.
const LAYER_CONFIG = [
  {
    name: "Layer 1 - Outer Ring & Rim (Fixed)",
    src: layer1Img,
    scale: 1.0,
    offsetX: 0,
    offsetY: 2.62,
    rotationOffsetDeg: 0,
  },
  {
    name: "Layer 2 - Middle Ring (Rotates)",
    src: layer2Img,
    scale: 1.0,
    offsetX: 0,
    offsetY: 2.62,
    rotationOffsetDeg: 0,
  },
  {
    name: "Layer 3 - Inner Ring (Rotates)",
    src: layer3Img,
    scale: 1.025,
    offsetX: 0,
    offsetY: 2.62,
    rotationOffsetDeg: 0,
  },
  {
    name: "Layer 4 - Center Hub (Fixed)",
    src: layer4Img,
    scale: 1.08,
    offsetX: 0,
    offsetY: 2.62,
    rotationOffsetDeg: 0,
  },
];

// Measured geometry in 0-100 SVG viewBox units (where center is 50, 50, and total width is 100):
// - out: outer radius of the visible ring band
// - in: inner radius (hole) of the ring band
// - text: mid-radius where sector numbers are placed
// - fontSize: tuned to ring radial thickness
const RADII = [
  { out: 41.0, in: 29.5, text: 35.3, fontSize: "3.2" }, // L0 (Outer Ring - Fixed)
  { out: 30.0, in: 20.8, text: 25.4, fontSize: "2.8" }, // L1 (Middle Ring - Rotates)
  { out: 20.8, in: 10.9, text: 15.9, fontSize: "2.6" }, // L2 (Inner Ring - Rotates)
];

// Decorative outer rim where the live column sums sit
const RADII_RIM = {
  radius: 43.5,
  fontSize: "2.6",
};

// Center hub target display
const RADII_HUB = {
  radius: 10.8,
  textBackingRadius: 7.6,
};

export default function M18({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG18";
  const [offsets, setOffsets] = useState([...INITIAL_OFFSETS]);
  const [currentVisualAngles, setCurrentVisualAngles] = useState(
    INITIAL_OFFSETS.map((o) => o * ANGLE_PER_SECTOR),
  );

  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || DEFAULT_DURATION,
  );
  const [timeLeft, setTimeLeft] = useState(
    session?.timerSeconds || DEFAULT_DURATION,
  );
  const [retries] = useState(session?.retries ?? 0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);

  const timeUp = timeLeft <= 0;

  // Instructions modal visible on initial load
  const [showInstructions, setShowInstructions] = useState(true);
  // Target sum is hidden by default and revealed via hint
  const [targetRevealed, setTargetRevealed] = useState(false);

  const sessionInitRef = useRef(false);
  const endPostedRef = useRef(false);

  // Image preloading state
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const containerRef = useRef(null);

  // Dragging state
  const [draggingRing, setDraggingRing] = useState(null);
  const lastAngleRef = useRef(0);
  const currentVisualAnglesRef = useRef(currentVisualAngles);

  useEffect(() => {
    currentVisualAnglesRef.current = currentVisualAngles;
  }, [currentVisualAngles]);

  const [isHoveringRotatable, setIsHoveringRotatable] = useState(false);

  // Preload all assets
  useEffect(() => {
    let active = true;
    let loadedCount = 0;
    const sources = [
      { name: "background.jpeg", src: bgImg },
      { name: "layer1.png", src: layer1Img },
      { name: "layer2.png", src: layer2Img },
      { name: "layer3.png", src: layer3Img },
      { name: "layer4.png", src: layer4Img },
    ];

    sources.forEach(({ name, src }) => {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        if (!active) return;
        loadedCount += 1;
        if (loadedCount === sources.length) {
          setImagesLoaded(true);
        }
      };
      img.onerror = () => {
        if (!active) return;
        setLoadError(`Failed to load ${name}`);
        setImagesLoaded(true);
      };
    });

    return () => {
      active = false;
    };
  }, []);

  // Derive column sums from current offsets
  const sums = useMemo(() => {
    const calculatedSums = Array(SECTORS).fill(0);
    for (let col = 0; col < SECTORS; col++) {
      let colSum = 0;
      for (let layer = 0; layer < 3; layer++) {
        const offset = offsets[layer];
        const dataIndex = (col - offset + SECTORS) % SECTORS;
        colSum += PUZZLE_DATA[layer][dataIndex];
      }
      calculatedSums[col] = colSum;
    }
    return calculatedSums;
  }, [offsets]);

  const isSolved = useMemo(
    () => sums.every((s) => s === TARGET_SUM),
    [sums],
  );

  // Countdown interval (server-authoritative duration, runs once started)
  useEffect(() => {
    if (!started || isSolved || skipped || timeUp) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [started, isSolved, skipped, timeUp]);

  const outcome = useMemo(() => {
    if (skipped) {
      return { won: false, skipped: true, retries, hintsUsed, timeTakenSeconds: timerDurationSeconds - timeLeft };
    }
    if (isSolved || won) {
      return { won: true, retries, hintsUsed, timeTakenSeconds: timerDurationSeconds - timeLeft };
    }
    if (started && timeUp) {
      return { won: false, retries, hintsUsed, timeTakenSeconds: timerDurationSeconds };
    }
    return null;
  }, [skipped, isSolved, started, timeUp, retries, hintsUsed, timerDurationSeconds, timeLeft]);

  useMinigameOutcome(outcome, onComplete);

  // Authoritative sync once (StrictMode-safe): server timer via startedAt,
  // board + hint from sessionStorage. Skips instructions on reload.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (!data?.game) return;
        const game = data.game;
        const total = game.timerSeconds || data.rules?.timerSeconds || DEFAULT_DURATION;
        setTimerDurationSeconds(total);
        if (game.hintsUsed !== undefined) {
          setHintsUsed(game.hintsUsed);
          if (game.hintsUsed > 0) setTargetRevealed(true);
        }

        if (game.completed) {
          clearLocalSession();
          endPostedRef.current = true;
          setStarted(true);
          setShowInstructions(false);
          if (game.skipped) setSkipped(true);
          else if (game.won) setWon(true);
          else setTimeLeft(0);
          return;
        }

        const saved = loadLocalSession();
        const hasBegun = Boolean(
          game.begunAt || saved?.started || (saved && Array.isArray(saved.offsets)),
        );

        if (hasBegun) {
          const elapsed = game.startedAt
            ? Math.max(
                0,
                Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
              )
            : 0;
          const remaining = Math.max(0, total - elapsed);
          setTimeLeft(remaining);
          if (remaining <= 0) {
            clearLocalSession();
          } else {
            if (saved && Array.isArray(saved.offsets) && saved.offsets.length === 3) {
              setOffsets(saved.offsets);
              setCurrentVisualAngles(saved.offsets.map((o) => o * ANGLE_PER_SECTOR));
            }
            if (saved?.targetRevealed) setTargetRevealed(true);
          }
          // Player already began previously -> skip instructions, resume timer
          setShowInstructions(false);
          setStarted(true);
        } else {
          // Player has not begun yet -> keep instructions modal visible, preserve full timer duration
          setTimeLeft(total);
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId]);

  // Persist board locally (timer stays server-authoritative via startedAt)
  useEffect(() => {
    if (!started || isSolved || won || skipped || timeUp) return;
    saveLocalSession({ offsets, targetRevealed, started: true });
  }, [started, isSolved, won, skipped, timeUp, offsets, targetRevealed]);

  // Win posts once
  useEffect(() => {
    if (!isSolved || endPostedRef.current) return;
    endPostedRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", {
        minigameId,
        won: true,
        retries,
        hintsUsed,
        timeTakenSeconds: timerDurationSeconds - timeLeft,
      })
      .catch((err) => {
        console.warn("Could not record win on server:", err);
      });
  }, [isSolved, minigameId, retries, hintsUsed, timerDurationSeconds, timeLeft]);

  // Loss posts once
  useEffect(() => {
    if (!started || !timeUp || isSolved || skipped || endPostedRef.current) return;
    endPostedRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", { minigameId, won: false, retries, hintsUsed })
      .catch((err) => {
        console.warn("Could not record loss on server:", err);
      });
  }, [started, timeUp, isSolved, skipped, minigameId, retries, hintsUsed]);

  // Helper to prevent the "unwinding" spin glitch by finding the shortest path to target angle
  const getClosestTargetAngle = (currentVisualAngle, targetOffset) => {
    const targetAngle = targetOffset * ANGLE_PER_SECTOR;
    const normalizedCurrent = ((currentVisualAngle % 360) + 360) % 360;
    let diff = targetAngle - normalizedCurrent;

    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;

    return currentVisualAngle + diff;
  };

  // Step rotation helper for buttons - functional state updates prevent stale click drops
  const stepRing = (ringIdx, direction) => {
    if (ringIdx === 0 || isSolved || won || skipped || timeUp) return;

    setOffsets((prevOffsets) => {
      const currentOffset = prevOffsets[ringIdx];
      const newOffset = (currentOffset + direction + SECTORS) % SECTORS;
      const nextOffsets = [...prevOffsets];
      nextOffsets[ringIdx] = newOffset;
      return nextOffsets;
    });

    setCurrentVisualAngles((prevAngles) => {
      const nextAngle = prevAngles[ringIdx] + direction * ANGLE_PER_SECTOR;
      const nextAngles = [...prevAngles];
      nextAngles[ringIdx] = nextAngle;
      return nextAngles;
    });
  };

  // Hint reveals the target without modifying or locking ring positions
  const handleHint = async () => {
    if (targetRevealed) return;
    setTargetRevealed(true);
    try {
      const { data } = await api.post("/minigames/hint", { minigameId });
      if (data?.hintsUsed !== undefined) setHintsUsed(data.hintsUsed);
      else setHintsUsed((h) => h + 1);
      onSessionUpdate?.({ hintsUsed: data?.hintsUsed });
    } catch (err) {
      console.warn("Could not record hint on server:", err);
    }
  };

  // First "Enter Chamber" begins the session on the server; later closes just hide the dialog.
  const closeInstructions = async () => {
    setShowInstructions(false);
    if (started) return;
    setStarted(true);
    saveLocalSession({ offsets, targetRevealed, started: true });
    try {
      let res;
      try {
        res = await api.post("/minigames/begin", { minigameId });
      } catch (beginErr) {
        // If session was not started yet (400), start it first then begin
        await api.post("/minigames/start", { minigameId });
        res = await api.post("/minigames/begin", { minigameId });
      }
      const data = res?.data;
      if (data?.game) {
        const total = data.game.timerSeconds || timerDurationSeconds;
        setTimerDurationSeconds(total);
        if (data.game.hintsUsed !== undefined) {
          setHintsUsed(data.game.hintsUsed);
          if (data.game.hintsUsed > 0) setTargetRevealed(true);
        }
        if (data.game.startedAt) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(data.game.startedAt).getTime()) / 1000),
          );
          setTimeLeft(Math.max(0, total - elapsed));
        } else {
          setTimeLeft(total);
        }
        onSessionUpdate?.(data.game);
      }
    } catch (err) {
      console.warn("Could not begin minigame on server:", err);
    }
  };

  const handleSkip = async () => {
    if (isSolved || won || skipped || timeUp) return;
    setSkipped(true);
    clearLocalSession();
    try {
      await api.post("/minigames/skip", { minigameId });
    } catch (err) {
      console.warn("Could not skip minigame on server:", err);
    }
  };

  // Pointer angle and radial distance calculation relative to square container center
  const getAngleAndRadiusFromEvent = (e) => {
    if (!containerRef.current) return { angle: 0, radiusPct: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const clientX =
      e.clientX !== undefined
        ? e.clientX
        : e.touches && e.touches[0]
        ? e.touches[0].clientX
        : 0;
    const clientY =
      e.clientY !== undefined
        ? e.clientY
        : e.touches && e.touches[0]
        ? e.touches[0].clientY
        : 0;

    const dx = clientX - cx;
    const dy = clientY - cy;
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;

    // Radius converted to 0-50 scale (percentage of container width, matching 0-100 viewBox where 50 is center)
    const radiusPct = (Math.hypot(dx, dy) / (rect.width / 2)) * 50;

    return { angle, radiusPct };
  };

  const handlePointerDown = (e) => {
    if (isSolved || won || skipped || timeUp || (e.button !== undefined && e.button !== 0)) return;

    const { angle, radiusPct } = getAngleAndRadiusFromEvent(e);

    // Hit-testing based on measured ring radii bands:
    // Inner Ring: [10.9, 21.0] (Layer 2)
    // Middle Ring: [21.0, 29.5] (Layer 1)
    // Outer Ring (fixed) and Center Hub (fixed) are ignored.
    let targetRing = null;
    if (radiusPct >= 10.9 && radiusPct < 21.0) {
      targetRing = 2; // Inner ring
    } else if (radiusPct >= 21.0 && radiusPct <= 29.5) {
      targetRing = 1; // Middle ring
    }

    if (targetRing === null) return;

    e.preventDefault();
    setDraggingRing(targetRing);
    lastAngleRef.current = angle;
  };

  // Hover detection to update cursor over rotatable bands
  const handlePointerMoveContainer = (e) => {
    if (draggingRing !== null || isSolved || timeUp) {
      if (isHoveringRotatable) setIsHoveringRotatable(false);
      return;
    }
    const { radiusPct } = getAngleAndRadiusFromEvent(e);
    const isOverRotatable =
      (radiusPct >= 10.9 && radiusPct < 21.0) ||
      (radiusPct >= 21.0 && radiusPct <= 29.5);
    setIsHoveringRotatable(isOverRotatable);
  };

  // Window-level dragging listener with delta-angle tracking to eliminate 0/360 wrap glitch
  useEffect(() => {
    if (draggingRing === null) return;

    const onPointerMove = (e) => {
      const { angle } = getAngleAndRadiusFromEvent(e);
      let delta = angle - lastAngleRef.current;
      // Handle crossing the 0/360 degree boundary seamlessly
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      lastAngleRef.current = angle;

      setCurrentVisualAngles((prev) => {
        const next = [...prev];
        next[draggingRing] = next[draggingRing] + delta;
        return next;
      });
    };

    const onPointerUp = () => {
      const ring = draggingRing;
      if (ring === null) return;

      const finalAngle = currentVisualAnglesRef.current[ring];
      let sectorOffset = Math.round(finalAngle / ANGLE_PER_SECTOR) % SECTORS;
      if (sectorOffset < 0) sectorOffset += SECTORS;

      const snappedAngle = getClosestTargetAngle(finalAngle, sectorOffset);

      setOffsets((prevOffsets) => {
        const nextOffsets = [...prevOffsets];
        nextOffsets[ring] = sectorOffset;
        return nextOffsets;
      });

      setCurrentVisualAngles((prevVisualAngles) => {
        const nextVisualAngles = [...prevVisualAngles];
        nextVisualAngles[ring] = snappedAngle;
        return nextVisualAngles;
      });

      setDraggingRing(null);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [draggingRing]);

  const correctColumnsCount = sums.filter((s) => s === TARGET_SUM).length;

  return (
    <div className="relative w-full h-dvh min-h-screen bg-[#0a0705] flex items-center justify-center select-none overflow-hidden font-cinzel text-stone-100">
      {/* Ambient blurred backdrop halo */}
      <div
        className="absolute inset-0 bg-cover bg-center filter blur-2xl scale-110 opacity-30 pointer-events-none"
        style={{ backgroundImage: `url(${bgImg})` }}
      />

      {/* Stage scaled to cover the entire viewport with zero black bars */}
      <div
        className="absolute select-none pointer-events-none overflow-hidden"
        style={{
          width: `max(100vw, calc(100dvh * ${STAGE_ASPECT}))`,
          height: `max(100dvh, calc(100vw / ${STAGE_ASPECT}))`,
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
        }}
      >
        {/* Stone Wall Background with Circular Portal */}
        <img
          src={bgImg}
          alt="Vault Chamber Background"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
        />

        {/* Ancient Roman Numeral 'XV' etched into the stone chamber wall */}
        <div
          className={`absolute font-cinzel transition-all duration-700 pointer-events-none select-none flex flex-col items-center justify-center z-10 ${
            targetRevealed
              ? "opacity-100 drop-shadow-[0_0_24px_rgba(245,158,11,1)]"
              : "opacity-45"
          }`}
          style={{
            left: "50%",
            top: "5.5%",
            transform: "translate(-50%, 0)",
          }}
        >
          <span
            className={`text-[clamp(1.3rem,2.3vw,2.1rem)] tracking-[0.25em] pl-[0.25em] font-black uppercase transition-colors duration-500 ${
              targetRevealed ? "text-[#fff2be]" : "text-[#cbb389]"
            }`}
            style={{
              textShadow: targetRevealed
                ? "0 0 25px rgba(245,158,11,0.9), 0 2px 4px rgba(0,0,0,0.95)"
                : "0 2px 4px rgba(0,0,0,0.95), 0 -1px 1px rgba(255,230,170,0.25), inset 0 1px 2px rgba(0,0,0,0.8)",
            }}
          >
            XV
          </span>
          {targetRevealed && (
            <span className="text-[clamp(0.5rem,0.7vw,0.7rem)] font-bold tracking-[0.2em] pl-[0.2em] text-amber-300 -mt-0.5 uppercase animate-pulse drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              ✥ Chamber Clue: Target Sum (XV) ✥
            </span>
          )}
        </div>

        {/* Main Wheel Square Container - positioned in middle hole of the stone wall */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMoveContainer}
          className={`absolute aspect-square select-none touch-none pointer-events-auto h-[min(76%,calc(100%_-_225px))] max-[1100px]:h-[min(76%,calc(100%_-_265px))] ${
            draggingRing !== null
              ? "cursor-grabbing"
              : isHoveringRotatable
              ? "cursor-grab"
              : "cursor-default"
          }`}
          style={{
            left: "50%",
            top: "48.25%",
            transform: "translate(-50%, -50%)",
          }}
        >
          {/* Loading / Error Fallback */}
          {!imagesLoaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-amber-400 text-sm font-medium z-40 bg-stone-950/60 rounded-full">
              <span>Loading wheel...</span>
              {loadError && (
                <span className="text-rose-400 text-xs mt-1">{loadError}</span>
              )}
            </div>
          )}

          {/* LAYER 1 (Bottom): Outermost ring + decorative rim (Fixed) */}
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={LAYER_CONFIG[0].src}
              alt={LAYER_CONFIG[0].name}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none block"
              style={{
                transform: `translate(${LAYER_CONFIG[0].offsetX}%, ${LAYER_CONFIG[0].offsetY}%) scale(${LAYER_CONFIG[0].scale}) rotate(${LAYER_CONFIG[0].rotationOffsetDeg}deg)`,
                transformOrigin: "50% 47.38%",
              }}
            />
            {/* SVG Overlay for Ring-0 numbers (Fixed) */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            >
              {PUZZLE_DATA[0].map((val, sectorIdx) => {
                const midAngle = sectorIdx * ANGLE_PER_SECTOR + ANGLE_PER_SECTOR / 2;
                const rad = (midAngle - 90) * (Math.PI / 180);
                const tx = 50 + RADII[0].text * Math.cos(rad);
                const ty = 50 + RADII[0].text * Math.sin(rad);

                return (
                  <text
                    key={`l0-num-${sectorIdx}`}
                    x={tx}
                    y={ty}
                    fontSize={RADII[0].fontSize}
                    fontWeight="800"
                    fill="#fef3c7"
                    stroke="#1c1917"
                    strokeWidth="0.55"
                    paintOrder="stroke fill"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                    style={{ fontVariantNumeric: "tabular-nums", fontFamily: "'Cinzel', serif" }}
                  >
                    {val}
                  </text>
                );
              })}
            </svg>
          </div>

          {/* LAYER 2: Ring 1 (Middle Ring - Rotates) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              transform: `rotate(${currentVisualAngles[1]}deg)`,
              transformOrigin: "50% 50%",
              willChange: "transform",
              transition:
                draggingRing === 1
                  ? "none"
                  : "transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)",
            }}
          >
            <img
              src={LAYER_CONFIG[1].src}
              alt={LAYER_CONFIG[1].name}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none block"
              style={{
                transform: `translate(${LAYER_CONFIG[1].offsetX}%, ${LAYER_CONFIG[1].offsetY}%) scale(${LAYER_CONFIG[1].scale}) rotate(${LAYER_CONFIG[1].rotationOffsetDeg}deg)`,
                transformOrigin: "50% 47.38%",
              }}
            />
            {/* SVG Overlay for Ring-1 numbers (Rotates with Ring 1) */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            >
              {PUZZLE_DATA[1].map((val, sectorIdx) => {
                const midAngle = sectorIdx * ANGLE_PER_SECTOR + ANGLE_PER_SECTOR / 2;
                const rad = (midAngle - 90) * (Math.PI / 180);
                const tx = 50 + RADII[1].text * Math.cos(rad);
                const ty = 50 + RADII[1].text * Math.sin(rad);

                return (
                  <text
                    key={`l1-num-${sectorIdx}`}
                    x={tx}
                    y={ty}
                    fontSize={RADII[1].fontSize}
                    fontWeight="800"
                    fill="#1c1917"
                    stroke="#fef3c7"
                    strokeWidth="0.45"
                    paintOrder="stroke fill"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                    style={{ fontVariantNumeric: "tabular-nums", fontFamily: "'Cinzel', serif" }}
                  >
                    {val}
                  </text>
                );
              })}
            </svg>
          </div>

          {/* LAYER 3: Ring 2 (Inner Ring - Rotates) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              transform: `rotate(${currentVisualAngles[2]}deg)`,
              transformOrigin: "50% 50%",
              willChange: "transform",
              transition:
                draggingRing === 2
                  ? "none"
                  : "transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)",
            }}
          >
            <img
              src={LAYER_CONFIG[2].src}
              alt={LAYER_CONFIG[2].name}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none block"
              style={{
                transform: `translate(${LAYER_CONFIG[2].offsetX}%, ${LAYER_CONFIG[2].offsetY}%) scale(${LAYER_CONFIG[2].scale}) rotate(${LAYER_CONFIG[2].rotationOffsetDeg}deg)`,
                transformOrigin: "50% 47.38%",
              }}
            />
            {/* SVG Overlay for Ring-2 numbers (Rotates with Ring 2) */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            >
              {PUZZLE_DATA[2].map((val, sectorIdx) => {
                const midAngle = sectorIdx * ANGLE_PER_SECTOR + ANGLE_PER_SECTOR / 2;
                const rad = (midAngle - 90) * (Math.PI / 180);
                const tx = 50 + RADII[2].text * Math.cos(rad);
                const ty = 50 + RADII[2].text * Math.sin(rad);

                return (
                  <text
                    key={`l2-num-${sectorIdx}`}
                    x={tx}
                    y={ty}
                    fontSize={RADII[2].fontSize}
                    fontWeight="800"
                    fill="#1c1917"
                    stroke="#ffedd5"
                    strokeWidth="0.45"
                    paintOrder="stroke fill"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                    style={{ fontVariantNumeric: "tabular-nums", fontFamily: "'Cinzel', serif" }}
                  >
                    {val}
                  </text>
                );
              })}
            </svg>
          </div>

          {/* LAYER 4: Center Hub (Fixed) */}
          <div className="absolute inset-0 pointer-events-none">
            <img
              src={LAYER_CONFIG[3].src}
              alt={LAYER_CONFIG[3].name}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none block"
              style={{
                transform: `translate(${LAYER_CONFIG[3].offsetX}%, ${LAYER_CONFIG[3].offsetY}%) scale(${LAYER_CONFIG[3].scale}) rotate(${LAYER_CONFIG[3].rotationOffsetDeg}deg)`,
                transformOrigin: "50% 47.38%",
              }}
            />
          </div>

          {/* LAYER 5 (Top Overlay): Rim Column Sums + Center Target Display */}
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10"
          >
            {/* Rim Column Sums */}
            {sums.map((sum, col) => {
              const angle = col * ANGLE_PER_SECTOR + ANGLE_PER_SECTOR / 2;
              const rad = (angle - 90) * (Math.PI / 180);
              const radius = RADII_RIM.radius;
              const x = 50 + radius * Math.cos(rad);
              const y = 50 + radius * Math.sin(rad);
              const isCorrect = sum === TARGET_SUM;
              const isHighlighted = (targetRevealed || isSolved) && isCorrect;

              return (
                <g key={`rim-sum-${col}`}>
                  {/* Dark circular backing for legibility over patterned rim */}
                  <circle
                    cx={x}
                    cy={y}
                    r="3.2"
                    fill="#141210"
                    fillOpacity="0.88"
                    stroke={isHighlighted ? "#22c55e" : "#44403c"}
                    strokeWidth="0.45"
                  />
                  <text
                    x={x}
                    y={y}
                    fontSize={RADII_RIM.fontSize}
                    fontWeight="800"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isHighlighted ? "#4ade80" : "#f5f5f4"}
                    stroke="#0c0a09"
                    strokeWidth="0.3"
                    paintOrder="stroke fill"
                    transform={`rotate(${angle}, ${x}, ${y})`}
                    style={{ fontVariantNumeric: "tabular-nums", fontFamily: "'Cinzel', serif" }}
                  >
                    {sum}
                  </text>
                </g>
              );
            })}

            {/* Center Target Display */}
            <g>
              <circle
                cx="50"
                cy="50"
                r={RADII_HUB.textBackingRadius}
                fill="#141210"
                fillOpacity="0.88"
                stroke={isSolved ? "#22c55e" : targetRevealed ? "#f59e0b" : "#d97706"}
                strokeWidth="0.75"
              />
              <text
                x="50"
                y={isSolved ? "47.5" : "47.8"}
                fontSize="2.0"
                fontWeight="700"
                fill={isSolved ? "#4ade80" : "#f59e0b"}
                stroke="#0c0a09"
                strokeWidth="0.25"
                paintOrder="stroke fill"
                textAnchor="middle"
                dominantBaseline="central"
                style={{ fontFamily: "'Cinzel', serif" }}
              >
                TARGET
              </text>
              <text
                x="50"
                y={isSolved ? "52.4" : "52.2"}
                fontSize={isSolved ? "3.8" : "4.2"}
                fontWeight="900"
                fill={isSolved ? "#bbf7d0" : "#fef3c7"}
                stroke="#0c0a09"
                strokeWidth="0.3"
                paintOrder="stroke fill"
                textAnchor="middle"
                dominantBaseline="central"
                style={{ fontFamily: "'Cinzel', serif" }}
              >
                {isSolved ? TARGET_SUM : "?"}
              </text>
            </g>

            {/* Calibration Guides (when DEBUG_CALIBRATION is true) */}
            {DEBUG_CALIBRATION && (
              <g>
                {Array.from({ length: 12 }).map((_, i) => {
                  const a = i * 30;
                  const r = (a - 90) * (Math.PI / 180);
                  return (
                    <line
                      key={`debug-line-${i}`}
                      x1="50"
                      y1="50"
                      x2={50 + 48 * Math.cos(r)}
                      y2={50 + 48 * Math.sin(r)}
                      stroke={i === 0 ? "#ef4444" : "#38bdf8"}
                      strokeWidth={i === 0 ? "0.45" : "0.25"}
                      strokeDasharray={i === 0 ? "none" : "1 1"}
                    />
                  );
                })}
                <circle cx="50" cy="50" r={RADII[0].out} fill="none" stroke="#f59e0b" strokeWidth="0.25" strokeDasharray="1 1" />
                <circle cx="50" cy="50" r={RADII[0].in} fill="none" stroke="#f59e0b" strokeWidth="0.25" strokeDasharray="1 1" />
                <circle cx="50" cy="50" r={RADII[1].in} fill="none" stroke="#10b981" strokeWidth="0.25" strokeDasharray="1 1" />
                <circle cx="50" cy="50" r={RADII[2].in} fill="none" stroke="#8b5cf6" strokeWidth="0.25" strokeDasharray="1 1" />
                <circle cx="50" cy="50" r={RADII[0].text} fill="none" stroke="#ef4444" strokeWidth="0.2" />
                <circle cx="50" cy="50" r={RADII[1].text} fill="none" stroke="#ef4444" strokeWidth="0.2" />
                <circle cx="50" cy="50" r={RADII[2].text} fill="none" stroke="#ef4444" strokeWidth="0.2" />
                <circle cx="50" cy="50" r={RADII_RIM.radius} fill="none" stroke="#ec4899" strokeWidth="0.25" strokeDasharray="1 1" />
              </g>
            )}
          </svg>

          {/* Solved celebration overlay */}
          {(isSolved || won) && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 font-cinzel">
              <div className="bg-black/85 px-5 sm:px-7 py-2 sm:py-3 rounded-xl shadow-2xl">
                <span className="text-emerald-400 font-extrabold text-2xl sm:text-3xl md:text-4xl tracking-widest uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                  Vault Unlocked
                </span>
              </div>
            </div>
          )}

          {/* Time's Up failure overlay */}
          {timeUp && !isSolved && !won && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 font-cinzel">
              <div className="bg-black/85 px-5 sm:px-7 py-2 sm:py-3 rounded-xl shadow-2xl">
                <span className="text-rose-500 font-extrabold text-2xl sm:text-3xl md:text-4xl tracking-widest uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                  Vault Remains Closed
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions Modal Overlay */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6 animate-fade-in font-cinzel">
          <div className="relative w-full max-w-xl sm:max-w-2xl max-h-[92vh] overflow-y-auto bg-gradient-to-b from-[#241a12] via-[#18110b] to-[#0f0905] border-2 border-[#8c6736]/80 ring-2 ring-[#4a351c]/60 ring-offset-2 ring-offset-[#0f0905] rounded-2xl p-6 sm:p-8 md:p-9 shadow-[0_30px_90px_rgba(0,0,0,0.95),inset_0_0_50px_rgba(0,0,0,0.85)] text-[#e8ded1]">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#5c4323]/60">
              <div>
                <div className="text-amber-500/80 text-[10px] sm:text-xs font-bold tracking-[0.3em] uppercase">
                  ✦ MG18 • Ancient Vault Mechanism ✦
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#f5dc9e] tracking-wider uppercase mt-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                  Summation Wheel
                </h2>
              </div>
              <button
                type="button"
                onClick={closeInstructions}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#2e1f13] hover:bg-[#3d2a1a] text-[#d6c4a9] hover:text-amber-300 border border-[#6b4e29]/70 flex items-center justify-center text-base sm:text-lg cursor-pointer transition shadow-md"
                aria-label="Close instructions"
              >
                ✕
              </button>
            </div>

            {/* Content List */}
            <div className="mt-5 sm:mt-6 space-y-3.5 sm:space-y-4 text-xs sm:text-sm md:text-base text-[#dfd2be] leading-relaxed">
              <div className="flex gap-3 items-start">
                <span className="text-amber-400 font-bold text-base sm:text-lg leading-none shrink-0 mt-0.5">✦</span>
                <div className="font-medium">Rotate the inner wheels to rearrange the numbers.</div>
              </div>

              <div className="flex gap-3 items-start">
                <span className="text-amber-400 font-bold text-base sm:text-lg leading-none shrink-0 mt-0.5">✦</span>
                <div className="font-medium">Ensure that the numbers in every radial column add up to the same total.</div>
              </div>

              <div className="flex gap-3 items-start">
                <span className="text-amber-400 font-bold text-base sm:text-lg leading-none shrink-0 mt-0.5">✦</span>
                <div className="font-medium">Rotate the wheels carefully until all radial columns have an equal sum.</div>
              </div>

              <div className="flex gap-3 items-start">
                <span className="text-amber-400 font-bold text-base sm:text-lg leading-none shrink-0 mt-0.5">✦</span>
                <div className="font-medium">Find the correct arrangement to complete the puzzle.</div>
              </div>

              <div className="flex gap-3 items-start">
                <span className="text-amber-400 font-bold text-base sm:text-lg leading-none shrink-0 mt-0.5">✦</span>
                <div className="font-medium">
                  <strong className="text-[#fcefd2] font-bold">Controls:</strong> Click and drag the rotatable rings directly, or click the <span className="px-2 py-0.5 bg-[#2a1c11] text-amber-300 rounded border border-[#604322] font-bold">↺</span> and <span className="px-2 py-0.5 bg-[#2a1c11] text-amber-300 rounded border border-[#604322] font-bold">↻</span> step buttons beneath the wheel.
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <span className="text-amber-400 font-bold text-base sm:text-lg leading-none shrink-0 mt-0.5">✦</span>
                <div className="font-medium">
                  <strong className="text-[#fcefd2] font-bold">Timer & Guidance:</strong> Unlock the vault before the sands of time run out. If you seek guidance, check the ancient inscription carved into the chamber wall.
                </div>
              </div>
            </div>

            {/* Rustic Action Button */}
            <button
              type="button"
              onClick={closeInstructions}
              className="mt-6 sm:mt-8 w-full py-3 sm:py-3.5 px-6 bg-gradient-to-r from-[#8a632f] via-[#b88c49] to-[#8a632f] hover:from-[#9c7036] hover:via-[#c99a53] hover:to-[#9c7036] text-[#140d07] font-black text-sm sm:text-base md:text-lg tracking-[0.2em] rounded-xl shadow-[0_6px_25px_rgba(0,0,0,0.85)] border border-[#e5c789] transition-all active:scale-[0.98] cursor-pointer uppercase font-cinzel"
            >
              Enter Chamber
            </button>
          </div>
        </div>
      )}

      {/* Timer & Progress Header - Viewport Top */}
      <div className="absolute top-2 sm:top-3 md:top-4 inset-x-0 flex flex-col items-center pointer-events-none z-20 px-3 sm:px-5 text-center font-cinzel">
        {/* Timer sits at the left edge and Target at the right, leaving the
            centre free so neither pill covers the XV engraving. */}
        <div className="flex w-full items-start justify-between gap-2.5 sm:gap-4">
          {/* 5-minute Countdown Timer */}
          <div
            className={`inline-flex items-center gap-2 px-4 sm:px-6 py-1.5 sm:py-2.5 rounded-full backdrop-blur-md border-2 text-sm sm:text-base md:text-lg font-bold tracking-wider shadow-[0_4px_20px_rgba(0,0,0,0.85)] ${
              timeUp
                ? "bg-rose-950/90 border-rose-500/70 text-rose-300"
                : timeLeft <= 60
                ? "bg-rose-950/85 border-rose-500/60 text-rose-400 animate-pulse"
                : "bg-[#140e0a]/90 border-amber-600/50 text-amber-400"
            }`}
          >
            <span className="text-stone-400 font-semibold text-xs sm:text-sm">
              Time Left:
            </span>
            <span className="font-extrabold tracking-widest">
              {Math.floor(timeLeft / 60)}:
              {String(timeLeft % 60).padStart(2, "0")}
            </span>
          </div>

          {/* Progress / Target Pill */}
          <div className="inline-flex items-center gap-2 px-4 sm:px-5 py-1.5 sm:py-2.5 rounded-full bg-[#140e0a]/90 backdrop-blur-md border-2 border-amber-600/40 text-xs sm:text-sm md:text-base font-semibold shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            <span className="text-stone-400">Target:</span>
            <span className="font-bold text-amber-300">
              {targetRevealed ? "Wall Inscription (XV)" : "?"}
            </span>
            {targetRevealed && (
              <>
                <span className="text-stone-600">|</span>
                <span
                  className={`font-bold ${
                    correctColumnsCount === SECTORS
                      ? "text-emerald-400"
                      : "text-amber-400"
                  }`}
                >
                  {correctColumnsCount} / {SECTORS} Aligned
                </span>
              </>
            )}
            {correctColumnsCount === SECTORS && (
              <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider">
                ✓ Unlocked
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls - Viewport Bottom */}
      <div className="absolute bottom-2 sm:bottom-3 md:bottom-4 inset-x-0 flex flex-col items-center gap-1 sm:gap-1.5 pointer-events-none z-20 px-3 font-cinzel">
        {/* Ring step buttons and action buttons share one row so the panel stays
            short and does not cover the lowest numbers of the wheel. */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pointer-events-auto">
          {/* Ring Step Buttons */}
          <div className="flex items-center gap-2 sm:gap-3 bg-[#140e0a]/90 backdrop-blur-md px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-xl border border-stone-700/80 shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            <span className="text-[#d8c7b0] font-bold text-xs sm:text-sm tracking-wider">
              Ring 1 (Mid):
            </span>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(1, -1)}
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-stone-600 text-amber-300 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition text-base sm:text-xl font-bold cursor-pointer"
              title="Rotate Ring 1 Counter-Clockwise"
            >
              ↺
            </button>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(1, 1)}
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-stone-600 text-amber-300 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition text-base sm:text-xl font-bold cursor-pointer"
              title="Rotate Ring 1 Clockwise"
            >
              ↻
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 bg-[#140e0a]/90 backdrop-blur-md px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-xl border border-stone-700/80 shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            <span className="text-[#d8c7b0] font-bold text-xs sm:text-sm tracking-wider">
              Ring 2 (Inner):
            </span>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(2, -1)}
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-stone-600 text-amber-300 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition text-base sm:text-xl font-bold cursor-pointer"
              title="Rotate Ring 2 Counter-Clockwise"
            >
              ↺
            </button>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(2, 1)}
              className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-stone-600 text-amber-300 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition text-base sm:text-xl font-bold cursor-pointer"
              title="Rotate Ring 2 Clockwise"
            >
              ↻
            </button>
          </div>

          {/* Action Buttons: Skip, Instructions & Hint */}
          <div className="flex gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleSkip}
            className="px-5 sm:px-7 py-2 sm:py-2.5 bg-[#1e1610]/90 hover:bg-[#2c2018] backdrop-blur-md active:scale-95 text-[#e8dbcc] text-xs sm:text-sm md:text-base font-bold tracking-wider rounded-xl shadow-lg transition border border-stone-600/80 hover:border-amber-500/50 cursor-pointer"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={() => setShowInstructions(true)}
            className="px-5 sm:px-7 py-2 sm:py-2.5 bg-[#1e1610]/90 hover:bg-[#2c2018] backdrop-blur-md active:scale-95 text-[#e8dbcc] text-xs sm:text-sm md:text-base font-bold tracking-wider rounded-xl shadow-lg transition border border-stone-600/80 hover:border-amber-500/50 cursor-pointer"
          >
            Instructions
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={targetRevealed}
            className={`px-5 sm:px-7 py-2 sm:py-2.5 text-xs sm:text-sm md:text-base font-extrabold tracking-wider rounded-xl shadow-lg transition border cursor-pointer ${
              targetRevealed
                ? "bg-[#16110c]/90 text-amber-300 border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.2)] cursor-default"
                : "bg-gradient-to-r from-amber-700 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-500 active:scale-95 text-stone-950 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.35)]"
            }`}
          >
            {targetRevealed ? "Hint: Inspect Wall Inscription (XV)" : "Hint: Seek Guidance"}
          </button>
          </div>
        </div>

        {/* Instructions Tip */}
        <div className="text-[#dfd2be] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] text-xs sm:text-sm max-w-3xl text-center leading-normal font-medium">
          {targetRevealed
            ? "The Roman numeral XV on the wall is your target. Make all 12 columns equal XV."
            : "The target sum is hidden in the chamber. Seek the hint for guidance."}
        </div>
      </div>
    </div>
  );
}
