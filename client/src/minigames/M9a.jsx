import { useRef, useState } from "react";
import { Check, Heart, RotateCcw, Sparkles } from "lucide-react";

const CARDS = [
  {
    id: "knowledge",
    numeral: "I",
    label: "Knowledge",
    teaching: "Exactly one of Energy, Knowledge and Time is true.",
  },
  {
    id: "time",
    numeral: "II",
    label: "Time",
    teaching: "Exactly two of Material, Time and Knowledge are true.",
  },
  {
    id: "destiny",
    numeral: "III",
    label: "Destiny",
    teaching: "Material and Knowledge share the same truth.",
  },
  {
    id: "energy",
    numeral: "IV",
    label: "Energy",
    teaching: "Exactly one of Material, Time and Chaos is true.",
  },
  {
    id: "material",
    numeral: "V",
    label: "Material",
    teaching: "Time and Chaos share the same truth.",
  },
  {
    id: "chaos",
    numeral: "VI",
    label: "Chaos",
    teaching: "Knowledge, Destiny and Energy are all true.",
  },
];

const INSTRUCTIONS = [
  "Drag three principle cards into the answer box.",
  "When all three spaces are filled, tap each card to reveal its teaching.",
  "Four teachings speak truth and two speak falsehood.",
  "Use their claims to determine the three true principles, then press Check.",
  "You have three lives. Redo your selection freely before checking again.",
];

const WINNING_PRINCIPLES = new Set(["knowledge", "energy", "material"]);
const MAX_LIVES = 3;

const PAGE_CLASS = "relative isolate min-h-svh overflow-hidden bg-[radial-gradient(circle_at_50%_8%,#775e2840_0,transparent_24rem),radial-gradient(circle_at_15%_76%,#193a4e66_0,transparent_28rem),linear-gradient(145deg,#05070c,#0e1220_52%,#070912)] font-['Cinzel',Georgia,serif] text-[#f4e7c2]";
const PRIMARY_BUTTON_CLASS = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 border border-[#d7b968] bg-[linear-gradient(135deg,#f0d68d,#aa8440)] px-6 py-3 text-xs font-bold uppercase tracking-[0.08em] text-[#18140b] shadow-[inset_0_1px_#fff2c4,0_0.55rem_1.5rem_#0007] transition-[transform,filter,opacity] duration-150 hover:not-disabled:-translate-y-0.5 hover:not-disabled:brightness-110 disabled:cursor-not-allowed disabled:opacity-35";
const PANEL_CLASS = "relative box-border w-full max-w-[42rem] border border-[#d7b96866] bg-[linear-gradient(#d7b96818_1px,transparent_1px),linear-gradient(145deg,#171b28f2,#0d101bf7)] bg-[size:100%_3.25rem,100%_100%] p-[clamp(1.7rem,5vw,3.5rem)] text-center shadow-[0_2rem_6rem_#000b,inset_0_0_4rem_#0006,0_0_0_0.35rem_#05070cb3]";

function SceneDecor() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 opacity-55 [background-image:radial-gradient(circle,#f5dc94_0_1px,transparent_1.4px),radial-gradient(circle,#a8cbd3_0_1px,transparent_1.4px)] [background-position:0_0,37px_49px] [background-size:89px_83px,127px_113px] [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <div className="absolute -left-48 -top-80 size-[32rem] rounded-full border border-[#d7b96817] shadow-[0_0_0_5rem_#d7b96808,0_0_0_10rem_#d7b96805]" />
      <div className="absolute -bottom-[22rem] -right-64 size-[32rem] rounded-full border border-[#d7b96817] shadow-[0_0_0_5rem_#d7b96808,0_0_0_10rem_#d7b96805]" />
    </div>
  );
}

function PanelCorners() {
  return (
    <>
      <span className="pointer-events-none absolute left-2.5 top-2.5 size-12 border-l border-t border-[#d7b968]" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 size-12 border-b border-r border-[#d7b968]" aria-hidden="true" />
    </>
  );
}

function PrincipleCard({
  card,
  flipped = false,
  inSelection = false,
  canFlip = false,
  onFlip,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onChoose,
}) {
  const revealLabel = flipped
    ? `${card.label}. Teaching revealed: ${card.teaching}`
    : `${card.label}. ${canFlip ? "Tap to reveal its teaching." : "Fill all three spaces to reveal."}`;

  return (
    <button
      className="group relative aspect-[0.72] w-full touch-none rounded-md border-0 bg-transparent p-0 text-inherit [perspective:70rem]"
      type="button"
      aria-label={
        inSelection
          ? revealLabel
          : `${card.label} principle card. Tap to place it or drag it into the answer box.`
      }
      aria-pressed={inSelection ? flipped : undefined}
      onClick={inSelection ? onFlip : onChoose}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <span
        className={`absolute inset-0 rounded-[inherit] shadow-[0_0.8rem_1.5rem_#0008] [transform-style:preserve-3d] transition-[transform,filter] duration-300 ${
          inSelection ? "" : "group-hover:brightness-110"
        } ${
          flipped
            ? "[transform:rotateY(180deg)]"
            : inSelection
              ? ""
              : "group-hover:-translate-y-1"
        }`}
      >
        <span className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[inherit] border border-[#d8bd70a8] bg-[radial-gradient(circle_at_50%_48%,#ad8a493d_0_4%,transparent_5%),repeating-radial-gradient(circle_at_50%_48%,transparent_0_1.1rem,#d7b9680d_1.15rem_1.2rem),linear-gradient(145deg,#242637,#11131e_68%)] [backface-visibility:hidden]">
          <span className="pointer-events-none absolute inset-[0.42rem] border border-[#d8bd704f]" aria-hidden="true" />
          <span className="absolute left-3 top-3 text-[0.65rem] font-bold text-[#f0d68d]">{card.numeral}</span>
          <span className="text-[clamp(1.4rem,3vw,2.25rem)] text-[#d7b968] [text-shadow:0_0_1rem_#d7b96866]" aria-hidden="true">✦</span>
          <strong className="mt-3 max-w-[90%] text-[clamp(0.64rem,1.15vw,0.92rem)] uppercase tracking-[0.08em] max-[560px]:text-[clamp(0.55rem,2.6vw,0.7rem)] max-[560px]:tracking-[0.035em]">{card.label}</strong>
          <span className="mt-1 font-serif text-[0.62rem] italic text-[#9e9279] max-[560px]:hidden">Principle</span>
        </span>

        <span className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[inherit] border border-[#d8bd70a8] bg-[repeating-linear-gradient(0deg,transparent_0_1.35rem,#7c5a2221_1.4rem_1.45rem),linear-gradient(145deg,#d9c28e,#a9854e)] p-4 text-[#2a2116] [backface-visibility:hidden] [transform:rotateY(180deg)] max-[560px]:px-1.5 max-[560px]:py-2">
          <span className="pointer-events-none absolute inset-[0.42rem] border border-[#7d5b2755]" aria-hidden="true" />
          <span className="absolute left-3 top-3 text-[0.65rem] font-bold text-[#513c20] max-[560px]:left-2 max-[560px]:top-2">{card.numeral}</span>
          <span className="font-serif text-[clamp(0.67rem,1.1vw,0.88rem)] font-bold leading-[1.38] max-[560px]:text-[clamp(0.48rem,2.2vw,0.65rem)] max-[560px]:leading-tight">{card.teaching}</span>
        </span>
      </span>
    </button>
  );
}

function InstructionsScreen({ onStart }) {
  return (
    <main className={`${PAGE_CLASS} grid place-items-center p-[clamp(1rem,4vw,3rem)]`}>
      <SceneDecor />
      <section className={PANEL_CLASS} aria-labelledby="m9a-title">
        <PanelCorners />
        <p className="m-0 text-[0.72rem] font-bold uppercase tracking-[0.24em] text-[#d7b968]">Minigame M9a</p>
        <div className="mx-auto my-4 grid size-[4.4rem] place-items-center rounded-full border border-[#d7b968] bg-[radial-gradient(circle,#6c552c99,#151520_68%)] text-xl font-bold text-[#f0d68d] shadow-[0_0_0_0.3rem_#d7b96812,0_0_2.5rem_#d7b96826]" aria-hidden="true">VI</div>
        <h1 id="m9a-title" className="my-3 text-[clamp(1.8rem,6vw,3.1rem)] font-normal tracking-[0.04em] text-[#fff6df]">The Six Teachings</h1>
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

function EndScreen({ result, onRestart }) {
  const solved = result === "solved";

  return (
    <main className={`${PAGE_CLASS} grid place-items-center p-[clamp(1rem,4vw,3rem)]`}>
      <SceneDecor />
      <section className={`${PANEL_CLASS} py-[clamp(2.5rem,7vw,5rem)] ${solved ? "shadow-[0_2rem_6rem_#000b,inset_0_0_4rem_#5f4a1826,0_0_4rem_#d7b9681c]" : ""}`} aria-live="polite">
        <PanelCorners />
        <div className={`mx-auto mb-4 grid size-[4.4rem] place-items-center rounded-full border bg-[radial-gradient(circle,#6c552c99,#151520_68%)] text-[#f0d68d] ${solved ? "border-[#d7b968] shadow-[0_0_0_0.3rem_#d7b96812,0_0_2.5rem_#d7b96826]" : "border-[#9c4b52] text-3xl text-[#e7a2a7] shadow-[0_0_0_0.3rem_#9c4b5212,0_0_2.5rem_#9c4b5226]"}`} aria-hidden="true">
          {solved ? <Sparkles className="size-7" /> : "×"}
        </div>
        <p className="m-0 text-[0.72rem] font-bold uppercase tracking-[0.24em] text-[#d7b968]">{solved ? "The teachings align" : "The trial is sealed"}</p>
        <h1 className="my-3 text-[clamp(1.8rem,6vw,3.1rem)] font-normal tracking-[0.04em] text-[#fff6df]">{solved ? "The Way Opens" : "Game Over"}</h1>
        <p className="mx-auto max-w-lg font-serif leading-7 text-[#b9ab8c]">
          {solved
            ? "Knowledge, Energy, and Material endure. The hidden passage answers your wisdom."
            : "All three hearts have faded. Return to the teachings and try the trial anew."}
        </p>
        <button className={`${PRIMARY_BUTTON_CLASS} mt-8`} type="button" onClick={onRestart}>
          {solved ? "Read the Teachings Again" : "Return to Instructions"}
        </button>
      </section>
    </main>
  );
}

function M9a() {
  const [screen, setScreen] = useState("instructions");
  const [lives, setLives] = useState(MAX_LIVES);
  const [selected, setSelected] = useState([]);
  const [flipped, setFlipped] = useState(() => new Set());
  const [feedback, setFeedback] = useState("");
  const [attemptLocked, setAttemptLocked] = useState(false);
  const [dragGhost, setDragGhost] = useState(null);
  const pointerDrag = useRef(null);
  const suppressClick = useRef(null);

  const selectedCards = selected.map((id) => CARDS.find((card) => card.id === id));
  const availableCards = CARDS.filter((card) => !selected.includes(card.id));
  const selectionFull = selected.length === 3;
  const allRead = selectionFull && selected.every((id) => flipped.has(id));
  const canCheck = allRead && !attemptLocked;

  const resetRound = () => {
    setSelected([]);
    setFlipped(new Set());
    setFeedback("");
    setAttemptLocked(false);
    setDragGhost(null);
    pointerDrag.current = null;
  };

  const startGame = () => {
    setLives(MAX_LIVES);
    resetRound();
    setScreen("game");
  };

  const restartFromInstructions = () => {
    setLives(MAX_LIVES);
    resetRound();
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

  const revealCard = (cardId) => {
    if (!selectionFull) return;
    setFlipped((current) => {
      if (current.has(cardId)) return current;
      const next = new Set(current);
      next.add(cardId);
      return next;
    });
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

  const checkAnswer = () => {
    if (!canCheck) return;
    const correct = selected.every((id) => WINNING_PRINCIPLES.has(id));

    if (correct) {
      setScreen("solved");
      return;
    }

    const nextLives = lives - 1;
    setLives(nextLives);
    setAttemptLocked(true);
    setFeedback("The teachings resist this answer. One heart has faded—redo your selection.");
    if (nextLives === 0) setScreen("gameover");
  };

  if (screen === "instructions") return <InstructionsScreen onStart={startGame} />;
  if (screen === "solved" || screen === "gameover") {
    return <EndScreen result={screen} onRestart={restartFromInstructions} />;
  }

  return (
    <main className={`${PAGE_CLASS} px-[clamp(0.75rem,3vw,2.5rem)] pb-10 pt-5 max-[560px]:px-2`}>
      <SceneDecor />
      <header className="relative mx-auto min-h-11 w-full max-w-[74rem] text-center max-[560px]:pt-12">
        <div className="absolute left-0 top-1 flex gap-1.5 border border-[#d7b9683d] bg-[#090c14a8] px-2.5 py-2 max-[560px]:left-1/2 max-[560px]:-translate-x-1/2" aria-label={`${lives} of ${MAX_LIVES} lives remaining`}>
          {Array.from({ length: MAX_LIVES }, (_, index) => (
            <Heart
              key={index}
              className={`size-5 transition-[color,transform,opacity] duration-200 ${index < lives ? "text-[#cf5360] drop-shadow-[0_0_0.45rem_#cf536077]" : "scale-[0.88] text-[#4b3940] opacity-60"}`}
              fill="currentColor"
              aria-hidden="true"
            />
          ))}
        </div>
        <p className="m-0 pt-3 text-[0.72rem] font-bold uppercase tracking-[0.24em] text-[#d7b968] max-[560px]:pt-0">M9a · The Six Teachings</p>
      </header>

      <section className="mx-auto mt-4 w-full max-w-[74rem]" aria-labelledby="m9a-prompt">
        <h1 id="m9a-prompt" className="mx-auto mb-[clamp(1.2rem,3vw,2rem)] grid max-w-[58rem] gap-1 text-center text-[clamp(1rem,2.25vw,1.55rem)] font-normal leading-[1.45] text-[#f8edcf]">
          <span>Six teachings stand before you.</span>
          <span className="text-[#f0d68d]">Four speak truth. Two speak falsehood.</span>
          <span>Determine which three principles shall open the way.</span>
        </h1>

        <section className="grid min-h-[22rem] grid-cols-3 items-center gap-[clamp(0.55rem,1.25vw,1rem)] min-[851px]:min-h-[11.5rem] min-[851px]:grid-cols-6" aria-label="Available principle cards">
          {availableCards.map((card) => (
            <PrincipleCard
              key={card.id}
              card={card}
              onChoose={() => chooseSourceCard(card.id)}
              onPointerDown={(event) => beginPointerDrag(event, card.id)}
              onPointerMove={movePointerDrag}
              onPointerUp={finishPointerDrag}
              onPointerCancel={cancelPointerDrag}
            />
          ))}
        </section>

        <p className="mb-3 mt-4 min-h-5 text-center font-serif text-sm italic leading-6 text-[#b9ab8c]" aria-live="polite">
          {selectionFull
            ? "Tap each chosen card to reveal its teaching."
            : "Drag three cards below, or tap a card to place it immediately."}
        </p>

        <section
          className="relative mx-auto box-border min-h-[17rem] w-full max-w-[46rem] border border-[#d7b96873] bg-[radial-gradient(circle_at_center,#72592520,transparent_55%),linear-gradient(145deg,#151927df,#090c15ef)] px-[clamp(0.75rem,2.5vw,1.6rem)] pb-5 pt-11 shadow-[inset_0_0_3rem_#0009,0_0.8rem_2rem_#0006] max-[850px]:min-h-0 max-[560px]:px-2"
          data-m9a-drop-zone
          aria-label={`Answer box. ${selected.length} of 3 cards placed.`}
        >
          <div className="absolute inset-x-4 top-3 flex items-center justify-between text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#d7b968]">
            <span>Chosen Principles</span>
            <small className="text-[0.72rem] tracking-[0.08em] text-[#d8cba9]">{selected.length} / 3</small>
          </div>
          <div className="grid grid-cols-3 gap-[clamp(0.65rem,2vw,1.35rem)] max-[560px]:gap-1.5">
            {Array.from({ length: 3 }, (_, index) => {
              const card = selectedCards[index];
              return card ? (
                <PrincipleCard
                  key={card.id}
                  card={card}
                  inSelection
                  canFlip={selectionFull}
                  flipped={flipped.has(card.id)}
                  onFlip={() => revealCard(card.id)}
                />
              ) : (
                <div className="grid aspect-[0.72] place-items-center rounded-md border border-dashed border-[#d7b96842] bg-[#05070c73]" key={`slot-${index}`} aria-hidden="true">
                  <span className="grid size-9 place-items-center rounded-full border border-[#d7b96842] text-xs text-[#807455]">{index + 1}</span>
                </div>
              );
            })}
          </div>
        </section>

        <p className={`mx-auto mt-3 min-h-6 text-center font-serif text-sm italic leading-6 ${feedback ? "text-[#e9a69c]" : "text-[#9e9279]"}`} role="status">
          {feedback || "Read all three teachings before you check your answer."}
        </p>

        <div className="mt-3 flex justify-center gap-3 max-[560px]:sticky max-[560px]:bottom-2 max-[560px]:z-10">
          <button className={`${PRIMARY_BUTTON_CLASS} border-[#d7b968] bg-[#151927] text-[#e4d7b8] shadow-[inset_0_0_0_1px_#ffffff0a,0_0.55rem_1.5rem_#0005] max-[560px]:flex-1 max-[560px]:max-w-44`} type="button" onClick={resetRound} disabled={selected.length === 0}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Redo
          </button>
          <button className={`${PRIMARY_BUTTON_CLASS} max-[560px]:flex-1 max-[560px]:max-w-44`} type="button" onClick={checkAnswer} disabled={!canCheck}>
            <Check className="size-4" aria-hidden="true" />
            Check
          </button>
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
