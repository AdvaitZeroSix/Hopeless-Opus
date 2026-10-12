import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { M14_ASSETS } from "./minigameAssets.js";
// backgroundNew.png and the rest below aren't in cloudinaryAssetMap.json yet,
// so they stay as local imports until a follow-up upload migrates them too.
import backgroundImage from "../assets/M14/backgroundNew.png";
import amethystFlaskImg from "../assets/M14/Amethyst_Flask.png";
import saffronAlembicImg from "../assets/M14/Saffron_Alembic.png";
import lapisMortarImg from "../assets/M14/Lapis_Mortar.png";
import verdigrisRetortImg from "../assets/M14/Verdigris_Retort.png";
import amethystCrucibleImg from "../assets/M14/Amethyst_Crucible.png";
import cinnabarFlaskImg from "../assets/M14/Cinnabar_Flask.png";
import verdigrisAlembicImg from "../assets/M14/Verdigris_Alembic.png";
import rivalHandImg from "../assets/M14/alchemisthand.png";
import playerHandImg from "../assets/M14/playerhand.png";

const saffronFlaskImg = M14_ASSETS.saffronFlask;
const lapisAlembicImg = M14_ASSETS.lapisAlembic;
const verdigrisMortarImg = M14_ASSETS.verdigrisMortar;
const amethystRetortImg = M14_ASSETS.amethystRetort;
const cinnabarCrucibleImg = M14_ASSETS.cinnabarCrucible;

// ---------------------------------------------------------------------------
// M14 — Flask Flex: The Alchemist's Duel (frontend prototype)
// Player vs computer race. Both shelves hold the same 5 apparatus in 5
// colours; 2 vessels appear in the middle. The single winning vessel shares
// NEITHER apparatus NOR colour with either centre vessel. Best of 5 rounds.
// Ancient alchemist theme: parchment background, wooden frames, brass plates,
// serif type. All texture via inline SVG feTurbulence — no image assets.
// ---------------------------------------------------------------------------

// Fixed shelf: the five painted vessels, identical on both sides every round.
const SHELF = [
  { apparatus: "flask", apparatusName: "Flask", colour: "amethyst", colourName: "Amethyst", img: amethystFlaskImg },
  { apparatus: "alembic", apparatusName: "Alembic", colour: "saffron", colourName: "Saffron", img: saffronAlembicImg },
  { apparatus: "mortar", apparatusName: "Mortar", colour: "lapis", colourName: "Lapis", img: lapisMortarImg },
  { apparatus: "retort", apparatusName: "Retort", colour: "verdigris", colourName: "Verdigris", img: verdigrisRetortImg },
  { apparatus: "crucible", apparatusName: "Crucible", colour: "cinnabar", colourName: "Cinnabar", img: cinnabarCrucibleImg },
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
// MG14 rules: timerSeconds 0 (no global clock), maxLives 5, maxHints 0.
// Match progress (round/scores) lives in sessionStorage; elapsed time derives
// from backend startedAt so reloads stay consistent with minimal hits:
// 1 GET status on mount, 1 POST start, POST retry-reset only on lost rounds,
// 1 POST complete at match end.
const STORAGE_KEY = "m14_duel_session";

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
const RIVAL_MIN_DELAY = 3.5;
const RIVAL_MAX_DELAY = 6.5;
const REVEAL_MS = 1600;
// How long the result card stays up before the story moves on by itself;
// Continue moves on immediately.
const END_SCREEN_MS = 8000;
const DEAL_MS = 600;

function shuffled(ids) {
  const next = [...ids];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

// Workbench vessels are painted too, so only apparatus/colour combos we have art
// for can appear there. Every pair of combos that leaves exactly one shelf
// vessel standing (no shared apparatus or colour) is a valid puzzle.
const CENTRE_ART = [
  ...SHELF,
  { apparatus: "flask", apparatusName: "Flask", colour: "saffron", colourName: "Saffron", img: saffronFlaskImg },
  { apparatus: "alembic", apparatusName: "Alembic", colour: "lapis", colourName: "Lapis", img: lapisAlembicImg },
  { apparatus: "mortar", apparatusName: "Mortar", colour: "verdigris", colourName: "Verdigris", img: verdigrisMortarImg },
  { apparatus: "retort", apparatusName: "Retort", colour: "amethyst", colourName: "Amethyst", img: amethystRetortImg },
  { apparatus: "crucible", apparatusName: "Crucible", colour: "amethyst", colourName: "Amethyst", img: amethystCrucibleImg },
  { apparatus: "flask", apparatusName: "Flask", colour: "cinnabar", colourName: "Cinnabar", img: cinnabarFlaskImg },
  { apparatus: "alembic", apparatusName: "Alembic", colour: "verdigris", colourName: "Verdigris", img: verdigrisAlembicImg },
];

const PUZZLES = [];
for (let i = 0; i < CENTRE_ART.length; i += 1) {
  for (let j = i + 1; j < CENTRE_ART.length; j += 1) {
    const pair = [CENTRE_ART[i], CENTRE_ART[j]];
    const survivors = SHELF.map((v, k) => k).filter((k) =>
      pair.every((c) => c.apparatus !== SHELF[k].apparatus && c.colour !== SHELF[k].colour),
    );
    if (survivors.length === 1) PUZZLES.push({ key: `${i}-${j}`, pair, solutionIndex: survivors[0] });
  }
}

// Deal a random valid puzzle, never repeating the previous round's.
function dealRound(prevKey) {
  const pool = PUZZLES.filter((p) => p.key !== prevKey);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const rivalDelay =
    RIVAL_MIN_DELAY + Math.random() * (RIVAL_MAX_DELAY - RIVAL_MIN_DELAY);
  return {
    key: pick.key,
    hand: SHELF.map((v) => ({ ...v })),
    centre: shuffled(pick.pair),
    solutionIndex: pick.solutionIndex,
    rivalDelay,
  };
}

// Fan a shelf along the table's rim: the rival's row arches over the top, the
// player's dips along the bottom. `side` is 1 for rival, -1 for player.
function arcStyle(i, side) {
  const t = i - 2;
  return { transform: `translateY(${side * t * t * 9}px) rotate(${side * t * 7}deg)` };
}

function colourOf(id) {
  return COLOURS.find((c) => c.id === id) ?? COLOURS[0];
}

// Rival's hand: drops from the top of the screen and presses the answer.
// Positioned by the duel board (fingertip lands on the target card); the
// `down` flip triggers the CSS descent. The fingertip sits at ~(53%, 97%) of
// the painted asset.
const RIVAL_HAND_W = 150;
const RIVAL_HAND_H = Math.round((RIVAL_HAND_W * 1425) / 1103);

function RivalHand({ x, y, down }) {
  return (
    <img
      src={rivalHandImg}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={RIVAL_HAND_W}
      height={RIVAL_HAND_H}
      className="pointer-events-none fixed left-0 top-0 z-40 transition-transform duration-[650ms] drop-shadow-[0_8px_8px_rgba(0,0,0,0.5)]"
      style={{
        transform: `translate(${x - RIVAL_HAND_W * 0.535}px, ${down ? y - RIVAL_HAND_H * 0.97 : -RIVAL_HAND_H - 40}px)`,
        transitionTimingFunction: "cubic-bezier(0.5, 0, 0.75, 0.4)",
      }}
    />
  );
}

// Player's hand: taps the picked vessel. Fingertip is at ~(26%, 18%) of the asset.
const PLAYER_HAND_W = 130;
const PLAYER_HAND_H = Math.round((PLAYER_HAND_W * 1197) / 1314);

function PlayerHand({ x, y }) {
  return (
    <img
      src={playerHandImg}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={PLAYER_HAND_W}
      height={PLAYER_HAND_H}
      className="pointer-events-none fixed left-0 top-0 z-40 drop-shadow-[0_8px_8px_rgba(0,0,0,0.5)]"
      style={{ transform: `translate(${x - PLAYER_HAND_W * 0.26}px, ${y - PLAYER_HAND_H * 0.18}px)` }}
    />
  );
}

function HeartIcon({ alive }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-4 w-4 ${alive ? "text-[#c1272d]" : "text-[#e8c87e]/25"}`} aria-hidden="true" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

function VesselCard({ vessel, onPick, disabled, state, index, mini }) {
  const ring =
    state === "correct"
      ? "drop-shadow-[0_0_14px_rgba(212,160,23,0.95)] scale-105"
      : state === "wrong"
        ? "drop-shadow-[0_0_14px_rgba(200,40,37,0.95)]"
        : state === "dim"
          ? "opacity-45"
          : "hover:scale-105";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick?.(index)}
      aria-label={vessel ? `${vessel.colourName} ${vessel.apparatusName}` : "vessel"}
      className={`flex flex-col items-center gap-0.5 px-1 py-1 transition active:translate-y-px disabled:cursor-default ${ring}`}
    >
      {vessel && (
        <img
          src={vessel.img}
          alt=""
          aria-hidden="true"
          draggable={false}
          width={mini ? 84 : 112}
          height={mini ? 84 : 112}
          className="pointer-events-none object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
        />
      )}
      <span className={`font-bold text-[#f3e6c3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${mini ? "text-xs" : "text-sm"}`}>
        {vessel ? vessel.apparatusName : ""}
      </span>
      <span className={`font-bold ${mini ? "text-[11px]" : "text-xs"}`} style={{ color: vessel ? colourOf(vessel.colour).hi : "#c9a86a" }}>
        {vessel ? vessel.colourName : ""}
      </span>
      {!mini && !disabled && (
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#c9a86a]">
          key {index + 1}
        </span>
      )}
    </button>
  );
}

export default function M14({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || "MG14";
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
  const [timeTakenSeconds, setTimeTakenSeconds] = useState(0);

  const [tap, setTap] = useState(null);

  const rivalRefs = useRef([]);
  const playerRefs = useRef([]);
  const rivalAtRef = useRef(null);
  const revealTimerRef = useRef(null);
  const strikeTimerRef = useRef(null);
  const sessionInitRef = useRef(false);
  const startedAtRef = useRef(null);
  const completeRef = useRef(false);

  const elapsedSeconds = useCallback(() => {
    if (!startedAtRef.current) return 0;
    return Math.max(0, Math.round((Date.now() - new Date(startedAtRef.current).getTime()) / 1000));
  }, []);

  const outcome = useMemo(() => {
    if (matchWon == null) return null;
    // retries = rounds lost (rivalScore); MG14 has maxHints 0.
    return { won: matchWon, retries: rivalScore, hintsUsed: 0, timeTakenSeconds };
  }, [matchWon, rivalScore, timeTakenSeconds]);

  useMinigameOutcome(outcome, onComplete, END_SCREEN_MS);

  // Every lost round costs one of the server's MG14 lives (maxLives 5), so
  // lives left mirror the rival's score.
  const livesLeft = Math.max(0, WINS_NEEDED - rivalScore);

  // Mount sync (1 GET): skip briefing when backend session exists, restore
  // match progress from sessionStorage, resume global elapsed from startedAt.
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;
    async function syncSession() {
      // Prefer loader-provided session (zero extra hits) when available.
      const preloaded = session?.startedAt ? session : null;
      const game = preloaded || (await api.get(`/minigames/status/${minigameId}`).then(({ data }) => data?.game).catch((err) => {
        console.warn("Could not sync minigame status from server:", err);
        return null;
      }));
      if (!game?.startedAt) return;
      startedAtRef.current = game.startedAt;
      onSessionUpdate?.(game);
      if (game.completed) {
        clearLocalSession();
        completeRef.current = true;
        setTimeTakenSeconds(game.timeTakenSeconds ?? elapsedSeconds());
        setPlayerScore(game.won ? WINS_NEEDED : 0);
        setRivalScore(game.retries ?? 0);
        setMatchWon(Boolean(game.won));
        setStage(game.won ? "won" : "lost");
        setRound(ROUNDS_PER_MATCH);
        return;
      }
      const saved = loadLocalSession();
      if (saved) {
        // Briefing already seen (backend startedAt exists) — resume directly.
        if (typeof saved.round === "number") setRound(saved.round);
        if (typeof saved.playerScore === "number") setPlayerScore(saved.playerScore);
        if (typeof saved.rivalScore === "number") setRivalScore(saved.rivalScore);
        if (saved.puzzle?.solutionIndex !== undefined && Array.isArray(saved.puzzle?.centre)) {
          setPuzzle(saved.puzzle);
        } else {
          setPuzzle(dealRound());
        }
        setSecondsLeft(ROUND_SECONDS);
        setStage("dealing");
        window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
      } else if (game.retries > 0 || game.hintsUsed > 0) {
        // Backend session exists but no local snapshot (e.g. other device):
        // skip briefing, resume scores from server, deal fresh round.
        setRivalScore(game.retries ?? 0);
        setPuzzle(dealRound());
        setSecondsLeft(ROUND_SECONDS);
        setStage("dealing");
        window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
      }
      // Else: fresh backend row but Start never pressed locally — keep briefing.
    }
    syncSession();
  }, [minigameId, session, elapsedSeconds, onSessionUpdate]);

  // Persist frontend match state every change (no backend hits while playing).
  useEffect(() => {
    if (stage === "briefing" || stage === "won" || stage === "lost") return;
    saveLocalSession({ round, playerScore, rivalScore, puzzle });
  }, [stage, round, playerScore, rivalScore, puzzle]);

  const finishMatch = useCallback(async (pScore, rScore) => {
    if (completeRef.current) return;
    completeRef.current = true;
    const won = pScore > rScore;
    const taken = elapsedSeconds();
    setTimeTakenSeconds(taken);
    clearLocalSession();
    try {
      const { data } = await api.post("/minigames/complete", {
        minigameId,
        won,
        retries: rScore,
        hintsUsed: 0,
        timeTakenSeconds: taken,
      });
      onSessionUpdate?.(data?.game);
    } catch (err) {
      console.warn("Could not record match result on server:", err);
    }
    setMatchWon(won);
    setStage(won ? "won" : "lost");
  }, [elapsedSeconds, minigameId, onSessionUpdate]);

  const startMatch = useCallback(async () => {
    // One attempt per game: a finished match (won or lost) is already
    // recorded on the server, and a replay could never count. The session
    // check covers the mount race before async sync resolves.
    if (matchWon != null) return;
    if (session?.completed) return;
    window.clearTimeout(strikeTimerRef.current);
    setStrike(null);
    setTap(null);
    setRound(1);
    setPlayerScore(0);
    setRivalScore(0);
    setMatchWon(null);
    completeRef.current = false;
    setLastResult(null);
    setSelection(null);
    setRivalStruck(false);
    setPuzzle(dealRound());
    setSecondsLeft(ROUND_SECONDS);
    try {
      const { data } = await api.post("/minigames/start", { minigameId });
      if (data?.game?.startedAt) startedAtRef.current = data.game.startedAt;
      else if (!startedAtRef.current) startedAtRef.current = new Date().toISOString();
      if (data?.game) onSessionUpdate?.(data.game);
    } catch (err) {
      console.warn("Could not start minigame on server:", err);
      if (!startedAtRef.current) startedAtRef.current = new Date().toISOString();
    }
    saveLocalSession({ round: 1, playerScore: 0, rivalScore: 0, puzzle: null });
    setStage("dealing");
    window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
  }, [minigameId, onSessionUpdate, matchWon, session]);

  const resolveRound = useCallback(
    (result, picked) => {
      if (result === "player-correct") {
        setPlayerScore((v) => v + 1);
      } else {
        setRivalScore((v) => v + 1);
        // Lost round = 1 retry + 1 life (fire-and-forget, minimal hits).
        api.post("/minigames/retry-reset", { minigameId, deductLife: true }).then(({ data }) => {
          onSessionUpdate?.({ retries: data?.retries, livesLeft: data?.livesLeft });
        }).catch((err) => {
          console.warn("Could not record retry on server:", err);
        });
      }
      setLastResult(result);
      if (picked != null) setSelection(picked);
      if (result === "rival-first" || result === "timeout") setRivalStruck(true);
      setStage("reveal");
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = window.setTimeout(() => {
        const pScore = result === "player-correct" ? playerScore + 1 : playerScore;
        const rScore = result === "player-correct" ? rivalScore : rivalScore + 1;
        if (pScore >= WINS_NEEDED || rScore >= WINS_NEEDED || round >= ROUNDS_PER_MATCH) {
          finishMatch(pScore, rScore);
          return;
        }
        setRound(round + 1);
        setPuzzle(dealRound(puzzle?.key));
        setSecondsLeft(ROUND_SECONDS);
        setSelection(null);
        setTap(null);
        setRivalStruck(false);
        setLastResult(null);
        setStage("dealing");
        window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
      }, REVEAL_MS);
    },
    [playerScore, rivalScore, round, puzzle, finishMatch, minigameId, onSessionUpdate],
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
      const el = playerRefs.current[index];
      if (el) {
        const r = el.getBoundingClientRect();
        setTap({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }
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

  // Closing the rules mid-round deals a fresh puzzle: the hidden timer paused
  // while the rules were open, so keeping the old vessels would let a player
  // pause to solve them at leisure.
  const closeRules = useCallback(() => {
    setInstructionsOpen(false);
    if (stage !== "answering" || !puzzle) return;
    setPuzzle(dealRound(puzzle.key));
    setSecondsLeft(ROUND_SECONDS);
    setStage("dealing");
    window.setTimeout(() => setStage((s) => (s === "dealing" ? "answering" : s)), DEAL_MS);
  }, [stage, puzzle]);

  // Keyboard: 1-5 pick, Enter starts, Esc toggles instructions.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (instructionsOpen) closeRules();
        else if (stage !== "briefing" && stage !== "won" && stage !== "lost") setInstructionsOpen(true);
      } else if (e.key === "Enter" && stage === "briefing") {
        startMatch();
      } else if (stage === "answering" && !instructionsOpen && ["1", "2", "3", "4", "5"].includes(e.key)) {
        pick(Number(e.key) - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, pick, startMatch, instructionsOpen, closeRules]);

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

  // Synchronous lock for the briefing screen: covers the async mount-sync
  // window where matchWon is still null but the loader session already ended.
  const finishedLocked = matchWon != null || session?.completed;

  return (
    <main className="relative h-svh overflow-hidden bg-[#241407] font-serif text-[#2a1c10]">
      {/* painted alchemist-desk backdrop */}
      <img
        src={backgroundImage}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      <div className="relative mx-auto flex h-svh w-full max-w-5xl flex-col justify-center gap-3 p-4 sm:p-6">
        {/* slim duel strip — score only, no title, no clock */}
        <div className="flex items-center justify-between gap-2 border-2 border-[#2a1c10] bg-[#3a2412] px-4 py-2 shadow-[0_4px_0_#1c1108]">
          <p className="text-sm font-bold tracking-[0.15em] text-[#e8c87e]">
            Duel {Math.min(round, ROUNDS_PER_MATCH)} · First to {WINS_NEEDED}
          </p>
          <div className="flex items-center gap-3">
            <p className="text-sm font-bold text-[#c9a86a]">
              You {playerScore} — {rivalScore} Rival
            </p>
            <div className="flex items-center gap-0.5" role="img" aria-label={`${livesLeft} of ${WINS_NEEDED} lives left`}>
              {Array.from({ length: WINS_NEEDED }, (_, i) => (
                <HeartIcon key={i} alive={i < livesLeft} />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => stage !== "briefing" && stage !== "won" && stage !== "lost" && setInstructionsOpen(true)}
            className="border border-[#e8c87e] bg-[#1c1108] px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#e8c87e] hover:bg-[#2a1a0c]"
          >
            Rules
          </button>
        </div>

        {stage !== "briefing" && puzzle && (
          <>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-between py-2">
              {/* rival's side of the table (top) */}
              <div className="flex flex-col items-center gap-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e8c87e] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  {rivalStruck ? "Rival alchemist — answered!" : "Rival alchemist"}
                </p>
                <div className="flex flex-nowrap justify-center gap-2">
                  {puzzle.hand.map((v, i) => (
                    <div
                      key={v.apparatus}
                      ref={(el) => {
                        rivalRefs.current[i] = el;
                      }}
                      style={arcStyle(i, 1)}
                      className={
                        (stage === "reveal" || stage === "strike") && i === puzzle.solutionIndex
                          ? "animate-pulse"
                          : rivalStruck
                            ? ""
                            : "opacity-90"
                      }
                    >
                      <VesselCard vessel={v} mini disabled state={stage === "reveal" ? cardState(i) : null} index={i} />
                    </div>
                  ))}
                </div>
              </div>

              {/* centre of the table */}
              <div className="flex flex-col items-center gap-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e8c87e] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  Find what matches neither
                </p>
                <div className="flex items-center justify-center gap-10">
                  {puzzle.centre.map((v, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <img
                        src={v.img}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        width={128}
                        height={128}
                        className="pointer-events-none object-contain drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]"
                      />
                      <span className="text-sm font-bold text-[#f3e6c3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{v.apparatusName}</span>
                      <span className="text-xs font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" style={{ color: colourOf(v.colour).hi }}>{v.colourName}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* player's side of the table (bottom) */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex flex-nowrap justify-center gap-2" role="group" aria-label="your vessels">
                  {puzzle.hand.map((v, i) => (
                    <div
                      key={v.apparatus}
                      ref={(el) => {
                        playerRefs.current[i] = el;
                      }}
                      style={arcStyle(i, -1)}
                    >
                      <VesselCard
                        vessel={v}
                        index={i}
                        onPick={pick}
                        disabled={stage !== "answering"}
                        state={cardState(i)}
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#e8c87e] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                  Your vessels — pick one
                </p>
              </div>
            </div>

            <p aria-live="polite" className="min-h-6 text-center text-sm font-bold text-[#f3e6c3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              {stage === "answering" && "Study the workbench — strike before the rival does."}
              {stage === "dealing" && "Dealing the vessels…"}
              {stage === "strike" && "The rival's hand descends…"}
              {stage === "reveal" && lastResult === "player-correct" && "Your tincture is pure. Round won."}
              {stage === "reveal" && lastResult === "player-wrong" && "A flawed mixture! The round slips away — you lose a life."}
              {stage === "reveal" && lastResult === "rival-first" && "The rival alchemist struck first — you lose a life."}
              {stage === "reveal" && lastResult === "timeout" && "Too slow — the vapours escape, and you lose a life."}
              {(stage === "won" || stage === "lost") &&
                (matchWon ? "The guild bows to your craft. Victory!" : "The rival claims the philosopher's favour.")}
            </p>
          </>
        )}

        {/* the rival hand, striking from above */}
        {strike && strike.x != null && (
          <RivalHand x={strike.x} y={strike.y} down={strike.down} />
        )}

        {/* the player's hand, tapping the picked vessel */}
        {tap && <PlayerHand x={tap.x} y={tap.y} />}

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
              <li><strong>First to 5</strong> claims the duel. Each round you lose costs one of your <strong>5 lives</strong> (the hearts in the top bar).</li>
              <li>Reopen the rules any time with <strong>Rules</strong> or <strong>Esc</strong>. The rival waits while they are open, but closing them deals a fresh round.</li>
            </ol>
            <div className="mt-4 border border-[#7a5a30] bg-[#e8d5a8] p-3 text-xs leading-relaxed">
              <p className="font-bold uppercase tracking-widest">Worked example</p>
              <p className="mt-1">
                Workbench shows a <strong>Cinnabar Flask</strong> and a <strong>Verdigris Alembic</strong>. On your
                shelf the Amethyst Flask and Saffron Alembic are out by shape, and the Cinnabar Crucible and
                Verdigris Retort are out by colour. Only the <strong>Lapis Mortar</strong> shares neither shape nor
                colour with the workbench: that is your pick.
              </p>
            </div>
            <p className="mt-3 text-xs text-[#5a3d22]">
              Controls: click / tap a vessel, or press <strong>1–5</strong>. <strong>Enter</strong> starts.
            </p>
            <button
              type="button"
              onClick={startMatch}
              autoFocus
              disabled={Boolean(finishedLocked)}
              className="mt-5 w-full border-2 border-[#2a1c10] bg-[#d4a017] px-6 py-3 text-lg font-bold uppercase tracking-[0.2em] shadow-[0_4px_0_#2a1c10] transition hover:bg-[#e5b52a] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              Start Duel
            </button>
          </section>
        )}

        {/* mid-game rules overlay (pauses timer) */}
        {instructionsOpen && stage !== "briefing" && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4 backdrop-blur-md" role="presentation" onMouseDown={closeRules}>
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
                <li>Beat the rival — wrong picks and slow hands lose the round and one of your 5 lives.</li>
                <li>First to 5 rounds wins.</li>
              </ol>
              <p className="mt-2 text-xs italic text-[#5a3d22]">The rival waits while these rules are open. Closing them deals a fresh round.</p>
              <button
                type="button"
                onClick={closeRules}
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
              <button
                type="button"
                autoFocus
                onClick={() => onComplete?.(outcome)}
                className="mt-4 w-full border-2 border-[#2a1c10] bg-[#d4a017] px-4 py-2 text-sm font-bold uppercase tracking-widest shadow-[0_3px_0_#2a1c10]"
              >
                Continue
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
