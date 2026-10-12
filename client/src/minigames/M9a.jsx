import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { api } from "../lib/api.js";
import { Check, Heart, Info, RotateCcw, Sparkles, X, Orbit } from "lucide-react";
import { M9A_ASSETS } from "./minigameAssets.js";

const {
  woodBackground,
  timeCard,
  knowledgeCard,
  powerCard,
  chaosCard,
  destinyCard,
  materialCard,
  teachingBack,
  chosenFrame,
  panelFrame,
} = M9A_ASSETS;

const CARDS = [
  {
    id: "time",
    numeral: "II",
    label: "Time",
    teaching: "Exactly two of Material, Time and Knowledge are true.",
    image: timeCard,
  },
  {
    id: "knowledge",
    numeral: "I",
    label: "Knowledge",
    teaching: "Exactly one of Power, Knowledge and Time is true.",
    image: knowledgeCard,
  },
  {
    id: "material",
    numeral: "V",
    label: "Material",
    teaching: "Time and Chaos share the same truth.",
    image: materialCard,
  },
  {
    id: "chaos",
    numeral: "VI",
    label: "Chaos",
    teaching: "Knowledge, Destiny and Power are all true.",
    image: chaosCard,
  },
  {
    id: "power",
    numeral: "IV",
    label: "Power",
    teaching: "Exactly one of Material, Time and Chaos is true.",
    image: powerCard,
  },
  {
    id: "destiny",
    numeral: "III",
    label: "Destiny",
    teaching: "Material and Knowledge share the same truth.",
    image: destinyCard,
  },
];

const CARD_PAIRS = [CARDS.slice(0, 2), CARDS.slice(2, 4), CARDS.slice(4, 6)];

const INSTRUCTIONS = [
  "Press the node after each pair to reveal its two teachings. Opening another node closes the previous pair.",
  "Drag or tap three principle cards into the answer box. Opening their teachings is optional; Check works either way.",
  "Four teachings speak truth and two speak falsehood.",
  "Use their claims to determine the three true principles, then press Check.",
  "You have three lives. Redo your selection freely before checking again.",
];

const WINNING_PRINCIPLES = new Set(["knowledge", "power", "material"]);
const MAX_LIVES = 3;
const FALLBACK_MINIGAME_ID = "MG9A";
const DEFAULT_DURATION = 300;
const STORAGE_KEY = "m9a_cardinal_session";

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

const PAGE_CLASS = "relative isolate min-h-svh overflow-x-hidden bg-[#3b210f] bg-cover bg-center bg-fixed font-['Cinzel',Georgia,serif] text-[#f4e7c2]";
const PRIMARY_BUTTON_CLASS = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#d5a45d] bg-[linear-gradient(180deg,#d8ad6a,#a76e32)] px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#171008] shadow-[inset_0_1px_#f6d79b,0_0.55rem_1.5rem_#0008] transition-[transform,filter,opacity] duration-150 hover:not-disabled:-translate-y-0.5 hover:not-disabled:brightness-110 disabled:cursor-not-allowed disabled:opacity-35";
const PANEL_CLASS = "relative box-border w-full max-w-[46rem] bg-[#02070b] bg-[length:100%_100%] bg-center bg-no-repeat p-[clamp(2.6rem,7vw,5rem)] text-center shadow-[0_2rem_6rem_#000c]";
const WOOD_BACKGROUND_STYLE = { backgroundImage: `url(${woodBackground})` };
const PANEL_BACKGROUND_STYLE = { backgroundImage: `url(${panelFrame})` };

function SceneDecor() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,transparent_0,transparent_35%,#1209008f_100%)]" />
      <div className="absolute inset-0 bg-black/20 mix-blend-multiply" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#e5af5522,transparent_65%)]" />
      <div className="absolute inset-x-[10%] top-[8%] h-px bg-[linear-gradient(90deg,transparent,#d7b96855,transparent)]" />
    </div>
  );
}

function PrincipleCard({
  card,
  flipped = false,
  inSelection = false,
  chosen = false,
  pairIndex,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onChoose,
}) {
  const cardRef = useRef(null);
  const tiltRef = useRef(null);
  const glowRef = useRef(null);
  const hoverTweens = useRef([]);

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(tiltRef.current,
        { y: 22, rotationX: -12, scale: 0.94, opacity: 0 },
        { y: 0, rotationX: 0, scale: 1, opacity: 1, duration: 0.65, ease: "power3.out" },
      );
    });
    return () => {
      media.revert();
      hoverTweens.current.forEach((tween) => tween.kill());
    };
  }, []);

  const tiltCard = (event) => {
    onPointerMove?.(event);
    if (event.pointerType !== "mouse" || inSelection || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = cardRef.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    hoverTweens.current.forEach((tween) => tween.kill());
    hoverTweens.current = [
      gsap.to(tiltRef.current, { rotationY: x * 14, rotationX: -y * 12, y: -5, scale: 1.025, duration: 0.3, ease: "power2.out", overwrite: true }),
      gsap.to(glowRef.current, { opacity: 0.55, x: x * 12, y: y * 12, duration: 0.3, overwrite: true }),
    ];
  };

  const settleCard = () => {
    hoverTweens.current.forEach((tween) => tween.kill());
    hoverTweens.current = [
      gsap.to(tiltRef.current, { rotationX: 0, rotationY: 0, y: 0, scale: 1, duration: 0.5, ease: "power3.out", overwrite: true }),
      gsap.to(glowRef.current, { opacity: 0, x: 0, y: 0, duration: 0.35, overwrite: true }),
    ];
  };

  return (
    <button
      ref={cardRef}
      className={`relative touch-none border-0 bg-transparent p-0 text-inherit [perspective:85rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3d996] ${inSelection ? "h-full w-full" : "aspect-[2/3] w-full cursor-grab active:cursor-grabbing"}`}
      type="button"
      disabled={inSelection}
      data-source-card={inSelection ? undefined : card.id}
      data-pair-index={inSelection ? undefined : pairIndex}
      aria-label={inSelection
        ? `${card.label}, chosen principle.`
        : `${card.label} principle card.${flipped ? ` Teaching: ${card.teaching}` : ""}${chosen ? " Already chosen." : " Tap to place it or drag it into the answer box."}`}
      onClick={onChoose}
      onPointerDown={onPointerDown}
      onPointerMove={tiltCard}
      onPointerLeave={settleCard}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <span ref={tiltRef} className="absolute inset-0 [transform-style:preserve-3d]">
        <span data-card-flipper className="absolute inset-0 rounded-md shadow-[0_1rem_1.8rem_#000b,0_0_0_1px_#d7b96844] [transform-style:preserve-3d]">
          <span className="absolute inset-0 overflow-hidden rounded-md [backface-visibility:hidden] [transform:translateZ(1px)]" aria-hidden={flipped}>
            <img className="size-full object-cover" src={card.image} alt="" draggable="false" />
            <span className="pointer-events-none absolute inset-0 rounded-md border border-[#f3d99644] shadow-[inset_0_0_0_2px_#0b0907aa]" />
          </span>
          {!inSelection && (
            <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-md bg-[#100d09] text-[#ead2a1] [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(1px)]" aria-hidden={!flipped}>
              <img className="absolute inset-0 size-full object-cover" src={teachingBack} alt="" draggable="false" />
              {flipped && (
                <span data-teaching={card.id} className="relative mx-[5%] flex max-h-[90%] w-[90%] flex-col items-center gap-2 rounded-sm border border-[#d7b9683d] bg-[#080604e6] px-[6%] py-[8%] text-center shadow-[0_0_1.5rem_#000]">
                  <span className="w-full border-b border-[#c9955155] pb-1.5 text-[clamp(0.65rem,0.95vw,0.85rem)] font-bold uppercase tracking-[0.04em] text-[#f3d996]">{card.label}</span>
                  <span className="font-serif text-[clamp(0.75rem,1.05vw,0.95rem)] font-medium leading-[1.24] text-[#f7e6c4]">{card.teaching}</span>
                </span>
              )}
            </span>
          )}
        </span>
        <span ref={glowRef} className="pointer-events-none absolute inset-0 rounded-md bg-[radial-gradient(ellipse_at_25%_10%,#fff3c277,transparent_65%)] opacity-0 mix-blend-screen [transform:translateZ(3px)]" aria-hidden="true" />
      </span>
      {chosen && !inSelection && <span className="pointer-events-none absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full border border-[#f8e4ac] bg-[#a77538] text-[#fff4d9] shadow-[0_3px_12px_#000a]" aria-hidden="true"><Check className="size-3.5" /></span>}
    </button>
  );
}

function PairCardBank({ activePair, selected, onRevealPair, onChoose, onDragStart, onDragMove, onDragEnd, onDragCancel }) {
  const bankRef = useRef(null);

  useLayoutEffect(() => {
    const cards = [...bankRef.current.querySelectorAll("[data-source-card]")];
    const opening = cards.filter((card) => Number(card.dataset.pairIndex) === activePair).map((card) => card.querySelector("[data-card-flipper]"));
    const closing = cards.filter((card) => Number(card.dataset.pairIndex) !== activePair).map((card) => card.querySelector("[data-card-flipper]"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Close the old pair before turning the next one; no third teaching is exposed.
    const timeline = gsap.timeline();
    timeline.to(closing, { rotationY: 0, duration: reducedMotion ? 0 : 0.3, ease: "power2.inOut", overwrite: true });
    if (opening.length) timeline.to(opening, { rotationY: 180, duration: reducedMotion ? 0 : 0.65, stagger: reducedMotion ? 0 : 0.075, ease: "power3.inOut", overwrite: true });
    return () => timeline.kill();
  }, [activePair]);

  return (
    <section ref={bankRef} className="mx-auto grid w-full max-w-[68rem] grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3" aria-label="Principle card pairs">
      {CARD_PAIRS.map((pair, pairIndex) => (
        <div key={pairIndex} className={`relative grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.6rem] items-center gap-2 rounded-lg border px-3 py-2.5 transition-[border-color,box-shadow,background] duration-300 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.3rem] sm:px-2.5 ${activePair === pairIndex ? "border-[#deb67b99] bg-[#251a10c7] shadow-[inset_0_0_30px_#d7b96816,0_8px_30px_#0007]" : "border-[#ad834d44] bg-[#09070470] shadow-[0_8px_20px_#0005]"}`}>
          {pair.map((card) => (
            <div className="mx-auto w-[clamp(5.4rem,23vw,6.5rem)] sm:w-full sm:max-w-[8rem]" key={card.id}>
              <PrincipleCard card={card} pairIndex={pairIndex} flipped={activePair === pairIndex} chosen={selected.includes(card.id)} onChoose={() => onChoose(card.id)} onPointerDown={(event) => onDragStart(event, card.id)} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragCancel} />
            </div>
          ))}
          <button type="button" onClick={() => onRevealPair(pairIndex)} aria-label={`Node ${pairIndex + 1}: ${pair.map((card) => card.label).join(" and ")}`} aria-pressed={activePair === pairIndex} className={`group relative grid size-10 cursor-pointer place-items-center rounded-full border transition-[color,border-color,box-shadow,transform] duration-300 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f3d996] sm:size-9 ${activePair === pairIndex ? "border-[#f4d89f] bg-[#a4783e] text-[#fff3d6] shadow-[0_0_22px_#e6b96866,inset_0_0_12px_#f3d99633]" : "border-[#bd925699] bg-[#100d09] text-[#cfa76c] shadow-[0_4px_12px_#0009] hover:border-[#f4d89f] hover:text-[#fff3d6]"}`}>
            <Orbit className="absolute size-8 opacity-50 transition-transform duration-700 group-hover:rotate-90" aria-hidden="true" />
            <span className="relative text-[0.65rem] font-bold">{["I", "II", "III"][pairIndex]}</span>
          </button>
        </div>
      ))}
    </section>
  );
}

function InstructionsScreen({ onStart }) {
  return (
    <main className={`${PAGE_CLASS} grid place-items-center p-[clamp(1rem,4vw,3rem)]`} style={WOOD_BACKGROUND_STYLE}>
      <SceneDecor />
      <section className={PANEL_CLASS} style={PANEL_BACKGROUND_STYLE} aria-labelledby="m9a-title">
        <div className="mx-auto my-4 grid size-[4.4rem] place-items-center rounded-full border border-[#d7b968] bg-[radial-gradient(circle,#6c552c99,#151520_68%)] text-xl font-bold text-[#f0d68d] shadow-[0_0_0_0.3rem_#d7b96812,0_0_2.5rem_#d7b96826]" aria-hidden="true">VI</div>
        <h1 id="m9a-title" className="sr-only">Instructions</h1>
        <p className="mx-auto max-w-lg font-serif leading-7 text-[#b9ab8c]">
          Six principles guard the way. Their teachings reveal which of them can be trusted.
        </p>

        <ol className="my-8 grid list-none gap-3 p-0 text-left">
          {INSTRUCTIONS.map((instruction, index) => (
            <li className="relative min-h-8 pl-12 font-serif leading-6 text-[#ded4bc]" key={instruction}>
              <span className="absolute -top-0.5 left-0 grid size-8 place-items-center rounded-full border border-[#d7b96855] font-['Cinzel',Georgia,serif] text-[0.68rem] font-bold text-[#f0d68d]" aria-hidden="true">
                {["I", "II", "III", "IV", "V"][index]}
              </span>
              {instruction}
            </li>
          ))}
        </ol>

        <button className={PRIMARY_BUTTON_CLASS} type="button" onClick={onStart}>
          Begin the Trial
        </button>
      </section>
    </main>
  );
}

function EndScreen({ result, onRestart, onContinue }) {
  const solved = result === "solved";

  return (
    <main className={`${PAGE_CLASS} grid place-items-center p-[clamp(1rem,4vw,3rem)]`} style={WOOD_BACKGROUND_STYLE}>
      <SceneDecor />
      <section className={`${PANEL_CLASS} py-[clamp(3.5rem,8vw,6rem)] ${solved ? "shadow-[0_2rem_6rem_#000b,0_0_4rem_#d7b96830]" : ""}`} style={PANEL_BACKGROUND_STYLE} aria-live="polite">
        <div className={`mx-auto mb-4 grid size-[4.4rem] place-items-center rounded-full border bg-[radial-gradient(circle,#6c552c99,#151520_68%)] text-[#f0d68d] ${solved ? "border-[#d7b968] shadow-[0_0_0_0.3rem_#d7b96812,0_0_2.5rem_#d7b96826]" : "border-[#9c4b52] text-3xl text-[#e7a2a7] shadow-[0_0_0_0.3rem_#9c4b5212,0_0_2.5rem_#9c4b5226]"}`} aria-hidden="true">
          {solved ? <Sparkles className="size-7" /> : "×"}
        </div>
        <p className="m-0 text-[0.72rem] font-bold uppercase tracking-[0.24em] text-[#d7b968]">{solved ? "The teachings align" : "The trial is sealed"}</p>
        <h1 className="my-3 text-[clamp(1.8rem,6vw,3.1rem)] font-normal tracking-[0.04em] text-[#fff6df]">{solved ? "The Way Opens" : "Game Over"}</h1>
        <p className="mx-auto max-w-lg font-serif leading-7 text-[#b9ab8c]">
          {solved
            ? "Knowledge, Power, and Material endure. The hidden passage answers your wisdom."
            : "All three hearts have faded. Return to the teachings and try the trial anew."}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button className={PRIMARY_BUTTON_CLASS} type="button" onClick={onContinue}>
            Continue
          </button>
          <button
            className="inline-flex min-w-[170px] cursor-pointer items-center justify-center rounded-full border border-[#d7b96866] bg-[#090704d9] px-6 py-3 font-bold text-xs uppercase tracking-wider text-[#d7b968] hover:bg-[#d7b96822]"
            type="button"
            onClick={onRestart}
          >
            {solved ? "Read Again" : "Try Again"}
          </button>
        </div>
      </section>
    </main>
  );
}

function M9a({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || FALLBACK_MINIGAME_ID;
  // Server-authoritative clock: remaining time derives from backend startedAt,
  // so a reload resumes the same countdown with zero extra backend hits.
  const duration = session?.timerSeconds || DEFAULT_DURATION;
  const computeRemaining = () =>
    session?.startedAt
      ? Math.max(
          0,
          duration -
            Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000),
        )
      : duration;
  const alreadyCompleted = session?.completed === true;

  const [screen, setScreen] = useState(() => {
    if (alreadyCompleted) return session?.won ? "solved" : "gameover";
    if (session?.startedAt && computeRemaining() <= 0) return "gameover";
    // Instructions show only on first visit: a saved local session means the
    // player already began this backend session, so skip straight to the game.
    const saved = loadLocalSession();
    if (saved?.started && session?.startedAt) return "game";
    return "instructions";
  });
  const [lives, setLives] = useState(session?.livesLeft ?? MAX_LIVES);
  const [retries, setRetries] = useState(session?.retries ?? 0);
  const [secondsLeft, setSecondsLeft] = useState(computeRemaining);
  const [selected, setSelected] = useState(() => loadLocalSession()?.selected ?? []);
  const [readCards, setReadCards] = useState(
    () => new Set(loadLocalSession()?.readCards ?? []),
  );
  const [activePair, setActivePair] = useState(() => loadLocalSession()?.activePair ?? null);
  const [feedback, setFeedback] = useState("");
  const [attemptLocked, setAttemptLocked] = useState(false);
  const [dragGhost, setDragGhost] = useState(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const pointerDrag = useRef(null);
  const suppressClick = useRef(null);
  const handleLoseRef = useRef(alreadyCompleted);
  const checkInProgress = useRef(false);
  const stageRef = useRef(null);

  useLayoutEffect(() => {
    if (screen !== "game") return undefined;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo("[data-m9a-section]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.1, ease: "power3.out" });
    }, stageRef);
    return () => media.revert();
  }, [screen]);

  // Persist lightweight puzzle interaction only (selection/reveals). Lives,
  // retries and the clock re-sync from the backend session on reload.
  useEffect(() => {
    if (screen === "game") {
      saveLocalSession({ started: true, selected, readCards: [...readCards], activePair });
    }
  }, [screen, selected, readCards, activePair]);

  useEffect(() => {
    if (screen !== "game") return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setScreen("gameover");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [screen]);

  const timeTakenSeconds = Math.max(0, duration - secondsLeft);
  const outcome =
    screen === "solved"
      ? { won: true, retries, hintsUsed: 0, timeTakenSeconds }
      : screen === "gameover"
        ? { won: false, retries, hintsUsed: 0, timeTakenSeconds }
        : null;

  useMinigameOutcome(outcome, onComplete);

  // Loss is recorded on the server exactly once (guarded for reloads, where
  // the backend session is already completed).
  useEffect(() => {
    if (screen !== "gameover" || handleLoseRef.current) return;
    handleLoseRef.current = true;
    clearLocalSession();
    api
      .post("/minigames/complete", { minigameId, won: false })
      .catch((err) => {
        console.warn("Could not record M9A loss on server:", err);
      });
  }, [screen, minigameId]);

  const handleWin = async () => {
    clearLocalSession();
    try {
      await api.post("/minigames/complete", { minigameId, won: true });
    } catch (err) {
      console.warn("Could not record M9A win on server:", err);
    }
    setScreen("solved");
  };

  const handleContinue = (didWin) => {
    if (onComplete) {
      onComplete({
        success: didWin,
        retries,
        hintsUsed: 0,
        timeTakenSeconds,
      });
    } else {
      window.location.href = "/m9b";
    }
  };

  const selectedCards = selected.map((id) => CARDS.find((card) => card.id === id));
  const selectionFull = selected.length === 3;
  const canCheck = selectionFull && !attemptLocked;

  const resetRound = (resetReading = false) => {
    setSelected([]);
    if (resetReading === true) {
      setReadCards(new Set());
      setActivePair(null);
    }
    setFeedback("");
    setAttemptLocked(false);
    setDragGhost(null);
    pointerDrag.current = null;
  };

  const startGame = () => {
    // Backend session is already owned by MinigameLoader (POST /start on
    // mount), so Begin only resumes the server clock — no extra backend hit.
    setLives(session?.livesLeft ?? MAX_LIVES);
    setRetries(session?.retries ?? 0);
    setSecondsLeft(computeRemaining());
    resetRound(true);
    setShowInstructions(false);
    saveLocalSession({ started: true, selected: [], readCards: [], activePair: null });
    setScreen("game");
  };

  const restartFromInstructions = () => {
    setLives(session?.livesLeft ?? MAX_LIVES);
    setRetries(session?.retries ?? 0);
    setSecondsLeft(computeRemaining());
    resetRound(true);
    setShowInstructions(false);
    setScreen("instructions");
  };

  const addCard = (cardId) => {
    if (!cardId || selected.includes(cardId) || selectionFull || attemptLocked) return;
    setSelected((current) => [...current, cardId]);
    setFeedback("");
  };

  const chooseSourceCard = (cardId) => {
    if (suppressClick.current === cardId) {
      suppressClick.current = null;
      return;
    }
    addCard(cardId);
  };

  const revealPair = (pairIndex) => {
    setActivePair((current) => current === pairIndex ? null : pairIndex);
    setReadCards((current) => new Set([...current, ...CARD_PAIRS[pairIndex].map((card) => card.id)]));
  };

  const beginPointerDrag = (event, cardId) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (selectionFull || attemptLocked) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerDrag.current = {
      cardId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
    };
  };

  const movePointerDrag = (event) => {
    const drag = pointerDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (!drag.dragging && distance < 8) return;
    drag.dragging = true;
    event.preventDefault();
    setDragGhost({ cardId: drag.cardId, x: event.clientX, y: event.clientY });
  };

  const finishPointerDrag = (event) => {
    const drag = pointerDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (drag.dragging) {
      const dropTarget = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-m9a-drop-zone]");
      suppressClick.current = drag.cardId;
      if (dropTarget) addCard(drag.cardId);
    }

    pointerDrag.current = null;
    setDragGhost(null);
  };

  const cancelPointerDrag = () => {
    pointerDrag.current = null;
    setDragGhost(null);
  };

  const checkAnswer = async () => {
    if (checkInProgress.current) return;
    if (attemptLocked) {
      setFeedback("Press Redo to choose a new set before checking again.");
      return;
    }
    if (!selectionFull) {
      setFeedback("Place three principle cards in the answer box before checking.");
      return;
    }
    checkInProgress.current = true;
    try {
      const correct = selected.every((id) => WINNING_PRINCIPLES.has(id));

      if (correct) {
        await handleWin();
        return;
      }

      const nextLives = Math.max(0, lives - 1);
      const nextRetries = retries + 1;
      setLives(nextLives);
      setRetries(nextRetries);
      onSessionUpdate?.({ retries: nextRetries, livesLeft: nextLives });
      setAttemptLocked(true);
      setFeedback("The teachings resist this answer. One heart has faded—redo your selection.");
      try {
        const { data } = await api.post("/minigames/retry-reset", {
          minigameId,
          deductLife: true,
        });
        if (data?.retries !== undefined) setRetries(data.retries);
        if (data?.livesLeft !== undefined) setLives(data.livesLeft);
        onSessionUpdate?.({
          retries: data?.retries ?? nextRetries,
          livesLeft: data?.livesLeft ?? nextLives,
        });
      } catch (err) {
        console.warn("Could not record M9A retry on server:", err);
      }
      if (nextLives === 0) setScreen("gameover");
    } finally {
      checkInProgress.current = false;
    }
  };

  if (screen === "instructions") return <InstructionsScreen onStart={startGame} />;
  if (screen === "solved" || screen === "gameover") {
    return (
      <EndScreen
        result={screen}
        onRestart={restartFromInstructions}
        onContinue={() => handleContinue(screen === "solved")}
      />
    );
  }

  return (
    <main ref={stageRef} className={`${PAGE_CLASS} flex min-h-svh flex-col overflow-y-auto px-[clamp(0.75rem,2vw,1.5rem)] py-3 sm:h-svh sm:overflow-y-auto`} style={WOOD_BACKGROUND_STYLE}>
      <SceneDecor />
      <header className="relative mx-auto min-h-10 w-full max-w-[74rem] shrink-0">
        <div className="absolute left-0 top-0 flex min-h-10 items-center gap-3">
          <div className="flex min-h-10 items-center gap-1.5 border border-[#d7b9688c] bg-[#090704e8] px-2.5 py-1.5 shadow-[0_0.5rem_1.5rem_#0008]" aria-label={`${lives} of ${MAX_LIVES} lives remaining`}>
            {Array.from({ length: MAX_LIVES }, (_, index) => (
              <Heart
                key={index}
                className={`size-5 transition-[color,transform,opacity] duration-200 ${index < lives ? "text-[#cf5360] drop-shadow-[0_0_0.45rem_#cf536077]" : "scale-[0.88] text-[#4b3940] opacity-60"}`}
                fill="currentColor"
                aria-hidden="true"
              />
            ))}
          </div>
          <div className="flex min-h-10 items-center border border-[#d7b9688c] bg-[#090704e8] px-3 py-1.5 font-mono text-sm font-bold text-[#f1cf8c] shadow-[0_0.5rem_1.5rem_#0008]">
            {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
          </div>
        </div>
        <button
          className="absolute right-0 top-0 grid size-10 cursor-pointer place-items-center border border-[#d7b9688c] bg-[#090704e8] text-[#f1cf8c] shadow-[0_0.5rem_1.5rem_#0008] transition-[transform,filter] hover:-translate-y-0.5 hover:brightness-125"
          type="button"
          aria-label="Open instructions"
          aria-expanded={showInstructions}
          aria-controls="m9a-quick-instructions"
          onClick={() => setShowInstructions(true)}
        >
          <Info className="size-5" aria-hidden="true" />
        </button>
      </header>

      {showInstructions && (
        <section
          id="m9a-quick-instructions"
          className="fixed right-2 top-14 z-40 w-[min(23rem,calc(100vw-1rem))] bg-[#02070bf5] bg-[length:100%_100%] bg-center bg-no-repeat px-9 pb-8 pt-10 text-left shadow-[0_1.5rem_4rem_#000d] sm:right-5 sm:top-16"
          style={PANEL_BACKGROUND_STYLE}
          role="dialog"
          aria-labelledby="m9a-quick-instructions-title"
        >
          <button
            className="absolute right-4 top-4 grid size-8 cursor-pointer place-items-center rounded-full border border-[#d7b96888] bg-black/60 text-[#f1cf8c] transition-colors hover:bg-[#6f4d24]"
            type="button"
            aria-label="Close instructions"
            onClick={() => setShowInstructions(false)}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          <h2 id="m9a-quick-instructions-title" className="m-0 pr-8 text-lg font-normal uppercase tracking-[0.12em] text-[#fff6df]">How to Play</h2>
          <ol className="mb-0 mt-4 grid list-none gap-2 p-0">
            {INSTRUCTIONS.map((instruction, index) => (
              <li className="grid grid-cols-[1.65rem_1fr] gap-2 font-serif text-xs leading-5 text-[#ded4bc]" key={instruction}>
                <span className="grid size-6 place-items-center rounded-full border border-[#d7b96866] font-['Cinzel',Georgia,serif] text-[0.55rem] font-bold text-[#f0d68d]" aria-hidden="true">
                  {index + 1}
                </span>
                <span>{instruction}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="mx-auto flex min-h-0 w-full max-w-[74rem] flex-1 flex-col justify-start gap-[clamp(0.45rem,1.2vh,0.85rem)] sm:justify-center" aria-labelledby="m9a-prompt">
        <div data-m9a-section className="grid shrink-0 gap-[clamp(0.35rem,0.8vh,0.6rem)]">
          <h1 id="m9a-prompt" className="mx-auto grid w-full max-w-[64rem] gap-0.5 rounded-sm border border-[#d7b96873] bg-[#080604c7] px-3 py-2 text-center text-[clamp(0.74rem,1.45vw,1.1rem)] font-normal leading-[1.25] text-[#f8edcf] shadow-[0_0.6rem_1.4rem_#0007]">
            <span>Six teachings stand before you.</span>
            <span className="text-[#f0d68d]">Four speak truth. Two speak falsehood.</span>
            <span>Determine which three principles shall open the way.</span>
          </h1>

          <PairCardBank
            activePair={activePair}
            selected={selected}
            onRevealPair={revealPair}
            onChoose={chooseSourceCard}
            onDragStart={beginPointerDrag}
            onDragMove={movePointerDrag}
            onDragEnd={finishPointerDrag}
            onDragCancel={cancelPointerDrag}
          />

          <p className="m-0 min-h-4 text-center font-serif text-[clamp(0.74rem,1.45vw,0.9rem)] italic leading-5 text-[#f2ddb0] [text-shadow:0_2px_4px_#000]" aria-live="polite">
            {activePair === null
              ? "Open a node to read two teachings. Tap or drag cards to choose three."
              : `Node ${activePair + 1} is open · ${readCards.size} of 6 teachings read. Switch nodes to compare pairs.`}
          </p>
        </div>

        <div data-m9a-section className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="flex w-full max-w-[43rem] shrink-0 items-center justify-between px-[7%] text-[clamp(0.72rem,1.2vw,0.86rem)] font-bold uppercase tracking-[0.14em] text-[#f0c77e] [text-shadow:0_2px_4px_#000]">
            <span>Chosen Principles</span>
            <small className="text-[clamp(0.76rem,1.2vw,0.9rem)] tracking-[0.08em] text-[#f5dfb5]">{selected.length} / 3</small>
          </div>
          <section
            className="relative aspect-[762/422] h-[clamp(10rem,22svh,17rem)] w-auto max-w-full bg-[length:100%_100%] bg-center bg-no-repeat shadow-[0_0.8rem_2rem_#0009] sm:h-[clamp(10rem,27svh,18rem)]"
            style={{ backgroundImage: `url(${chosenFrame})` }}
            data-m9a-drop-zone
            aria-label={`Answer box. ${selected.length} of 3 cards placed.`}
          >
            <div className="absolute bottom-[12%] left-[6%] right-[6%] top-[12%] grid grid-cols-3 gap-[3%]">
              {Array.from({ length: 3 }, (_, index) => {
                const card = selectedCards[index];
                return card ? (
                  <PrincipleCard
                    key={card.id}
                    card={card}
                    inSelection
                  />
                ) : (
                  <div className="h-full w-full" key={`slot-${index}`} aria-hidden="true" />
                );
              })}
            </div>
          </section>
        </div>

        <div data-m9a-section className="grid shrink-0 gap-1.5">
          <p className={`m-0 min-h-4 text-center font-serif text-[clamp(0.74rem,1.45vw,0.9rem)] italic leading-5 [text-shadow:0_2px_4px_#000] ${feedback ? "text-[#ffd0c6]" : "text-[#f2ddb0]"}`} role="status">
            {feedback || (canCheck ? "Three principles chosen. Check whenever you are ready." : "Choose three principles, then Check. Opening teachings is optional.")}
          </p>

          <div className="flex justify-center gap-3">
            <button className={`${PRIMARY_BUTTON_CLASS} min-h-11 py-2.5 text-sm border-[#d7b968] bg-[#151927] text-[#e4d7b8] shadow-[inset_0_0_0_1px_#ffffff0a,0_0.55rem_1.5rem_#0005] max-[560px]:flex-1 max-[560px]:max-w-44`} type="button" onClick={() => resetRound()} disabled={selected.length === 0}>
              <RotateCcw className="size-5" aria-hidden="true" />
              Redo
            </button>
            <button className={`${PRIMARY_BUTTON_CLASS} min-h-11 py-2.5 text-sm max-[560px]:flex-1 max-[560px]:max-w-44`} type="button" onClick={checkAnswer}>
              <Check className="size-5" aria-hidden="true" />
              Check
            </button>
          </div>
        </div>
      </section>

      {dragGhost && (
        <div className="pointer-events-none fixed z-30 box-border w-32 -translate-x-1/2 -translate-y-1/2 rotate-2 rounded-md border border-[#f0d68d] bg-[#191c2bea] px-2 py-4 text-center text-[0.72rem] font-bold uppercase tracking-[0.08em] text-[#fff5d7] shadow-[0_1rem_2rem_#000a,0_0_1.5rem_#d7b96838]" style={{ left: dragGhost.x, top: dragGhost.y }} aria-hidden="true">
          {CARDS.find((card) => card.id === dragGhost.cardId)?.label}
        </div>
      )}
    </main>
  );
}

export default M9a;
