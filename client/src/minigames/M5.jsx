import { useEffect, useRef, useState } from "react";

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

const css = String.raw;
const styles = css`
  * {
    box-sizing: border-box;
  }
  /* ---- Lighthouse intro scene ---- */
  .m5-scene {
    min-height: 100vh;
    overflow: hidden;
    position: relative;
    background: radial-gradient(
      ellipse at 74% 8%,
      #243d5e 0,
      #101f34 33%,
      #06111d 78%
    );
    color: #f4e5ba;
    font-family: Georgia, serif;
  }
  .lighthouse-scene {
    isolation: isolate;
  }
  .stars {
    position: absolute;
    inset: 0;
    background-image:
      radial-gradient(#d6cfad 1px, transparent 1.5px),
      radial-gradient(#fff5d3 1px, transparent 1.5px);
    background-size:
      81px 70px,
      127px 113px;
    opacity: 0.55;
  }
  .moon {
    position: absolute;
    right: 14%;
    top: 10%;
    width: 9rem;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #f7e9bb;
    box-shadow: 0 0 60px 18px #e6c67a55;
  }
  .sea {
    position: absolute;
    left: -5%;
    width: 110%;
    background: repeating-linear-gradient(
      175deg,
      transparent 0 10px,
      #6f93a522 12px 14px,
      transparent 17px
    );
  }
  .sea-back {
    height: 32%;
    bottom: 18%;
    background-color: #0a2639;
  }
  .sea-front {
    height: 25%;
    bottom: -2%;
    background-color: #061a2a;
    z-index: 3;
  }
  .lighthouse {
    position: absolute;
    z-index: 2;
    bottom: 20%;
    left: 48%;
    width: 10rem;
    height: 27rem;
    transform: translateX(-50%) scale(1.08);
    transform-origin: bottom;
  }
  .tower {
    position: absolute;
    bottom: 0;
    left: 2.9rem;
    width: 4.15rem;
    height: 22rem;
    background: linear-gradient(90deg, #263342, #ddd0ad 48%, #756d64);
    clip-path: polygon(20% 0, 80% 0, 100% 100%, 0 100%);
  }
  .lantern-room {
    position: absolute;
    top: 2.2rem;
    left: 2.1rem;
    width: 5.8rem;
    height: 3.8rem;
    border: 5px solid #18212a;
    background: repeating-linear-gradient(
      90deg,
      #fbdc7e 0 12px,
      #302b25 13px 17px
    );
    box-shadow: 0 0 30px #f5bf5188;
  }
  .lighthouse-glow {
    position: absolute;
    z-index: -1;
    top: 2.6rem;
    left: -22rem;
    width: 26rem;
    height: 4rem;
    transform: skewY(-7deg);
    background: linear-gradient(90deg, transparent, #ffd46744 58%, #ffe69f88);
    filter: blur(3px);
  }
  .lighthouse-rock {
    position: absolute;
    bottom: -1rem;
    left: 0;
    width: 10rem;
    height: 4.2rem;
    border-radius: 48% 42% 18% 15%;
    background: #14202b;
    box-shadow: inset 12px 8px 0 #26313b;
  }
  .character {
    position: absolute;
    z-index: 4;
    bottom: 20%;
    width: 1.8rem;
    height: 4.7rem;
    border-radius: 42% 42% 16% 16%;
    background: linear-gradient(90deg, #03080d, #111d26 55%, #02070b);
    clip-path: polygon(25% 15%, 75% 15%, 90% 42%, 100% 100%, 0 100%, 10% 42%);
  }
  .character:before {
    content: "";
    position: absolute;
    top: -1.15rem;
    left: 0.37rem;
    width: 1.05rem;
    height: 1.22rem;
    border-radius: 50%;
    background: #0a121a;
    box-shadow: -0.15rem 0.2rem 0 #071018;
  }
  .character:after {
    content: "";
    position: absolute;
    left: -0.3rem;
    bottom: 0.15rem;
    width: 2.4rem;
    height: 2.2rem;
    background: #0a151e;
    border-radius: 55% 55% 8% 8%;
    clip-path: polygon(16% 0, 84% 0, 100% 100%, 0 100%);
  }
  .character-one {
    left: 34%;
    transform: scale(1.05);
  }
  .character-two {
    right: 31%;
    transform: scale(0.89);
  }
  .lighthouse-scene:after {
    content: "";
    position: absolute;
    inset: auto 0 0;
    height: 43%;
    background: linear-gradient(180deg, transparent, #020b13aa 75%);
    pointer-events: none;
  }
  .next-button {
    position: absolute;
    z-index: 5;
    bottom: 2rem;
    left: 50%;
    transform: translateX(-50%);
    padding: 0.8rem 2.2rem;
    border: 1px solid #e8c672;
    color: #2d2118;
    background: linear-gradient(#fae2a1, #c8913f);
    font-weight: 700;
    font-size: 1.2rem;
    box-shadow: 0 8px 28px #0008;
    cursor: pointer;
  }
  .intro-actions {
    position: absolute;
    z-index: 6;
    bottom: 2rem;
    left: 50%;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    transform: translateX(-50%);
  }
  .intro-actions button {
    position: static;
    transform: none;
    padding: 0.75rem 1.1rem;
    border: 1px solid #e8c672;
    color: #2d2118;
    background: linear-gradient(#fae2a1, #c8913f);
    font-weight: 700;
    box-shadow: 0 8px 28px #0008;
  }
  .instructions-button {
    color: #f3ddb0 !important;
    background: #1a2c3caa !important;
  }
  .instructions-modal {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    padding: 1rem;
    background: #040b12bb;
    backdrop-filter: blur(5px);
  }
  .instructions-dialog {
    position: relative;
    width: min(100%, 620px);
    max-height: min(88vh, 680px);
    overflow: auto;
    padding: 2rem 2.2rem;
    border: 1px solid #c99b50;
    color: #f1dfb5;
    background: radial-gradient(ellipse at top, #263d50, #101d2a 75%);
    box-shadow:
      0 20px 70px #000,
      inset 0 0 30px #162d3f;
  }
  .instructions-dialog h2 {
    margin: 0.35rem 0 0.8rem;
    color: #e3c684;
    font-size: 1.8rem;
    font-weight: normal;
  }
  .instructions-dialog p {
    margin: 0.65rem 0;
    color: #e6dcc3;
    line-height: 1.55;
  }
  .instructions-dialog strong {
    color: #f1dfb5;
  }
  .instructions-close {
    position: absolute;
    top: 0.65rem;
    right: 0.8rem;
    border: 0;
    color: #e3c684;
    background: transparent;
    font-size: 1.8rem;
    cursor: pointer;
  }
  .instructions-dialog ol {
    margin: 1rem 0 0;
    padding-left: 1.4rem;
    color: #e6dcc3;
  }
  .instructions-dialog li {
    margin: 0.8rem 0;
    padding-left: 0.3rem;
    line-height: 1.5;
  }
  .instructions-dialog li::marker {
    color: #e3c684;
    font-weight: bold;
  }
  .telescope-scene {
    padding: 2rem 1.25rem 5rem;
  }
  .telescope-header {
    text-align: center;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #e8c978;
  }
  .telescope-header span {
    font-size: 0.83rem;
  }
  .telescope-header p {
    margin: 0.5rem 0 1.7rem;
    color: #e6dcc3;
    font-size: 1.1rem;
    letter-spacing: 0.05em;
    text-transform: none;
  }
  .telescope-console {
    width: min(100%, 770px);
    margin: auto;
    padding: 2rem;
    background: linear-gradient(135deg, #182b3aee, #0c1722ee);
    border: 1px solid #6f789066;
    box-shadow: 0 22px 55px #0008;
  }
  /* ---- Telescope lens and knobs ---- */
  .lens {
    position: relative;
    width: min(63vw, 330px);
    aspect-ratio: 1;
    margin: auto;
    overflow: hidden;
    border-radius: 50%;
    border: 12px solid #26333d;
    box-shadow:
      0 0 0 3px #987a47,
      0 0 45px #000 inset;
  }
  .lens-world {
    position: absolute;
    inset: -12%;
    background:
      radial-gradient(circle at 62% 25%, #e7dda8 0 8%, transparent 9%),
      linear-gradient(#2d4c6b 0 48%, #102f41 49%);
    filter: blur(10px);
    transform: scale(1.1);
    transition:
      filter 0.8s ease,
      transform 0.8s ease;
  }
  .lens-water {
    position: absolute;
    bottom: 0;
    width: 100%;
    height: 42%;
    background: repeating-linear-gradient(
      176deg,
      #4a708244 0 3px,
      transparent 4px 16px
    );
  }
  .lens-lighthouse {
    position: absolute;
    bottom: 28%;
    left: 33%;
    height: 48%;
    width: 2rem;
    background: #ded5b7;
    clip-path: polygon(27% 0, 73% 0, 100% 100%, 0 100%);
  }
  .lens-lighthouse i {
    position: absolute;
    top: -9%;
    left: -15%;
    width: 130%;
    height: 16%;
    background: #f1bf61;
  }
  .lens-rim {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    box-shadow: inset 0 0 28px #000c;
  }
  .blur-readout {
    position: absolute;
    bottom: 0.2rem;
    left: 50%;
    transform: translateX(-50%);
    margin: 0;
    padding: 0.25rem 0.65rem;
    border: 1px solid #e4c98277;
    border-radius: 100px;
    background: #09131dbb;
    color: #d7c28f;
    font-family: monospace;
    font-size: 0.64rem;
    text-transform: uppercase;
  }
  .blur-readout strong {
    margin-left: 0.45rem;
    color: #fff0bc;
    font-size: 1rem;
  }
  .knob-deck {
    display: flex;
    justify-content: center;
    gap: 3.6rem;
    margin: 1.7rem 0 1.3rem;
  }
  .knob-control {
    text-align: center;
    color: #c7bb98;
    font-size: 0.9rem;
    text-transform: uppercase;
  }
  .knob-control p {
    margin: 0 0 0.7rem;
  }
  .knob-control > span {
    display: block;
    margin-top: 0.45rem;
    font-family: monospace;
    font-size: 0.63rem;
    color: #e6c676;
  }
  .knob {
    position: relative;
    display: grid;
    place-items: center;
    width: 5.8rem;
    aspect-ratio: 1;
    border: 5px solid #121a20;
    border-radius: 50%;
    background: radial-gradient(
      circle at 35% 28%,
      #6f8590,
      #2b3a42 57%,
      #10191f 61%
    );
    box-shadow:
      inset 0 0 0 4px #8095a044,
      0 7px 12px #0008;
    touch-action: none;
    transform: rotate(var(--rotation));
    transition: transform 0.12s linear;
    cursor: pointer;
  }
  .knob:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .knob-notch {
    position: absolute;
    top: 0.32rem;
    width: 0.22rem;
    height: 1rem;
    background: #f1d681;
  }
  .knob-value {
    font-family: monospace;
    color: #f9e5ac;
    font-size: 1.45rem;
    transform: rotate(calc(var(--rotation) * -1));
  }
  .reset-button {
    display: block;
    margin: 0 auto;
    padding: 0.56rem 1rem;
    border: 1px solid #a18c65;
    background: transparent;
    color: #e0c993;
    letter-spacing: 0.08em;
    font-size: 0.87rem;
    cursor: pointer;
  }
  /* ---- Morse beam and answer form ---- */
  .stone-beam-view {
    position: relative;
    min-height: 20rem;
    overflow: hidden;
    border: 1px solid #657b8b66;
    background: linear-gradient(#122a41 0 58%, #0b2636 59%);
    box-shadow: inset 0 -35px 50px #03111c;
  }
  .distant-light {
    position: absolute;
    top: 2.2rem;
    left: 18%;
    width: 1rem;
    height: 5rem;
    background: #33414a;
  }
  .distant-light i {
    position: absolute;
    top: -0.3rem;
    left: -0.18rem;
    width: 1.35rem;
    height: 0.45rem;
    background: #e9c86d;
  }
  .sweeping-beam {
    position: absolute;
    top: 2.2rem;
    left: 20%;
    width: 63%;
    height: 12rem;
    background: linear-gradient(105deg, #f9df8755, transparent 73%);
    clip-path: polygon(0 0, 100% 47%, 100% 54%, 0 100%);
    opacity: 0.05;
  }
  .signal-stone {
    position: absolute;
    bottom: 15%;
    right: 23%;
    width: 10rem;
    height: 5rem;
    background: #243846;
    clip-path: polygon(
      0 100%,
      12% 52%,
      30% 60%,
      48% 12%,
      72% 49%,
      89% 39%,
      100% 100%
    );
  }
  .signal-stone i {
    position: absolute;
    left: 42%;
    top: 25%;
    width: 2rem;
    height: 1rem;
    border-radius: 50%;
    background: #405c65;
  }
  .signal-stone b {
    position: absolute;
    left: 48%;
    top: 12%;
    width: 0.7rem;
    height: 1.2rem;
    border-radius: 50% 50% 20% 20%;
    background: #17252d;
  }
  .beam-water {
    position: absolute;
    bottom: 0;
    width: 100%;
    height: 24%;
    background: repeating-linear-gradient(
      177deg,
      #83b6bf25 0 2px,
      transparent 3px 12px
    );
  }
  .beam-lit .distant-light i {
    background: #fff2aa;
    box-shadow: 0 0 15px 5px #ffd75b;
  }
  .beam-lit .sweeping-beam {
    opacity: 1;
  }
  .beam-lit .signal-stone {
    box-shadow: inset 16px -5px 20px #e9cf7255;
  }
  .morse-panel {
    max-width: 430px;
    margin: 1.7rem auto 0;
    text-align: center;
  }
  .morse-panel label {
    display: block;
    margin-bottom: 0.45rem;
    color: #c6c1ad;
    font-size: 0.85rem;
  }
  .answer-row {
    display: flex;
    gap: 0.5rem;
  }
  .answer-row input {
    min-width: 0;
    flex: 1;
    padding: 0.65rem 0.75rem;
    border: 1px solid #9d9170;
    background: #08141d;
    color: #f7e4b2;
    outline: none;
  }
  .confirm-button {
    padding: 0.65rem 0.95rem;
    border: 1px solid #efca72;
    background: #e2b759;
    color: #302216;
    font-weight: 700;
    cursor: pointer;
  }
  .morse-result {
    min-height: 2.8rem;
    margin: 1rem 0;
    color: #f5d98a;
  }
  .morse-result.failure {
    color: #e9a28d;
  }
  .morse-panel .reset-button {
    margin-top: 1rem;
  }
  @media (max-width: 650px) {
    .lighthouse {
      left: 55%;
      transform: translateX(-50%) scale(0.78);
    }
    .character-one {
      left: 22%;
    }
    .character-two {
      right: 17%;
    }
    .knob-deck {
      gap: 1.8rem;
    }
    .telescope-console {
      padding: 1.5rem 1rem;
    }
    .morse-panel {
      padding: 1.6rem 1rem;
    }
    .intro-actions {
      bottom: 1.2rem;
      width: calc(100% - 2rem);
      justify-content: center;
    }
    .intro-actions button {
      font-size: 0.88rem;
    }
    .instructions-dialog {
      padding: 1.8rem 1.2rem;
    }
    .instructions-dialog h2 {
      font-size: 1.45rem;
    }
  }
`;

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
      className="knob"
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
      <span className="knob-notch" />
      <span className="knob-value">{value}</span>
    </button>
  );
}

function StoneBeamView() {
  const [pulse, setPulse] = useState(0);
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
      className={`stone-beam-view ${morseTimingConfig[pulse].state === "on" ? "beam-lit" : ""}`}
    >
      <div className="distant-light">
        <i />
      </div>
      <div className="sweeping-beam" />
      <div className="signal-stone">
        <i />
        <b />
      </div>
      <div className="beam-water" />
    </div>
  );
}

function MorseInputForm({ onReset }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState("idle");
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
    <section className="morse-panel">
      <form onSubmit={confirm}>
        <label htmlFor="morse-answer">Decoded word</label>
        <div className="answer-row">
          <input
            id="morse-answer"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            placeholder="Enter the signal"
            autoComplete="off"
          />
          <button className="confirm-button" type="submit">
            Confirm
          </button>
        </div>
      </form>
      {result !== "idle" && (
        <p className={`morse-result ${result}`}>
          {result === "success"
            ? "The stone answers. The path is open."
            : "The sea keeps its secret. Read the signal again."}
        </p>
      )}
      <button className="reset-button" type="button" onClick={reset}>
        Restart signal
      </button>
    </section>
  );
}

function TelescopeScene() {
  // Lens state stays separate from the Morse state so resetting one does not replay the other.
  const [blur, setBlur] = useState(INITIAL_BLUR);
  const [knobReset, setKnobReset] = useState(0);
  const [morseReset, setMorseReset] = useState(0);
  const clear = blur === 0;
  const adjust = (amount) => (direction) =>
    setBlur((current) => current + direction * amount);
  const resetLens = () => {
    setBlur(INITIAL_BLUR);
    setKnobReset((key) => key + 1);
  };
  return (
    <main className="m5-scene telescope-scene">
      <header className="telescope-header">
        <span>The Lighthouse Signal</span>
        <p>Set the lens to zero.</p>
      </header>
      <section className="telescope-console">
        <div className={`lens ${clear ? "lens-clear lens-signal" : ""}`}>
          {clear ? (
            <StoneBeamView key={morseReset} />
          ) : (
            <div className="lens-world">
              <div className="lens-water" />
              <div className="lens-lighthouse">
                <i />
              </div>
            </div>
          )}
          <div className="lens-rim" />
          <p className="blur-readout">
            Blur <strong>{blur}</strong>
          </p>
        </div>
        <div className="knob-deck">
          <div className="knob-control">
            <p>Knob I</p>
            <Knob
              key={`one-${knobReset}`}
              value={KNOB_ONE_STEP}
              onStep={adjust(KNOB_ONE_STEP)}
              disabled={clear}
            />
            <span>± {KNOB_ONE_STEP}</span>
          </div>
          <div className="knob-control">
            <p>Knob II</p>
            <Knob
              key={`two-${knobReset}`}
              value={KNOB_TWO_STEP}
              onStep={adjust(KNOB_TWO_STEP)}
              disabled={clear}
            />
            <span>± {KNOB_TWO_STEP}</span>
          </div>
        </div>
        <button className="reset-button" type="button" onClick={resetLens}>
          Reset lens
        </button>
        {clear && (
          <MorseInputForm onReset={() => setMorseReset((key) => key + 1)} />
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
    <main className="m5-scene lighthouse-scene">
      <div className="stars" />
      <div className="moon" />
      <div className="sea sea-back" />
      <div className="lighthouse">
        <i className="lighthouse-glow" />
        <i className="lantern-room" />
        <i className="tower" />
        <i className="lighthouse-rock" />
      </div>
      <div className="character character-one" />
      <div className="character character-two" />
      <div className="sea sea-front" />
      <div className="intro-actions">
        <button
          className="instructions-button"
          type="button"
          onClick={() => setInstructionsOpen(true)}
        >
          Instructions
        </button>
        <button className="next-button" type="button" onClick={onNext}>
          Start Game <span>→</span>
        </button>
      </div>
      {instructionsOpen && (
        <div
          className="instructions-modal"
          role="presentation"
          onMouseDown={() => setInstructionsOpen(false)}
        >
          <section
            className="instructions-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m5-instructions-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="instructions-close"
              type="button"
              onClick={() => setInstructionsOpen(false)}
              aria-label="Close instructions"
            >
              ×
            </button>
            <p className="eyebrow">The Lighthouse Signal</p>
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

export default function M5() {
  // The intro is intentionally local state; restarting the app returns to the lighthouse.
  const [scene, setScene] = useState("lighthouse");
  return (
    <>
      <style>{styles}</style>
      {scene === "lighthouse" ? (
        <LighthouseScene onNext={() => setScene("telescope")} />
      ) : (
        <TelescopeScene />
      )}
    </>
  );
}
