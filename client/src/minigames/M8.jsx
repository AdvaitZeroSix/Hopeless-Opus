import { useEffect, useMemo, useState } from 'react'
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

const CODE_INDEX = Object.fromEntries(
  CODES.map((code, index) => [code, index])
)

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


/* ================================================================
   WOODEN FRAME — wraps each of the three sections so the grid gaps
   read as timber joints. Grain comes from the m8-wood filter.
   ================================================================ */

function WoodFrame({ children }) {
  return (
    <div className="relative min-h-0 bg-[#3a2412] p-2 shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_0_18px_rgba(0,0,0,0.55)] sm:p-2.5">
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
        aria-hidden="true"
        preserveAspectRatio="none"
      >
        <rect width="100%" height="100%" fill="#3a2412" filter="url(#m8-wood)" />
      </svg>
      <div className="relative h-full min-h-0">
        {children}
      </div>
    </div>
  )
}


/* ================================================================
   INTERACTIVE RING
   ================================================================ */

function Ring({ values, radius, rotation, tone, kind }) {
  const step = 360 / values.length

  return (
    <div
      className="absolute inset-0 rounded-full transition-transform duration-200"
      style={{
        transform: `rotate(${rotation * step}deg)`,
      }}
    >
      {values.map((value, index) => {
        const angle = index * step

        return (
          <div
            key={`${kind}-${value}-${index}`}
            className="
              absolute
              left-1/2
              top-1/2
              z-20
              flex
              -translate-x-1/2
              -translate-y-1/2
              items-center
              justify-center
              font-bold
              leading-none
            "
            style={{
              transform: `
                rotate(${angle}deg)
                translateY(-${radius}cqw)
                rotate(${-angle - rotation * step}deg)
              `,
            }}
          >
            <span
              className={
                kind === 'binary'
                  ? `
                    min-w-[7cqw]
                    rounded-none
                    border
                    border-[#76552a]
                    bg-[#f7df9d]
                    px-[.45cqw]
                    py-[.38cqw]
                    text-center
                    font-mono
                    text-[3.15cqw]
                    tracking-[-.04em]
                    text-[#281707]
                    shadow-[0_1px_2px_#0008]
                  `
                  : `
                    min-w-[3.7cqw]
                    rounded-none
                    border
                    border-current
                    bg-[#171411e8]
                    px-[.42cqw]
                    py-[.24cqw]
                    text-center
                    text-[2.8cqw]
                    shadow-[0_1px_1px_#000]
                  `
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


/* ================================================================
   WHEEL BASE
   ================================================================ */

function WheelBase() {
  return (
    <div className="pointer-events-none absolute inset-0">

      {/* OUTER RIM */}

      <div
        className="
          absolute
          inset-[1.2%]
          rounded-full
          border-[0.55cqw]
          border-[#8b5e18]
          shadow-[0_8px_18px_rgba(0,0,0,.45)]
        "
        style={{
          background: `
            linear-gradient(
              135deg,
              #d8aa45 0%,
              #9b681c 18%,
              #d6a73d 35%,
              #8a5815 55%,
              #d2a23a 75%,
              #835316 100%
            )
          `,
        }}
      />

      {/* INNER GOLD RIM */}

      <div
        className="
          absolute
          inset-[2.6%]
          rounded-full
          border-[0.3cqw]
          border-[#f0ca70]
        "
      />

      <div
        className="
          absolute
          inset-[3.6%]
          rounded-full
          border-[0.22cqw]
          border-[#9a681d]
        "
      />

      {/* IVORY FACE */}

      <div
        className="
          absolute
          inset-[5.1%]
          overflow-hidden
          rounded-full
          border-[0.16cqw]
          border-[#847b59]
        "
        style={{
          background: `
            radial-gradient(
              circle at 46% 42%,
              #fffef0 0%,
              #f4f0cf 42%,
              #e7e2b8 70%,
              #d0ca99 100%
            )
          `,
        }}
      >

        {/* RADIAL LINES */}

        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `
              repeating-conic-gradient(
                from -90deg,
                rgba(105,105,89,.38) 0deg,
                rgba(105,105,89,.38) .11deg,
                transparent .11deg,
                transparent ${360 / 26 - 0.11}deg,
                rgba(105,105,89,.38) ${360 / 26 - 0.11}deg,
                rgba(105,105,89,.38) ${360 / 26}deg
              )
            `,
          }}
        />

        {/* OUTER GUIDE */}

        <div
          className="
            absolute
            inset-[7%]
            rounded-full
            border-[0.14cqw]
            border-[#85816b]/70
          "
        />

        {/* MIDDLE GUIDE */}

        <div
          className="
            absolute
            inset-[22%]
            rounded-full
            border-[0.14cqw]
            border-[#85816b]/70
          "
        />

        {/* INNER GUIDE */}

        <div
          className="
            absolute
            inset-[36%]
            rounded-full
            border-[0.14cqw]
            border-[#85816b]/70
          "
        />

        {/* SUBTLE HIGHLIGHT */}

        <div
          className="
            absolute
            inset-0
            rounded-full
            opacity-30
          "
          style={{
            background: `
              radial-gradient(
                circle at 35% 28%,
                rgba(255,255,255,.55),
                transparent 40%
              )
            `,
          }}
        />

        {/* CENTRAL GOLD DISC */}

        <div
          className="
            absolute
            left-1/2
            top-1/2
            aspect-square
            w-[35.5%]
            -translate-x-1/2
            -translate-y-1/2
            rounded-full
            border-[0.22cqw]
            border-[#8b5a13]
            shadow-[inset_0_0_20px_rgba(82,48,7,.22)]
          "
          style={{
            background: `
              radial-gradient(
                circle at 36% 30%,
                #dcb45c 0%,
                #c58f2b 38%,
                #aa721d 72%,
                #8e5d16 100%
              )
            `,
          }}
        />

        {/* INNER GOLD CENTER */}

        <div
          className="
            absolute
            left-1/2
            top-1/2
            aspect-square
            w-[18%]
            -translate-x-1/2
            -translate-y-1/2
            rounded-full
            border-[0.18cqw]
            border-[#754b0e]
          "
          style={{
            background: `
              radial-gradient(
                circle at 40% 35%,
                #d4a33b,
                #9b6719
              )
            `,
          }}
        />

      </div>

    </div>
  )
}


/* ================================================================
   TOP POINTER
   ================================================================ */

function PointerMarker() {
  return (
    <div
      className="
        pointer-events-none
        absolute
        inset-0
        z-50
      "
      aria-hidden="true"
    >

      {/* TOP CAP */}

      <div
        className="
          absolute
          left-1/2
          top-[0.4%]
          h-[1.6%]
          w-[5.4%]
          -translate-x-1/2
          rounded-[0.35cqw]
          bg-[#754a10]
          shadow-[0_2px_3px_rgba(0,0,0,.4)]
        "
      />

      {/* POINTER */}

      <div
        className="
          absolute
          left-1/2
          top-[1.25%]
          -translate-x-1/2
        "
      >

        <div
          className="
            h-0
            w-0
            border-l-[2.45cqw]
            border-r-[2.45cqw]
            border-t-[3.8cqw]
            border-l-transparent
            border-r-transparent
            border-t-[#70480e]
            drop-shadow-[0_2px_2px_rgba(0,0,0,.45)]
          "
        />

        <div
          className="
            absolute
            left-1/2
            top-[0.25cqw]
            h-0
            w-0
            -translate-x-1/2
            border-l-[1.65cqw]
            border-r-[1.65cqw]
            border-t-[2.55cqw]
            border-l-transparent
            border-r-transparent
            border-t-[#d3a23d]
          "
        />

      </div>

    </div>
  )
}


/* ================================================================
   CIPHER WHEEL
   ================================================================ */

function CipherWheel({ rotations }) {
  return (
    <div
      className="
        relative
        aspect-square
        h-full
        max-h-full
        w-auto
        max-w-full
        [container-type:inline-size]
      "
    >

      <WheelBase />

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

      <PointerMarker />

    </div>
  )
}


/* ================================================================
   INSTRUCTIONS
   ================================================================ */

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

      <div
        className="
          rounded-none
          border
          border-[#c3a36c]/30
          bg-black/20
          p-4
        "
      >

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
          <div
            key={step.number}
            className="flex gap-3"
          >

            <div
              className="
                grid
                h-8
                w-8
                shrink-0
                place-items-center
                rounded-none
                border
                border-amber-200/25
                bg-amber-200/10
                font-mono
                text-xs
                text-amber-200
              "
            >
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

      <div
        className="
          rounded-none
          border
          border-amber-200/20
          bg-amber-200/[.06]
          p-3
        "
      >

        <p className="text-xs font-semibold text-amber-200">
          Remember
        </p>

        <p className="mt-1 text-xs leading-relaxed text-stone-300">
          The gold marker at the top is the reading point. Match the
          calibration clue before locking. Once calibrated, only the outer
          binary ring needs to move.
        </p>

      </div>

    </div>
  )
}


/* ================================================================
   MAIN GAME
   ================================================================ */

export default function M8({ onComplete }) {

  const [rotations, setRotations] = useState({
    binary: 0,
    letter: 0,
    symbol: 0,
  })

  const [activeWord, setActiveWord] = useState(0)

  const [decoded, setDecoded] = useState({})

  const [answers, setAnswers] = useState([
    '',
    '',
    '',
    '',
  ])

  const [checked, setChecked] = useState({})

  const [hintVisible, setHintVisible] = useState(false)

  const [message, setMessage] = useState('')

  const [gameStarted, setGameStarted] = useState(false)

  const [instructionsOpen, setInstructionsOpen] = useState(true)

  const [secondsLeft, setSecondsLeft] = useState(180)

  const [timeUp, setTimeUp] = useState(false)

  useEffect(() => {
    if (!gameStarted || allSolved || timeUp) return
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setTimeUp(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [gameStarted, allSolved, timeUp])


  const indices = useMemo(
    () => ({
      binary: modulo(
        -rotations.binary,
        CODES.length
      ),

      letter: modulo(
        -rotations.letter,
        LETTERS.length
      ),

      symbol: modulo(
        -rotations.symbol,
        SYMBOLS.length
      ),
    }),
    [rotations]
  )


  const word = WORDS[activeWord]

  const revealed = decoded[word.id] || []

  const position = revealed.length

  const calibrated = position > 0

  const targetCode = word.codes[position]

  const targetIndex =
    targetCode
      ? CODE_INDEX[targetCode]
      : null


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


  const solvedCount =
    Object.values(checked).filter(
      (result) =>
        result === 'correct'
    ).length


  const allSolved =
    solvedCount === WORDS.length


  const outcome = allSolved
    ? { won: true }
    : timeUp
    ? { won: false }
    : null

  useMinigameOutcome(
    outcome,
    onComplete
  )


  /* ================================================================
     RESET WHEEL
     ================================================================ */

  const resetWheel =
    (nextWord = word) => {

      setRotations({
        binary: 0,
        letter: 0,
        symbol: 0,
      })

      setMessage(
        `Align the rings for ${nextWord.label}.`
      )
    }


  /* ================================================================
     ROTATE
     ================================================================ */

  const rotate =
    (ring, direction) => {

      if (
        calibrated &&
        ring !== 'binary'
      ) {
        return
      }

      setRotations(
        (current) => ({
          ...current,

          [ring]:
            modulo(
              current[ring] +
              direction,
              RING_LENGTHS[ring]
            ),
        })
      )

      setMessage(
        calibrated
          ? `Turn the outer binary ring until ${targetCode} reaches the pointer.`
          : ''
      )
    }


  /* ================================================================
     LOCK
     ================================================================ */

  const lockWheel =
    () => {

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


      const letter =
        LETTERS[targetIndex]


      setDecoded(
        (current) => ({
          ...current,

          [word.id]: [
            ...(current[word.id] || []),
            letter,
          ],
        })
      )


      setChecked(
        (current) => {

          const updated = {
            ...current,
          }

          delete updated[word.id]

          return updated
        }
      )


      setMessage(
        position + 1 === word.codes.length
          ? `${word.answer} is fully revealed. Enter it below to decode the inscription.`
          : `${letter} revealed. Now find ${word.codes[position + 1]}.`
      )
    }


  /* ================================================================
     CHOOSE WORD
     ================================================================ */

  const chooseWord =
    (index) => {

      const nextWord =
        WORDS[index]

      setActiveWord(index)

      setHintVisible(false)

      resetWheel(nextWord)
    }


  /* ================================================================
     CHECK ANSWER
     ================================================================ */

  const submitAnswer =
    (event) => {

      event.preventDefault()


      if (
        revealed.length !==
        word.codes.length
      ) {

        setChecked(
          (current) => {

            const updated = {
              ...current,
            }

            delete updated[word.id]

            return updated
          }
        )

        setMessage(
          'Reveal every letter on the wheel before checking the word.'
        )

        return
      }


      const correct =
        answers[activeWord]
          .trim()
          .toUpperCase() ===
        word.answer


      setChecked(
        (current) => ({
          ...current,

          [word.id]:
            correct
              ? 'correct'
              : 'wrong',
        })
      )


      setMessage(
        correct
          ? `${word.answer} decoded.`
          : 'Incorrect word. Check the revealed letters and try again.'
      )
    }


  /* ================================================================
     START
     ================================================================ */

  const startGame =
    () => {

      setGameStarted(true)

      setInstructionsOpen(false)
    }


  return (

    <main
      className="
        relative
        min-h-svh
        overflow-hidden
        bg-[#0b0907]
        px-2
        py-2
        font-sans
        text-stone-100
        sm:px-3
        lg:h-svh
        lg:overflow-hidden
      "
    >

      {/* ==========================================================
          PAGE BACKGROUND
          ========================================================== */}

      <div
        className="
          pointer-events-none
          absolute
          inset-0
          bg-[#0d0a06]
        "
      />

      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
        aria-hidden="true"
        preserveAspectRatio="none"
      >
        <rect width="100%" height="100%" fill="#141009" filter="url(#m8-grain)" />
      </svg>

      <div
        className="
          pointer-events-none
          absolute
          inset-0
          shadow-[inset_0_0_140px_rgba(0,0,0,0.85)]
        "
      />

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id="m8-wood" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.14" numOctaves="4" seed="11" result="grain" />
            <feColorMatrix
              in="grain"
              type="matrix"
              values="0 0 0 0 0.10  0 0 0 0 0.05  0 0 0 0 0.01  0 0 0 0.65 0"
              result="darkgrain"
            />
            <feComposite in="darkgrain" in2="SourceGraphic" operator="over" />
          </filter>
          <filter id="m8-paper" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="9" result="blotch" />
            <feColorMatrix
              in="blotch"
              type="matrix"
              values="0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 0 0.07  0 0 0 0.62 0"
              result="stain"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.008 0.4" numOctaves="3" seed="14" result="fibers" />
            <feColorMatrix
              in="fibers"
              type="matrix"
              values="0 0 0 0 0.28  0 0 0 0 0.16  0 0 0 0 0.04  0 0 0 0.34 0"
              result="laid"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="grain" />
            <feColorMatrix
              in="grain"
              type="matrix"
              values="0 0 0 0 0.30  0 0 0 0 0.18  0 0 0 0 0.05  0 0 0 0.52 0"
              result="speck"
            />
            <feMerge result="texture">
              <feMergeNode in="stain" />
              <feMergeNode in="laid" />
              <feMergeNode in="speck" />
            </feMerge>
            <feComposite in="texture" in2="SourceGraphic" operator="over" />
          </filter>
          <filter id="m8-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="21" result="grain" />
            <feColorMatrix
              in="grain"
              type="matrix"
              values="0 0 0 0 0.55  0 0 0 0 0.42  0 0 0 0 0.22  0 0 0 0.14 0"
              result="speck"
            />
            <feComposite in="speck" in2="SourceGraphic" operator="over" />
          </filter>
        </defs>
      </svg>

      {/* backdrop gradient layers removed; solid wash + grain + vignette above paint the scene */}


      {/* ==========================================================
          INSTRUCTIONS BUTTON & TIMER
          ========================================================== */}

      {gameStarted && (

        <div className="fixed right-3 top-3 z-40 flex items-center gap-2 sm:right-5 sm:top-4">
          <div className="flex items-center gap-2 border border-amber-200/25 bg-[#211b14]/95 px-3 py-2 text-xs font-semibold text-amber-100 shadow-lg backdrop-blur sm:px-4 sm:py-3 sm:text-sm">
            <span className="text-[10px] uppercase tracking-wider text-amber-200/60 sm:text-xs">Time</span>
            <span className="font-mono text-sm font-bold text-amber-100 sm:text-base">
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setInstructionsOpen(true)}
            className="
              flex
              items-center
              gap-2
              rounded-none
              border
              border-amber-200/25
              bg-[#211b14]/95
              px-3
              py-2
              text-xs
              font-semibold
              text-amber-100
              shadow-lg
              backdrop-blur
              transition
              hover:border-amber-200/60
              hover:bg-[#382b1b]
              sm:px-4
              sm:py-3
              sm:text-sm
            "
            aria-label="Open game instructions"
          >

          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >

            <circle
              cx="12"
              cy="12"
              r="10"
            />

            <path
              d="M9.6 9a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2-2.4 4"
            />

            <path
              d="M12 17h.01"
            />

          </svg>

          Instructions

        </button>
      </div>
      )}


      {/* ==========================================================
          MAIN LAYOUT
          ========================================================== */}

      <div
        className={`
          relative
          z-10
          grid
          gap-3
          lg:h-full
          lg:min-h-0
          lg:grid-cols-[minmax(0,1.12fr)_minmax(400px,.88fr)]
          ${
            gameStarted
              ? ''
              : 'pointer-events-none'
          }
        `}
        aria-hidden={!gameStarted}
      >

        {/* ========================================================
            LEFT PANEL
            ======================================================== */}

        <WoodFrame>
          <section
            className="
              relative
              flex
              h-full
              min-h-0
              flex-col
              border-2
              border-[#120903]
              bg-[#43301e]
              p-3
              shadow-[inset_0_0_30px_rgba(0,0,0,0.5)]
              sm:p-4
              lg:overflow-hidden
            "
          >
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <rect width="100%" height="100%" fill="#43301e" filter="url(#m8-wood)" />
            </svg>

          <div
            className="
              flex
              shrink-0
              items-center
              justify-end
              gap-3
              pb-2
            "
          >

            <span
              className="
                shrink-0
                bg-amber-200/10
                px-3
                py-2
                text-[10px]
                tracking-[.12em]
                text-amber-200
                sm:text-xs
              "
            >
              {
                targetCode
                  ? `TARGET ${targetCode}`
                  : 'COMPLETE'
              }
            </span>

          </div>


          <div
            className="
              grid
              min-h-[320px]
              flex-1
              place-items-center
              overflow-hidden
              lg:min-h-0
            "
          >

            <CipherWheel
              rotations={rotations}
            />

          </div>


        </section>
        </WoodFrame>


        {/* ========================================================
            RIGHT SIDE
            ======================================================== */}

        <div
          className="
            grid
            min-h-0
            gap-3
            lg:grid-rows-[minmax(0,1.15fr)_minmax(0,.85fr)]
          "
        >

          {/* ======================================================
              AGED PARCHMENT
              ====================================================== */}

          <WoodFrame>
            <section
              className="
                relative
                isolate
                flex
                h-full
                min-h-0
                flex-col
                gap-2
                overflow-hidden
                border-2
                border-[#120903]
                p-3
                text-[#30271b]
                shadow-[inset_0_0_0_1px_rgba(76,52,24,.12),inset_0_0_32px_rgba(92,61,24,.13)]
                sm:p-4
              "
              style={{
                backgroundColor: '#d6b983',
                backgroundImage: 'none',
              }}
            >

            {/* aged paper grain + burnt-edge vignette */}

            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <rect width="100%" height="100%" fill="#d6b983" filter="url(#m8-paper)" />
            </svg>

            <div
              className="
                pointer-events-none
                absolute
                inset-0
                shadow-[inset_0_0_55px_rgba(80,40,10,0.6)]
              "
              aria-hidden="true"
            />

            {/* crumple folds: dark crease + paper highlight pairs */}

            <svg
              className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
              aria-hidden="true"
              viewBox="0 0 400 300"
              preserveAspectRatio="none"
            >
              <path d="M-10,64 L170,168 L410,128" fill="none" stroke="#4a2c12" strokeWidth="2" opacity="0.28" vectorEffect="non-scaling-stroke" />
              <path d="M-10,68 L170,172 L410,132" fill="none" stroke="#f7ead0" strokeWidth="1.2" opacity="0.3" vectorEffect="non-scaling-stroke" />
              <path d="M310,-10 L246,150 L268,310" fill="none" stroke="#4a2c12" strokeWidth="2" opacity="0.22" vectorEffect="non-scaling-stroke" />
              <path d="M314,-10 L250,150 L272,310" fill="none" stroke="#f7ead0" strokeWidth="1.2" opacity="0.26" vectorEffect="non-scaling-stroke" />
              <path d="M-10,250 L150,220 L410,262" fill="none" stroke="#4a2c12" strokeWidth="1.6" opacity="0.18" vectorEffect="non-scaling-stroke" />
            </svg>

            {/* old ink / stain marks */}

            <div
              className="
                pointer-events-none
                absolute
                -right-12
                top-16
                h-24
                w-32
                -z-10
                rotate-[-12deg]
                rounded-full
                bg-[#765125]/[.06]
                blur-xl
              "
            />

            <div
              className="
                pointer-events-none
                absolute
                -left-10
                bottom-8
                h-20
                w-28
                -z-10
                rotate-[8deg]
                rounded-full
                bg-[#775226]/[.06]
                blur-xl
              "
            />

            {/* top edge detail */}

            <div
              className="
                pointer-events-none
                absolute
                left-4
                right-4
                top-0
                h-px
                bg-[#6b4c25]/20
              "
            />

            <div
              className="
                pointer-events-none
                absolute
                bottom-0
                left-5
                right-5
                h-px
                bg-[#6b4c25]/15
              "
            />

            <div
              className="
                relative
                z-10
                shrink-0
                border-b
                border-[#6c5634]/25
                pb-2
              "
            >

              <p
                className="
                  text-[9px]
                  tracking-[.19em]
                  text-[#79613b]
                "
              >
                RECOVERED PARCHMENT
              </p>

              <h2 className="font-serif text-xl">
                The four inscriptions
              </h2>

            </div>


            <div
              className="
                relative
                z-10
                flex
                shrink-0
                justify-end
              "
            >

              <span
                className="
                  rounded-none
                  border
                  border-[#826842]/40
                  bg-[#f4e7c980]
                  px-3
                  py-1.5
                  text-[9px]
                  tracking-[.1em]
                  text-[#826842]
                "
              >
                {solvedCount}/4 SOLVED
              </span>

            </div>


            <div
              className="
                relative
                z-10
                grid
                shrink-0
                grid-cols-4
                gap-1.5
              "
            >

              {WORDS.map(
                (item, index) => (

                  <button
                    type="button"
                    key={item.id}
                    onClick={() =>
                      chooseWord(index)
                    }
                    className={`
                      rounded-none
                      border
                      px-1
                      py-2
                      text-xs
                      font-bold
                      shadow-[0_1px_1px_rgba(72,48,19,.08)]
                      transition
                      ${
                        activeWord === index
                          ? 'border-[#5a4222] bg-[#5a4222] text-[#f5e8c9]'
                          : 'border-[#9b805566] bg-[#f4e7c980] text-[#5c482d]'
                      }
                    `}
                  >

                    {index + 1}.{' '}

                    {
                      checked[item.id] ===
                      'correct'
                        ? '✓'
                        : '•••'
                    }

                  </button>

                )
              )}

            </div>


            {/* CURRENT INSCRIPTION */}

            <div
              className="
                relative
                z-10
                shrink-0
                overflow-hidden
                rounded-none
                border
                border-[#8c7044]/35
                bg-[#f3e3bb]/[.78]
                p-3
                shadow-[inset_0_0_18px_rgba(108,75,30,.08)]
              "
              style={{
                backgroundImage: 'none',
              }}
            >

              <div
                className="
                  flex
                  items-center
                  justify-between
                  gap-2
                "
              >

                <p
                  className="
                    text-[9px]
                    tracking-[.19em]
                    text-[#806741]
                  "
                >
                  {word.label.toUpperCase()}
                </p>

                <p
                  className="
                    text-[10px]
                    text-[#806741]
                  "
                >
                  {word.codes.length} letters
                </p>

              </div>


              <p
                className="
                  mt-1
                  font-serif
                  text-base
                  sm:text-lg
                "
              >
                Lock each binary mark to reveal one letter.
              </p>


              <div
                className="
                  mt-3
                  flex
                  flex-wrap
                  gap-1.5
                "
              >

                {word.codes.map(
                  (code, index) => (

                    <span
                      key={`${word.id}-${index}`}
                      className={`
                        rounded-none
                        border
                        px-2
                        py-1
                        font-mono
                        text-sm
                        font-bold
                        ${
                          index === position
                            ? 'border-[#46321b] bg-[#46321b] text-[#fef3c7]'
                            : 'border-[#8b714866] bg-[#fff7e3b3]'
                        }
                        ${
                          index < position
                            ? 'opacity-50 line-through'
                            : ''
                        }
                      `}
                    >
                      {code}
                    </span>

                  )
                )}

              </div>


              <p
                className="
                  mt-3
                  break-words
                  text-xs
                  text-[#806741]
                "
              >

                CALIBRATION:{' '}

                <strong className="font-mono">
                  {
                    CODES[
                      LETTERS.indexOf(
                        word.anchor
                      )
                    ]
                  }
                </strong>

                {' · '}

                <strong>
                  {word.anchor}
                </strong>

                {' · '}

                <strong className="text-base">
                  {
                    SYMBOLS[
                      LETTERS.indexOf(
                        word.anchor
                      )
                    ]
                  }
                </strong>

              </p>

            </div>


            {/* DECODED */}

            <div
              className="
                relative
                z-10
                shrink-0
              "
            >

              <p
                className="
                  text-[9px]
                  tracking-[.19em]
                  text-[#806741]
                "
              >
                YOUR DECODED LINE
              </p>


              <div
                className="
                  mt-1
                  flex
                  gap-1.5
                "
              >

                {word.codes.map(
                  (code, index) => (

                    <div
                      key={`${word.id}-${index}`}
                      className="
                        grid
                        h-9
                        min-w-0
                        flex-1
                        place-items-center
                        border-b-2
                        border-[#9c8153]
                        font-serif
                        text-xl
                        font-bold
                        sm:h-10
                        sm:text-2xl
                      "
                    >
                      {
                        revealed[index] ||
                        '·'
                      }
                    </div>

                  )
                )}

              </div>

            </div>


            {/* ANSWER */}

            <form
              onSubmit={submitAnswer}
              className="
                relative
                z-10
                shrink-0
              "
            >

              <label
                className="
                  mb-1
                  block
                  text-[9px]
                  font-bold
                  tracking-[.19em]
                  text-[#705832]
                "
                htmlFor="cipher-answer"
              >
                ENTER THE WORD
              </label>


              <div className="flex gap-2">

                <input
                  id="cipher-answer"
                  value={
                    answers[activeWord]
                  }
                  onChange={(event) => {

                    setAnswers(
                      (current) =>
                        current.map(
                          (answer, index) =>
                            index === activeWord
                              ? event.target.value
                              : answer
                        )
                    )

                    setChecked(
                      (current) => {

                        const updated = {
                          ...current,
                        }

                        delete updated[word.id]

                        return updated

                      }
                    )

                  }}
                  placeholder="Type decoded word…"
                  autoComplete="off"
                  className={`
                    min-w-0
                    flex-1
                    rounded-none
                    border
                    bg-[#fff7e6]/75
                    px-3
                    py-2
                    font-mono
                    uppercase
                    tracking-[.12em]
                    outline-none
                    placeholder:normal-case
                    placeholder:tracking-normal
                    ${
                      checked[word.id] ===
                      'wrong'
                        ? 'border-rose-600'
                        : checked[word.id] ===
                          'correct'
                          ? 'border-emerald-700'
                          : 'border-[#9b8055]/50'
                    }
                  `}
                />

                <button
                  type="submit"
                  className="
                    shrink-0
                    rounded-none
                    bg-[#342719]
                    px-4
                    py-2
                    text-xs
                    font-bold
                    text-[#f8e9c5]
                    transition
                    hover:bg-[#4a3824]
                  "
                >
                  Check
                </button>

              </div>


              {checked[word.id] === 'wrong' && (
                <p
                  role="alert"
                  className="
                    mt-1.5
                    text-[11px]
                    font-medium
                    text-rose-700
                  "
                >
                  ✕ Incorrect word. Check the revealed letters and try again.
                </p>
              )}


              {checked[word.id] === 'correct' && (
                <p
                  role="status"
                  className="
                    mt-1.5
                    text-[11px]
                    font-medium
                    text-emerald-800
                  "
                >
                  ✓ Correct! Inscription decoded.
                </p>
              )}


              {revealed.length !==
                word.codes.length &&
                !checked[word.id] && (

                  <p
                    className="
                      mt-1.5
                      text-[10px]
                      text-[#806741]
                    "
                  >
                    Reveal all letters before checking your answer.
                  </p>

                )}

            </form>


            <div
              className="
                relative
                z-10
                flex
                shrink-0
                items-center
                justify-between
                gap-2
                border-t
                border-[#6c5634]/25
                pt-2
              "
            >

              <button
                type="button"
                onClick={() =>
                  setHintVisible(
                    (visible) =>
                      !visible
                  )
                }
                className="
                  text-xs
                  font-bold
                  text-[#705832]
                  underline
                  decoration-dotted
                  underline-offset-4
                "
              >
                {
                  hintVisible
                    ? 'Hide hint'
                    : 'Reveal hint'
                }
              </button>


              <button
                type="button"
                onClick={() =>
                  chooseWord(
                    (activeWord + 1) %
                    WORDS.length
                  )
                }
                className="
                  rounded-none
                  border
                  border-[#806741]/40
                  px-3
                  py-2
                  text-xs
                  font-bold
                  text-[#5d482a]
                  transition
                  hover:bg-white/40
                "
              >
                Next inscription →
              </button>

            </div>


            {hintVisible && (

              <p
                className="
                  relative
                  z-10
                  shrink-0
                  rounded-none
                  bg-[#d6c092]/55
                  p-2
                  text-xs
                  italic
                  text-[#574329]
                "
              >
                {word.hint}
              </p>

            )}

          </section>
          </WoodFrame>


          {/* ======================================================
              DARK STONE / WOOD CALIBRATION PANEL
              ====================================================== */}

          <WoodFrame>
            <section
              className="
                relative
                isolate
                flex
                h-full
                min-h-0
                flex-col
                gap-3
                overflow-hidden
                border-2
                border-[#120903]
                p-3
                shadow-[inset_0_0_0_1px_rgba(215,171,95,.045),inset_0_0_35px_rgba(0,0,0,.32)]
                sm:p-4
              "
            style={{
              backgroundColor: '#17120d',
              backgroundImage: 'none',
            }}
          >

            <svg
              className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <rect width="100%" height="100%" fill="#17120d" filter="url(#m8-grain)" />
            </svg>

            {/* engraved corner marks */}

            <div
              className="
                pointer-events-none
                absolute
                left-3
                top-3
                h-4
                w-4
                border-l
                border-t
                border-[#ba8d4d]/20
              "
            />

            <div
              className="
                pointer-events-none
                absolute
                right-3
                top-3
                h-4
                w-4
                border-r
                border-t
                border-[#ba8d4d]/20
              "
            />

            <div
              className="
                pointer-events-none
                absolute
                bottom-3
                left-3
                h-4
                w-4
                border-b
                border-l
                border-[#ba8d4d]/12
              "
            />

            <div
              className="
                pointer-events-none
                absolute
                bottom-3
                right-3
                h-4
                w-4
                border-b
                border-r
                border-[#ba8d4d]/12
              "
            />


            {/* panel header */}

            <div
              className="
                relative
                z-10
                flex
                shrink-0
                items-center
                justify-between
                gap-2
                border-b
                border-[#80653b]/20
                pb-2
              "
            >

              <div>

                <p
                  className="
                    text-[9px]
                    tracking-[.19em]
                    text-amber-200/70
                  "
                >
                  CIPHER CALIBRATION
                </p>

                <h2
                  className="
                    font-serif
                    text-xl
                    text-[#ead7ac]
                  "
                >
                  Align the rings
                </h2>

              </div>

            </div>


            {/* CURRENT VALUES */}

            <div
              className="
                relative
                z-10
                grid
                shrink-0
                grid-cols-3
                gap-2
                text-center
              "
            >

              {[
                [
                  'BINARY',
                  CODES[indices.binary],
                ],
                [
                  'LETTER',
                  LETTERS[indices.letter],
                ],
                [
                  'SYMBOL',
                  SYMBOLS[indices.symbol],
                ],
              ].map(
                ([label, value]) => (

                  <div
                    key={label}
                    className="
                      min-w-0
                      rounded-none
                      border
                      border-[#80653b]/30
                      bg-[#0e0b08]/65
                      p-2
                      shadow-[inset_0_0_12px_rgba(0,0,0,.28),0_1px_1px_rgba(0,0,0,.25)]
                    "
                  >

                    <p
                      className="
                        text-[9px]
                        tracking-[.13em]
                        text-stone-500
                      "
                    >
                      {label}
                    </p>

                    <p
                      className="
                        mt-1
                        truncate
                        font-mono
                        text-xl
                        font-bold
                        text-amber-100
                      "
                    >
                      {value}
                    </p>

                  </div>

                )
              )}

            </div>


            {/* ROTATION CONTROLS */}

            <div
              className="
                relative
                z-10
                grid
                grid-cols-1
                gap-2
                sm:grid-cols-3
              "
            >

              {[
                ['binary', 'OUTER · BINARY'],
                ['letter', 'MIDDLE · ABC'],
                ['symbol', 'INNER · SYMBOL'],
              ].map(
                ([ring, label]) => {

                  const locked =
                    calibrated &&
                    ring !== 'binary'

                  return (

                    <div
                      key={ring}
                      className={`
                        min-w-0
                        rounded-none
                        border
                        border-[#80653b]/25
                        bg-[#110e0b]/60
                        p-2
                        shadow-[inset_0_0_10px_rgba(0,0,0,.18)]
                        ${
                          locked
                            ? 'opacity-45'
                            : ''
                        }
                      `}
                    >

                      <div
                        className="
                          flex
                          items-center
                          justify-end
                          gap-2
                        "
                      >

                        {locked && (

                          <span
                            className="
                              shrink-0
                              text-[8px]
                              text-stone-500
                            "
                          >
                            LOCKED
                          </span>

                        )}

                      </div>


                      <div
                        className="
                          mt-2
                          flex
                          gap-2
                        "
                      >

                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            rotate(
                              ring,
                              -1
                            )
                          }
                          aria-label={`Rotate ${label} backward`}
                          className="
                            flex-1
                            rounded-none
                            border
                            border-[#8d6936]/30
                            bg-[#20170f]
                            py-2
                            text-lg
                            text-[#d7b979]
                            shadow-[inset_0_0_8px_rgba(0,0,0,.35)]
                            transition
                            hover:bg-[#2a1e14]
                            hover:text-[#f0d495]
                            disabled:cursor-not-allowed
                          "
                        >
                          −
                        </button>


                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            rotate(
                              ring,
                              1
                            )
                          }
                          aria-label={`Rotate ${label} forward`}
                          className="
                            flex-1
                            rounded-none
                            border
                            border-[#8d6936]/30
                            bg-[#20170f]
                            py-2
                            text-lg
                            text-[#d7b979]
                            shadow-[inset_0_0_8px_rgba(0,0,0,.35)]
                            transition
                            hover:bg-[#2a1e14]
                            hover:text-[#f0d495]
                            disabled:cursor-not-allowed
                          "
                        >
                          +
                        </button>

                      </div>

                    </div>

                  )
                }
              )}

            </div>


            {/* ACTIONS */}

            <div
              className="
                relative
                z-10
                grid
                shrink-0
                grid-cols-2
                gap-2
              "
            >

              <button
                type="button"
                onClick={lockWheel}
                disabled={!targetCode}
                className="
                  rounded-none
                  border
                  border-[#d2ae69]/25
                  bg-[#b58d4c]
                  px-3
                  py-3
                  text-xs
                  font-bold
                  text-[#21180d]
                  shadow-[0_3px_8px_rgba(0,0,0,.3),inset_0_1px_0_rgba(255,231,177,.22)]
                  transition
                  hover:bg-[#c6a360]
                  disabled:opacity-40
                "
              >
                Lock & Reveal
              </button>


              <button
                type="button"
                onClick={() => {

                  setDecoded(
                    (current) => ({
                      ...current,
                      [word.id]: [],
                    })
                  )

                  setChecked(
                    (current) => {

                      const updated = {
                        ...current,
                      }

                      delete updated[word.id]

                      return updated
                    }
                  )

                  resetWheel()

                }}
                className="
                  rounded-none
                  border
                  border-[#8b6938]/35
                  bg-[#17110c]
                  px-3
                  py-3
                  text-xs
                  text-stone-300
                  shadow-[inset_0_0_10px_rgba(0,0,0,.28)]
                  transition
                  hover:bg-[#221911]
                "
              >
                Reset
              </button>

            </div>


            <p
              className="
                relative
                z-10
                shrink-0
                border-l
                border-[#aa7e3e]/25
                pl-3
                text-xs
                leading-relaxed
                text-stone-400
              "
              aria-live="polite"
            >
              {message}
            </p>

          </section>
          </WoodFrame>

        </div>

      </div>


      {/* ==========================================================
          INSTRUCTIONS MODAL
          ========================================================== */}

      {instructionsOpen && (

        <div
          className="
            fixed
            inset-0
            z-50
            flex
            items-center
            justify-center
            overflow-y-auto
            bg-black/80
            p-3
            backdrop-blur-md
            sm:p-6
          "
          role="dialog"
          aria-modal="true"
          aria-labelledby="instructions-title"
        >

          <div
            className="
              my-auto
              w-full
              max-w-xl
              overflow-hidden
              rounded-none
              border
              border-amber-200/20
              bg-[#191612]
              shadow-[0_25px_100px_#000c]
            "
          >

            <div
              className="
                border-b
                border-amber-200/15
                bg-[#241a10]
                px-5
                py-5
                sm:px-7
              "
            >

              <p
                className="
                  text-[9px]
                  tracking-[.28em]
                  text-amber-200/70
                "
              >
                ARTIFACT · CIPHER ARCHIVE
              </p>


              <h1
                id="instructions-title"
                className="
                  mt-2
                  font-serif
                  text-3xl
                  text-amber-50
                  sm:text-4xl
                "
              >
                The Ancient Cipher
              </h1>


              <p
                className="
                  mt-2
                  text-sm
                  text-stone-400
                "
              >
                Recover the lost words hidden within the three rings.
              </p>

            </div>


            <div
              className="
                max-h-[65vh]
                overflow-y-auto
                px-5
                py-5
                sm:px-7
              "
            >

              <InstructionsContent />

            </div>


            <div
              className="
                flex
                flex-col
                gap-2
                border-t
                border-white/10
                bg-black/20
                px-5
                py-4
                sm:flex-row
                sm:items-center
                sm:justify-between
                sm:px-7
              "
            >

              <p
                className="
                  text-[10px]
                  text-stone-500
                "
              >
                {
                  gameStarted
                    ? `${solvedCount} of 4 inscriptions decoded`
                    : 'Your adventure is ready to begin.'
                }
              </p>


              <button
                type="button"
                onClick={startGame}
                className="
                  rounded-none
                  bg-[#b58d4c]
                  px-6
                  py-3
                  text-sm
                  font-bold
                  text-[#21180d]
                  shadow-lg
                  transition
                  hover:bg-[#c6a360]
                  active:scale-[.98]
                "
              >
                {
                  gameStarted
                    ? 'Resume Game →'
                    : 'Start Game →'
                }
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  )
}