import React, { useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";

/**
 * Tower of Hanoi — Color Twist
 * -----------------------------
 * ASSETS USED (all flat inside `src/assets/M9F/` — adjust the
 * "../assets/M9F/" prefix below if this component lives somewhere else):
 *
 *   src/assets/M9F/bg.png                - background scene
 *   src/assets/M9F/movesbutton.png       - "MOVES:" pill (text baked in)
 *   src/assets/M9F/hintsbutton.png       - "HINTS" pill (text baked in)
 *   src/assets/M9F/resetbutton.png       - "RESET" pill (text baked in)
 *   src/assets/M9F/rotatebutton.png      - "ROTATE" pill (text baked in)
 *   src/assets/M9F/bluepot1.png          - small pot, blue side
 *   src/assets/M9F/redpot1.png           - small pot, pink/red side
 *   src/assets/M9F/bluepot2.png          - medium pot, blue side
 *   src/assets/M9F/redpot2.png           - medium pot, pink/red side
 *   src/assets/M9F/bluepot3_bottom.png   - large pot, blue side
 *   src/assets/M9F/redpot3_bottom.png    - large pot, pink/red side
 *   src/assets/M9F/stick.png             - a single wooden peg (reused x3)
 *
 * Each pot size now has its own artwork per color (see POT_IMAGE below),
 * indexed [color][disk] where disk 0 = small, 1 = medium, 2 = large.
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
 * Goal (Tower 3, bottom -> top): large=pink, medium=blue, small=pink.
 */

// ---------- Asset imports ----------

import bgImage from "../assets/M9F/bg.png";
import movesButtonImg from "../assets/M9F/movesbutton.png";
import hintsButtonImg from "../assets/M9F/hintsbutton.png";
import resetButtonImg from "../assets/M9F/resetbutton.png";
import rotateButtonImg from "../assets/M9F/rotatebutton.png";

import bluePot1Img from "../assets/M9F/bluepot1.png";
import redPot1Img from "../assets/M9F/redpot1.png";
import bluePot2Img from "../assets/M9F/bluepot2.png";
import redPot2Img from "../assets/M9F/redpot2.png";
import bluePot3Img from "../assets/M9F/bluepot3_bottom.png";
import redPot3Img from "../assets/M9F/redpot3_bottom.png";
import stickImg from "../assets/M9F/stick.png";

// ---------- Static config ----------

const DISK_COUNT = 3;
const DISK_LABELS = ["Small", "Medium", "Large"];

// Rendered CANVAS width per pot size (height follows automatically).
// Blue and pink art of the same size always share the same width, so a
// pot never changes size when it is rotated. To resize, scale all three
// together.
const DISK_SIZE = [
  "w-[155px]", // small
  "w-[220px]", // medium
  "w-[282px]", // large
];
const TOWER_COUNT = 3;

const INITIAL_TOWER_OF = [0, 0, 0];
const INITIAL_COLOR = ["blue", "blue", "blue"];

const GOAL_TOWER_OF = [2, 2, 2];
const GOAL_COLORS = [
  ["pink", "blue", "pink"],
  ["blue", "pink", "blue"],
];
// One image per color AND size: POT_IMAGE[color][disk]
// (disk 0 = small, 1 = medium, 2 = large)
const POT_IMAGE = {
  blue: [bluePot1Img, bluePot2Img, bluePot3Img],
  pink: [redPot1Img, redPot2Img, redPot3Img],
};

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
  // All pots must be on Tower 3
  for (let d = 0; d < DISK_COUNT; d++) {
    if (towerOf[d] !== 2) return false;
  }

  // Either pink-blue-pink OR blue-pink-blue
  return GOAL_COLORS.some((goalColor) =>
    goalColor.every((c, d) => color[d] === c)
  );
}

function stateKey(towerOf, color) {
  return towerOf.join("") + "|" + color.join(",");
}

// BFS solver: shortest sequence of actions (moves + rotations) from the
// current state to the goal. Returns just the NEXT action (for Hints).
function findNextHintAction(towerOf, color) {
  const startKey = stateKey(towerOf, color);
  if (isGoal(towerOf, color)) return null;

  const visited = new Set([startKey]);
  const queue = [{ towerOf, color, firstAction: null }];

  while (queue.length > 0) {
    const cur = queue.shift();
    const { towerOf: to, color: co } = cur;

    for (let t = 0; t < TOWER_COUNT; t++) {
      const d = topDiskOfTower(to, t);
      if (d === null) continue;
      const newColor = co.slice();
      newColor[d] = newColor[d] === "blue" ? "pink" : "blue";
      const key = stateKey(to, newColor);
      if (!visited.has(key)) {
        visited.add(key);
        const action = cur.firstAction || { type: "rotate", tower: t, disk: d };
        if (isGoal(to, newColor)) return action;
        queue.push({ towerOf: to, color: newColor, firstAction: action });
      }
    }

    for (let i = 0; i < TOWER_COUNT; i++) {
      const d = topDiskOfTower(to, i);
      if (d === null) continue;
      for (let j = 0; j < TOWER_COUNT; j++) {
        if (j === i) continue;
        if (!canPlace(to, co, d, j)) continue;
        const newTowerOf = to.slice();
        newTowerOf[d] = j;
        const key = stateKey(newTowerOf, co);
        if (!visited.has(key)) {
          visited.add(key);
          const action = cur.firstAction || { type: "move", from: i, to: j, disk: d };
          if (isGoal(newTowerOf, co)) return action;
          queue.push({ towerOf: newTowerOf, color: co, firstAction: action });
        }
      }
    }
  }
  return null;
}

// ---------- Small reusable image-button (text is already baked into the art) ----------

function ImgButton({ src, alt, onClick, disabled, className = "" }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`shrink-0 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-transform ${className}`}
    >
      <img src={src} alt={alt} className="w-full h-full select-none pointer-events-none drop-shadow-md" />
    </button>
  );
}

// ---------- React component ----------

export default function TowerOfHanoi({ onComplete }) {
  const [towerOf, setTowerOf] = useState(INITIAL_TOWER_OF.slice());
  const [color, setColor] = useState(INITIAL_COLOR.slice());
  const [heldDisk, setHeldDisk] = useState(null);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState("Tap a pot to pick it up.");
  const [messageType, setMessageType] = useState("info");
  const [hintTower, setHintTower] = useState(null);

  const won = isGoal(towerOf, color);
  useMinigameOutcome(won ? true : null, onComplete);

  function clearHint() {
    setHintTower(null);
  }
  function say(text, type = "info") {
    setMessage(text);
    setMessageType(type);
  }

  function handleTowerClick(t) {
    if (won) return;
    clearHint();

    if (heldDisk === null) {
      const top = topDiskOfTower(towerOf, t);
      if (top === null) {
        say("That tower is empty.", "error");
        return;
      }
      setHeldDisk(top);
      say(`Picked up the ${DISK_LABELS[top]} pot. Rotate it, or tap a tower to place it down.`, "info");
      return;
    }

    const origin = towerOf[heldDisk];
    if (t === origin) {
      setHeldDisk(null);
      say("Placed it back down.", "info");
      return;
    }

    if (!canPlace(towerOf, color, heldDisk, t)) {
      const targetTop = topDiskOfTower(towerOf, t);
      if (targetTop !== null && heldDisk > targetTop) {
        say("Can't place a larger pot on a smaller one.", "error");
      } else if (targetTop !== null && color[heldDisk] === color[targetTop]) {
        say("Same colors repel — rotate the pot in your hand first.", "error");
      } else {
        say("Invalid move.", "error");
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
      say("Solved! Great job.", "success");
    } else {
      say(`Placed the ${DISK_LABELS[placedDisk]} pot on Tower ${t + 1}.`, "success");
    }
  }

  function handleRotate() {
    if (won) return;
    clearHint();
    if (heldDisk === null) {
      say("Pick up a pot first — you can only rotate it while it's in your hand.", "error");
      return;
    }
    const newColor = color.slice();
    newColor[heldDisk] = newColor[heldDisk] === "blue" ? "pink" : "blue";
    setColor(newColor);
    say(`Rotated the ${DISK_LABELS[heldDisk]} pot — now showing ${newColor[heldDisk]}.`, "info");
  }

  function handleReset() {
    setTowerOf(INITIAL_TOWER_OF.slice());
    setColor(INITIAL_COLOR.slice());
    setHeldDisk(null);
    setMoves(0);
    clearHint();
    say("Board reset. Tap a pot to pick it up.", "info");
  }

  function handleHint() {
    if (won) return;
    const action = findNextHintAction(towerOf, color);
    if (!action) {
      say("No hint available.", "info");
      return;
    }
    if (action.type === "rotate") {
      setHintTower(action.tower);
      say(`Hint: pick up the ${DISK_LABELS[action.disk]} pot on Tower ${action.tower + 1}, then rotate it.`, "hint");
    } else {
      setHintTower(action.from);
      say(`Hint: pick up the ${DISK_LABELS[action.disk]} pot on Tower ${action.from + 1} and place it on Tower ${action.to + 1}.`, "hint");
    }
  }

  // held disk stays in its natural spot in the stack — it's just highlighted,
  // not repositioned, to keep things simple
  const towerDisks = [0, 1, 2].map((t) =>
    [0, 1, 2].filter((d) => towerOf[d] === t).sort((a, b) => b - a)
  );

  const messageStyles = {
    info: "bg-[#fdf6e8]/90 text-stone-700 border-amber-300",
    error: "bg-red-50/90 text-red-700 border-red-300",
    success: "bg-green-50/90 text-green-800 border-green-300",
    hint: "bg-amber-50/90 text-amber-800 border-amber-300",
  };

  return (
    <div
      className="min-h-screen w-full relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* Moves counter — top center */}
      <div className="absolute top-[4%] left-1/2 -translate-x-1/2 w-44 md:w-56">
        <div className="relative">
          <img src={movesButtonImg} alt="Moves" className="w-full select-none pointer-events-none drop-shadow-md" />
          <span className="absolute inset-0 flex items-center justify-end pr-6 md:pr-8 font-bold text-slate-900 text-base md:text-lg">
            {moves}
          </span>
        </div>
      </div>

      {/* Status / message bar */}
      <div className="absolute top-[18%] left-1/2 -translate-x-1/2 w-[90%] max-w-lg">
        <div
          className={`min-h-[2.75rem] flex items-center justify-center px-5 py-2 rounded-xl text-sm font-medium text-center border shadow-sm ${messageStyles[messageType]}`}
        >
          {message}
        </div>
      </div>

      {/* Towers */}
      <div className="absolute inset-0 flex items-center justify-center gap-4 md:gap-24 px-4">
        {[0, 1, 2].map((t) => {
          const isOrigin = heldDisk !== null && towerOf[heldDisk] === t;
          return (
            <div key={t} className="flex flex-col items-center">
              <div
                onClick={() => handleTowerClick(t)}
                className={`relative h-[26rem] md:h-[34rem] w-40 md:w-56 cursor-pointer rounded-2xl transition-all
                  ${isOrigin ? "bg-yellow-200/10 ring-2 ring-yellow-300" : "hover:bg-white/5"}
                  ${hintTower === t ? "ring-2 ring-emerald-400" : ""}
                `}
              >
                {/* wooden peg */}
                <img
                  src={stickImg}
                  alt=""
                  className="absolute left-1/2 -translate-x-1/2 bottom-2 h-80 md:h-[26rem] w-auto select-none pointer-events-none z-0"
                />

                {/* stacked pots, anchored to the bottom. The held pot (if any)
                    stays right where it is in the stack — just glowing.
                    w-max lets the stack grow to the pot widths instead of
                    being squeezed by the narrow tower. */}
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
                        style={
                          isHeld
                            ? { filter: "drop-shadow(0 0 14px rgba(253,224,71,0.9))" }
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              </div>
              <span className="mt-2 text-xs md:text-sm font-bold text-slate-900/70">
                Tower {t + 1}
              </span>
            </div>
          );
        })}
      </div>

      {/* Rotate — bottom left */}
      <div className="absolute left-[4%] bottom-[8%] w-36 md:w-44">
        <ImgButton
          src={rotateButtonImg}
          alt="Rotate"
          onClick={handleRotate}
          disabled={won || heldDisk === null}
        />
      </div>

      {/* Reset — upper right */}
      <div className="absolute right-[4%] bottom-[24%] w-36 md:w-44">
        <ImgButton src={resetButtonImg} alt="Reset" onClick={handleReset} />
      </div>

      {/* Hints — lower right */}
      <div className="absolute right-[4%] bottom-[8%] w-36 md:w-44">
        <ImgButton src={hintsButtonImg} alt="Hints" onClick={handleHint} disabled={won} />
      </div>

      {won && (
        <div className="absolute bottom-[34%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 text-lg md:text-xl font-extrabold text-green-900 bg-white/95 px-6 py-4 rounded-xl shadow-xl border border-green-300">
          <div>🏆 You solved it in {moves} moves!</div>
          <button
            type="button"
            onClick={() => {
              if (onComplete) onComplete(true);
              else window.location.href = "/m10";
            }}
            className="cursor-pointer rounded-lg bg-green-700 px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-green-800 transition"
          >
            Continue →
          </button>
        </div>
      )}
    </div>
  );
}