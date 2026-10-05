import { useState, useMemo, useEffect } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import backgroundImg from "../assets/M9D/background.png";
import boatImg from "../assets/M9D/boat.png";
import boatsmanImg from "../assets/M9D/boatsman.png";
import priestImg from "../assets/M9D/priest.png";
import tribalImg from "../assets/M9D/tribal.png";

/*
  M9D — river crossing at sunset (v2 rewrite).

  Relaxed leaving-bank-only ruleset:
  - The docked bank may temporarily be unsafe (tribals > priests).
  - Boarding and disembarking never check safety.
  - CROSS THE RIVER checks ONLY the bank being left.
  - Unsafe leaving bank blocks the crossing but never loses the game.
  - The destination bank is never checked.
  - Empty boat cannot cross. Max 2 passengers.
  - trips increments only on a successful (allowed) crossing.
  - Win-only puzzle: all 6 on the Temple (left) with an empty boat.

  State semantics:
  - boatSide is ALWAYS the current docked side.
  - During animation: boatSide = departure, crossingTo = destination,
    phase = "sailing". After 700ms: boatSide = crossingTo, phase = "docked".
*/

const TOTAL_P = 3;
const TOTAL_T = 3;
const CAP = 2;
const SAIL_MS = 700;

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

// A bank is safe if there are no priests, or priests >= tribals.
const bankOk = (p, t) => p === 0 || p >= t;

const other = (side) => (side === "right" ? "left" : "right");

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

/*
  Boat-aware hint BFS. Node = full game state:
    (lp, lt, bp, bt, side)
  Successors use exactly the game rules:
  - load/unload: capacity + availability only, no safety check.
  - cross: canCross (non-empty + leaving-bank bankOk), destination unchecked.
  Returns the shortest action list, or null when unsolvable.
  Action: { type: "load"|"unload"|"cross", kind?: "p"|"t" }
*/
function findHintPath(left, boat, boatSide) {
  const start = {
    lp: left.p,
    lt: left.t,
    bp: boat.p,
    bt: boat.t,
    side: boatSide,
  };
  if (
    start.lp === TOTAL_P &&
    start.lt === TOTAL_T &&
    start.bp === 0 &&
    start.bt === 0
  )
    return [];

  const keyOf = (n) => `${n.lp},${n.lt},${n.bp},${n.bt},${n.side}`;
  const seen = new Set([keyOf(start)]);
  const queue = [{ ...start, path: [] }];

  while (queue.length) {
    const cur = queue.shift();
    const seats = cur.bp + cur.bt;
    // Bank counts excluding boat passengers.
    const rp = TOTAL_P - cur.lp - cur.bp;
    const rt = TOTAL_T - cur.lt - cur.bt;
    const dockP = cur.side === "left" ? cur.lp : rp;
    const dockT = cur.side === "left" ? cur.lt : rt;

    const candidates = [];
    // Rearrangement actions first, cross last (tie-break only; BFS is by depth).
    if (cur.bp > 0)
      candidates.push({
        action: { type: "unload", kind: "p" },
        next: { ...cur, bp: cur.bp - 1 },
      });
    if (cur.bt > 0)
      candidates.push({
        action: { type: "unload", kind: "t" },
        next: { ...cur, bp: cur.bp, bt: cur.bt - 1 },
      });
    if (seats < CAP && dockP > 0)
      candidates.push({
        action: { type: "load", kind: "p" },
        next: { ...cur, bp: cur.bp + 1 },
      });
    if (seats < CAP && dockT > 0)
      candidates.push({
        action: { type: "load", kind: "t" },
        next: { ...cur, bt: cur.bt + 1 },
      });
    // Cross uses the exact relaxed rule: leaving bank only.
    // Note: unload/load above adjust bp/bt but lp/lt stay put, so the
    // leaving-bank counts for the cross check are derived from the
    // successor node the same way the game derives them.
    if (seats > 0 && seats <= CAP && bankOk(dockP, dockT))
      candidates.push({
        action: { type: "cross" },
        next: { ...cur, side: other(cur.side) },
      });

    for (const { action, next } of candidates) {
      let nlp = cur.lp;
      let nlt = cur.lt;
      let nbp = next.bp ?? cur.bp;
      let nbt = next.bt ?? cur.bt;
      // load/unload move people between the docked bank and the boat.
      if (action.type === "load") {
        if (cur.side === "left") {
          nlp = action.kind === "p" ? cur.lp - 1 : cur.lp;
          nlt = action.kind === "t" ? cur.lt - 1 : cur.lt;
        } else {
          nlp = cur.lp;
          nlt = cur.lt;
        }
        nbp = action.kind === "p" ? cur.bp + 1 : cur.bp;
        nbt = action.kind === "t" ? cur.bt + 1 : cur.bt;
      } else if (action.type === "unload") {
        if (cur.side === "left") {
          nlp = action.kind === "p" ? cur.lp + 1 : cur.lp;
          nlt = action.kind === "t" ? cur.lt + 1 : cur.lt;
        } else {
          nlp = cur.lp;
          nlt = cur.lt;
        }
        nbp = action.kind === "p" ? cur.bp - 1 : cur.bp;
        nbt = action.kind === "t" ? cur.bt - 1 : cur.bt;
      }
      const node = {
        lp: nlp,
        lt: nlt,
        bp: nbp,
        bt: nbt,
        side: action.type === "cross" ? other(cur.side) : cur.side,
      };
      // Invariant guard (counts must stay in range).
      if (
        node.lp < 0 ||
        node.lt < 0 ||
        node.bp < 0 ||
        node.bt < 0 ||
        node.lp > TOTAL_P ||
        node.lt > TOTAL_T ||
        node.bp + node.bt > CAP ||
        TOTAL_P - node.lp - node.bp < 0 ||
        TOTAL_T - node.lt - node.bt < 0
      )
        continue;
      const key = keyOf(node);
      if (seen.has(key)) continue;
      seen.add(key);
      const path = [...cur.path, action];
      if (
        node.lp === TOTAL_P &&
        node.lt === TOTAL_T &&
        node.bp === 0 &&
        node.bt === 0
      )
        return path;
      queue.push({ ...node, path });
    }
  }
  return null;
}

function hintTextFor(action, boatSide) {
  if (!action) return "";
  if (action.type === "cross")
    return `Send the boat to the ${
      boatSide === "right" ? "temple" : "forest"
    } side.`;
  const who = action.kind === "p" ? "priest" : "tribal";
  if (action.type === "load") return `Seat 1 ${who} from this bank.`;
  return `Walk 1 ${who} from the boat ashore.`;
}

function HexButton({ children, onClick, disabled, tone = "wood", compact = false }) {
  const tones = {
    wood: "bg-amber-800 border-amber-950 text-amber-50 hover:bg-amber-700",
    go: "bg-orange-500 border-orange-800 text-white hover:bg-orange-400",
    stone: "bg-stone-600 border-stone-800 text-stone-50 hover:bg-stone-500",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border-4 font-black tracking-wide shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${
        compact ? "px-3 py-1 text-xs" : "px-5 py-2 text-sm"
      }`}
    >
      {children}
    </button>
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

export default function M9D({ onComplete }) {
  // Canonical state: left bank + boat only; right bank is derived.
  const [left, setLeft] = useState(START_LEFT);
  const [boat, setBoat] = useState(START_BOAT);
  // boatSide is ALWAYS the current docked side (never mid-river).
  const [boatSide, setBoatSide] = useState("right");
  const [phase, setPhase] = useState("docked");
  // Destination while sailing; null otherwise.
  const [crossingTo, setCrossingTo] = useState(null);
  const [trips, setTrips] = useState(0);
  const [message, setMessage] = useState(START_MESSAGE);
  const [hint, setHint] = useState("");
  // UI-only presentation state (not game state): hint dropdown visibility
  // and a transient visual projection of `message`.
  const [hintOpen, setHintOpen] = useState(false);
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
  const live = phase === "docked";
  const boardable = live && seats < CAP;

  // Win-only: report true once; standalone /m9d (no onComplete) stays put.
  useMinigameOutcome(won ? true : null, onComplete);

  const stuck = useMemo(() => {
    if (!live || isWon(left, boat)) return false;
    return findHintPath(left, boat, boatSide) === null;
  }, [left, boat, boatSide, live]);

  function reset() {
    setLeft(START_LEFT);
    setBoat(START_BOAT);
    setBoatSide("right");
    setPhase("docked");
    setCrossingTo(null);
    setTrips(0);
    setHint("");
    setHintOpen(false);
    setMessage(START_MESSAGE);
  }

  // Boarding: no safety check, capacity + availability only.
  function board(kind) {
    if (!live) return;
    if (!canBoard(left, boat, boatSide, kind)) return;
    setHint("");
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
      text: "Seated. Add one more, or send the boat.",
      tone: "info",
    });
  }

  // Disembarking: no safety check. Win checked here (empty boat on temple).
  function disembark(kind) {
    if (!live) return;
    if (kind === "p" && boat.p === 0) return;
    if (kind === "t" && boat.t === 0) return;
    setHint("");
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
  function cross() {
    if (!live) return;
    const check = canCross(left, boat, boatSide);
    if (!check.ok) {
      if (check.reason === "empty") {
        setMessage({
          text: "The ferryman won't row an empty boat. Seat at least one person.",
          tone: "warn",
        });
      } else {
        setMessage({
          text: "Can't leave yet — the tribals here would outnumber the priests. Rearrange the boat.",
          tone: "warn",
        });
      }
      return;
    }
    setHint("");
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
      setBoatSide((departed) => other(departed));
      setCrossingTo(null);
      setPhase("docked");
      setMessage({
        text: "Landed. Tap passengers in the boat to walk them ashore, or add more from this bank.",
        tone: "info",
      });
    }, SAIL_MS);
    return () => clearTimeout(id);
  }, [phase]);

  function showHint() {
    if (!live) return;
    const path = findHintPath(left, boat, boatSide);
    if (!path) {
      setHint("No legal crossing finishes from here. Hit Reset and start over.");
      return;
    }
    if (path.length === 0) {
      setHint("Everyone is already across — walk them ashore.");
      return;
    }
    setHint(hintTextFor(path[0], boatSide));
  }

  const toastColor =
    !toast || toast.tone === "info"
      ? "text-amber-50"
      : toast.tone === "warn"
        ? "text-rose-200"
        : "text-emerald-200";

  // Dropdown content priority: solver hint, then stuck notice, then prompt.
  const dropdownText =
    hint ||
    (stuck ? "Nothing legal left from here — reset to try again." : "") ||
    "Need a hint?";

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

          <div className={`absolute ${BANK_BOTTOM} left-[0%] z-10 w-[26%]`}>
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

          <div className={`absolute ${BANK_BOTTOM} right-[2%] z-10 w-[26%]`}>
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
          <div className="relative">
            <HexButton
              compact
              onClick={() => {
                if (!hintOpen) showHint();
                setHintOpen((open) => !open);
              }}
              disabled={!live}
            >
              HINT
            </HexButton>
            {hintOpen && live && (
              <div className="absolute left-0 top-full z-40 mt-2 w-64 rounded-xl bg-black/80 px-4 py-3 text-sm text-amber-100 backdrop-blur">
                {dropdownText}
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-lg border-4 border-amber-950 bg-amber-100 px-4 py-1 text-xs font-black text-amber-900">
              TRIPS {trips}
            </span>
            <HexButton compact onClick={cross} disabled={!live} tone="go">
              CROSS THE RIVER
            </HexButton>
          </div>
          <HexButton compact onClick={reset} tone="stone">
            RESET
          </HexButton>
        </div>

        {/* Persistent rules panel (always visible, never blocks taps). */}
        <p className="pointer-events-none mx-auto max-w-[min(92vw,44rem)] rounded-lg bg-black/60 px-3 py-1 text-center text-[10px] leading-snug text-amber-50 backdrop-blur sm:text-xs">
          <span className="font-black text-amber-300">RULES:</span> Max 2
          passengers. Board only from the docked bank. Before crossing, the
          bank you&apos;re leaving must have priests ≥ tribals.
        </p>
      </div>

      {toast && (
        <div className="pointer-events-none absolute left-1/2 top-[22%] z-50 max-w-sm -translate-x-1/2 rounded-xl bg-black/75 px-4 py-2 text-center backdrop-blur">
          <p className={`text-sm font-bold ${toastColor}`}>{toast.text}</p>
        </div>
      )}
    </div>
  );
}