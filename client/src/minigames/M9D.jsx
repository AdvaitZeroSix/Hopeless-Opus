import { useState, useMemo, useEffect } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";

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

function HexButton({ children, onClick, disabled, tone = "wood" }) {
  const tones = {
    wood: "bg-amber-800 border-amber-950 text-amber-50 hover:bg-amber-700",
    go: "bg-orange-500 border-orange-800 text-white hover:bg-orange-400",
    stone: "bg-stone-600 border-stone-800 text-stone-50 hover:bg-stone-500",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border-4 px-5 py-2 text-sm font-black tracking-wide shadow-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  );
}

function Priest({ onClick }) {
  return (
    <button
      onClick={onClick || undefined}
      disabled={!onClick}
      className={`group flex w-8 flex-col items-center ${
        onClick ? "cursor-pointer" : "cursor-default"
      }`}
    >
      <span className="h-4 w-4 rounded-full border-2 border-amber-950 bg-amber-200 transition-transform group-hover:-translate-y-1" />
      <span className="-mt-1 h-8 w-6 rounded-b-sm rounded-t-2xl border-2 border-amber-950 bg-orange-400 transition-transform group-hover:-translate-y-1" />
    </button>
  );
}

function Tribal({ onClick }) {
  return (
    <button
      onClick={onClick || undefined}
      disabled={!onClick}
      className={`group flex w-8 flex-col items-center ${
        onClick ? "cursor-pointer" : "cursor-default"
      }`}
    >
      <span className="-mb-2 h-2 w-5 rounded-t-full bg-stone-900" />
      <span className="h-4 w-4 rounded-full border-2 border-stone-900 bg-amber-800 transition-transform group-hover:-translate-y-1" />
      <span className="-mt-1 h-8 w-6 rounded-sm border-2 border-stone-900 bg-amber-900 transition-transform group-hover:-translate-y-1" />
      <span className="-mt-5 h-1 w-8 rotate-12 rounded bg-stone-800" />
    </button>
  );
}

function Ferryman() {
  return (
    <span className="flex w-8 flex-col items-center">
      <span className="-mb-2 h-2 w-5 rounded-t-full bg-stone-900" />
      <span className="h-4 w-4 rounded-full border-2 border-stone-900 bg-amber-800" />
      <span className="-mt-1 h-7 w-6 rounded-sm border-2 border-stone-900 bg-emerald-800" />
      <span className="-mt-6 h-1 w-10 rotate-45 rounded bg-amber-950" />
    </span>
  );
}

function People({ priests, tribals, boatSide, side, boardable, onBoard }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-1">
      {Array.from({ length: priests }).map((_, i) => (
        <Priest
          key={`p${side}${i}`}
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

  const noteColor =
    message.tone === "warn"
      ? "text-rose-200"
      : message.tone === "win"
        ? "text-emerald-200"
        : "text-amber-50";

  // Visual position: while sailing the boat animates toward crossingTo;
  // boatSide itself remains the departure side until docking.
  const visualSide = phase === "sailing" ? crossingTo : boatSide;

  return (
    <div className="flex min-h-screen w-full flex-col bg-gradient-to-b from-orange-400 via-amber-300 to-yellow-200">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <HexButton onClick={showHint} disabled={!live}>
          HINT
        </HexButton>
        <div className="flex items-center gap-3">
          <span className="rounded-lg border-4 border-amber-950 bg-amber-100 px-4 py-2 text-sm font-black text-amber-900">
            TRIPS {trips}
          </span>
          <HexButton onClick={cross} disabled={!live} tone="go">
            CROSS THE RIVER
          </HexButton>
        </div>
        <HexButton onClick={reset} tone="stone">
          RESET
        </HexButton>
      </div>

      <div className="relative mt-auto flex-1">
        <div className="absolute inset-x-0 bottom-0 flex h-full items-end">
          <div className="relative flex h-2/3 w-1/4 flex-col justify-end">
            <div className="flex items-end justify-center gap-3 pb-1">
              <div className="flex flex-col items-center">
                <span className="h-6 w-0 border-x-8 border-b-8 border-x-transparent border-b-stone-300" />
                <span className="h-10 w-10 bg-stone-200" />
              </div>
              <People
                priests={left.p}
                tribals={left.t}
                boatSide={boatSide}
                side="left"
                boardable={boardable}
                onBoard={board}
              />
            </div>
            <div className="h-5 rounded-tr-full bg-green-600" />
            <div className="h-24 rounded-tr-3xl bg-amber-900" />
          </div>

          <div className="relative h-1/2 w-1/2 bg-sky-500">
            <div className="absolute inset-x-0 top-6 h-1 bg-sky-400" />
            <div className="absolute inset-x-0 top-16 h-1 bg-sky-400" />
            <div className="absolute inset-x-0 top-28 h-1 bg-sky-400" />
            <div
              className={`absolute inset-x-0 top-0 w-1/2 px-2 transition-transform duration-700 ease-in-out ${
                visualSide === "right" ? "translate-x-full" : "translate-x-0"
              }`}
            >
              <div className="flex min-h-20 items-end justify-center gap-1 pb-1">
                {Array.from({ length: boat.p }).map((_, i) => (
                  <Priest
                    key={`bp${i}`}
                    onClick={live ? () => disembark("p") : null}
                  />
                ))}
                {Array.from({ length: boat.t }).map((_, i) => (
                  <Tribal
                    key={`bt${i}`}
                    onClick={live ? () => disembark("t") : null}
                  />
                ))}
                <Ferryman />
              </div>
              <div className="h-8 rounded-b-3xl border-4 border-amber-950 bg-amber-600" />
            </div>
          </div>

          <div className="relative flex h-2/3 w-1/4 flex-col justify-end">
            <div className="flex items-end justify-center gap-2 pb-1">
              <People
                priests={right.p}
                tribals={right.t}
                boatSide={boatSide}
                side="right"
                boardable={boardable}
                onBoard={board}
              />
              <div className="flex flex-col items-center">
                <span className="h-10 w-10 rounded-full bg-green-700" />
                <span className="h-8 w-2 bg-amber-950" />
              </div>
            </div>
            <div className="h-5 rounded-tl-full bg-green-600" />
            <div className="h-24 rounded-tl-3xl bg-amber-900" />
          </div>
        </div>
      </div>

      <div className="border-t-4 border-amber-950 bg-amber-900 px-6 py-3">
        <p className={`text-base font-bold ${noteColor}`}>{message.text}</p>
        {hint && <p className="mt-1 text-sm text-amber-200">{hint}</p>}
        {stuck && !hint && (
          <p className="mt-1 text-sm text-rose-200">
            Nothing legal left from here — reset to try again.
          </p>
        )}
        <p className="mt-2 text-xs text-amber-300">
          Two seats per trip, never zero. You can only add or remove people on
          the side where the boat is docked. That bank&apos;s head count is safe
          while the boat is there. When crossing, the bank you&apos;re leaving
          must have priests holding the tribals in check.
        </p>
      </div>
    </div>
  );
}
