import { useState, useEffect, useRef, useMemo } from "react";
import bgImg from "../assets/M18/background.jpeg";
import layer1Img from "../assets/M18/layer1.png";
import layer2Img from "../assets/M18/layer2.png";
import layer3Img from "../assets/M18/layer3.png";
import layer4Img from "../assets/M18/layer4.png";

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

export default function M18({ onComplete }) {
  const [offsets, setOffsets] = useState([...INITIAL_OFFSETS]);
  const [currentVisualAngles, setCurrentVisualAngles] = useState(
    INITIAL_OFFSETS.map((o) => o * ANGLE_PER_SECTOR),
  );

  // Frontend 5-minute timer persisted to localStorage
  const [timeLeft, setTimeLeft] = useState(() => {
    const savedTime = localStorage.getItem("m18_timer");
    return savedTime !== null ? parseInt(savedTime, 10) : 5 * 60;
  });

  const timeUp = timeLeft <= 0;

  // Persist timer to localStorage
  useEffect(() => {
    localStorage.setItem("m18_timer", timeLeft.toString());
  }, [timeLeft]);

  // Instructions modal visible on initial load
  const [showInstructions, setShowInstructions] = useState(true);
  // Target sum is hidden by default and revealed via hint
  const [targetRevealed, setTargetRevealed] = useState(false);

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

  // Countdown interval (stops on win or time up)
  useEffect(() => {
    if (isSolved || timeUp) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isSolved, timeUp]);

  useEffect(() => {
    if (isSolved) {
      localStorage.removeItem("m18_timer");
      if (onComplete) {
        onComplete(true);
      }
    }
  }, [isSolved, onComplete]);

  // Fail game when time runs out
  useEffect(() => {
    if (timeUp && !isSolved && onComplete) {
      onComplete(false);
    }
  }, [timeUp, isSolved, onComplete]);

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
    if (ringIdx === 0 || isSolved || timeUp) return;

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
  const handleHint = () => {
    setTargetRevealed(true);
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
    if (isSolved || timeUp || (e.button !== undefined && e.button !== 0)) return;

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
    <div className="relative w-full h-dvh min-h-screen bg-[#0a0705] flex items-center justify-center select-none overflow-hidden font-sans text-stone-100">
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

        {/* Main Wheel Square Container - positioned in middle hole of the stone wall */}
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMoveContainer}
          className={`absolute aspect-square select-none touch-none pointer-events-auto ${
            draggingRing !== null
              ? "cursor-grabbing"
              : isHoveringRotatable
              ? "cursor-grab"
              : "cursor-default"
          }`}
          style={{
            left: "50%",
            top: "48.25%",
            height: "76%",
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
                    style={{ fontVariantNumeric: "tabular-nums" }}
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
                    style={{ fontVariantNumeric: "tabular-nums" }}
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
                    style={{ fontVariantNumeric: "tabular-nums" }}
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
                    style={{ fontVariantNumeric: "tabular-nums" }}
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
                stroke={targetRevealed ? "#22c55e" : "#d97706"}
                strokeWidth="0.75"
              />
              <text
                x="50"
                y={targetRevealed ? "47.5" : "47.8"}
                fontSize="2.0"
                fontWeight="700"
                fill={targetRevealed ? "#4ade80" : "#f59e0b"}
                stroke="#0c0a09"
                strokeWidth="0.25"
                paintOrder="stroke fill"
                textAnchor="middle"
                dominantBaseline="central"
              >
                TARGET
              </text>
              <text
                x="50"
                y={targetRevealed ? "52.4" : "52.2"}
                fontSize={targetRevealed ? "3.8" : "4.2"}
                fontWeight="900"
                fill={targetRevealed ? "#bbf7d0" : "#fef3c7"}
                stroke="#0c0a09"
                strokeWidth="0.3"
                paintOrder="stroke fill"
                textAnchor="middle"
                dominantBaseline="central"
              >
                {targetRevealed ? TARGET_SUM : "?"}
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
          {isSolved && (
            <div className="absolute inset-0 bg-stone-950/75 rounded-full flex flex-col items-center justify-center p-4 text-center backdrop-blur-xs border-2 border-emerald-500 animate-fade-in pointer-events-none z-30">
              <div className="text-3xl">🔓</div>
              <div className="text-emerald-400 font-black text-lg sm:text-xl tracking-wide uppercase mt-1">
                Vault Unlocked!
              </div>
              <div className="text-stone-300 text-xs sm:text-sm font-medium">
                All {SECTORS} columns sum to {TARGET_SUM}.
              </div>
            </div>
          )}

          {/* Time's Up failure overlay */}
          {timeUp && !isSolved && (
            <div className="absolute inset-0 bg-stone-950/85 rounded-full flex flex-col items-center justify-center p-4 text-center backdrop-blur-xs border-2 border-rose-500 animate-fade-in pointer-events-none z-30">
              <div className="text-3xl">⏳</div>
              <div className="text-rose-400 font-black text-lg sm:text-xl tracking-wide uppercase mt-1">
                Time&apos;s Up!
              </div>
              <div className="text-stone-300 text-xs sm:text-sm font-medium">
                Vault mechanism locked. Challenge failed.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions Modal Overlay */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-md bg-stone-900 border border-amber-500/40 rounded-2xl p-6 sm:p-7 shadow-[0_25px_60px_rgba(0,0,0,0.95)] text-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold text-amber-400 font-serif tracking-wide">
                  Summation Wheel: Instructions
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="w-7 h-7 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-stone-200 flex items-center justify-center text-sm font-mono cursor-pointer transition-colors"
                aria-label="Close instructions"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs sm:text-sm text-stone-300 leading-relaxed">
              <div className="flex gap-2.5 items-start">
                <span className="text-amber-400 font-bold text-base leading-none">1.</span>
                <div>
                  <strong className="text-stone-100">The Objective:</strong> Align the concentric puzzle rings so that every one of the 12 radial columns adds up to the exact same target sum.
                </div>
              </div>

              <div className="flex gap-2.5 items-start">
                <span className="text-amber-400 font-bold text-base leading-none">2.</span>
                <div>
                  <strong className="text-stone-100">The 3 Rings:</strong> The outermost ring is fixed in place. The middle and inner rings can both be freely rotated.
                </div>
              </div>

              <div className="flex gap-2.5 items-start">
                <span className="text-amber-400 font-bold text-base leading-none">3.</span>
                <div>
                  <strong className="text-stone-100">Controls:</strong> Click and drag the rotatable rings directly, or click the <code className="px-1.5 py-0.5 bg-stone-800 text-amber-300 rounded font-mono text-[11px]">↺</code> and <code className="px-1.5 py-0.5 bg-stone-800 text-amber-300 rounded font-mono text-[11px]">↻</code> step buttons below the wheel.
                </div>
              </div>

              <div className="flex gap-2.5 items-start">
                <span className="text-amber-400 font-bold text-base leading-none">4.</span>
                <div>
                  <strong className="text-stone-100">Concealed Target:</strong> The required target sum is kept secret by default. Click the <span className="text-amber-400 font-semibold">Hint</span> button at any time to reveal the mystery target!
                </div>
              </div>

              <div className="flex gap-2.5 items-start">
                <span className="text-amber-400 font-bold text-base leading-none">5.</span>
                <div>
                  <strong className="text-stone-100">Outer Rim Tracker:</strong> The numbers encircling the wheel display the live sum of each column. Once the target is revealed, matching columns glow green.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="mt-6 w-full py-2.5 px-4 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-stone-950 font-bold text-sm tracking-wide rounded-xl shadow-lg transition-all active:scale-[0.98] cursor-pointer uppercase"
            >
              Start Game
            </button>
          </div>
        </div>
      )}

      {/* Timer & Progress Header - Viewport Top */}
      <div className="absolute top-1 sm:top-2 inset-x-0 flex flex-col items-center pointer-events-auto z-20 px-2 text-center">
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          {/* 5-minute Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full backdrop-blur-xs border text-xs sm:text-sm font-bold font-mono shadow-md ${
              timeUp
                ? "bg-rose-950/90 border-rose-500/60 text-rose-300"
                : timeLeft <= 60
                ? "bg-rose-950/85 border-rose-500/50 text-rose-400 animate-pulse"
                : "bg-stone-950/85 border-amber-500/40 text-amber-400"
            }`}
          >
            <span className="text-stone-400 font-sans font-medium text-[11px] sm:text-xs">
              Time Left:
            </span>
            <span>
              {Math.floor(timeLeft / 60)}:
              {String(timeLeft % 60).padStart(2, "0")}
            </span>
          </div>

          {/* Progress / Target Pill */}
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-950/85 backdrop-blur-xs border border-amber-500/30 text-[10px] sm:text-xs font-medium shadow-md">
            <span className="text-stone-400">Target:</span>
            <span className="font-bold font-mono text-amber-400">
              {targetRevealed ? TARGET_SUM : "?"}
            </span>
            {targetRevealed && (
              <>
                <span className="text-stone-600">|</span>
                <span
                  className={`font-bold font-mono ${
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
              <span className="text-emerald-400 text-[10px] font-semibold uppercase tracking-wider">
                ✓ Unlocked
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls - Viewport Bottom */}
      <div className="absolute bottom-1 sm:bottom-2.5 inset-x-0 flex flex-col items-center gap-0.5 sm:gap-1 pointer-events-auto z-20 px-2">
        {/* Ring Step Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs">
          <div className="flex items-center gap-1 bg-stone-950/90 backdrop-blur-xs px-2 py-0.5 rounded-lg border border-stone-800 shadow-md">
            <span className="text-stone-400 font-medium text-[11px] sm:text-xs">Ring 1 (Mid):</span>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(1, -1)}
              className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed text-stone-200 active:scale-95 transition-transform cursor-pointer"
              title="Rotate Ring 1 Counter-Clockwise"
            >
              ↺
            </button>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(1, 1)}
              className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed text-stone-200 active:scale-95 transition-transform cursor-pointer"
              title="Rotate Ring 1 Clockwise"
            >
              ↻
            </button>
          </div>

          <div className="flex items-center gap-1 bg-stone-950/90 backdrop-blur-xs px-2 py-0.5 rounded-lg border border-stone-800 shadow-md">
            <span className="text-stone-400 font-medium text-[11px] sm:text-xs">Ring 2 (Inner):</span>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(2, -1)}
              className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed text-stone-200 active:scale-95 transition-transform cursor-pointer"
              title="Rotate Ring 2 Counter-Clockwise"
            >
              ↺
            </button>
            <button
              type="button"
              disabled={isSolved || timeUp}
              onClick={() => stepRing(2, 1)}
              className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 disabled:cursor-not-allowed text-stone-200 active:scale-95 transition-transform cursor-pointer"
              title="Rotate Ring 2 Clockwise"
            >
              ↻
            </button>
          </div>
        </div>

        {/* Action Buttons: Instructions & Hint */}
        <div className="flex gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setShowInstructions(true)}
            className="px-3 sm:px-4 py-0.5 sm:py-1 bg-stone-900/90 hover:bg-stone-800 backdrop-blur-xs active:scale-95 text-stone-200 text-xs font-semibold rounded-lg shadow transition border border-stone-700 cursor-pointer"
          >
            Instructions
          </button>
          <button
            type="button"
            onClick={handleHint}
            disabled={targetRevealed}
            className={`px-3 sm:px-4 py-0.5 sm:py-1 text-xs font-bold rounded-lg shadow transition border cursor-pointer ${
              targetRevealed
                ? "bg-stone-950/90 text-emerald-400 border-emerald-500/40 cursor-default"
                : "bg-amber-600 hover:bg-amber-500 active:scale-95 text-stone-950 font-extrabold border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]"
            }`}
          >
            {targetRevealed ? `Target: ${TARGET_SUM}` : "Hint: Reveal Target"}
          </button>
        </div>

        {/* Instructions Tip */}
        <div className="text-stone-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] text-[10px] sm:text-[11px] max-w-sm text-center leading-tight">
          {targetRevealed
            ? `Rotate rings until all 12 columns equal ${TARGET_SUM}. Matching columns glow green.`
            : "The target sum is hidden. Use the Hint button to reveal it."}
        </div>
      </div>
    </div>
  );
}
