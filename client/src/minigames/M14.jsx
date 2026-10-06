import { useCallback, useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";

// ---------------------------------------------------------------------------
// M14 — Flask Flex: The Alchemist's Duel (frontend prototype)
// Player vs computer race. Both shelves hold the same 5 apparatus in 5
// colours; 2 vessels appear in the middle. The single winning vessel shares
// NEITHER apparatus NOR colour with either centre vessel. Best of 5 rounds.
// Ancient alchemist theme: parchment background, wooden frames, brass plates,
// serif type. All texture via inline SVG feTurbulence — no image assets.
// ---------------------------------------------------------------------------

const APPARATUS = [
  { id: "flask", name: "Flask" },
  { id: "alembic", name: "Alembic" },
  { id: "mortar", name: "Mortar" },
  { id: "retort", name: "Retort" },
  { id: "crucible", name: "Crucible" },
];

const COLOURS = [
  { id: "cinnabar", name: "Cinnabar", fill: "#c93a2b", deep: "#7c1f16", hi: "#f07561" },
  { id: "lapis", name: "Lapis", fill: "#2f6fd0", deep: "#173763", hi: "#7ba9ec" },
  { id: "verdigris", name: "Verdigris", fill: "#1fa37a", deep: "#175741", hi: "#6fd3ab" },
  { id: "saffron", name: "Saffron", fill: "#e09b12", deep: "#7d5410", hi: "#f7c95c" },
  { id: "amethyst", name: "Amethyst", fill: "#8f56c4", deep: "#4a2a68", hi: "#c09aea" },
];

const ROUNDS_PER_MATCH = 9;
const WINS_NEEDED = 5;
const ROUND_SECONDS = 8;
const RIVAL_MIN_DELAY = 3.5;
const RIVAL_MAX_DELAY = 6.5;
const REVEAL_MS = 1600;
const DEAL_MS = 600;

function shuffled(ids) {
  const next = [...ids];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

// Constructive generator: guarantees exactly one solution. Pick solution s;
// centre takes apparatus from two other cards and colours from the other two.
function dealRound() {
  const colourPerm = shuffled([0, 1, 2, 3, 4]);
  const hand = APPARATUS.map((app, i) => ({
    apparatus: app.id,
    apparatusName: app.name,
    colour: COLOURS[colourPerm[i]].id,
    colourName: COLOURS[colourPerm[i]].name,
  }));
  const solutionIndex = Math.floor(Math.random() * 5);
  const others = shuffled([0, 1, 2, 3, 4].filter((i) => i !== solutionIndex));
  const [a, b, c, d] = others;
  const centre = shuffled([
    { apparatus: hand[a].apparatus, apparatusName: hand[a].apparatusName, colour: hand[c].colour, colourName: hand[c].colourName },
    { apparatus: hand[b].apparatus, apparatusName: hand[b].apparatusName, colour: hand[d].colour, colourName: hand[d].colourName },
  ]);
  const rivalDelay =
    RIVAL_MIN_DELAY + Math.random() * (RIVAL_MAX_DELAY - RIVAL_MIN_DELAY);
  return { hand, centre, solutionIndex, rivalDelay };
}

function colourOf(id) {
  return COLOURS.find((c) => c.id === id) ?? COLOURS[0];
}

// --- Inline SVG vessel art -------------------------------------------------
// Proper shaded glassware: glass + liquid + stone + iron gradients, ground
// shadows, specular highlights, corks, brass fittings, powder and fire.
function VesselArt({ apparatus, colour, large }) {
  const c = colourOf(colour);
  const stroke = "#2a1c10";
  const liqId = `m14liq-${c.id}`;
  const s = large ? 112 : 80;
  return (
    <svg viewBox="0 0 64 64" width={s} height={s} aria-hidden="true">
      <defs>
        <linearGradient id="m14glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#fff8e6" stopOpacity="0.22" />
          <stop offset="0.8" stopColor="#c9b183" stopOpacity="0.38" />
          <stop offset="1" stopColor="#f5ead0" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={liqId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.hi} />
          <stop offset="0.45" stopColor={c.fill} />
          <stop offset="1" stopColor={c.deep} />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="59" rx="15" ry="2.6" fill="#000000" opacity="0.28" />
      {apparatus === "flask" && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <rect x="25" y="2" width="14" height="9" rx="2" fill="#8a5a2a" />
          <line x1="27" y1="4.5" x2="37" y2="4.5" stroke="#c79a55" strokeWidth="1.5" />
          <rect x="27" y="11" width="10" height="10" fill="url(#m14glass)" />
          <path d="M27 21 L13 51 Q12 56 17 56 L47 56 Q52 56 51 51 L37 21 Z" fill="url(#m14glass)" />
          <path d="M16 38 Q24 34 32 38 Q40 42 48 38 L51 51 Q52 55 48 55 L16 55 Q12 55 13 51 Z" fill={`url(#${liqId})`} stroke="none" />
          <ellipse cx="32" cy="38" rx="16" ry="2.6" fill="#ffffff" opacity="0.28" stroke="none" />
          <circle cx="26" cy="46" r="1.8" fill="#ffffff" opacity="0.55" stroke="none" />
          <circle cx="34" cy="49" r="1.4" fill="#ffffff" opacity="0.55" stroke="none" />
          <circle cx="30" cy="52" r="1.1" fill="#ffffff" opacity="0.55" stroke="none" />
          <path d="M24 25 L16 48" stroke="#ffffff" strokeWidth="3" opacity="0.5" strokeLinecap="round" fill="none" />
          <rect x="26" y="18.5" width="12" height="3" fill="#b08a3e" strokeWidth="1.5" />
        </g>
      )}
      {apparatus === "alembic" && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <ellipse cx="32" cy="57" rx="14" ry="2" fill="#e07b2a" opacity="0.45" stroke="none" />
          <rect x="16" y="38" width="32" height="18" rx="5" fill="url(#m14glass)" />
          <rect x="18" y="42" width="28" height="11" rx="3" fill={`url(#${liqId})`} stroke="none" />
          <ellipse cx="32" cy="42" rx="13" ry="2" fill="#ffffff" opacity="0.28" stroke="none" />
          <path d="M20 38 C20 24 25 18 32 18 C39 18 44 24 44 38 Z" fill="url(#m14glass)" />
          <path d="M23 36 C23 26 27 21 32 21 C37 21 41 26 41 36 Z" fill={c.fill} opacity="0.28" stroke="none" />
          <circle cx="28" cy="29" r="2" fill={c.hi} opacity="0.65" stroke="none" />
          <circle cx="35" cy="32" r="1.5" fill={c.hi} opacity="0.65" stroke="none" />
          <circle cx="31" cy="35" r="1.2" fill={c.hi} opacity="0.65" stroke="none" />
          <line x1="32" y1="18" x2="32" y2="13" strokeWidth="2.5" />
          <circle cx="32" cy="11" r="3.5" fill="#b08a3e" />
          <path d="M42 32 C50 32 53 36 53 44 L49 44 C49 38 47 36 41 35 Z" fill="url(#m14glass)" />
          <path d="M44 33.5 C49 33.5 51 37 51 42" stroke={c.fill} strokeWidth="2.5" fill="none" opacity="0.85" strokeLinecap="round" />
          <circle cx="51" cy="47" r="3" fill={`url(#${liqId})`} stroke="none" />
          <circle cx="50" cy="46" r="1" fill="#ffffff" opacity="0.6" stroke="none" />
          <path d="M24 27 C25 23 28 20.5 31 19.5" stroke="#ffffff" strokeWidth="2" opacity="0.55" fill="none" strokeLinecap="round" />
          <line x1="20" y1="42" x2="24" y2="42" stroke="#ffffff" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
        </g>
      )}
      {apparatus === "mortar" && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <g transform="rotate(28 44 16)">
            <rect x="40" y="4" width="8" height="24" rx="4" fill="url(#m14glass)" />
            <line x1="42" y1="8" x2="42" y2="22" stroke="#ffffff" strokeWidth="1.5" opacity="0.6" />
          </g>
          <path d="M10 30 L54 30 L48 54 Q47 57 44 57 L20 57 Q17 57 16 54 Z" fill="url(#m14glass)" />
          <path d="M15 40 Q32 34 49 40 L47 54 Q46.5 56 44 56 L20 56 Q17.5 56 17 54 Z" fill={`url(#${liqId})`} stroke="none" />
          <path d="M20 41 Q32 33 44 41 Z" fill={c.hi} opacity="0.7" stroke="none" />
          <ellipse cx="32" cy="30" rx="22" ry="5.5" fill="url(#m14glass)" />
          <ellipse cx="32" cy="30" rx="16" ry="3.5" fill="#2e2a24" opacity="0.45" stroke="none" />
          <path d="M22 29.5 Q32 21 42 29.5 Z" fill={c.fill} stroke="none" />
          <path d="M26 28 Q32 23 38 28" stroke={c.hi} strokeWidth="2" fill="none" opacity="0.9" />
          <path d="M15 37 L18 50" stroke="#ffffff" strokeWidth="2.5" opacity="0.5" strokeLinecap="round" fill="none" />
        </g>
      )}
      {apparatus === "retort" && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <circle cx="22" cy="43" r="13" fill="url(#m14glass)" />
          <circle cx="22" cy="43" r="12" fill={c.fill} opacity="0.20" stroke="none" />
          <ellipse cx="22" cy="47.5" rx="10.5" ry="6" fill={`url(#${liqId})`} stroke="none" />
          <ellipse cx="22" cy="43" rx="10.5" ry="2.4" fill="#ffffff" opacity="0.28" stroke="none" />
          <circle cx="18" cy="48" r="1.5" fill="#ffffff" opacity="0.5" stroke="none" />
          <circle cx="25" cy="50" r="1.2" fill="#ffffff" opacity="0.5" stroke="none" />
          <path d="M30 35 L52 19 L56 23 L34 39 Z" fill="url(#m14glass)" />
          <path d="M33 36 L51 21" stroke={c.fill} strokeWidth="2.5" opacity="0.8" strokeLinecap="round" fill="none" />
          <line x1="30" y1="35" x2="34" y2="39" stroke="#b08a3e" strokeWidth="4" />
          <path d="M13 38 A11 11 0 0 1 20 33" stroke="#ffffff" strokeWidth="2.5" opacity="0.55" fill="none" strokeLinecap="round" />
          <circle cx="55" cy="27" r="3" fill={`url(#${liqId})`} stroke="none" />
          <circle cx="54" cy="26" r="1" fill="#ffffff" opacity="0.6" stroke="none" />
          <path d="M55 30 L53.5 34 L56.5 34 Z" fill={c.deep} stroke="none" />
        </g>
      )}
      {apparatus === "crucible" && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          <path d="M20 58 Q22 50 26 52 Q28 46 30 50 Q32 44 34 50 Q38 48 38 56 L38 59 L20 59 Z" fill="#c23b22" stroke="none" />
          <path d="M24 58 Q25.5 52 27.5 53.5 Q29 49 30.5 53 Q33 52 33 58 Z" fill="#e07b2a" stroke="none" />
          <path d="M27 58 Q28 54 29.5 55 Q31 53 31.5 58 Z" fill="#f2c14e" stroke="none" />
          <rect x="17" y="57" width="30" height="3.5" rx="1.5" fill="#3a2412" strokeWidth="1.5" />
          <path d="M17 30 C12 30 12 38 17 38 M47 30 C52 30 52 38 47 38" fill="none" strokeWidth="2.5" />
          <path d="M17 24 L47 24 L43 50 L21 50 Z" fill="url(#m14glass)" />
          <path d="M19 33 Q32 28 45 33 L43 49 L21 49 Z" fill={`url(#${liqId})`} stroke="none" />
          <ellipse cx="32" cy="33" rx="11" ry="2.2" fill={c.hi} opacity="0.85" stroke="none" />
          <rect x="14" y="20" width="36" height="7" rx="2.5" fill="url(#m14glass)" />
          <ellipse cx="32" cy="23.5" rx="13" ry="2.8" fill={`url(#${liqId})`} stroke="none" />
          <ellipse cx="32" cy="23.5" rx="7" ry="1.4" fill="#ffffff" opacity="0.4" stroke="none" />
          <path d="M21 28 L23 44" stroke="#ffffff" strokeWidth="2" opacity="0.5" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
}

function WoodFrame({ children, label }) {  return (
    <div className="relative bg-[#3a2412] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.55),inset_0_0_18px_rgba(0,0,0,0.55)]">
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-60" aria-hidden="true" preserveAspectRatio="none">
        <rect width="100%" height="100%" fill="#3a2412" filter="url(#m14-wood)" />
      </svg>
      <div className="relative">
        {label && (
          <p className="mb-1 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#e8c87e]">
            {label}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}

// Rival's hand: drops from the top of the screen and presses the answer.
// Positioned by the duel board (fingertip lands on the target card); the
// `down` flip triggers the CSS descent.
function RivalHand({ x, y, down }) {
  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-40 transition-transform duration-[650ms]"
      style={{
        transform: `translate(${x - 52}px, ${down ? y - 122 : -280}px)`,
        transitionTimingFunction: "cubic-bezier(0.5, 0, 0.75, 0.4)",
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 96 130" width="104" height="140">
        {/* robe sleeve */}
        <path d="M26 0 L70 0 L77 40 L19 40 Z" fill="#3a2412" stroke="#1c1108" strokeWidth="3" strokeLinejoin="round" />
        <rect x="19" y="31" width="58" height="9" fill="#b08a3e" stroke="#1c1108" strokeWidth="2" />
        {/* wrist */}
        <rect x="37" y="40" width="22" height="12" fill="#e8c39a" stroke="#2a1c10" strokeWidth="2.5" />
        {/* open palm, back of hand showing, fingers spread and pointing down */}
        <g fill="#e8c39a" stroke="#2a1c10" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M31 62 Q31 50 43 50 L53 50 Q65 50 65 62 L65 84 L31 84 Z" />
          {/* thumb out to the side */}
          <rect x="17" y="60" width="11" height="28" rx="5.5" transform="rotate(18 22 74)" />
          {/* four fingers, slightly spread */}
          <rect x="31" y="80" width="8.5" height="32" rx="4.25" transform="rotate(4 35 96)" />
          <rect x="41" y="81" width="8.5" height="35" rx="4.25" />
          <rect x="51" y="81" width="8.5" height="33" rx="4.25" transform="rotate(-3 55 97)" />
          <rect x="60" y="78" width="8" height="28" rx="4" transform="rotate(-9 64 92)" />
        </g>
        {/* knuckle creases */}
        <g stroke="#2a1c10" strokeWidth="1.6" opacity="0.65" strokeLinecap="round">
          <path d="M35 66 L44 66 M53 66 L62 66" fill="none" />
          <path d="M35 73 L44 73 M53 73 L62 73" fill="none" />
        </g>
        {/* fingernails */}
        <g fill="#f7e0c8" stroke="#2a1c10" strokeWidth="1.2">
          <ellipse cx="35" cy="106" rx="2.4" ry="3.2" />
          <ellipse cx="45.5" cy="110" rx="2.4" ry="3.2" />
          <ellipse cx="55" cy="108" rx="2.4" ry="3.2" />
          <ellipse cx="64" cy="101" rx="2.2" ry="3" />
        </g>
        {/* press flash under the palm */}
        <ellipse cx="48" cy="116" rx="14" ry="4" fill="#d4a017" opacity="0.5" stroke="none" />
      </svg>
    </div>
  );
}

function VesselCard({ vessel, onPick, disabled, state, index, mini }) {
  const ring =
    state === "correct"
      ? "outline outline-4 outline-[#d4a017] bg-[#f7e8b0]"
      : state === "wrong"
        ? "outline outline-4 outline-[#a02725] bg-[#e8b0a8]"
        : state === "dim"
          ? "opacity-45"
          : "bg-[#f3e6c3] hover:bg-[#fbf0d2]";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick?.(index)}
      aria-label={vessel ? `${vessel.colourName} ${vessel.apparatusName}` : "vessel"}
      className={`flex flex-col items-center gap-1 border-2 border-[#2a1c10] px-2 py-3 shadow-[0_3px_0_#2a1c10] transition active:translate-y-px disabled:cursor-default ${ring} ${mini ? "min-w-[86px]" : "min-w-[124px]"}`}
    >
      {vessel && <VesselArt apparatus={vessel.apparatus} colour={vessel.colour} large={!mini} />}
      <span className={`font-bold text-[#2a1c10] ${mini ? "text-xs" : "text-sm"}`}>
        {vessel ? vessel.apparatusName : ""}
      </span>
      <span className={`font-bold ${mini ? "text-[11px]" : "text-xs"}`} style={{ color: vessel ? colourOf(vessel.colour).deep : "#5a3d22" }}>
        {vessel ? vessel.colourName : ""}
      </span>
      {!mini && !disabled && (
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#7a5a30]">
          key {index + 1}
        </span>
      )}
    </button>
  );
}

export default function M14({ onComplete }) {
  const [stage, setStage] = useState("briefing");
  const [round, setRound] = useState(1);
  const [playerScore, setPlayerScore] = useState(0);
  const [rivalScore, setRivalScore] = useState(0);
  const [puzzle, setPuzzle] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [selection, setSelection] = useState(null);
  const [rivalStruck, setRivalStruck] = useState(false);
  const [strike, setStrike] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [matchWon, setMatchWon] = useState(null);

  const rivalRefs = useRef([]);
  const rivalAtRef = useRef(null);
  const revealTimerRef = useRef(null);
  const strikeTimerRef = useRef(null);

  useMinigameOutcome(matchWon, onComplete);

  const startMatch = useCallback(() => {
    window.clearTimeout(strikeTimerRef.current);
    setStrike(null);
    setRound(1);
    setPlayerScore(0);
    setRivalScore(0);
    setMatchWon(null);
    setLastResult(null);
    setSelection(null);
    setRivalStruck(false);
    setPuzzle(dealRound());
    setSecondsLeft(ROUND_SECONDS);
    setStage("dealing");
    window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
  }, []);

  const resolveRound = useCallback(
    (result, picked) => {
      if (result === "player-correct") {
        setPlayerScore((v) => v + 1);
      } else {
        setRivalScore((v) => v + 1);
      }
      setLastResult(result);
      if (picked != null) setSelection(picked);
      if (result === "rival-first" || result === "timeout") setRivalStruck(true);
      setStage("reveal");
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = window.setTimeout(() => {
        setRound((r) => {
          const pScore = result === "player-correct" ? playerScore + 1 : playerScore;
          const rScore = result === "player-correct" ? rivalScore : rivalScore + 1;
          if (pScore >= WINS_NEEDED || rScore >= WINS_NEEDED || r >= ROUNDS_PER_MATCH) {
            setMatchWon(pScore > rScore);
            setStage(pScore > rScore ? "won" : "lost");
            return r;
          }
          setPuzzle(dealRound());
          setSecondsLeft(ROUND_SECONDS);
          setSelection(null);
          setRivalStruck(false);
          setLastResult(null);
          setStage("dealing");
          window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
          return r + 1;
        });
      }, REVEAL_MS);
    },
    [playerScore, rivalScore],
  );

  // Rival strike: lock input, drop the rival hand from the top of the screen
  // onto the answer, then concede the round. Used for both rival-first and
  // timeout so the player never sees a clock — the rival just feels random.
  const beginStrike = useCallback(
    (kind) => {
      if (!puzzle || (kind !== "rival-first" && kind !== "timeout")) return;
      setStage("strike");
      let x = window.innerWidth / 2;
      let y = 140;
      const el = rivalRefs.current[puzzle.solutionIndex];
      if (el) {
        const r = el.getBoundingClientRect();
        x = r.left + r.width / 2;
        y = r.top + r.height / 2;
      }
      setStrike({ x, y, down: false });
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          setStrike((s) => (s ? { ...s, down: true } : s));
        }),
      );
      window.clearTimeout(strikeTimerRef.current);
      strikeTimerRef.current = window.setTimeout(() => {
        setStrike(null);
        resolveRound(kind, null);
      }, 1050);
    },
    [puzzle, resolveRound],
  );

  const pick = useCallback(
    (index) => {
      if (stage !== "answering" || !puzzle) return;
      if (index === puzzle.solutionIndex) resolveRound("player-correct", index);
      else resolveRound("player-wrong", index);
    },
    [stage, puzzle, resolveRound],
  );

  // Hidden countdown + rival deadline; paused while instructions are open.
  // Nothing time-like renders — the rival simply strikes at random.
  useEffect(() => {
    if (stage !== "answering" || instructionsOpen || !puzzle) return undefined;
    rivalAtRef.current = puzzle.rivalDelay;
    let elapsed = ROUND_SECONDS - secondsLeft;
    const tick = window.setInterval(() => {
      elapsed += 0.1;
      const left = Math.max(0, ROUND_SECONDS - elapsed);
      setSecondsLeft(left);
      if (elapsed >= rivalAtRef.current) {
        window.clearInterval(tick);
        beginStrike("rival-first");
      } else if (left <= 0) {
        window.clearInterval(tick);
        beginStrike("timeout");
      }
    }, 100);
    return () => window.clearInterval(tick);
  }, [stage, instructionsOpen, puzzle, beginStrike, secondsLeft]);

  // Note: the countdown interval above is the only clock, so opening the
  // instructions overlay (which tears the interval down) inherently pauses
  // both the hidden timer and the rival deadline.

  // Keyboard: 1-5 pick, Enter starts, Esc toggles instructions.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setInstructionsOpen((o) => (stage === "briefing" ? o : !o));
      } else if (e.key === "Enter" && (stage === "briefing" || stage === "won" || stage === "lost")) {
        startMatch();
      } else if (stage === "answering" && ["1", "2", "3", "4", "5"].includes(e.key)) {
        pick(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, pick, startMatch]);

  useEffect(
    () => () => {
      window.clearTimeout(revealTimerRef.current);
      window.clearTimeout(strikeTimerRef.current);
    },
    [],
  );

  const cardState = (i) => {
    if (stage !== "reveal" || !puzzle) return null;
    if (i === puzzle.solutionIndex) return "correct";
    if (i === selection) return "wrong";
    return "dim";
  };

  return (
    <main className="relative h-svh overflow-hidden bg-[#241407] font-serif text-[#2a1c10]">
      {/* dark wooden surround + outline frame */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-70" aria-hidden="true" preserveAspectRatio="none">
        <rect width="100%" height="100%" fill="#241407" filter="url(#m14-wood)" />
      </svg>
      {/* aged crumpled-paper sheet: mottling, blotches, grain, creases,
          coffee-ring stains, burnt edge + brass pinstripe outline */}
      <div className="pointer-events-none absolute inset-2 sm:inset-3" aria-hidden="true">
        <svg className="h-full w-full" viewBox="0 0 800 600" preserveAspectRatio="none">
          <defs>
            <filter id="m14-mottle" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.008 0.009" numOctaves="3" seed="7" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.38  0 0 0 0 0.24  0 0 0 0 0.10  0 0 0 0.38 0" />
              <feComposite operator="over" in2="SourceGraphic" />
            </filter>
            <filter id="m14-grain" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.26  0 0 0 0 0.13  0 0 0 0.16 0" />
              <feComposite operator="over" in2="SourceGraphic" />
            </filter>
            <filter id="m14-rough" x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="11" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="7" />
            </filter>
            <filter id="m14-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="1.4" />
            </filter>
            <filter id="m14-wood" x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012 0.18" numOctaves="2" seed="5" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.13  0 0 0 0 0.07  0 0 0 0 0.03  0 0 0 0.55 0" />
              <feComposite operator="over" in2="SourceGraphic" />
            </filter>
          </defs>
          <rect x="0" y="0" width="800" height="600" fill="#c99e58" filter="url(#m14-mottle)" />
          <g opacity="0.5">
            <ellipse cx="120" cy="100" rx="150" ry="80" fill="#8a5f28" opacity="0.22" />
            <ellipse cx="660" cy="140" rx="170" ry="95" fill="#6e4a1e" opacity="0.20" />
            <ellipse cx="700" cy="480" rx="160" ry="110" fill="#8a5f28" opacity="0.24" />
            <ellipse cx="150" cy="500" rx="140" ry="90" fill="#a3793a" opacity="0.22" />
            <ellipse cx="400" cy="320" rx="220" ry="130" fill="#b98d4f" opacity="0.30" />
            <ellipse cx="420" cy="120" rx="120" ry="60" fill="#e0bd7d" opacity="0.35" />
          </g>
          <rect x="0" y="0" width="800" height="600" fill="#c99e58" filter="url(#m14-grain)" opacity="0.65" />
          {/* crumple creases: shadow line + highlight line pairs */}
          <g fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke">
            <path d="M-20 144 L820 84" stroke="#6e4e1e" strokeWidth="3" opacity="0.45" />
            <path d="M-20 140 L820 80" stroke="#e6c98c" strokeWidth="2" opacity="0.6" />
            <path d="M124 -20 L244 620" stroke="#6e4e1e" strokeWidth="3" opacity="0.4" />
            <path d="M120 -20 L240 620" stroke="#e6c98c" strokeWidth="2" opacity="0.55" />
            <path d="M694 -20 L594 620" stroke="#6e4e1e" strokeWidth="3" opacity="0.4" />
            <path d="M690 -20 L590 620" stroke="#e6c98c" strokeWidth="2" opacity="0.55" />
            <path d="M-20 474 L820 524" stroke="#6e4e1e" strokeWidth="3" opacity="0.45" />
            <path d="M-20 470 L820 520" stroke="#e6c98c" strokeWidth="2" opacity="0.6" />
            <path d="M330 -20 L470 620" stroke="#6e4e1e" strokeWidth="2" opacity="0.3" />
            <path d="M327 -20 L467 620" stroke="#e6c98c" strokeWidth="1.5" opacity="0.45" />
          </g>
          {/* folded corners */}
          <polygon points="0,0 150,0 0,150" fill="#7a5a28" opacity="0.25" />
          <path d="M150 0 L0 150" stroke="#e6c98c" strokeWidth="2" opacity="0.6" fill="none" />
          <polygon points="800,600 650,600 800,450" fill="#5e3f16" opacity="0.3" />
          <path d="M650 600 L800 450" stroke="#e6c98c" strokeWidth="2" opacity="0.5" fill="none" />
          {/* coffee-ring stains */}
          <g fill="none" filter="url(#m14-soft)">
            <circle cx="640" cy="420" r="46" stroke="#5e3f16" strokeWidth="6" opacity="0.30" />
            <circle cx="640" cy="420" r="38" stroke="#5e3f16" strokeWidth="2" opacity="0.25" />
            <path d="M120 220 A52 52 0 1 1 200 260" stroke="#5e3f16" strokeWidth="5" opacity="0.28" />
          </g>
          {/* burnt edge + brass pinstripe outline */}
          <rect x="8" y="8" width="784" height="584" fill="none" stroke="#2e1c0e" strokeWidth="13" opacity="0.85" filter="url(#m14-rough)" />
          <rect x="20" y="20" width="760" height="560" fill="none" stroke="#8a6a2a" strokeWidth="2" opacity="0.8" />
        </svg>
        {/* yellowish vignette sinking into the burnt edge */}
        <div className="absolute inset-0 shadow-[inset_0_0_90px_rgba(74,45,12,0.55),inset_0_0_24px_rgba(74,45,12,0.4)]" />
      </div>

      <div className="relative mx-auto flex h-svh w-full max-w-5xl flex-col justify-center gap-3 p-6 sm:p-8">
        {/* slim duel strip — score only, no title, no clock */}
        <div className="flex items-center justify-between gap-2 border-2 border-[#2a1c10] bg-[#3a2412] px-4 py-2 shadow-[0_4px_0_#1c1108]">
          <p className="text-sm font-bold tracking-[0.15em] text-[#e8c87e]">
            Duel {Math.min(round, ROUNDS_PER_MATCH)} · First to {WINS_NEEDED}
          </p>
          <p className="text-sm font-bold text-[#c9a86a]">
            You {playerScore} — {rivalScore} Rival
          </p>
          <button
            type="button"
            onClick={() => stage !== "briefing" && setInstructionsOpen(true)}
            className="border border-[#e8c87e] bg-[#1c1108] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#e8c87e] hover:bg-[#2a1a0c]"
          >
            Rules
          </button>
        </div>

        {stage !== "briefing" && puzzle && (
          <>
            <WoodFrame label={rivalStruck ? "Rival alchemist — answered!" : "Rival alchemist"}>
              <div className="flex flex-wrap justify-center gap-3 bg-[#6b4a26] p-3">
                {puzzle.hand.map((v, i) => (
                  <div
                    key={v.apparatus}
                    ref={(el) => {
                      rivalRefs.current[i] = el;
                    }}
                    className={
                      (stage === "reveal" || stage === "strike") && i === puzzle.solutionIndex
                        ? "animate-pulse outline outline-4 outline-[#d4a017]"
                        : rivalStruck
                          ? ""
                          : "opacity-90"
                    }
                  >
                    <VesselCard vessel={v} mini disabled state={stage === "reveal" ? cardState(i) : null} index={i} />
                  </div>
                ))}
              </div>
            </WoodFrame>

            <WoodFrame label="Shared workbench — find what matches neither">
              <div className="flex items-center justify-center gap-6 bg-[#8a6a3e] p-4">
                {puzzle.centre.map((v, i) => (
                  <div key={i} className="flex flex-col items-center gap-1 border-2 border-[#2a1c10] bg-[#f3e6c3] px-5 py-3">
                    <VesselArt apparatus={v.apparatus} colour={v.colour} large />
                    <span className="text-sm font-bold">{v.apparatusName}</span>
                    <span className="text-xs font-bold" style={{ color: colourOf(v.colour).deep }}>{v.colourName}</span>
                  </div>
                ))}
              </div>
            </WoodFrame>

            <WoodFrame label="Your shelf — pick one">
              <div className="flex flex-wrap justify-center gap-3 bg-[#6b4a26] p-3" role="group" aria-label="your vessels">
                {puzzle.hand.map((v, i) => (
                  <VesselCard
                    key={v.apparatus}
                    vessel={v}
                    index={i}
                    onPick={pick}
                    disabled={stage !== "answering"}
                    state={cardState(i)}
                  />
                ))}
              </div>
            </WoodFrame>

            <p aria-live="polite" className="min-h-6 text-center text-sm font-bold">
              {stage === "answering" && "Study the workbench — strike before the rival does."}
              {stage === "dealing" && "Dealing the vessels…"}
              {stage === "strike" && "The rival's hand descends…"}
              {stage === "reveal" && lastResult === "player-correct" && "Your tincture is pure. Round won."}
              {stage === "reveal" && lastResult === "player-wrong" && "A flawed mixture! The round slips away."}
              {stage === "reveal" && lastResult === "rival-first" && "The rival alchemist struck first."}
              {stage === "reveal" && lastResult === "timeout" && "Too slow — the vapours escape."}
              {(stage === "won" || stage === "lost") &&
                (matchWon ? "The guild bows to your craft. Victory!" : "The rival claims the philosopher's favour.")}
            </p>
          </>
        )}

        {/* the rival hand, striking from above */}
        {strike && strike.x != null && (
          <RivalHand x={strike.x} y={strike.y} down={strike.down} />
        )}

        {/* briefing / instructions page */}
        {stage === "briefing" && (
          <section
            className="mx-auto my-auto max-h-full w-full max-w-xl overflow-y-auto border-2 border-[#2a1c10] bg-[#f3e6c3] p-6 text-left shadow-[0_8px_0_#2a1c10]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m14-title"
          >
            <p className="text-center text-xs font-bold uppercase tracking-[0.3em] text-[#7a5a30]">
              The guild presents
            </p>
            <h1 id="m14-title" className="mt-1 text-center text-2xl font-bold">
              Flask Flex — The Alchemist&apos;s Duel
            </h1>
            <p className="mt-2 text-center text-sm italic text-[#5a3d22]">
              Two alchemists. One workbench. Only one pure vessel.
            </p>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              <li>You and the rival each hold the <strong>same 5 vessels</strong> — five apparatus in five colours.</li>
              <li>Two vessels appear on the <strong>shared workbench</strong> in the middle.</li>
              <li>Find the <strong>one</strong> vessel on your shelf sharing <strong>neither shape nor colour</strong> with either workbench vessel.</li>
              <li>Strike first: the rival answers <strong>swiftly and without warning</strong> — hesitate and their hand takes your prize. A wrong pick loses the round at once.</li>
              <li><strong>First to 5</strong> claims the duel.</li>
            </ol>
            <div className="mt-4 border border-[#7a5a30] bg-[#e8d5a8] p-3 text-xs leading-relaxed">
              <p className="font-bold uppercase tracking-widest">Worked example</p>
              <p className="mt-1">
                Workbench shows a <strong>Cinnabar Retort</strong> and a <strong>Verdigris Flask</strong>. Your shelf
                holds Flask, Alembic, Mortar, Retort, Crucible — the Retort and Flask are tainted by shape, the
                Cinnabar and Verdigris vessels by colour. Only the vessel with a third shape <em>and</em> a third
                colour survives: that is your pick.
              </p>
            </div>
            <p className="mt-3 text-xs text-[#5a3d22]">
              Controls: click / tap a vessel, or press <strong>1–5</strong>. <strong>Enter</strong> starts.
            </p>
            <button
              type="button"
              onClick={startMatch}
              autoFocus
              className="mt-5 w-full border-2 border-[#2a1c10] bg-[#d4a017] px-6 py-3 text-lg font-bold uppercase tracking-[0.2em] shadow-[0_4px_0_#2a1c10] transition hover:bg-[#e5b52a] active:translate-y-px"
            >
              Start Duel
            </button>
          </section>
        )}

        {/* mid-game rules overlay (pauses timer) */}
        {instructionsOpen && stage !== "briefing" && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="presentation" onMouseDown={() => setInstructionsOpen(false)}>
            <section
              className="max-h-full w-full max-w-md overflow-y-auto border-2 border-[#2a1c10] bg-[#f3e6c3] p-5"
              role="dialog"
              aria-modal="true"
              aria-label="Flask Flex rules"
              onMouseDown={(e) => e.stopPropagation()}
            >
              <h2 className="text-lg font-bold">How to duel</h2>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                <li>Both shelves hold the same 5 vessels.</li>
                <li>The workbench shows 2 vessels.</li>
                <li>Pick the one shelf vessel sharing neither shape nor colour with either of them.</li>
                <li>Beat the rival — wrong picks and slow hands lose the round.</li>
                <li>First to 5 rounds wins.</li>
              </ol>
              <button
                type="button"
                onClick={() => setInstructionsOpen(false)}
                className="mt-4 w-full border-2 border-[#2a1c10] bg-[#d4a017] px-4 py-2 text-sm font-bold uppercase tracking-widest shadow-[0_3px_0_#2a1c10]"
              >
                Back to the duel (Esc)
              </button>
            </section>
          </div>
        )}

        {/* end overlay */}
        {(stage === "won" || stage === "lost") && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
            <section
              className="w-full max-w-sm border-2 border-[#2a1c10] bg-[#f3e6c3] p-6 text-center"
              role="dialog"
              aria-modal="true"
              aria-label="duel result"
            >
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#7a5a30]">
                {stage === "won" ? "Victory" : "Defeat"}
              </p>
              <p className="mt-2 text-xl font-bold">
                {stage === "won" ? "Your craft prevails." : "The rival prevails."}
              </p>
              <p className="mt-1 text-sm">
                Final: you {playerScore} — {rivalScore} rival.
              </p>
              {!onComplete && (
                <p className="mt-2 text-xs italic text-[#5a3d22]">
                  Standalone practice table — the story will call this duel MG14.
                </p>
              )}
              <button
                type="button"
                onClick={startMatch}
                className="mt-4 w-full border-2 border-[#2a1c10] bg-[#d4a017] px-4 py-2 text-sm font-bold uppercase tracking-widest shadow-[0_3px_0_#2a1c10]"
              >
                Duel again (Enter)
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
