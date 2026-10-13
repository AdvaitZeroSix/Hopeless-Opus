import { useCallback, useEffect, useRef, useState } from "react";
import useMinigameOutcome from "../useMinigameOutcome.js";
import { beginMinigame } from "../lib/beginMinigame.js";
import { api } from "../lib/api.js";

import { M5_ASSETS } from "./minigameAssets.js";

const { lensBlurry, lensClear, gameBg, background, knob3, knob10 } = M5_ASSETS;

const MINIGAME_ID = "MG5";
const DEFAULT_GAME_SECONDS = 180;
const STORAGE_KEY = "m5_lighthouse_session";

function formatGameDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (seconds === 0) {
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
  }

  return `${minutes}m ${seconds}s`;
}

function saveLocalSession(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors in private browsing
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

const MORSE_WORD = "LUNA";
const MORSE_PATTERN = ".-.. ..- -. .-";

const UNIT_MS = 1000;
const KNOB_STEP_DEGREES = 30;

const INITIAL_BLUR = 29;
const KNOB_ONE_STEP = 7;
const KNOB_TWO_STEP = 3;
const MAX_BLUR_PX = 10;

// Each "on" entry carries its symbol ("." or "-") so the readout can
// show it at the exact moment the light turns on.
const morseTimingConfig = MORSE_PATTERN.split(" ").flatMap((letter) => [
  ...[...letter].flatMap((symbol, symbolIndex) => [
    {
      state: "on",
      symbol,
      duration: symbol === "." ? UNIT_MS : UNIT_MS * 3,
    },
    ...(symbolIndex < letter.length - 1
      ? [{ state: "off", duration: UNIT_MS }]
      : []),
  ]),
  {
    state: "off",
    letterGap: true,
    duration: UNIT_MS * 5,
  },
]);

function Knob({ value, onStep, image, disabled }) {
  const drag = useRef({
    active: false,
    angle: 0,
    remainder: 0,
  });

  const [rotation, setRotation] = useState(0);

  const getAngle = (event, element) => {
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

  const getDelta = (from, to) =>
    ((to - from + 540) % 360) - 180;

  const handlePointerMove = (event) => {
    if (!drag.current.active || disabled) return;

    const currentAngle = getAngle(
      event,
      event.currentTarget,
    );

    const total =
      drag.current.remainder +
      getDelta(
        drag.current.angle,
        currentAngle,
      );

    const steps =
      total > 0
        ? Math.floor(
            total / KNOB_STEP_DEGREES,
          )
        : Math.ceil(
            total / KNOB_STEP_DEGREES,
          );

    drag.current.angle = currentAngle;

    if (!steps) {
      drag.current.remainder = total;
      return;
    }

    drag.current.remainder =
      total -
      steps * KNOB_STEP_DEGREES;

    Array.from({
      length: Math.abs(steps),
    }).forEach(() => {
      onStep(steps > 0 ? 1 : -1);
    });

    setRotation(
      (current) =>
        current +
        steps * KNOB_STEP_DEGREES,
    );
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`Rotate dial by ${value}`}
      className="relative grid aspect-square w-[7rem] touch-none place-items-center border-0 bg-transparent p-0 disabled:cursor-default disabled:opacity-60"
      onPointerDown={(event) => {
        if (disabled) return;

        event.currentTarget.setPointerCapture(
          event.pointerId,
        );

        drag.current = {
          active: true,
          angle: getAngle(
            event,
            event.currentTarget,
          ),
          remainder: 0,
        };
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={() => {
        drag.current.active = false;
      }}
      onPointerCancel={() => {
        drag.current.active = false;
      }}
      onLostPointerCapture={() => {
        drag.current.active = false;
      }}
    >
      {/* The actual knob image rotates */}
      <img
        src={image}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
        style={{
          transform: `rotate(${rotation}deg)`,
        }}
      />
    </button>
  );
}

/**
 * Shows the Morse symbols above the lens. A dot or dash appears the
 * moment the light turns on, glows while the light is lit, and stays
 * visible afterwards. The readout clears when the signal loops.
 */
function MorseReadout({ pulse }) {
  const entries = morseTimingConfig.slice(0, pulse + 1);
  const isLit = morseTimingConfig[pulse]?.state === "on";

  return (
    <div
      className="mb-4 flex min-h-[1.5rem] w-[300px] shrink-0 flex-wrap items-center justify-center gap-[6px]"
      role="img"
      aria-label="Received Morse signal"
    >
      {entries.map((entry, index) => {
        if (entry.state === "on") {
          const isCurrent = isLit && index === pulse;

          return (
            <span
              key={index}
              className={`block h-2 rounded-full transition-all duration-100 ${
                entry.symbol === "."
                  ? "w-2"
                  : "w-6"
              } ${
                isCurrent
                  ? "bg-[#fff4bd] shadow-[0_0_10px_3px_rgba(255,225,143,0.7)]"
                  : "bg-[#e2b759]"
              }`}
            />
          );
        }

        // Wider spacer between letters
        if (entry.letterGap) {
          return (
            <span
              key={index}
              className="block w-3"
            />
          );
        }

        return null;
      })}
    </div>
  );
}

function StoneBeamView({ onPulse }) {
  const [pulse, setPulse] = useState(0);

  const isLit =
    morseTimingConfig[pulse].state === "on";

  // Tell the parent which step of the signal we're on
  useEffect(() => {
    onPulse?.(pulse);
  }, [pulse, onPulse]);

  useEffect(() => {
    let timeout;

    const next = (index) => {
      timeout = window.setTimeout(() => {
        const following =
          (index + 1) %
          morseTimingConfig.length;

        setPulse(following);
        next(following);
      }, morseTimingConfig[index].duration);
    };

    next(0);

    return () =>
      window.clearTimeout(timeout);
  }, []);

  return (
    <div
      className={`relative h-full w-full overflow-hidden rounded-full transition-[filter] duration-150 ${
        isLit
          ? "brightness-110"
          : "brightness-75"
      }`}
    >
      {/* Sea / night image */}
      <img
        src={lensClear}
        alt=""
        draggable={false}
        className="absolute left-1/2 top-1/2 h-[112%] w-[112%] max-w-none -translate-x-[51%] -translate-y-1/2 select-none object-cover pointer-events-none"
      />

      {/* Lighthouse beam coming from ABOVE, shifted right to land on the stone */}
      <div
        className={`pointer-events-none absolute left-[26%] top-[-18%] h-[125%] w-[68%] rotate-[15deg] origin-top transition-opacity duration-100 ${
          isLit
            ? "opacity-55"
            : "opacity-0"
        }`}
        style={{
          clipPath:
            "polygon(38% 0%, 62% 0%, 100% 100%, 0% 100%)",
          background:
            "linear-gradient(180deg, rgba(255,247,195,0.75) 0%, rgba(255,231,145,0.5) 35%, rgba(255,223,130,0.22) 70%, rgba(255,231,150,0.02) 100%)",
          filter: "blur(2px)",
        }}
      />

      {/* Brighter center of beam */}
      <div
        className={`pointer-events-none absolute left-[41%] top-[-12%] h-[118%] w-[38%] rotate-[15deg] origin-top transition-opacity duration-100 ${
          isLit
            ? "opacity-60"
            : "opacity-0"
        }`}
        style={{
          clipPath:
            "polygon(42% 0%, 58% 0%, 78% 100%, 22% 100%)",
          background:
            "linear-gradient(180deg, rgba(255,252,220,0.85) 0%, rgba(255,239,176,0.5) 42%, rgba(255,229,147,0.1) 100%)",
          filter: "blur(1px)",
        }}
      />

      {/* Small light source at the top */}
      <div
        className={`pointer-events-none absolute left-[53%] top-[2%] h-[7%] w-[7%] rounded-full transition-opacity duration-100 ${
          isLit
            ? "bg-[#fff4bd] opacity-80 shadow-[0_0_14px_6px_rgba(255,225,143,0.5)]"
            : "opacity-0"
        }`}
      />

      {/* Existing marker */}
      <div className="absolute bottom-[19%] right-[17%] h-[21%] w-[52%]">
        <i className="absolute left-[43%] top-[14%] h-[13%] w-[16%] rounded-full bg-[#738e90] opacity-55" />
        <b className="absolute left-[51%] top-[10%] h-[13%] w-[6%] rounded-[50%_50%_20%_20%] bg-[#1a2e38]" />
      </div>
    </div>
  );
}

function MorseInputForm({ onReset, onComplete }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState("idle");
  const [hasGuessed, setHasGuessed] = useState(false);
  const [confirmPulse, setConfirmPulse] = useState(false);

  useEffect(() => {
    if (!confirmPulse) return undefined;

    const timeoutId = window.setTimeout(() => setConfirmPulse(false), 700);
    return () => window.clearTimeout(timeoutId);
  }, [confirmPulse]);

  const confirm = (event) => {
    event.preventDefault();

    // Only one guess is allowed.
    if (hasGuessed) return;

    setConfirmPulse(true);
    const success =
      answer.trim().toUpperCase() === MORSE_WORD;

    setHasGuessed(true);
    setResult(
      success
        ? "success"
        : "failure",
    );

    // Correct answer = win.
    // Wrong answer = lose and skip the game.
    onComplete?.(success);
  };

  const reset = () => {
    setAnswer("");
    setResult("idle");
    setHasGuessed(false);
    onReset();
  };

  return (
    <section className="mx-auto w-full max-w-[430px] text-center">
      <form onSubmit={confirm}>
        <label
          htmlFor="morse-answer"
          className="text-[0.8rem]"
        >
          Decoded word
        </label>

        <div className="mt-1 flex gap-2">
          <input
            id="morse-answer"
            className="min-w-0 flex-1 border border-[#9d9170] bg-[#08141d] px-3 py-2 text-[#f7e4b2] outline-none focus:border-[#f2cb71] disabled:cursor-default disabled:opacity-60"
            value={answer}
            onChange={(event) =>
              setAnswer(event.target.value)
            }
            placeholder="Enter the signal"
            autoComplete="off"
            disabled={hasGuessed}
          />

          <button
            className={`border border-[#efca72] bg-[#e2b759] px-[0.95rem] py-2 font-bold text-[#302216] transition-all disabled:cursor-default disabled:opacity-50 ${
              confirmPulse
                ? "scale-105 brightness-125 shadow-[0_0_24px_rgba(255,225,143,0.95)] motion-safe:animate-[pulse_0.7s_ease-out]"
                : ""
            }`}
            type="submit"
            disabled={hasGuessed}
          >
            Confirm
          </button>
        </div>
      </form>

      {result !== "idle" && (
        <p
          className={`my-2 min-h-[1.6rem] text-[0.85rem] ${
            result === "success"
              ? "text-[#f5d98a]"
              : "text-[#e9a28d]"
          }`}
        >
          {result === "success"
            ? "The stone answers. The path is open."
            : "The signal fades. The path remains closed."}
        </p>
      )}

      <button
        className="mx-auto mt-2 block border border-[#a18c65] bg-transparent px-4 py-[0.5rem] text-[0.85rem] tracking-[0.08em] text-[#e0c993]"
        type="button"
        onClick={reset}
      >
        Restart signal
      </button>
    </section>
  );
}

function TelescopeScene({
  blur,
  onAdjustBlur,
  knobReset,
  onResetLens,
  morseReset,
  onResetMorse,
  timeLeft,
  resets,
  outcome,
  onMorseComplete,
  onInstructionsClose,
  showInstructionsOnLoad,
  totalTimeSeconds,
}) {
  // Current step of the light signal, reported by StoneBeamView
  const [pulse, setPulse] = useState(0);
  const [instructionsOpen, setInstructionsOpen] = useState(
    showInstructionsOnLoad,
  );

  const closeInstructions = useCallback(() => {
    setInstructionsOpen(false);
    onInstructionsClose();
  }, [onInstructionsClose]);

  useEffect(() => {
    if (!instructionsOpen) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") closeInstructions();
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [instructionsOpen, closeInstructions]);

  const clear = blur === 0;

  const blurRadiusPx = Math.min(
    MAX_BLUR_PX,
    (Math.abs(blur) / INITIAL_BLUR) * MAX_BLUR_PX,
  );

  return (
    <main className="relative flex h-screen w-full flex-col items-center overflow-hidden px-5 py-3 font-serif text-[#f4e5ba]">
      {/* Game background */}
      <img
        src={gameBg}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
      />

      {/* Header */}
      <header className="relative z-[3] shrink-0 text-center uppercase tracking-[0.18em] text-[#e8c978]">
        <div className="flex items-center justify-center gap-3">
          <p className="text-[0.95rem] normal-case tracking-[0.05em] text-[#e6dcc3]">
            Set the lens to zero.
          </p>
          <button
            className="border border-[#d0ad65] bg-[#101922cc] px-3 py-1 text-[0.7rem] font-bold normal-case tracking-[0.08em] text-[#f0ddb0] transition-colors hover:bg-[#253b4e]"
            type="button"
            onClick={() => setInstructionsOpen(true)}
          >
            Instructions
          </button>
        </div>

        <p className="mt-1 font-mono text-[1.2rem] font-bold text-[#f4e5ba]">
          Time: {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, "0")}
          {resets > 0 && (
            <span className="ml-3 font-serif text-[0.75rem] text-[#d7c28f]">
              (Resets: {resets})
            </span>
          )}
        </p>
        {(timeLeft <= 0 || outcome?.won === false) && (
          <p className="mt-1 text-[0.85rem] normal-case text-[#e9a28d]">
            Time has expired. The light has faded.
          </p>
        )}
      </header>

      {/* Game content */}
      <section className="relative z-[3] mx-auto flex w-full max-w-[600px] flex-1 flex-col items-center justify-center">
        {/* Morse readout, synced with the light */}
        {clear && (
          <MorseReadout pulse={pulse} />
        )}

        {/* Lens */}
        <div className="relative aspect-square w-[300px] shrink-0 overflow-hidden rounded-full shadow-[0_12px_45px_#000b]">
          {clear ? (
            <StoneBeamView
              key={morseReset}
              onPulse={setPulse}
            />
          ) : (
            <img
              src={lensBlurry}
              alt=""
              draggable={false}
              className="absolute left-1/2 top-1/2 h-[112%] w-[112%] max-w-none -translate-x-1/2 -translate-y-1/2 select-none object-cover pointer-events-none transition-[filter] duration-[800ms] ease-in-out"
              style={{
                filter: `blur(${blurRadiusPx}px)`,
              }}
            />
          )}

          <p className="absolute bottom-[0.2rem] left-1/2 z-[2] m-0 -translate-x-1/2 rounded-full border border-[#e4c98277] bg-[#09131dbb] px-[0.6rem] py-[0.2rem] font-mono text-[0.6rem] uppercase text-[#d7c28f]">
            Blur{" "}
            <strong>{blur}</strong>
          </p>
        </div>

        {/* Knobs */}
        {!clear && (
          <>
            <div className="mt-5 flex items-start justify-center gap-8">
              {/* Knob I = 7 */}
              <div className="text-center text-[0.78rem] uppercase text-[#f0ddb0]">
                <p className="mb-1">
                  Knob I
                </p>

                <Knob
                  key={`one-${knobReset}`}
                  value={KNOB_ONE_STEP}
                  image={knob10}
                  onStep={onAdjustBlur(KNOB_ONE_STEP)}
                  disabled={clear || timeLeft <= 0}
                />
              </div>

              {/* Knob II = 3 */}
              <div className="text-center text-[0.78rem] uppercase text-[#f0ddb0]">
                <p className="mb-1">
                  Knob II
                </p>

                <Knob
                  key={`two-${knobReset}`}
                  value={KNOB_TWO_STEP}
                  image={knob3}
                  onStep={onAdjustBlur(KNOB_TWO_STEP)}
                  disabled={clear || timeLeft <= 0}
                />
              </div>
            </div>

            <button
              className="mx-auto mt-3 block border border-[#d0ad65] bg-[#101922cc] px-4 py-[0.45rem] text-[0.85rem] tracking-[0.08em] text-[#f0ddb0] shadow-[0_5px_20px_#0006] disabled:cursor-default disabled:opacity-50"
              type="button"
              onClick={onResetLens}
              disabled={timeLeft <= 0}
            >
              Reset lens
            </button>
          </>
        )}

        {/* Signal stage */}
        {clear && (
          <div className="mt-5 w-full">
            <MorseInputForm
              onReset={onResetMorse}
              onComplete={onMorseComplete}
            />
          </div>
        )}
      </section>

      {instructionsOpen && (
        <div
          className="fixed inset-0 z-20 grid place-items-center bg-[#040b12bb] p-4 backdrop-blur-[5px]"
          role="presentation"
          onMouseDown={closeInstructions}
        >
          <section
            className="relative max-h-[min(88vh,680px)] w-full max-w-[620px] overflow-auto border border-[#c99b50] bg-[radial-gradient(ellipse_at_top,#263d50,#101d2a_75%)] p-8 text-[#f1dfb5] shadow-[0_20px_70px_#000,inset_0_0_30px_#162d3f] max-[650px]:px-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m5-game-instructions-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-3 top-2 border-0 bg-transparent text-[1.8rem] text-[#e3c684]"
              type="button"
              onClick={closeInstructions}
              aria-label="Close instructions"
            >
              &times;
            </button>

            <p className="text-[#e3c684]">The Lighthouse Signal</p>
            <h2 id="m5-game-instructions-title" className="mt-1 text-[1.6rem]">
              How to read the night
            </h2>

            <p className="mt-3 text-[#f5d98a]">
              You have {formatGameDuration(totalTimeSeconds)} in total to
              complete this game.
            </p>

            <ol className="mt-4 list-decimal space-y-3 pl-5">
              <li>
                Drag either knob like a dial. Knob I changes the blur by 7
                per step and Knob II changes it by 3. The lens clears only
                when Blur reaches exactly 0.
              </li>
              <li>
                After the knobs clear the lens, watch the lighthouse flashes
                carefully and use them to decode the hidden word.
              </li>
              <li>
                Enter the decoded word and press Confirm. You have only one
                chance to submit your answer.
              </li>
            </ol>

            <button
              className="mx-auto mt-7 block border border-[#e8c672] bg-[linear-gradient(#fae2a1,#c8913f)] px-[2.2rem] py-[0.8rem] font-bold text-[1.1rem] text-[#2d2118] shadow-[0_8px_28px_#0008] transition-all hover:brightness-110"
              type="button"
              onClick={closeInstructions}
            >
              Continue {" "}
              <span aria-hidden="true">&rarr;</span>
            </button>
          </section>
        </div>
      )}

      {outcome !== null && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-[#020913cc] p-5 backdrop-blur-[4px]">
          <section
            className={`relative w-full max-w-[460px] overflow-hidden border p-8 text-center shadow-[0_20px_70px_#000,inset_0_0_30px_#162d3f] motion-safe:animate-[fade_0.35s_ease] ${
              outcome.won
                ? "border-[#e8c672] bg-[radial-gradient(ellipse_at_top,#365266,#142534_72%)]"
                : "border-[#b66a5a] bg-[radial-gradient(ellipse_at_top,#4b3030,#1d151b_72%)]"
            }`}
            role="status"
            aria-live="assertive"
          >
            <div
              className={`mx-auto mb-4 grid size-16 place-items-center rounded-full border text-[2rem] ${
                outcome.won
                  ? "border-[#f4d98c] bg-[#e8c672]/20 text-[#fff1ba] shadow-[0_0_28px_rgba(232,198,114,0.7)]"
                  : "border-[#e49a86] bg-[#b65c50]/20 text-[#ffd4c8] shadow-[0_0_28px_rgba(210,102,86,0.55)]"
              }`}
            >
              {outcome.won ? "✦" : "×"}
            </div>

            <p className="text-[0.7rem] uppercase tracking-[0.18em] text-[#e8c978]">
              {outcome.won ? "The beacon answers" : "The light fades"}
            </p>
            <h2 className="mt-2 text-[1.9rem] font-normal text-[#f5e3b2]">
              {outcome.won
                ? "The path is open"
                : "The signal is lost"}
            </h2>
            <p className="mt-3 text-[0.9rem] text-[#e5dac0]">
              Continuing to the next chapter…
            </p>
          </section>
        </div>
      )}
    </main>
  );
}

function LighthouseScene({ onStart, totalTimeSeconds }) {
  const [
    instructionsOpen,
    setInstructionsOpen,
  ] = useState(true);

  useEffect(() => {
    if (!instructionsOpen) {
      return undefined;
    }

    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setInstructionsOpen(false);
      }
    };

    window.addEventListener(
      "keydown",
      closeOnEscape,
    );

    return () =>
      window.removeEventListener(
        "keydown",
        closeOnEscape,
      );
  }, [instructionsOpen]);

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#07131e] font-serif text-[#f4e5ba]">
      {/* Starting screen background */}
      <img
        src={background}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
      />

      <div className="pointer-events-none absolute inset-0 bg-[#03091155]" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[36%] bg-[linear-gradient(180deg,transparent,#03080dcc)]" />

      <section className="relative z-[3] flex w-full max-w-[760px] flex-col items-center px-6 pb-24 text-center">
        <p className="mb-2 text-[0.7rem] uppercase tracking-[0.2em] text-[#e8c978]">
          The Lighthouse Signal
        </p>

        <h1 className="text-[clamp(2.2rem,6vw,4rem)] font-normal leading-[1.05] text-[#f5e3b2] drop-shadow-[0_4px_14px_#0009]">
          The Lighthouse Signal
        </h1>

        <p className="mt-3 max-w-[520px] text-[0.95rem] text-[#e5dac0]">
          Tune the forgotten telescope.
          Clear the lens. Read the
          signal hidden in the night.
        </p>

        <div className="mt-8 flex items-center gap-3">
          <button
            className="border border-[#e8c672] bg-[#111e2cbb] px-[1.1rem] py-3 font-bold text-[#f3ddb0] shadow-[0_8px_28px_#0008] transition-colors hover:bg-[#253b4e]"
            type="button"
            onClick={() =>
              setInstructionsOpen(true)
            }
          >
            Instructions
          </button>

          <button
            className="border border-[#e8c672] bg-[linear-gradient(#fae2a1,#c8913f)] px-[2.2rem] py-[0.8rem] font-bold text-[1.1rem] text-[#2d2118] shadow-[0_8px_28px_#0008] transition-all hover:brightness-110"
            type="button"
            onClick={onStart}
          >
            Start Game{" "}
            <span>→</span>
          </button>
        </div>
      </section>

      {instructionsOpen && (
        <div
          className="fixed inset-0 z-20 grid place-items-center bg-[#040b12bb] p-4 backdrop-blur-[5px]"
          role="presentation"
          onMouseDown={() =>
            setInstructionsOpen(false)
          }
        >
          <section
            className="relative max-h-[min(88vh,680px)] w-full max-w-[620px] overflow-auto border border-[#c99b50] bg-[radial-gradient(ellipse_at_top,#263d50,#101d2a_75%)] p-8 text-[#f1dfb5] shadow-[0_20px_70px_#000,inset_0_0_30px_#162d3f] max-[650px]:px-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m5-instructions-title"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <button
              className="absolute right-3 top-2 border-0 bg-transparent text-[1.8rem] text-[#e3c684]"
              type="button"
              onClick={() =>
                setInstructionsOpen(false)
              }
              aria-label="Close instructions"
            >
              &times;
            </button>

            <p className="text-[#e3c684]">
              The Lighthouse Signal
            </p>

            <h2
              id="m5-instructions-title"
              className="mt-1 text-[1.6rem]"
            >
              How to read the night
            </h2>

            <p className="mt-3">
              A distant lighthouse is
              sending a message through
              the dark. Tune the telescope
              until the lens clears, then
              read the signal carried across
              the stone.
            </p>

            <p className="mt-3 text-[#f5d98a]">
              You have {formatGameDuration(totalTimeSeconds)} in total to
              complete this game.
            </p>

            <ol className="mt-4 list-decimal space-y-3 pl-5">
              <li>
                <strong>Adjust the lens:</strong>{" "}
                drag either knob like a dial.
                Knob I changes the blur by 7
                per rotation step, while Knob
                II changes it by 3. Drag
                clockwise to add and
                counter-clockwise to subtract.
                The lens clears only when the
                blur value is exactly 0.
              </li>

              <li>
                <strong>Decode the word:</strong>{" "}
                after the knobs clear the lens,
                watch the lighthouse flashes
                carefully and use them to work
                out the hidden word.
              </li>

              <li>
                <strong>Answer the word:</strong>{" "}
                type the word you believe the
                lighthouse is sending into the
                input field and press Confirm.
                You have only one chance to submit
                your answer. A correct answer means
                you win and the story continues.
                A wrong answer means you lose,
                and the game is skipped.
              </li>
            </ol>

            <button
              className="mx-auto mt-7 block border border-[#e8c672] bg-[linear-gradient(#fae2a1,#c8913f)] px-[2.2rem] py-[0.8rem] font-bold text-[1.1rem] text-[#2d2118] shadow-[0_8px_28px_#0008] transition-all hover:brightness-110"
              type="button"
              onClick={onStart}
            >
              Begin signal {" "}
              <span aria-hidden="true">→</span>
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

export default function M5({
  onComplete,
  session,
  onSessionUpdate,
}) {
  const minigameId = session?.minigameId || MINIGAME_ID;
  const saved = loadLocalSession();
  const initialDuration =
    session?.timerSeconds || DEFAULT_GAME_SECONDS;

  const [timerDurationSeconds, setTimerDurationSeconds] =
    useState(initialDuration);
  const [timeLeft, setTimeLeft] = useState(() => {
    if (saved && typeof saved.timeLeft === "number") return saved.timeLeft;
    return initialDuration;
  });
  // MinigameLoader creates the session (startedAt) before mounting us, so only
  // begunAt (set when Start is pressed) or saved progress means "already playing".
  const [started, setStarted] = useState(() =>
    Boolean(saved?.started || session?.begunAt)
  );
  const [blur, setBlur] = useState(() =>
    typeof saved?.blur === "number" ? saved.blur : INITIAL_BLUR
  );
  const [resets, setResets] = useState(() =>
    typeof saved?.resets === "number"
      ? saved.resets
      : session?.retries || 0
  );
  const [knobReset, setKnobReset] = useState(0);
  const [morseReset, setMorseReset] = useState(0);
  const [outcome, setOutcome] = useState(null);
  // A resumed game already went through the intro, so it doesn't reopen the
  // in-game instructions or pause the countdown behind them.
  const [instructionsAcknowledged, setInstructionsAcknowledged] =
    useState(() => Boolean(saved?.started || session?.begunAt));

  const sessionInitRef = useRef(false);
  const handleLoseRef = useRef(false);
  const handleWinRef = useRef(false);

  useMinigameOutcome(outcome, onComplete, 3000);

  // Sync server session once on mount
  useEffect(() => {
    if (sessionInitRef.current) return;
    sessionInitRef.current = true;

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`);
        if (data?.game) {
          const game = data.game;
          const rules = data.rules;
          const duration =
            game.timerSeconds || rules?.timerSeconds || timerDurationSeconds;
          setTimerDurationSeconds(duration);

          if (game.retries !== undefined) {
            setResets(game.retries);
          }

          if (game.completed) {
            clearLocalSession();
            setStarted(true);
            if (game.won) {
              setOutcome({ won: true, retries: game.retries || 0 });
            } else {
              handleLoseRef.current = true;
              setOutcome({ won: false, retries: game.retries || 0 });
            }
            return;
          }

          // Not begun yet (the loader's session): stay on the lighthouse intro.
          if (game.startedAt && (game.begunAt || loadLocalSession()?.started)) {
            const elapsed = Math.max(
              0,
              Math.floor(
                (Date.now() - new Date(game.startedAt).getTime()) / 1000
              )
            );
            const remaining = Math.max(0, duration - elapsed);
            const savedSession = loadLocalSession();
            const effectiveRemaining =
              remaining <= 0 && savedSession?.timeLeft > 0
                ? savedSession.timeLeft
                : remaining;

            setTimeLeft(effectiveRemaining);

            if (effectiveRemaining <= 0) {
              clearLocalSession();
              setStarted(true);
              handleLoseRef.current = true;
              setOutcome({ won: false, retries: game.retries || 0 });
            } else {
              if (savedSession) {
                if (typeof savedSession.blur === "number")
                  setBlur(savedSession.blur);
                if (typeof savedSession.resets === "number")
                  setResets(savedSession.resets);
              }
              setStarted(true);
              setInstructionsAcknowledged(true);
            }
          }
        }
      } catch (err) {
        console.warn("Could not sync minigame status from server:", err);
      }
    }

    syncSession();
  }, [minigameId, timerDurationSeconds]);

  // Local countdown timer
  useEffect(() => {
    if (
      !started ||
      !instructionsAcknowledged ||
      outcome !== null ||
      timeLeft <= 0
    ) return undefined;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [started, instructionsAcknowledged, outcome, timeLeft]);

  // Persist session state so reload stays intact
  useEffect(() => {
    if (!started || outcome !== null) return;
    saveLocalSession({
      started: true,
      blur,
      resets,
      timeLeft,
    });
  }, [started, blur, resets, timeLeft, outcome]);

  // Record timeout on server when time expires
  useEffect(() => {
    if (
      !started ||
      !instructionsAcknowledged ||
      timeLeft > 0 ||
      outcome !== null ||
      handleLoseRef.current
    )
      return;
    handleLoseRef.current = true;
    clearLocalSession();
    const timeTaken = timerDurationSeconds;
    api
      .post("/minigames/complete", {
        minigameId,
        won: false,
        retries: resets,
        timeTakenSeconds: timeTaken,
      })
      .then((res) => {
        onSessionUpdate?.(res.data?.game);
      })
      .catch((err) => {
        console.warn("Could not record timeout on server:", err);
      });
    setOutcome({ won: false, retries: resets, timeTakenSeconds: timeTaken });
  }, [
    started,
    instructionsAcknowledged,
    timeLeft,
    outcome,
    resets,
    minigameId,
    timerDurationSeconds,
    onSessionUpdate,
  ]);

  const handleStartGame = async () => {
    let duration = timerDurationSeconds;
    // Starts the server clock now (once per session), so the countdown and the
    // elapsed-time score exclude the time spent on the lighthouse intro.
    const game = await beginMinigame(minigameId);
    if (game) {
      if (game.retries !== undefined) setResets(game.retries);
      if (game.timerSeconds) {
        duration = game.timerSeconds;
        setTimerDurationSeconds(duration);
      }
      onSessionUpdate?.(game);
    }
    const elapsed = game?.startedAt
      ? Math.max(0, Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000))
      : 0;
    const remaining = Math.max(0, duration - elapsed);

    // The intro already explained the rules, so the in-game popup stays closed.
    setTimeLeft(remaining);
    setInstructionsAcknowledged(true);
    setStarted(true);
    saveLocalSession({
      started: true,
      blur: INITIAL_BLUR,
      resets: game?.retries ?? 0,
      timeLeft: remaining,
    });
  };

  const handleAdjustBlur = (amount) => (direction) => {
    setBlur((current) => current + direction * amount);
  };

  const handleResetLens = async () => {
    setBlur(INITIAL_BLUR);
    setKnobReset((key) => key + 1);
    const nextResets = resets + 1;
    setResets(nextResets);
    saveLocalSession({
      started: true,
      blur: INITIAL_BLUR,
      resets: nextResets,
      timeLeft,
    });

    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) {
        setResets(data.retries);
      }
      onSessionUpdate?.(data);
    } catch (err) {
      console.warn("Could not record retry on server:", err);
    }
  };

  const handleResetMorse = async () => {
    setMorseReset((key) => key + 1);
    const nextResets = resets + 1;
    setResets(nextResets);
    saveLocalSession({
      started: true,
      blur,
      resets: nextResets,
      timeLeft,
    });

    try {
      const { data } = await api.post("/minigames/retry-reset", {
        minigameId,
        deductLife: false,
      });
      if (data?.retries !== undefined) {
        setResets(data.retries);
      }
      onSessionUpdate?.(data);
    } catch (err) {
      console.warn("Could not record retry on server:", err);
    }
  };

  const handleMorseComplete = async (success) => {
    if (outcome !== null || handleWinRef.current || handleLoseRef.current)
      return;
    clearLocalSession();
    const timeTaken = Math.max(0, timerDurationSeconds - timeLeft);

    if (success) {
      handleWinRef.current = true;
      try {
        const { data } = await api.post("/minigames/complete", {
          minigameId,
          won: true,
          retries: resets,
          timeTakenSeconds: timeTaken,
        });
        onSessionUpdate?.(data?.game);
      } catch (err) {
        console.warn("Could not complete minigame win on server:", err);
      }
      setOutcome({ won: true, retries: resets, timeTakenSeconds: timeTaken });
    } else {
      handleLoseRef.current = true;
      try {
        const { data } = await api.post("/minigames/complete", {
          minigameId,
          won: false,
          retries: resets,
          timeTakenSeconds: timeTaken,
        });
        onSessionUpdate?.(data?.game);
      } catch (err) {
        console.warn("Could not complete minigame loss on server:", err);
      }
      setOutcome({ won: false, retries: resets, timeTakenSeconds: timeTaken });
    }
  };

  return (
    <>
      {!started ? (
        <LighthouseScene
          onStart={handleStartGame}
          totalTimeSeconds={timerDurationSeconds}
        />
      ) : (
        <TelescopeScene
          blur={blur}
          onAdjustBlur={handleAdjustBlur}
          knobReset={knobReset}
          onResetLens={handleResetLens}
          morseReset={morseReset}
          onResetMorse={handleResetMorse}
          timeLeft={timeLeft}
          resets={resets}
          outcome={outcome}
          onMorseComplete={handleMorseComplete}
          onInstructionsClose={() => setInstructionsAcknowledged(true)}
          showInstructionsOnLoad={!instructionsAcknowledged}
          totalTimeSeconds={timerDurationSeconds}
        />
      )}
    </>
  );
}
