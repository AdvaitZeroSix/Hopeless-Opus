
import { useMemo, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'

const CODES = [
  '01', '10', '11', '00', '101', '110', '011', '001', '111', '100', '010',
  '000', '1010', '1101', '0111', '0011', '1001', '1110', '0101', '1100',
  '0010', '1011', '0110', '1000', '1111', '0100',
]

const SYMBOLS = [
  '⌁', '⌇', '⋔', '⊥', '⌞', '⌟', '⌜', '⌝', '≋', '⋮', '⋰', '⋱',
  '†', '‡', '※', '⁕', '⁑', '⌘', '⌗', '⋏', '⋎', '⌖', '⌑', '⟟', '⟡', '≠',
]

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const CODE_INDEX = Object.fromEntries(CODES.map((code, index) => [code, index]))

const WORDS = [
  {
    id: 'surya',
    label: 'Inscription I',
    answer: 'SURYA',
    codes: ['0101', '0010', '1110', '1111', '01'],
    anchor: 'S',
    hint: 'The name of the sun.',
  },
  {
    id: 'vara',
    label: 'Inscription II',
    answer: 'VARA',
    codes: ['1011', '01', '1110', '01'],
    anchor: 'V',
    hint: 'A word associated with a boon or blessing.',
  },
  {
    id: 'step',
    label: 'Inscription III',
    answer: 'STEP',
    codes: ['0101', '1100', '101', '0011'],
    anchor: 'S',
    hint: 'One level in a staircase.',
  },
  {
    id: 'well',
    label: 'Inscription IV',
    answer: 'WELL',
    codes: ['0110', '101', '000', '000'],
    anchor: 'W',
    hint: 'A water source, often reached by steps.',
  },
]

const RING_LENGTHS = {
  binary: CODES.length,
  letter: LETTERS.length,
  symbol: SYMBOLS.length,
}

const modulo = (value, divisor) =>
  ((value % divisor) + divisor) % divisor

function Ring({ values, radius, rotation, tone, kind }) {
  const step = 360 / values.length

  return (
    <div
      className="absolute inset-0 rounded-full transition-transform duration-200"
      style={{ transform: `rotate(${rotation * step}deg)` }}
    >
      {values.map((value, index) => {
        const angle = index * step

        return (
          <div
            key={`${kind}-${value}-${index}`}
            className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center font-bold leading-none"
            style={{
              transform: `rotate(${angle}deg) translateY(-${radius}cqw) rotate(${-angle - rotation * step}deg)`,
            }}
          >
            <span
              className={
                kind === 'binary'
                  ? 'min-w-[7cqw] rounded-sm border border-[#76552a] bg-[#f7df9d] px-[.45cqw] py-[.38cqw] text-center font-mono text-[3.15cqw] tracking-[-.04em] text-[#281707] shadow-[0_1px_2px_#0008]'
                  : 'min-w-[3.7cqw] rounded-sm border border-current bg-[#171411e8] px-[.42cqw] py-[.24cqw] text-center text-[2.8cqw] shadow-[0_1px_1px_#000]'
              }
              style={{ color: tone }}
            >
              {value}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function CipherWheel({ rotations }) {
  return (
    <div className="relative aspect-square h-full max-h-full w-auto max-w-full [container-type:inline-size]">
      <div className="absolute inset-[1%] rounded-full border-[1.2cqw] border-[#4b3824] bg-[#211b14] shadow-[0_12px_35px_#0009,inset_0_0_0_3px_#b18a4b55]" />
      <div className="absolute inset-[4%] rounded-full border border-amber-200/30" />
      <div className="absolute inset-[8%] rounded-full border-[.8cqw] border-[#7b5d35] bg-[#c5ad7a] shadow-[inset_0_0_25px_#3b2a17]" />
      <div className="absolute inset-[22%] rounded-full border border-amber-100/20 bg-[#29231b] shadow-[inset_0_0_0_.8cqw_#8e7045,inset_0_0_20px_#000]" />
      <div className="absolute inset-[36%] rounded-full border border-[#e6d1a3]/50 bg-[#c5ad7a] shadow-[inset_0_0_0_.8cqw_#80603a]" />
      <div className="absolute inset-[44%] rounded-full border border-amber-100/20 bg-[#171411] shadow-[0_0_20px_#000b]" />

      <Ring
        values={CODES}
        radius={42}
        rotation={rotations.binary}
        tone="#35210d"
        kind="binary"
      />

      <Ring
        values={LETTERS}
        radius={29}
        rotation={rotations.letter}
        tone="#f3dfb1"
        kind="letter"
      />

      <Ring
        values={SYMBOLS}
        radius={17}
        rotation={rotations.symbol}
        tone="#f3dfb1"
        kind="symbol"
      />

      <div
        className="pointer-events-none absolute left-1/2 top-[3%] z-30 -translate-x-1/2"
        aria-hidden="true"
      >
        <div className="h-0 w-0 border-x-[1.8cqw] border-t-[3.8cqw] border-x-transparent border-t-rose-400 drop-shadow-[0_2px_2px_#000]" />
      </div>
    </div>
  )
}

function InstructionsContent() {
  const steps = [
    {
      number: '01',
      title: 'Choose an inscription',
      description:
        'Select one of the four inscriptions on the recovered parchment.',
    },
    {
      number: '02',
      title: 'Calibrate the three rings',
      description:
        'Use the + and − buttons to rotate the binary, letter, and symbol rings. Match all three to the calibration clue shown on the parchment.',
    },
    {
      number: '03',
      title: 'Lock and reveal',
      description:
        'When all three rings are aligned correctly, press Lock & Reveal to uncover the first letter.',
    },
    {
      number: '04',
      title: 'Decode the remaining letters',
      description:
        'After calibration, the letter and symbol rings lock. Rotate only the outer binary ring to reveal the remaining letters.',
    },
    {
      number: '05',
      title: 'Enter the hidden word',
      description:
        'Type the completed word into the answer box and press Check. If it is incorrect, review the revealed letters and try again.',
    },
    {
      number: '06',
      title: 'Recover all four words',
      description:
        'Use hints when needed. Decode all four inscriptions to complete the challenge.',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#c3a36c]/30 bg-black/20 p-4">
        <p className="text-[9px] tracking-[.24em] text-amber-300/70">
          YOUR MISSION
        </p>
        <p className="mt-2 font-serif text-xl leading-relaxed text-amber-50">
          Three rings. Four inscriptions. One ancient mystery.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-stone-300">
          An ancient cipher stands between you and four hidden words.
          Align the rings, reveal the letters, and recover every inscription.
        </p>
      </div>

      <div className="space-y-3">
        {steps.map((step) => (
          <div key={step.number} className="flex gap-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-amber-200/25 bg-amber-200/10 font-mono text-xs text-amber-200">
              {step.number}
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-amber-50">
                {step.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-400">
                {step.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-amber-200/20 bg-amber-200/[.06] p-3">
        <p className="text-xs font-semibold text-amber-200">Remember</p>
        <p className="mt-1 text-xs leading-relaxed text-stone-300">
          The arrow marks the top position of the wheel. Match the calibration
          clue before locking. Once calibrated, only the outer binary ring
          needs to move.
        </p>
      </div>
    </div>
  )
}

export default function M8({ onComplete }) {
  const [rotations, setRotations] = useState({
    binary: 0,
    letter: 0,
    symbol: 0,
  })

  const [activeWord, setActiveWord] = useState(0)
  const [decoded, setDecoded] = useState({})
  const [answers, setAnswers] = useState(['', '', '', ''])
  const [checked, setChecked] = useState({})
  const [hintVisible, setHintVisible] = useState(false)

  const [message, setMessage] = useState(
    'Match the first binary, letter, and symbol clue, then lock the wheel.'
  )

  const [gameStarted, setGameStarted] = useState(false)
  const [instructionsOpen, setInstructionsOpen] = useState(true)

  const indices = useMemo(
    () => ({
      binary: modulo(-rotations.binary, CODES.length),
      letter: modulo(-rotations.letter, LETTERS.length),
      symbol: modulo(-rotations.symbol, SYMBOLS.length),
    }),
    [rotations]
  )

  const word = WORDS[activeWord]
  const revealed = decoded[word.id] || []
  const position = revealed.length
  const calibrated = position > 0
  const targetCode = word.codes[position]
  const targetIndex = targetCode ? CODE_INDEX[targetCode] : null

  const aligned =
    targetIndex !== null &&
    indices.binary === targetIndex &&
    (
      calibrated ||
      (
        indices.letter === targetIndex &&
        indices.symbol === targetIndex
      )
    )

  const solvedCount = Object.values(checked).filter(
    (result) => result === 'correct'
  ).length

  const allSolved = solvedCount === WORDS.length

  useMinigameOutcome(allSolved ? true : null, onComplete)

  const resetWheel = (nextWord = word) => {
    setRotations({
      binary: 0,
      letter: 0,
      symbol: 0,
    })

    setMessage(
      `Match the first binary, letter, and symbol clue for ${nextWord.label}.`
    )
  }

  const rotate = (ring, direction) => {
    if (calibrated && ring !== 'binary') return

    setRotations((current) => ({
      ...current,
      [ring]: modulo(
        current[ring] + direction,
        RING_LENGTHS[ring]
      ),
    }))

    setMessage(
      calibrated
        ? `Turn the outer binary ring until ${targetCode} reaches the pointer.`
        : 'Match the first binary, letter, and symbol clue, then lock the wheel.'
    )
  }

  const lockWheel = () => {
    if (!targetCode) {
      setMessage(
        'This inscription is complete. Check your answer or select another one.'
      )
      return
    }

    if (!aligned) {
      setMessage(
        calibrated
          ? `Not quite — place ${targetCode} on the outer binary ring.`
          : 'Not quite — all three rings must match the calibration clue first.'
      )
      return
    }

    const letter = LETTERS[targetIndex]

    setDecoded((current) => ({
      ...current,
      [word.id]: [...(current[word.id] || []), letter],
    }))

    setChecked((current) => {
      const updated = { ...current }
      delete updated[word.id]
      return updated
    })

    setMessage(
      position + 1 === word.codes.length
        ? `${word.answer} is fully revealed. Enter it below to decode the inscription.`
        : `${letter} revealed. Now find ${word.codes[position + 1]}.`
    )
  }

  const chooseWord = (index) => {
    const nextWord = WORDS[index]

    setActiveWord(index)
    setHintVisible(false)
    resetWheel(nextWord)
  }

  const submitAnswer = (event) => {
    event.preventDefault()

    if (revealed.length !== word.codes.length) {
      setChecked((current) => {
        const updated = { ...current }
        delete updated[word.id]
        return updated
      })

      setMessage('Reveal every letter on the wheel before checking the word.')
      return
    }

    const correct =
      answers[activeWord].trim().toUpperCase() === word.answer

    setChecked((current) => ({
      ...current,
      [word.id]: correct ? 'correct' : 'wrong',
    }))

    setMessage(
      correct
        ? `${word.answer} decoded.`
        : 'Incorrect word. Check the revealed letters and try again.'
    )
  }

  const startGame = () => {
    setGameStarted(true)
    setInstructionsOpen(false)
  }

  return (
    <main className="relative min-h-svh bg-[radial-gradient(ellipse_at_18%_35%,#28201760,transparent_48%),radial-gradient(circle_at_50%_0%,#29211c_0,#151311_42%,#0e0d0c_100%)] px-2 py-2 font-sans text-stone-100 sm:px-3 lg:h-svh lg:overflow-hidden">

      {/* INSTRUCTIONS BUTTON */}
      {gameStarted && (
        <button
          type="button"
          onClick={() => setInstructionsOpen(true)}
          className="fixed right-3 top-3 z-40 flex items-center gap-1.5 rounded-lg border border-amber-200/25 bg-[#211b14]/95 px-3 py-2 text-xs font-semibold text-amber-100 shadow-lg backdrop-blur transition hover:border-amber-200/60 hover:bg-[#382b1b] sm:right-5 sm:top-4"
          aria-label="Open game instructions"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9.6 9a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2-2.4 4" />
            <path d="M12 17h.01" />
          </svg>
          Instructions
        </button>
      )}

      <div
        className={`grid gap-3 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1.12fr)_minmax(400px,.88fr)] ${
          gameStarted ? '' : 'pointer-events-none'
        }`}
        aria-hidden={!gameStarted}
      >
        {/* LEFT: CIPHER WHEEL */}
        <section className="flex min-h-0 flex-col rounded-2xl border border-white/10 bg-[#191714]/90 p-3 shadow-2xl shadow-black/30 sm:p-4 lg:overflow-hidden">
          <div className="flex shrink-0 items-center justify-between gap-3 pb-2">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl">
                Three rings. One message.
              </h2>
              <p className="mt-1 text-[10px] tracking-[.15em] text-stone-500">
                AN ANCIENT CIPHER
              </p>
            </div>

            <span className="shrink-0 rounded-full bg-amber-200/10 px-3 py-2 text-[10px] tracking-[.12em] text-amber-200 sm:text-xs">
              {targetCode ? `TARGET ${targetCode}` : 'COMPLETE'}
            </span>
          </div>

          <div className="grid min-h-[320px] flex-1 place-items-center overflow-hidden lg:min-h-0">
            <CipherWheel rotations={rotations} />
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-t border-white/10 pt-2 text-[9px] text-stone-500 sm:gap-4 sm:text-[10px]">
            <span>OUTER · BINARY</span>
            <span>MIDDLE · LETTERS</span>
            <span>INNER · SYMBOLS</span>
          </div>
        </section>

        {/* RIGHT: PARCHMENT ON TOP, CALIBRATION BELOW */}
        <div className="grid min-h-0 gap-3 lg:grid-rows-[minmax(0,1.15fr)_minmax(0,.85fr)]">

          {/* TOP RIGHT: RECOVERED PARCHMENT */}
          <section className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-2xl border border-[#e1c99a]/40 bg-[radial-gradient(#a78b5a1a_.7px,transparent_.7px)] bg-[#e6d5ad] bg-[size:7px_7px] p-3 text-[#30271b] shadow-xl shadow-black/20 sm:p-4">

            {/* HEADING: NO SOLVED BADGE HERE */}
            <div className="shrink-0 border-b border-[#6c5634]/25 pb-2">
              <p className="text-[9px] tracking-[.19em] text-[#79613b]">
                RECOVERED PARCHMENT
              </p>
              <h2 className="font-serif text-xl">The four inscriptions</h2>
            </div>

            {/* SOLVED BADGE: MOVED TO ITS OWN ROW */}
            <div className="flex shrink-0 justify-end">
              <span className="rounded-sm border border-[#826842]/40 bg-[#f4e7c980] px-3 py-1.5 text-[9px] tracking-[.1em] text-[#826842]">
                {solvedCount}/4 SOLVED
              </span>
            </div>

            <div className="grid shrink-0 grid-cols-4 gap-1.5">
              {WORDS.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => chooseWord(index)}
                  className={`rounded-md border px-1 py-2 text-xs font-bold transition ${
                    activeWord === index
                      ? 'border-[#5a4222] bg-[#5a4222] text-[#f5e8c9]'
                      : 'border-[#9b805566] bg-[#f4e7c980] text-[#5c482d]'
                  }`}
                >
                  {index + 1}. {checked[item.id] === 'correct' ? '✓' : '•••'}
                </button>
              ))}
            </div>

            <div className="shrink-0 rounded-lg border border-[#8c7044]/30 bg-[#f6e9cb]/65 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[9px] tracking-[.19em] text-[#806741]">
                  {word.label.toUpperCase()}
                </p>
                <p className="text-[10px] text-[#806741]">
                  {word.codes.length} letters
                </p>
              </div>

              <p className="mt-1 font-serif text-base sm:text-lg">
                Lock each binary mark to reveal one letter.
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {word.codes.map((code, index) => (
                  <span
                    key={`${word.id}-${index}`}
                    className={`rounded-md border px-2 py-1 font-mono text-sm font-bold ${
                      index === position
                        ? 'border-[#46321b] bg-[#46321b] text-[#fef3c7]'
                        : 'border-[#8b714866] bg-[#fff7e3b3]'
                    } ${
                      index < position ? 'opacity-50 line-through' : ''
                    }`}
                  >
                    {code}
                  </span>
                ))}
              </div>

              <p className="mt-3 break-words text-xs text-[#806741]">
                CALIBRATION:{' '}
                <strong className="font-mono">
                  {CODES[LETTERS.indexOf(word.anchor)]}
                </strong>
                {' · '}
                <strong>{word.anchor}</strong>
                {' · '}
                <strong className="text-base">
                  {SYMBOLS[LETTERS.indexOf(word.anchor)]}
                </strong>
              </p>
            </div>

            <div className="shrink-0">
              <p className="text-[9px] tracking-[.19em] text-[#806741]">
                YOUR DECODED LINE
              </p>

              <div className="mt-1 flex gap-1.5">
                {word.codes.map((code, index) => (
                  <div
                    key={`${word.id}-${index}`}
                    className="grid h-9 min-w-0 flex-1 place-items-center border-b-2 border-[#9c8153] font-serif text-xl font-bold sm:h-10 sm:text-2xl"
                  >
                    {revealed[index] || '·'}
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={submitAnswer} className="shrink-0">
              <label
                className="mb-1 block text-[9px] font-bold tracking-[.19em] text-[#705832]"
                htmlFor="cipher-answer"
              >
                ENTER THE WORD
              </label>

              <div className="flex gap-2">
                <input
                  id="cipher-answer"
                  value={answers[activeWord]}
                  onChange={(event) => {
                    setAnswers((current) =>
                      current.map((answer, index) =>
                        index === activeWord ? event.target.value : answer
                      )
                    )

                    setChecked((current) => {
                      const updated = { ...current }
                      delete updated[word.id]
                      return updated
                    })
                  }}
                  placeholder="Type decoded word…"
                  autoComplete="off"
                  className={`min-w-0 flex-1 rounded-lg border bg-[#fff7e6]/75 px-3 py-2 font-mono uppercase tracking-[.12em] outline-none placeholder:normal-case placeholder:tracking-normal ${
                    checked[word.id] === 'wrong'
                      ? 'border-rose-600'
                      : checked[word.id] === 'correct'
                        ? 'border-emerald-700'
                        : 'border-[#9b8055]/50'
                  }`}
                />

                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#342719] px-4 py-2 text-xs font-bold text-[#f8e9c5] transition hover:bg-[#4a3824]"
                >
                  Check
                </button>
              </div>

              {checked[word.id] === 'wrong' && (
                <p role="alert" className="mt-1.5 text-[11px] font-medium text-rose-700">
                  ✕ Incorrect word. Check the revealed letters and try again.
                </p>
              )}

              {checked[word.id] === 'correct' && (
                <p role="status" className="mt-1.5 text-[11px] font-medium text-emerald-800">
                  ✓ Correct! Inscription decoded.
                </p>
              )}

              {revealed.length !== word.codes.length && !checked[word.id] && (
                <p className="mt-1.5 text-[10px] text-[#806741]">
                  Reveal all letters before checking your answer.
                </p>
              )}
            </form>

            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#6c5634]/25 pt-2">
              <button
                type="button"
                onClick={() => setHintVisible((visible) => !visible)}
                className="text-xs font-bold text-[#705832] underline decoration-dotted underline-offset-4"
              >
                {hintVisible ? 'Hide hint' : 'Reveal hint'}
              </button>

              <button
                type="button"
                onClick={() => chooseWord((activeWord + 1) % WORDS.length)}
                className="rounded-lg border border-[#806741]/40 px-3 py-2 text-xs font-bold text-[#5d482a] transition hover:bg-white/40"
              >
                Next inscription →
              </button>
            </div>

            {hintVisible && (
              <p className="shrink-0 rounded-md bg-[#d6c092]/40 p-2 text-xs italic text-[#574329]">
                {word.hint}
              </p>
            )}
          </section>

          {/* BOTTOM RIGHT: CIPHER CALIBRATION */}
          <section className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-white/10 bg-[#191714]/95 p-3 shadow-xl sm:p-4">
            <div className="flex shrink-0 items-center justify-between gap-2">
              <div>
                <p className="text-[9px] tracking-[.19em] text-amber-200/70">
                  CIPHER CALIBRATION
                </p>
                <h2 className="font-serif text-xl">Align the rings</h2>
              </div>
            </div>

            <div className="grid shrink-0 grid-cols-3 gap-2 text-center">
              {[
                ['BINARY', CODES[indices.binary]],
                ['LETTER', LETTERS[indices.letter]],
                ['SYMBOL', SYMBOLS[indices.symbol]],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-xl border border-white/10 bg-black/20 p-2"
                >
                  <p className="text-[9px] tracking-[.13em] text-stone-500">
                    {label}
                  </p>
                  <p className="mt-1 truncate font-mono text-xl font-bold text-amber-100">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                ['binary', 'OUTER · BINARY'],
                ['letter', 'MIDDLE · ABC'],
                ['symbol', 'INNER · SYMBOL'],
              ].map(([ring, label]) => {
                const locked = calibrated && ring !== 'binary'

                return (
                  <div
                    key={ring}
                    className={`min-w-0 rounded-xl border border-white/10 bg-white/[.025] p-2 ${
                      locked ? 'opacity-45' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[9px] tracking-wide text-stone-400">
                        {label}
                      </p>

                      {locked && (
                        <span className="shrink-0 text-[8px] text-stone-500">
                          LOCKED
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => rotate(ring, -1)}
                        aria-label={`Rotate ${label} backward`}
                        className="flex-1 rounded-lg border border-white/10 bg-white/5 py-2 text-lg transition hover:bg-white/10 disabled:cursor-not-allowed"
                      >
                        −
                      </button>

                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => rotate(ring, 1)}
                        aria-label={`Rotate ${label} forward`}
                        className="flex-1 rounded-lg border border-white/10 bg-white/5 py-2 text-lg transition hover:bg-white/10 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="grid shrink-0 grid-cols-2 gap-2">
              <button
                type="button"
                onClick={lockWheel}
                disabled={!targetCode}
                className="rounded-lg bg-amber-200 px-3 py-3 text-xs font-bold text-[#21180d] transition hover:bg-amber-100 disabled:opacity-40"
              >
                Lock & Reveal
              </button>

              <button
                type="button"
                onClick={() => {
                  setDecoded((current) => ({
                    ...current,
                    [word.id]: [],
                  }))

                  setChecked((current) => {
                    const updated = { ...current }
                    delete updated[word.id]
                    return updated
                  })

                  resetWheel()
                }}
                className="rounded-lg border border-white/15 px-3 py-3 text-xs text-stone-300 transition hover:bg-white/5"
              >
                Reset
              </button>
            </div>

            <p
              className="shrink-0 text-xs leading-relaxed text-stone-400"
              aria-live="polite"
            >
              {message}
            </p>
          </section>
        </div>
      </div>

      {/* INSTRUCTIONS MODAL */}
      {instructionsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="instructions-title"
        >
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-amber-200/20 bg-[#191612] shadow-[0_25px_100px_#000c]">
            <div className="border-b border-amber-200/15 bg-gradient-to-r from-[#352817] to-[#1b1712] px-5 py-5 sm:px-7">
              <p className="text-[9px] tracking-[.28em] text-amber-200/70">
                ARTIFACT · CIPHER ARCHIVE
              </p>

              <h1
                id="instructions-title"
                className="mt-2 font-serif text-3xl text-amber-50 sm:text-4xl"
              >
                The Ancient Cipher
              </h1>

              <p className="mt-2 text-sm text-stone-400">
                Recover the lost words hidden within the three rings.
              </p>
            </div>

            <div className="max-h-[65vh] overflow-y-auto px-5 py-5 sm:px-7">
              <InstructionsContent />
            </div>

            <div className="flex flex-col gap-2 border-t border-white/10 bg-black/20 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-[10px] text-stone-500">
                {gameStarted
                  ? `${solvedCount} of 4 inscriptions decoded`
                  : 'Your adventure is ready to begin.'}
              </p>

              <button
                type="button"
                onClick={startGame}
                className="rounded-lg bg-amber-200 px-6 py-3 text-sm font-bold text-[#21180d] shadow-lg transition hover:bg-amber-100 active:scale-[.98]"
              >
                {gameStarted ? 'Resume Game →' : 'Start Game →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}