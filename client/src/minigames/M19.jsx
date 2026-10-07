import { useEffect, useMemo, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'

import { M19_ASSETS } from './minigameAssets.js'

const {
  room: ROOM_IMAGE,
  radio: RADIO_IMAGE,
  clockVideo: CLOCK_VIDEO,
  boxLocked: BOX_LOCKED_IMAGE,
  boxOpen: BOX_OPEN_IMAGE,
} = M19_ASSETS

const GAME_SECONDS = 10 * 60

// The clock face replaces 1-12 with these symbols, in clock-position order.
// Frequency 7139 (from the radio) picks out positions 7, 1, 3, 9 -- the
// combination the box's dial lock expects, in that order.
const CLOCK_SYMBOLS = [
  { pos: 1, symbol: '🌙', name: 'Moon' },
  { pos: 2, symbol: '🔱', name: 'Trident' },
  { pos: 3, symbol: '🌊', name: 'Wave' },
  { pos: 4, symbol: '🦚', name: 'Peacock Feather' },
  { pos: 5, symbol: '🐘', name: 'Elephant' },
  { pos: 6, symbol: '🪢', name: 'Endless Knot' },
  { pos: 7, symbol: '🌳', name: 'Tree' },
  { pos: 8, symbol: '🏹', name: 'Bow & Arrow' },
  { pos: 9, symbol: '✴️', name: 'Star' },
  { pos: 10, symbol: '🔥', name: 'Flame' },
  { pos: 11, symbol: '☀️', name: 'Sun' },
  { pos: 12, symbol: '🪷', name: 'Lotus' },
]

const FREQUENCY = [7, 1, 3, 9]
const BOX_SOLUTION = FREQUENCY.map(
  (n) => CLOCK_SYMBOLS.find((s) => s.pos === n).symbol,
)

const ANSWER_WORD = 'TIME'
const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
)

// Hotspot regions, as percentages of the room artwork, hand-placed to sit
// over the clock, radio, box and door panel in `m19_room.png`.
const HOTSPOTS = [
  { id: 'clock', label: 'Clock', left: 14, top: 27, width: 26, height: 40 },
  { id: 'radio', label: 'Radio', left: 38, top: 44, width: 28, height: 25 },
  { id: 'box', label: 'Box', left: 27, top: 58, width: 31, height: 25 },
  { id: 'panel', label: 'Door Panel', left: 64.5, top: 28.5, width: 15, height: 7 },
]

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60,
  ).padStart(2, '0')}`

function ZoomBackdrop() {
  return (
    <img
      src={ROOM_IMAGE}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl"
    />
  )
}

function BackButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute left-4 top-4 z-10 rounded-lg border border-[#9a6a2d] bg-[linear-gradient(135deg,#4a2c12,#160c05)] px-5 py-2.5 font-serif text-sm font-bold uppercase tracking-[0.14em] text-[#e0b35e] shadow-[0_0_18px_rgba(205,147,55,0.2)] transition hover:-translate-y-0.5 hover:border-[#d09a43] hover:bg-[linear-gradient(135deg,#633d18,#1d0f06)]"
    >
      ‹ Back to Room
    </button>
  )
}

function SymbolDial({ value, onChange, disabled, correct }) {
  const entry = CLOCK_SYMBOLS[value]

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange((value + 1) % 12)}
        className="h-7 w-10 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] font-bold text-[#211508] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        aria-label="Next symbol"
      >
        ▲
      </button>

      <div
        className={[
          'grid h-16 w-16 place-items-center rounded-full border-2 bg-[radial-gradient(circle,#2a1f14,#120c07)] text-3xl shadow-[inset_0_0_14px_rgba(0,0,0,0.7)] transition-colors',
          correct ? 'border-[#5fd98a]' : 'border-[#8a6a3a]',
        ].join(' ')}
        title={entry.name}
      >
        <span aria-hidden="true">{entry.symbol}</span>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange((value + 11) % 12)}
        className="h-7 w-10 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] font-bold text-[#211508] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        aria-label="Previous symbol"
      >
        ▼
      </button>
    </div>
  )
}

function LetterDial({ value, onChange, correct }) {
  const index = LETTERS.indexOf(value)

  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(LETTERS[(index + 1) % 26])}
        className="h-7 w-12 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] font-bold text-[#211508] transition hover:brightness-110"
        aria-label="Next letter"
      >
        ▲
      </button>

      <div
        className={[
          'grid h-16 w-12 place-items-center rounded border-2 bg-[radial-gradient(circle,#2a1f14,#120c07)] text-2xl font-black text-[#f0dba8] shadow-[inset_0_0_14px_rgba(0,0,0,0.7)] transition-colors',
          correct ? 'border-[#5fd98a]' : 'border-[#8a6a3a]',
        ].join(' ')}
      >
        {value}
      </div>

      <button
        type="button"
        onClick={() => onChange(LETTERS[(index + 25) % 26])}
        className="h-7 w-12 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] font-bold text-[#211508] transition hover:brightness-110"
        aria-label="Previous letter"
      >
        ▼
      </button>
    </div>
  )
}

function M19({ globalTimer = null, onSolved, onComplete }) {
  const [hasStarted, setHasStarted] = useState(false)
  const [secondsRemaining, setSecondsRemaining] = useState(GAME_SECONDS)
  const [view, setView] = useState('room')
  const [dials, setDials] = useState([0, 0, 0, 0])
  const [boxSolved, setBoxSolved] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [letters, setLetters] = useState(['A', 'A', 'A', 'A'])
  const [won, setWon] = useState(false)

  const timeUp = hasStarted && secondsRemaining === 0 && !won
  const locked = !hasStarted || won || timeUp

  useMinigameOutcome(won ? true : timeUp ? false : null, onComplete)

  useEffect(() => {
    if (!hasStarted || secondsRemaining === 0 || won) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [hasStarted, secondsRemaining, won])

  useEffect(() => {
    if (won) {
      onSolved?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won])

  const dialSymbols = useMemo(
    () => dials.map((d) => CLOCK_SYMBOLS[d].symbol),
    [dials],
  )

  const openView = (id) => {
    if (locked) return

    if (id === 'panel') {
      setPanelOpen(true)
      return
    }

    setView(id)
  }

  const closeView = () => setView('room')

  const setDial = (index, value) => {
    if (locked || boxSolved) return

    const next = dials.map((d, i) => (i === index ? value : d))
    setDials(next)

    const solved = next.every(
      (d, i) => CLOCK_SYMBOLS[d].symbol === BOX_SOLUTION[i],
    )

    if (solved) {
      setBoxSolved(true)
    }
  }

  const setLetter = (index, value) => {
    if (locked) return

    const next = letters.map((l, i) => (i === index ? value : l))
    setLetters(next)

    if (next.join('') === ANSWER_WORD) {
      setWon(true)
      setPanelOpen(false)
    }
  }

  const startGame = () => setHasStarted(true)

  return (
    <main
      className="relative min-h-screen overflow-hidden bg-[#0b0704] font-serif text-[#f2d59a]"
      aria-label="The Keeper's Study"
    >
      <section className="relative mx-auto w-full max-w-[1100px] p-[clamp(14px,2.4vw,28px)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-y border-[#4a321e99] px-2 py-2">
          <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            The Keeper&apos;s Study
          </span>

          {globalTimer && (
            <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold">
              {globalTimer}
            </span>
          )}

          <span className="min-w-[100px] rounded border border-[#624015] bg-[linear-gradient(135deg,#f0d481,#a9782f)] px-3 py-2 text-center text-sm font-bold tabular-nums shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            Time: {formatTime(secondsRemaining)}
          </span>
        </div>

        <div
          className="relative mx-auto w-full overflow-hidden rounded-sm border border-[#c89548]/45 bg-black shadow-[0_18px_60px_rgba(0,0,0,0.55)]"
          style={{ aspectRatio: '3 / 2' }}
        >
          <img
            src={ROOM_IMAGE}
            alt="A study filled with books, a radio, a carved clock and a locked box"
            className="absolute inset-0 h-full w-full object-contain"
          />

          {HOTSPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => openView(spot.id)}
              disabled={locked}
              aria-label={`Inspect the ${spot.label.toLowerCase()}`}
              className="absolute cursor-pointer disabled:cursor-not-allowed"
              style={{
                left: `${spot.left}%`,
                top: `${spot.top}%`,
                width: `${spot.width}%`,
                height: `${spot.height}%`,
              }}
            />
          ))}
        </div>

        {!locked && (
          <p className="mt-3 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#c9a46a]">
            Click the clock, the radio, the box, or the door panel to
            investigate.
          </p>
        )}
      </section>

      {/* Radio zoom */}
      {view === 'radio' && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black">
          <ZoomBackdrop />
          <BackButton onClick={closeView} />
          <img
            src={RADIO_IMAGE}
            alt="An old radio tuned to frequency 7139"
            className="absolute inset-0 h-full w-full object-contain p-[6%]"
          />
        </div>
      )}

      {/* Clock zoom (looping video) */}
      {view === 'clock' && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black">
          <ZoomBackdrop />
          <BackButton onClick={closeView} />
          <video
            src={CLOCK_VIDEO}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-contain p-[6%]"
          />
        </div>
      )}

      {/* Box zoom: locked dial puzzle, then the opened box */}
      {view === 'box' && (
        <div className="fixed inset-0 z-50 overflow-hidden bg-black">
          <ZoomBackdrop />
          <BackButton onClick={closeView} />

          <img
            src={boxSolved ? BOX_OPEN_IMAGE : BOX_LOCKED_IMAGE}
            alt={
              boxSolved
                ? 'The opened box, showing roman numerals and four words'
                : 'A locked box with a four-symbol dial lock'
            }
            className="absolute inset-0 h-full w-full object-contain p-[6%]"
          />

          {!boxSolved && (
            <div className="absolute bottom-[8%] left-1/2 flex -translate-x-1/2 gap-4 rounded-lg border border-[#9a6a2d] bg-[#120c07e6] px-6 py-4 shadow-[0_10px_30px_rgba(0,0,0,0.6)]">
              {dials.map((d, i) => (
                <SymbolDial
                  key={i}
                  value={d}
                  onChange={(value) => setDial(i, value)}
                  correct={dialSymbols[i] === BOX_SOLUTION[i]}
                />
              ))}
            </div>
          )}

          {boxSolved && (
            <p className="absolute bottom-[6%] left-1/2 w-[min(420px,88vw)] -translate-x-1/2 rounded-lg border border-[#5fd98a] bg-[#0b2a16e6] px-5 py-3 text-center text-sm font-bold text-[#c9f2d6] shadow-[0_10px_30px_rgba(0,0,0,0.6)]">
              The lock falls open. Read the numerals on the lid against the
              four words below&mdash;they spell your key.
            </p>
          )}
        </div>
      )}

      {/* Door panel: 4-letter word lock */}
      {panelOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]"
          role="presentation"
        >
          <section
            className="relative w-[min(460px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m19-panel-title"
          >
            <button
              className="absolute right-2.5 top-2.5 h-8 w-8 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] text-xl font-bold"
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close panel"
            >
              ×
            </button>

            <h2
              id="m19-panel-title"
              className="mb-2 text-lg font-bold uppercase tracking-[.12em]"
            >
              The Door Panel
            </h2>

            <p className="mx-auto mb-5 max-w-[340px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              Four empty brass windows wait on the door. Scroll each one to
              the right letter and set your key in place.
            </p>

            <div className="mb-2 flex justify-center gap-3 rounded-lg border border-[#7c572d] bg-[#120c07] px-5 py-4">
              {letters.map((letter, i) => (
                <LetterDial
                  key={i}
                  value={letter}
                  onChange={(value) => setLetter(i, value)}
                  correct={letter === ANSWER_WORD[i]}
                />
              ))}
            </div>
          </section>
        </div>
      )}

      {!hasStarted && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#17100b9c] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(430px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m19-briefing-title"
          >
            <h2
              id="m19-briefing-title"
              className="mb-2 text-xl font-bold uppercase tracking-[.12em]"
            >
              The Keeper&apos;s Study
            </h2>

            <p className="mx-auto mb-4 max-w-[320px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              Three objects in this room hold a secret. Find it, and set it
              into the door before time runs out.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <p className="text-base font-bold">
              Click the radio, the clock and the box to examine them closely.
              Each reveals a piece of the puzzle. Use what you learn to open
              the box, then set your answer into the door panel to escape.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <div className="my-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-left text-sm font-bold text-[#4a2e17]">
              <span>Time</span>
              <strong>{formatTime(GAME_SECONDS)}</strong>
            </div>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <button
              className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-8 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110"
              type="button"
              onClick={startGame}
            >
              Start Game
            </button>
          </section>
        </div>
      )}

      {timeUp && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(420px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="mb-2 text-2xl font-black uppercase tracking-[.16em] text-[#6e2f23]">
              Time&apos;s Up
            </h2>

            <p className="mx-auto max-w-[300px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              The candles gutter out before the door reveals its secret.
            </p>
          </section>
        </div>
      )}

      {won && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(420px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="mb-2 text-xl font-bold uppercase tracking-[.12em]">
              TIME
            </h2>

            <p className="mx-auto max-w-[300px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              The panel clicks into place. The door swings open.
            </p>
          </section>
        </div>
      )}
    </main>
  )
}

export default M19
