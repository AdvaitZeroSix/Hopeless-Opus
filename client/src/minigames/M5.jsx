import { useEffect, useRef, useState } from "react";
import useMinigameOutcome from '../useMinigameOutcome.js'

const MORSE_WORD = "LUNA";
const MORSE_PATTERN = ".-.. ..- -. .-";
const UNIT_MS = 1000;
const KNOB_STEP_DEGREES = 30;
const INITIAL_BLUR = 29;
const KNOB_ONE_STEP = 7;
const KNOB_TWO_STEP = 3;
const morseTimingConfig = MORSE_PATTERN.split(" ").flatMap((letter) => [
  ...[...letter].flatMap((symbol, symbolIndex) => [
    { state: "on", duration: symbol === "." ? UNIT_MS : UNIT_MS * 3 },
    ...(symbolIndex < letter.length - 1
      ? [{ state: "off", duration: UNIT_MS }]
      : []),
  ]),
  { state: "off", duration: UNIT_MS * 5 },
]);

function Knob({ value, onStep, disabled }) {
  // Thirty degrees is one physical dial step; keeping the remainder lets slow drags work.
  const [rotation, setRotation] = useState(0);
  const drag = useRef({ active: false, angle: 0, remainder: 0 });
  const angle = (event, element) => {
    const box = element.getBoundingClientRect();
    return (
      (Math.atan2(
        event.clientY - box.top - box.height / 2,
        event.clientX - box.left - box.width / 2,
      ) *
        180) /
      Math.PI
    );
  };
  const delta = (from, to) => ((to - from + 540) % 360) - 180;
  const move = (event) => {
    if (!drag.current.active || disabled) return;
    const currentAngle = angle(event, event.currentTarget);
    const total =
      drag.current.remainder + delta(drag.current.angle, currentAngle);
    const steps =
      total > 0
        ? Math.floor(total / KNOB_STEP_DEGREES)
        : Math.ceil(total / KNOB_STEP_DEGREES);
    drag.current.angle = currentAngle;
    if (!steps) {
      drag.current.remainder = total;
      return;
    }
    drag.current.remainder = total - steps * KNOB_STEP_DEGREES;
    Array.from({ length: Math.abs(steps) }).forEach(() =>
      onStep(steps > 0 ? 1 : -1),
    );
    setRotation((current) => current + steps * KNOB_STEP_DEGREES);
  };
  return (
    <button
      className="relative grid aspect-square w-[5.8rem] touch-none place-items-center rounded-full border-[5px] border-[#121a20] bg-[radial-gradient(circle_at_35%_28%,#6f8590,#2b3a42_57%,#10191f_61%)] shadow-[inset_0_0_0_4px_#8095a044,0_7px_12px_#0008] transition-transform duration-100 ease-linear [transform:rotate(var(--rotation))] disabled:cursor-default disabled:opacity-60"
      type="button"
      disabled={disabled}
      style={{ "--rotation": `${rotation}deg` }}
      onPointerDown={(event) => {
        if (!disabled) {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = {
            active: true,
            angle: angle(event, event.currentTarget),
            remainder: 0,
          };
        }
      }}
      onPointerMove={move}
      onPointerUp={() => {
        drag.current.active = false;
      }}
      onPointerCancel={() => {
        drag.current.active = false;
      }}
      aria-label={`Rotate dial by ${value}`}
    >
      <span className="absolute top-[0.32rem] h-4 w-[0.22rem] bg-[#f1d681]" />
      <span className="font-mono text-[1.45rem] text-[#f9e5ac] [transform:rotate(calc(var(--rotation)*-1))]">
        {value}
      </span>
    </button>
  );
}

function StoneBeamView() {
  const [pulse, setPulse] = useState(0);
  const isLit = morseTimingConfig[pulse].state === "on";
  useEffect(() => {
    let timeout;
    const next = (index) => {
      timeout = window.setTimeout(() => {
        const following = (index + 1) % morseTimingConfig.length;
        setPulse(following);
        next(following);
      }, morseTimingConfig[index].duration);
    };
    next(0);
    return () => window.clearTimeout(timeout);
  }, []);
  return (
    <div
      className={`relative h-full min-h-full w-full overflow-hidden bg-[linear-gradient(#163c59_0_57%,#0a2739_58%)] shadow-[inset_0_-35px_45px_#04121ddd] transition-[filter] duration-150 ${isLit ? "brightness-125" : "brightness-75"}`}
    >
      <div className="absolute left-[18%] top-[12%] h-[42%] w-4 bg-[#33414a]">
        <i className="absolute -left-[0.18rem] -top-[0.3rem] h-[0.45rem] w-[1.35rem] bg-[#e9c86d] transition-[background,box-shadow] duration-150" />
      </div>
      <div
        className={`absolute left-[17%] top-[12%] h-[57%] w-[70%] bg-[linear-gradient(105deg,#ffe39377,transparent_75%)] [clip-path:polygon(0_0,100%_47%,100%_54%,0_100%)] transition-opacity duration-150 ${isLit ? "opacity-100" : "opacity-5"}`}
      />
      <div className="absolute bottom-[19%] right-[17%] h-[21%] w-[52%] rounded-[48%_42%_36%_41%/58%_52%_30%_34%] bg-[radial-gradient(ellipse_at_34%_28%,#66818b_0_7%,transparent_8%),radial-gradient(ellipse_at_68%_42%,#3c5863_0_6%,transparent_7%),linear-gradient(155deg,#5a727a,#283f4b_55%,#172e3b)] shadow-[inset_-15px_-8px_13px_#102531,0_12px_13px_#04131d] before:absolute before:-bottom-[13%] before:left-[12%] before:h-[35%] before:w-[78%] before:rounded-full before:bg-[#0b2637] before:blur-[3px]">
        <i className="absolute left-[43%] top-[14%] h-[13%] w-[16%] rounded-full bg-[#738e90] opacity-55" />
        <b className="absolute left-[51%] top-[10%] h-[13%] w-[6%] rounded-[50%_50%_20%_20%] bg-[#1a2e38]" />
      </div>
      <div className="absolute bottom-0 h-[29%] w-full bg-[repeating-linear-gradient(177deg,#97c3c135_0_2px,transparent_3px_12px)]" />
    </div>
  );
}

function MorseInputForm({ onReset, onComplete }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState("idle");
  useMinigameOutcome(result === "idle" ? null : result === "success", onComplete);
  const confirm = (event) => {
    event.preventDefault();
    setResult(
      answer.trim().toUpperCase() === MORSE_WORD ? "success" : "failure",
    );
  };
  const reset = () => {
    setAnswer("");
    setResult("idle");
    onReset();
  };
  return (
    <section className="mx-auto mt-[1.7rem] max-w-[430px] text-center">
      <form onSubmit={confirm}>
        <label htmlFor="morse-answer">Decoded word</label>
        <div className="flex gap-2">
          <input
            id="morse-answer"
            className="min-w-0 flex-1 border border-[#9d9170] bg-[#08141d] px-3 py-[0.65rem] text-[#f7e4b2] outline-none focus:border-[#f2cb71]"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Enter the signal"
            autoComplete="off"
          />
          <button
            className="border border-[#efca72] bg-[#e2b759] px-[0.95rem] py-[0.65rem] font-bold text-[#302216]"
            type="submit"
          >
            Confirm
          </button>
        </div>
      </form>
      {result !== "idle" && (
        <p
          className={`min-h-[2.8rem] my-4 ${result === "success" ? "text-[#f5d98a]" : "text-[#e9a28d]"}`}
        >
          {result === "success"
            ? "The stone answers. The path is open."
            : "The sea keeps its secret. Read the signal again."}
        </p>
      )}
      <button
        className="mx-auto mt-4 block border border-[#a18c65] bg-transparent px-4 py-[0.56rem] text-[0.87rem] tracking-[0.08em] text-[#e0c993]"
        type="button"
        onClick={reset}
      >
        Restart signal
      </button>
    </section>
  );
}

function TelescopeScene({ onComplete }) {
  // Lens state stays separate from the Morse state so resetting one does not replay the other.
  const [blur, setBlur] = useState(INITIAL_BLUR);
  const [knobReset, setKnobReset] = useState(0);
  const [morseReset, setMorseReset] = useState(0);

  useEffect(() => {
    const previousOverflowY = document.body.style.overflowY;
    document.body.style.overflowY = "auto";

    return () => {
      document.body.style.overflowY = previousOverflowY;
    };
  }, []);

  const clear = blur === 0;
  const adjust = (amount) => (direction) =>
    setBlur((current) => current + direction * amount);
  const resetLens = () => {
    setBlur(INITIAL_BLUR);
    setKnobReset((key) => key + 1);
  };
  return (
    <main className="relative min-h-screen bg-[radial-gradient(ellipse_at_74%_8%,#243d5e_0,#101f34_33%,#06111d_78%)] px-5 pb-20 pt-8 font-serif text-[#f4e5ba]">
      <header className="text-center uppercase tracking-[0.18em] text-[#e8c978]">
        <span className="text-[0.83rem]">The Lighthouse Signal</span>
        <p className="mb-[1.7rem] mt-2 text-[1.1rem] normal-case tracking-[0.05em] text-[#e6dcc3]">
          Set the lens to zero.
        </p>
      </header>
      <section className="mx-auto w-full max-w-[770px] border border-[#6f789066] bg-[linear-gradient(135deg,#182b3aee,#0c1722ee)] p-8 shadow-[0_22px_55px_#0008] max-[650px]:p-6 max-[650px]:px-4">
        <div
          className={`relative mx-auto aspect-square w-[min(63vw,330px)] overflow-hidden rounded-full border-[12px] border-[#26333d] shadow-[0_0_0_3px_#987a47,0_0_45px_#000_inset] ${clear ? "bg-[#102b40]" : ""}`}
        >
          {clear ? (
            <StoneBeamView key={morseReset} />
          ) : (
            <div className="absolute -inset-[12%] scale-[1.1] bg-[radial-gradient(circle_at_62%_25%,#e7dda8_0_8%,transparent_9%),linear-gradient(#2d4c6b_0_48%,#102f41_49%)] blur-[10px] transition-[filter,transform] duration-[800ms] ease-in-out">
              <div className="absolute bottom-0 h-[42%] w-full bg-[repeating-linear-gradient(176deg,#4a708244_0_3px,transparent_4px_16px)]" />
              <div className="absolute bottom-[28%] left-[33%] h-[48%] w-8 bg-[#ded5b7] [clip-path:polygon(27%_0,73%_0,100%_100%,0_100%)]">
                <i className="absolute -left-[15%] top-[-9%] h-[16%] w-[130%] bg-[#f1bf61]" />
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_28px_#000c]" />
          <p className="absolute bottom-[0.2rem] left-1/2 m-0 -translate-x-1/2 rounded-full border border-[#e4c98277] bg-[#09131dbb] px-[0.65rem] py-1 font-mono text-[0.64rem] uppercase text-[#d7c28f]">
            Blur <strong>{blur}</strong>
          </p>
        </div>
        <div className="my-[1.7rem] mb-[1.3rem] flex justify-center gap-[3.6rem] max-[650px]:gap-7">
          <div className="text-center text-[0.9rem] uppercase text-[#c7bb98]">
            <p>Knob I</p>
            <Knob
              key={`one-${knobReset}`}
              value={KNOB_ONE_STEP}
              onStep={adjust(KNOB_ONE_STEP)}
              disabled={clear}
            />
            <span>+/- {KNOB_ONE_STEP}</span>
          </div>
          <div className="text-center text-[0.9rem] uppercase text-[#c7bb98]">
            <p>Knob II</p>
            <Knob
              key={`two-${knobReset}`}
              value={KNOB_TWO_STEP}
              onStep={adjust(KNOB_TWO_STEP)}
              disabled={clear}
            />
            <span>+/- {KNOB_TWO_STEP}</span>
          </div>
        </div>
        <button
          className="mx-auto mt-4 block border border-[#a18c65] bg-transparent px-4 py-[0.56rem] text-[0.87rem] tracking-[0.08em] text-[#e0c993]"
          type="button"
          onClick={resetLens}
        >
          Reset lens
        </button>
        {clear && (
          <MorseInputForm onReset={() => setMorseReset((key) => key + 1)} onComplete={onComplete} />
        )}
      </section>
    </main>
  );
}

function LighthouseScene({ onNext }) {
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  useEffect(() => {
    if (!instructionsOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setInstructionsOpen(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [instructionsOpen]);

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_74%_8%,#243d5e_0,#101f34_33%,#06111d_78%)] font-serif text-[#f4e5ba] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[43%] after:bg-[linear-gradient(180deg,transparent,#020b13aa_75%)]">
      <div className="absolute inset-0 bg-[radial-gradient(#d6cfad_1px,transparent_1.5px),radial-gradient(#fff5d3_1px,transparent_1.5px)] [background-size:81px_70px,127px_113px] opacity-[0.55]" />
      <div className="absolute right-[14%] top-[10%] aspect-square w-36 rounded-full bg-[#f7e9bb] shadow-[0_0_60px_18px_#e6c67a55]" />
      <div className="absolute -left-[5%] bottom-[18%] z-[1] h-[32%] w-[110%] bg-[#0a2639] bg-[repeating-linear-gradient(175deg,transparent_0_10px,#6f93a522_12px_14px,transparent_17px)]" />
      <div className="absolute bottom-[20%] left-[48%] z-[2] h-[27rem] w-40 origin-bottom -translate-x-1/2 scale-[1.08] max-[650px]:left-[55%] max-[650px]:scale-[0.78]">
        <i className="absolute -left-[22rem] top-[2.6rem] z-[-1] h-16 w-[26rem] -skew-y-[7deg] bg-[linear-gradient(90deg,transparent,#ffd46744_58%,#ffe69f88)] blur-[3px]" />
        <i className="absolute left-[2.1rem] top-[2.2rem] h-[3.8rem] w-[5.8rem] border-[5px] border-[#18212a] bg-[repeating-linear-gradient(90deg,#fbdc7e_0_12px,#302b25_13px_17px)] shadow-[0_0_30px_#f5bf5188]" />
        <i className="absolute bottom-0 left-[2.9rem] h-[22rem] w-[4.15rem] bg-[linear-gradient(90deg,#263342,#ddd0ad_48%,#756d64)] [clip-path:polygon(20%_0,80%_0,100%_100%,0_100%)]" />
        <i className="absolute -bottom-4 left-0 h-[4.2rem] w-40 rounded-[48%_42%_18%_15%] bg-[#14202b] shadow-[inset_12px_8px_0_#26313b]" />
      </div>
      <div className="absolute bottom-[20%] left-[34%] z-[4] h-[4.7rem] w-[1.8rem] scale-[1.05] rounded-[42%_42%_16%_16%] bg-[linear-gradient(90deg,#03080d,#111d26_55%,#02070b)] [clip-path:polygon(25%_15%,75%_15%,90%_42%,100%_100%,0_100%,10%_42%)] max-[650px]:left-[22%]" />
      <div className="absolute bottom-[20%] right-[31%] z-[4] h-[4.7rem] w-[1.8rem] scale-[0.89] rounded-[42%_42%_16%_16%] bg-[linear-gradient(90deg,#03080d,#111d26_55%,#02070b)] [clip-path:polygon(25%_15%,75%_15%,90%_42%,100%_100%,0_100%,10%_42%)] max-[650px]:right-[17%]" />
      <div className="absolute -bottom-[2%] -left-[5%] z-[3] h-1/4 w-[110%] bg-[#061a2a] bg-[repeating-linear-gradient(175deg,transparent_0_10px,#6f93a522_12px_14px,transparent_17px)]" />
      <div className="absolute bottom-8 left-1/2 z-[6] flex -translate-x-1/2 items-center gap-[0.7rem] max-[650px]:bottom-5 max-[650px]:w-[calc(100%-2rem)] max-[650px]:justify-center">
        <button
          className="border border-[#e8c672] bg-[#1a2c3caa] px-[1.1rem] py-3 font-bold text-[#f3ddb0] shadow-[0_8px_28px_#0008] max-[650px]:text-[0.88rem]"
          type="button"
          onClick={() => setInstructionsOpen(true)}
        >
          Instructions
        </button>
        <button
          className="border border-[#e8c672] bg-[linear-gradient(#fae2a1,#c8913f)] px-[2.2rem] py-[0.8rem] font-bold text-[1.2rem] text-[#2d2118] shadow-[0_8px_28px_#0008] max-[650px]:px-[1.1rem] max-[650px]:py-3 max-[650px]:text-[0.88rem]"
          type="button"
          onClick={onNext}
        >
          Start Game <span>&rarr;</span>
        </button>
      </div>
      {instructionsOpen && (
        <div
          className="fixed inset-0 z-20 grid place-items-center bg-[#040b12bb] p-4 backdrop-blur-[5px]"
          role="presentation"
          onMouseDown={() => setInstructionsOpen(false)}
        >
          <section
            className="relative max-h-[min(88vh,680px)] w-full max-w-[620px] overflow-auto border border-[#c99b50] bg-[radial-gradient(ellipse_at_top,#263d50,#101d2a_75%)] p-8 text-[#f1dfb5] shadow-[0_20px_70px_#000,inset_0_0_30px_#162d3f] max-[650px]:px-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m5-instructions-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-3 top-2 border-0 bg-transparent text-[1.8rem] text-[#e3c684]"
              type="button"
              onClick={() => setInstructionsOpen(false)}
              aria-label="Close instructions"
            >
              &times;
            </button>
            <p className="text-[#e3c684]">The Lighthouse Signal</p>
            <h2 id="m5-instructions-title">How to read the night</h2>
            <p>
              A distant lighthouse is sending a message through the dark. Tune
              the telescope until the lens clears, then read the signal carried
              across the stone.
            </p>
            <ol>
              <li>
                <strong>Adjust the lens:</strong> drag either knob like a dial.
                Knob I changes the blur by 7 per rotation step, while Knob II
                changes it by 3. Drag clockwise to add and counter-clockwise to
                subtract. The lens clears only when the blur value is exactly 0.
              </li>
              <li>
                <strong>Watch the beam:</strong> once the lens clears, observe
                the lighthouse beam on the stone. Short flashes are Morse dots,
                long flashes are dashes, and the pauses separate symbols and
                letters.
              </li>
              <li>
                <strong>Answer the signal:</strong> decode the Morse message,
                type it into the input field, and press Confirm to open the
                path.
              </li>
            </ol>
          </section>
        </div>
      )}
    </main>
  );
}

export default function M5({ onComplete }) {
  // The intro is intentionally local state; restarting the app returns to the lighthouse.
  const [scene, setScene] = useState("lighthouse");
  return (
    <>
      {scene === "lighthouse" ? (
        <LighthouseScene onNext={() => setScene("telescope")} />
      ) : (
        <TelescopeScene onComplete={onComplete} />
      )}
    </>
  );
}
