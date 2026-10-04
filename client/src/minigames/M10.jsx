import React, { useState, useEffect } from "react";
import bgImage from "../assets/M10/M10_bg_no_watermark.jpeg";
import balanceEq from "../assets/M10/M10_scale_balanced.png";
import balanceUsHeavier from "../assets/M10/M10_scale_heavy.png";
import balanceTgHeavier from "../assets/M10/M10_scale_light_default.png";
import mWeight from "../assets/M10/M10_wtmoon.png";
import dWeight from "../assets/M10/M10_wtdiamond.png";
import scrollImg from "../assets/M10/M10_rulescroll.png";

// ==========================================
//  IMAGE IMPORTS & PLACEHOLDERS
// ==========================================
const IMAGE_ASSETS = {
  background: bgImage,
  moonWeight: mWeight,
  diamondWeight: dWeight,
  balanceTargetHeavier: balanceTgHeavier,
  balanceUserHeavier: balanceUsHeavier,
  balanceEqual: balanceEq,
  ruleScroll: scrollImg,
};

const STAGE_ASPECT = 16 / 9;

// ==========================================
//  UI POSITIONING & SCALING CONSTANTS
// ==========================================

const UI_POSITIONS = {
  beamBalance: {
    top: "50%",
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
      targetHeavier: { top: 0, left: 0 },
      equal: { top: 6, left: 0.5 },
      userHeavier: { top: 12.3, left: 1.2 },
    },
    spacingCorrections: {
      "diamond-moon": -0.3,
      "moon-diamond": 0,
      "diamond-diamond": 0,
      "moon-moon": 0,
    },
  },
};

// Buttons / banner scale with the stage (laptop/desktop sizes only).
const BUTTON_STYLE = {
  fontSize: "max(13px, 1.3cqw)",
  padding: "max(8px, 0.8cqw) max(16px, 2cqw)",
};
const BANNER_STYLE = {
  fontSize: "max(16px, 2cqw)",
  padding: "max(10px, 1cqw) max(20px, 3cqw)",
  whiteSpace: "nowrap",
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

export default function BeamBalanceGame() {
  const [placedWeights, setPlacedWeights] = useState([]);
  const [selectedWeight, setSelectedWeight] = useState(null);

  const [balanceState, setBalanceState] = useState("targetHeavier");
  const [hasWon, setHasWon] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  const [isInfoOpen, setIsInfoOpen] = useState(true);
  const unsupported = useUnsupportedDevice();

  // --- Handlers ---
  const handleSelectWeight = (weightObj) => {
    setSelectedWeight(weightObj);
    setHasChecked(false);
  };

  const handleBalanceClick = () => {
    if (!selectedWeight) return;

    setPlacedWeights((prev) => [...prev, selectedWeight]);
    setSelectedWeight(null);
  };

  const handleCheck = () => {
    const mCount = placedWeights.filter((w) => w.type === "moon").length;
    const dCount = placedWeights.filter((w) => w.type === "diamond").length;

    const totalUserWeight = mCount * MOON_VALUE + dCount * DIAMOND_VALUE;
    setHasChecked(true);

    if (totalUserWeight === TARGET_WEIGHT) {
      setBalanceState("equal");
      setHasWon(true);
    } else if (totalUserWeight > TARGET_WEIGHT) {
      setBalanceState("userHeavier");
      setHasWon(false);
    } else {
      setBalanceState("targetHeavier");
      setHasWon(false);
    }
  };

  const handleReset = () => {
    setPlacedWeights([]);
    setSelectedWeight(null);
    setBalanceState("targetHeavier");
    setHasWon(false);
    setHasChecked(false);
  };

  const getCurrentBalanceImage = () => {
    if (balanceState === "equal") return IMAGE_ASSETS.balanceEqual;
    if (balanceState === "userHeavier") return IMAGE_ASSETS.balanceUserHeavier;
    return IMAGE_ASSETS.balanceTargetHeavier;
  };

  const getTrayPosition = (index, currentState, weightsArray) => {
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
    let r = 0;
    let c = 0;
    let rowOffset = 0;
    let rowStartIndex = 0;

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
      top: `calc(${baseTop + currentVerticalOffset}% + ${r * stackOffsetY}cqw)`,
      left: `calc(${left} + ${c * stackOffsetX + rowOffset + cumulativeCorrection + currentHorizontalOffset}cqw)`,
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

  return (
    // OUTER SCREEN: fills any device. Letterbox bars get a blurred copy of the
    // background so there are no ugly empty edges.
    <div className="relative h-dvh w-screen overflow-hidden flex items-center justify-center bg-black select-none">
      <div
        className="absolute inset-0 bg-cover bg-center blur-2xl scale-110 opacity-60"
        style={{ backgroundImage: `url(${IMAGE_ASSETS.background})` }}
      />

      {/* INFO OVERLAY MODAL */}
      {isInfoOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[999] flex flex-col items-center justify-center p-4">
          <img
            src={IMAGE_ASSETS.ruleScroll}
            alt="Rules Scroll"
            draggable={false}
            className="max-w-full max-h-[70vh] object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.8)]"
          />
          <button
            onClick={() => setIsInfoOpen(false)}
            className="mt-6 bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] font-serif tracking-wider font-bold py-3 px-12 rounded-sm border-2 border-[#b45309] shadow-[0_0_15px_rgba(180,83,9,0.4)] transition-all"
          >
            Close
          </button>
        </div>
      )}

      {/* STAGE: largest box of the fixed aspect ratio that fits the screen.
          container-type: size makes "cqw" units = % of THIS box's width. */}
      <div
        className="relative bg-cover bg-center"
        style={{
          width: `min(100vw, calc(100dvh * ${STAGE_ASPECT}))`,
          height: `min(100dvh, calc(100vw / ${STAGE_ASPECT}))`,
          containerType: "size",
          backgroundImage: `url(${IMAGE_ASSETS.background})`,
        }}
      >
        {/* Correct / Incorrect Messages */}
        {hasChecked && (
          <div
            className={`absolute left-1/2 transform -translate-x-1/2 rounded-sm font-serif font-bold shadow-[0_0_20px_rgba(0,0,0,0.8)] transition-all duration-300 z-50 border-2 tracking-wide ${
              hasWon
                ? "bg-[#4a2e15]/95 text-[#fcd34d] border-[#b45309] animate-pulse"
                : "bg-[#291e1a]/95 text-[#fca5a5] border-[#7f1d1d]"
            }`}
            style={{ top: "10cqw", ...BANNER_STYLE }}
          >
            {hasWon
              ? "Perfect Balance Achieved."
              : "The scale tips. Adjust your weights."}
          </div>
        )}

        {/* Rules button (top left) */}
        <div
          className="absolute z-50"
          style={{ top: "2.5cqw", left: "2.5cqw" }}
        >
          <button
            onClick={() => setIsInfoOpen(true)}
            className="bg-[#292524] hover:bg-[#44403c] text-[#d6d3d1] font-serif tracking-wider font-bold rounded-sm border-2 border-[#57534e] shadow-[0_4px_6px_rgba(0,0,0,0.5)] transition-all"
            style={BUTTON_STYLE}
          >
            Clue
          </button>
        </div>

        {/* Action Controls (top right) */}
        <div
          className="absolute flex z-50"
          style={{ top: "2.5cqw", right: "2.5cqw", gap: "1cqw" }}
        >
          <button
            onClick={handleCheck}
            className="bg-[#78350f] hover:bg-[#92400e] text-[#fef3c7] font-serif tracking-wider font-bold rounded-sm border-2 border-[#b45309] shadow-[0_0_15px_rgba(180,83,9,0.4)] transition-all"
            style={BUTTON_STYLE}
          >
            Check Balance
          </button>
          <button
            onClick={handleReset}
            className="bg-[#292524] hover:bg-[#44403c] text-[#d6d3d1] font-serif tracking-wider font-bold rounded-sm border-2 border-[#57534e] shadow-[0_4px_6px_rgba(0,0,0,0.5)] transition-all"
            style={BUTTON_STYLE}
          >
            Reset
          </button>
        </div>

        {/* Beam Balance Image */}
        <div
          className={`absolute flex items-center justify-center transition-all ${selectedWeight ? "cursor-pointer hover:opacity-90" : ""}`}
          onClick={handleBalanceClick}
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
            className={`w-full object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.7)] transition-all duration-300 ${selectedWeight ? "drop-shadow-[0_0_20px_rgba(251,191,36,0.6)]" : ""}`}
          />
        </div>

        {/* Weights placed ON the balance */}
        <div className="pointer-events-none absolute inset-0">
          {placedWeights.map((weight, index) => {
            const pos = getTrayPosition(index, balanceState, placedWeights);
            return (
              <img
                key={`tray-${weight.id}`}
                src={
                  weight.type === "moon"
                    ? IMAGE_ASSETS.moonWeight
                    : IMAGE_ASSETS.diamondWeight
                }
                alt={`Placed ${weight.type}`}
                draggable={false}
                className="absolute object-contain transition-all duration-500 ease-in-out drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)]"
                style={{
                  width: UI_POSITIONS.weights.traySize,
                  top: pos.top,
                  left: pos.left,
                }}
              />
            );
          })}
        </div>

        {/* INTERACTIVE TABLE WEIGHTS */}
        {["moon", "diamond"].map((type) =>
          [1, 2, 3, 4].map((num) => {
            const weightId = `${type}${num}`;

            if (placedWeights.some((w) => w.id === weightId)) return null;

            return (
              <img
                key={weightId}
                src={
                  type === "moon"
                    ? IMAGE_ASSETS.moonWeight
                    : IMAGE_ASSETS.diamondWeight
                }
                alt={`${type} Weight ${num}`}
                draggable={false}
                onClick={() => handleSelectWeight({ id: weightId, type: type })}
                className={`absolute object-contain cursor-pointer transition-all hover:scale-110 ${
                  selectedWeight?.id === weightId
                    ? "scale-110 brightness-125 drop-shadow-[0_0_20px_rgba(251,191,36,1)]"
                    : "drop-shadow-[0_15px_15px_rgba(0,0,0,0.9)]"
                }`}
                style={{
                  width: UI_POSITIONS.weights.tableSize,
                  top: UI_POSITIONS.tableWeights[weightId].top,
                  left: UI_POSITIONS.tableWeights[weightId].left,
                }}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}
