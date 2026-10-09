import { useEffect, useMemo, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import hintImage from '../assets/M8/parchment-hint.png'

const CODES = [
  '01', '10', '11', '00', '101', '110', '011', '001', '111', '100', '010',
  '000', '1010', '1101', '0111', '0011', '1110', '1001', '0101', '1100',
  '0010', '1011', '0110', '1000', '1111', '0100',
]

// One glyph per letter A-Z. U and O are the pictograms shown on the parchment.
const SYMBOLS = [
  '☉', '☾', '✦', '✧', '✶', '✷', '❖', '◈', '⊕', '⊗', '⌖', '⍟', '⎔',
  '⏣', '◦\n⟋⟍', '⌬', '⊹', '⋇', '※', '⁂', '⌜⌝', '⌘', '⊛', '⟁', '⧖', '⋔',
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
    codes: ['0101', '0010', '1001', '1111', '01'],
    key: { code: '101', letter: 'U' },
    hint: 'The name of the sun.',
  },
  {
    id: 'vara',
    label: 'Inscription II',
    answer: 'VARA',
    codes: ['1011', '01', '1001', '01'],
    key: { code: '10', letter: 'O' },
    hint: 'A word associated with a boon or blessing.',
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

function WoodFrame({ children, className = '' }) {
  return (
    <div className={`relative min-h-0 bg-[#3a2412] p-2 ${className} shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_0_18px_rgba(0,0,0,0.55)] sm:p-2.5`}>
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
   WHEEL GEOMETRY  (all values are % of the wheel's width)
   ================================================================ */

const RING_GEOMETRY = {
  binary: { outer: 44.9, inner: 33, text: 39 },
  letter: { outer: 33, inner: 21, text: 27 },
  symbol: { outer: 21, inner: 10, text: 15.5 },
}

const RING_VALUES = {
  binary: CODES,
  letter: LETTERS,
  symbol: SYMBOLS,
}

const RING_LOOK = {
  binary: {
    background:
      'radial-gradient(circle at 46% 42%, #fbf6dc 0%, #efe7c2 55%, #dcd2a2 100%)',
    ink: '#2a1a0a',
    inkShadow: '0 .08cqw 0 rgba(255,250,225,.75), 0 -.05cqw 0 rgba(60,40,10,.25)',
    size: '2.55cqw',
    spacing: '.04em',
    shadow: 'inset 0 0 2.4cqw rgba(110,80,30,.28)',
  },
  letter: {
    background:
      'radial-gradient(circle at 40% 35%, #e9dcab 0%, #d8c88c 60%, #c3b077 100%)',
    ink: '#34220c',
    inkShadow: '0 .08cqw 0 rgba(255,246,215,.6), 0 -.05cqw 0 rgba(60,40,10,.3)',
    size: '3.7cqw',
    spacing: '0',
    shadow:
      '0 0 1.6cqw rgba(40,25,5,.55), inset 0 0 2cqw rgba(110,80,30,.3)',
  },
  symbol: {
    background:
      'radial-gradient(circle at 38% 32%, #d3a54b 0%, #b07c27 55%, #8a5a15 100%)',
    ink: '#2a1604',
    inkShadow: '0 .08cqw 0 rgba(255,225,160,.4), 0 -.05cqw 0 rgba(30,15,0,.4)',
    size: '3.5cqw',
    spacing: '0',
    shadow:
      '0 0 1.6cqw rgba(30,15,0,.6), inset 0 0 1.6cqw rgba(60,35,5,.4)',
  },
}

const ringAtRadius = (radius) => {
  if (radius > 49) return null
  if (radius > RING_GEOMETRY.binary.inner) return 'binary'
  if (radius > RING_GEOMETRY.letter.inner) return 'letter'
  if (radius > RING_GEOMETRY.symbol.inner) return 'symbol'
  return null
}

const ringIndex = (ring, angle) => {
  const length = RING_LENGTHS[ring]
  return modulo(Math.round(-angle / (360 / length)), length)
}


/* ================================================================
   ONE ROTATING DISC — carries its own band, ticks and engraved text
   ================================================================ */

function RingDisc({ kind, angle, spinning }) {
  const values = RING_VALUES[kind]
  const step = 360 / values.length
  const { outer, text } = RING_GEOMETRY[kind]
  const look = RING_LOOK[kind]

  return (
    <div
      className="absolute rounded-full border-[0.2cqw] border-[#5b4116]/70"
      style={{
        inset: `${50 - outer}%`,
        background: look.background,
        boxShadow: look.shadow,
        transform: `rotate(${angle}deg)`,
        transition: spinning ? 'none' : 'transform 170ms ease-out',
      }}
    >
      {/* engraved dividers between entries */}

      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `repeating-conic-gradient(from ${-step / 2 - 0.12}deg, rgba(70,48,16,.4) 0deg, rgba(70,48,16,.4) .24deg, transparent .24deg, transparent ${step}deg)`,
        }}
      />

      {values.map((value, index) => (
        <div
          key={`${kind}-${index}`}
          className="absolute left-1/2 top-1/2 h-0 w-0"
          style={{
            transform: `rotate(${index * step}deg) translateY(-${text}cqw)`,
          }}
        >
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 select-none font-serif font-bold"
            style={{
              color: look.ink,
              fontSize: look.size,
              letterSpacing: look.spacing,
              textShadow: look.inkShadow,
              whiteSpace: 'pre',
              textAlign: 'center',
              lineHeight: 0.95,
              opacity: 0.92,
            }}
          >
            {value}
          </span>
        </div>
      ))}
    </div>
  )
}


/* ================================================================
   STATIC PARTS — rim underneath, hub and reading window on top
   ================================================================ */

function WheelRim() {
  return (
    <div className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-[1.2%] rounded-full border-[0.55cqw] border-[#8b5e18] shadow-[0_8px_18px_rgba(0,0,0,.55)]"
        style={{
          background:
            'linear-gradient(135deg, #d8aa45 0%, #9b681c 18%, #d6a73d 35%, #8a5815 55%, #d2a23a 75%, #835316 100%)',
        }}
      />
      <div className="absolute inset-[3%] rounded-full border-[0.3cqw] border-[#f0ca70]/80" />
      <div className="absolute inset-[4.2%] rounded-full border-[0.2cqw] border-[#6e4a14]" />
    </div>
  )
}

function WheelHub() {
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <div
        className="absolute inset-[40%] rounded-full border-[0.3cqw] border-[#6e4710] shadow-[0_0_2cqw_rgba(0,0,0,.55),inset_0_0_1.6cqw_rgba(60,35,5,.5)]"
        style={{
          background:
            'radial-gradient(circle at 38% 32%, #e2bb64 0%, #c58f2b 45%, #8e5d16 100%)',
        }}
      />
      <div
        className="absolute inset-[45%] rounded-full border-[0.2cqw] border-[#5e3c0a]"
        style={{
          background:
            'radial-gradient(circle at 40% 35%, #d4a33b, #8a5a14)',
        }}
      />
    </div>
  )
}

function ReadingWindow() {
  return (
    <div
      className="pointer-events-none absolute left-1/2 z-20 w-[8%] -translate-x-1/2 border-x border-[#6e4a14]/50"
      style={{
        top: '5%',
        height: '35%',
        background:
          'linear-gradient(90deg, rgba(255,236,170,.0), rgba(255,236,170,.2), rgba(255,236,170,.0))',
      }}
      aria-hidden="true"
    />
  )
}

function PointerMarker() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-40"
      aria-hidden="true"
    >
      <div className="absolute left-1/2 top-[0.4%] h-[1.6%] w-[5.4%] -translate-x-1/2 rounded-[0.35cqw] bg-[#754a10] shadow-[0_2px_3px_rgba(0,0,0,.4)]" />

      <div className="absolute left-1/2 top-[1.25%] -translate-x-1/2">
        <div className="h-0 w-0 border-l-[2.45cqw] border-r-[2.45cqw] border-t-[3.8cqw] border-l-transparent border-r-transparent border-t-[#70480e] drop-shadow-[0_2px_2px_rgba(0,0,0,.45)]" />
        <div className="absolute left-1/2 top-[0.25cqw] h-0 w-0 -translate-x-1/2 border-l-[1.65cqw] border-r-[1.65cqw] border-t-[2.55cqw] border-l-transparent border-r-transparent border-t-[#d3a23d]" />
      </div>
    </div>
  )
}


/* ================================================================
   CIPHER WHEEL — press a ring and drag around the centre to spin it
   ================================================================ */

const GRAB_FRICTION = 0.9
const MIN_FLING = 0.03

function CipherWheel({ angles, setAngles, canSpin, onBlocked }) {
  const wheelRef = useRef(null)
  const drag = useRef(null)
  const frame = useRef(0)
  const [moving, setMoving] = useState(null)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const locate = (event) => {
    const rect = wheelRef.current.getBoundingClientRect()
    const dx = event.clientX - (rect.left + rect.width / 2)
    const dy = event.clientY - (rect.top + rect.height / 2)

    return {
      radius: (Math.hypot(dx, dy) / (rect.width / 2)) * 50,
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    }
  }

  const spin = (ring, delta) =>
    setAngles((current) => ({ ...current, [ring]: current[ring] + delta }))

  const snap = (ring) => {
    const step = 360 / RING_LENGTHS[ring]

    setAngles((current) => ({
      ...current,
      [ring]: Math.round(current[ring] / step) * step,
    }))
    setMoving(null)
  }

  const coast = (ring, startVelocity) => {
    let velocity = startVelocity
    let last = performance.now()

    const tick = (now) => {
      const dt = Math.min(now - last, 32)
      last = now
      velocity *= Math.pow(GRAB_FRICTION, dt / 16)

      if (Math.abs(velocity) < MIN_FLING) {
        snap(ring)
        return
      }

      spin(ring, velocity * dt)
      frame.current = requestAnimationFrame(tick)
    }

    frame.current = requestAnimationFrame(tick)
  }

  const handleDown = (event) => {
    const { radius, angle } = locate(event)
    const ring = ringAtRadius(radius)

    if (!ring) return

    if (!canSpin(ring)) {
      onBlocked(ring)
      return
    }

    cancelAnimationFrame(frame.current)
    event.currentTarget.setPointerCapture(event.pointerId)

    drag.current = {
      ring,
      id: event.pointerId,
      last: angle,
      time: performance.now(),
      velocity: 0,
    }

    setMoving(ring)
  }

  const handleMove = (event) => {
    const grip = drag.current

    if (!grip || grip.id !== event.pointerId) return

    const { angle } = locate(event)
    let delta = angle - grip.last

    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360

    const now = performance.now()
    const dt = Math.max(now - grip.time, 1)

    grip.velocity = grip.velocity * 0.6 + (delta / dt) * 0.4
    grip.last = angle
    grip.time = now

    spin(grip.ring, delta)
  }

  const handleUp = (event) => {
    const grip = drag.current

    if (!grip || grip.id !== event.pointerId) return

    drag.current = null

    const idle = performance.now() - grip.time > 90

    if (idle || Math.abs(grip.velocity) < MIN_FLING) {
      snap(grip.ring)
    } else {
      coast(grip.ring, grip.velocity)
    }
  }

  return (
    <div
      ref={wheelRef}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      className={`
        relative
        mx-auto
        aspect-square
        w-[min(100%,calc(100svh-11rem))]
        touch-none
        select-none
        [container-type:inline-size]
        ${moving ? 'cursor-grabbing' : 'cursor-grab'}
      `}
      role="group"
      aria-label="Cipher wheel. Press a ring and drag around the centre to spin it."
    >
      <WheelRim />

      {['binary', 'letter', 'symbol'].map((ring) => (
        <RingDisc
          key={ring}
          kind={ring}
          angle={angles[ring]}
          spinning={moving === ring}
        />
      ))}

      <ReadingWindow />
      <WheelHub />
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
        'Read the two inscriptions on the recovered parchment and choose one to begin.',
    },
    {
      number: '02',
      title: 'Calibrate the three rings',
      description:
        'Press a ring and drag around the centre to spin it. Set the binary, letter and symbol rings to the calibration clue on the parchment, then press Lock Calibration.',
    },
    {
      number: '03',
      title: 'Lock and reveal',
      description:
        'Once calibrated, the letter and symbol rings lock in place. Only the outer binary ring still turns.',
    },
    {
      number: '04',
      title: 'Decode the remaining letters',
      description:
        'Spin the outer binary ring until each code on the parchment reaches the pointer, then press Lock & Reveal to uncover its letter.',
    },
    {
      number: '05',
      title: 'Enter the hidden word',
      description:
        'Type the completed word into the answer box and press Check. If it is incorrect, review the revealed letters and try again.',
    },
    {
      number: '06',
      title: 'Recover both words',
      description:
        'Decode both inscriptions to complete the challenge.',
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
          Three rings. Two inscriptions. One ancient mystery.
        </p>

        <p className="mt-2 text-sm leading-relaxed text-stone-300">
          An ancient cipher stands between you and two hidden words.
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

  const [angles, setAngles] = useState({
    binary: 0,
    letter: 0,
    symbol: 0,
  })

  const [activeWord, setActiveWord] = useState(0)

  const [decoded, setDecoded] = useState({})

  const [calibratedWords, setCalibratedWords] = useState({})

  const [answers, setAnswers] = useState([
    '',
    '',
  ])

  const [checked, setChecked] = useState({})

  const [message, setMessage] = useState('')

  const [gameStarted, setGameStarted] = useState(false)

  const [instructionsOpen, setInstructionsOpen] = useState(true)


  const indices = useMemo(
    () => ({
      binary: ringIndex('binary', angles.binary),
      letter: ringIndex('letter', angles.letter),
      symbol: ringIndex('symbol', angles.symbol),
    }),
    [angles]
  )


  const word = WORDS[activeWord]

  const revealed = decoded[word.id] || []

  const position = revealed.length

  const calibrated = Boolean(calibratedWords[word.id])

  const targetCode = word.codes[position]

  const targetIndex =
    targetCode
      ? CODE_INDEX[targetCode]
      : null


  const keyLetterIndex = LETTERS.indexOf(word.key.letter)

  const keyAligned =
    indices.binary === CODE_INDEX[word.key.code] &&
    indices.letter === keyLetterIndex &&
    indices.symbol === keyLetterIndex


  const aligned =
    calibrated &&
    targetIndex !== null &&
    indices.binary === targetIndex


  const solvedCount =
    Object.values(checked).filter(
      (result) =>
        result === 'correct'
    ).length


  const allSolved =
    solvedCount === WORDS.length


  useMinigameOutcome(
    allSolved ? true : null,
    onComplete
  )


  /* ================================================================
     RESET WHEEL
     ================================================================ */

  const resetWheel =
    (nextWord = word) => {

      setAngles({
        binary: 0,
        letter: 0,
        symbol: 0,
      })

      setMessage(
        `Align the rings for ${nextWord.label}.`
      )
    }


  /* ================================================================
     LOCK
     ================================================================ */

  const lockWheel =
    () => {

      if (!calibrated) {

        if (!keyAligned) {

          setMessage(
            'Not quite — set the binary, letter and symbol rings to the calibration clue.'
          )

          return
        }

        setCalibratedWords(
          (current) => ({
            ...current,
            [word.id]: true,
          })
        )

        setMessage(
          `Calibrated. Turn the outer binary ring until ${word.codes[0]} reaches the pointer.`
        )

        return
      }


      if (!targetCode) {

        setMessage(
          'This inscription is complete. Check your answer or select another one.'
        )

        return
      }


      if (!aligned) {

        setMessage(
          `Not quite — place ${targetCode} on the outer binary ring.`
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

      {/* backdrop gradient layers removed; solid wash + grain + vignette above paint */}


      {/* ==========================================================
          INSTRUCTIONS BUTTON
          ========================================================== */}

      {gameStarted && (

        <button
          type="button"
          onClick={() => setInstructionsOpen(true)}
          className="
            fixed
            right-3
            top-3
            z-40
            flex
            items-center
            gap-2
            rounded-none
            border
            border-amber-200/25
            bg-[#211b14]/95
            px-4
            py-3
            text-sm
            font-semibold
            text-amber-100
            shadow-lg
            backdrop-blur
            transition
            hover:border-amber-200/60
            hover:bg-[#382b1b]
            sm:right-5
            sm:top-4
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

      )}


      {/* ==========================================================
          MAIN LAYOUT
          ========================================================== */}

      <div
        className={`
          relative
          z-10
          grid
          gap-4
          lg:h-full
          lg:min-h-0
          lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,1fr)]
          ${
            gameStarted
              ? ''
              : 'pointer-events-none'
          }
        `}
        aria-hidden={!gameStarted}
      >

        {/* ========================================================
            WHEEL
            ======================================================== */}

        <section
          className="
            relative
            flex
            min-h-0
            flex-col
            items-center
            justify-center
            gap-3
          "
        >

          <header className="shrink-0 text-center">

            <p className="text-[9px] tracking-[.34em] text-amber-200/60">
              ◆ CIPHER ARCHIVE ◆
            </p>

            <h1 className="font-serif text-2xl tracking-[.08em] text-[#ead7ac] sm:text-3xl">
              The Ancient Cipher
            </h1>

            <div className="mx-auto mt-1 flex items-center justify-center gap-2 text-amber-200/40">
              <span className="h-px w-16 bg-gradient-to-r from-transparent to-amber-200/40" />
              <span className="text-[10px]">✦</span>
              <span className="h-px w-16 bg-gradient-to-l from-transparent to-amber-200/40" />
            </div>

          </header>

          <span
            className="
              shrink-0
              border
              border-amber-200/20
              bg-amber-200/10
              px-4
              py-1.5
              text-[10px]
              tracking-[.2em]
              text-amber-200
              sm:text-xs
            "
          >
            {
              !calibrated
                ? 'CALIBRATE'
                : targetCode
                  ? `FIND ${targetCode}`
                  : 'COMPLETE'
            }
          </span>

          <CipherWheel
            angles={angles}
            setAngles={setAngles}
            canSpin={(ring) => !(calibrated && ring !== 'binary')}
            onBlocked={() =>
              setMessage(
                'The letter and symbol rings are locked. Spin the outer binary ring.'
              )
            }
          />

          <div className="flex shrink-0 items-stretch gap-2">

            <button
              type="button"
              onClick={lockWheel}
              disabled={calibrated && !targetCode}
              className="
                border
                border-[#d2ae69]/25
                bg-[#b58d4c]
                px-6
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
              {calibrated ? 'Lock & Reveal' : 'Lock Calibration'}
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

                setCalibratedWords(
                  (current) => ({
                    ...current,
                    [word.id]: false,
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
                border
                border-[#8b6938]/35
                bg-[#17110c]
                px-5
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
            className="min-h-[2.5em] max-w-md shrink-0 text-center text-xs leading-relaxed text-stone-400"
            aria-live="polite"
          >
            {message || 'Hold a ring and drag to spin it.'}
          </p>

        </section>


        {/* ========================================================
            PARCHMENT + ANSWER
            ======================================================== */}

        <WoodFrame>
          <section
            className="
              relative
              isolate
              flex
              h-full
              min-h-0
              flex-col
              items-center
              gap-3
              overflow-y-auto
              border-2
              border-[#120903]
              bg-[#1b140d]
              p-3
              shadow-[inset_0_0_30px_rgba(0,0,0,0.6)]
              sm:p-4
            "
          >

            <svg
              className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
              aria-hidden="true"
              preserveAspectRatio="none"
            >
              <rect width="100%" height="100%" fill="#1b140d" filter="url(#m8-wood)" />
            </svg>

            <p className="relative z-10 shrink-0 text-[9px] tracking-[.28em] text-amber-200/60">
              RECOVERED PARCHMENT
            </p>

            {/* the parchment itself — the inactive inscription is dimmed */}

            <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center">

              <div className="relative inline-block max-h-full max-w-full">

                <img
                  src={hintImage}
                  alt="A parchment showing two inscriptions, each with a calibration clue and a row of binary codes"
                  className="block max-h-[52svh] w-auto max-w-full drop-shadow-[0_14px_26px_rgba(0,0,0,.75)]"
                  draggable="false"
                />

                <div
                  className={`pointer-events-none absolute inset-x-[2%] h-[48%] bg-[#1a1006]/55 transition-opacity duration-300 ${
                    activeWord === 0
                      ? 'bottom-[3%] opacity-100'
                      : 'top-[3%] opacity-100'
                  }`}
                  aria-hidden="true"
                />

              </div>

            </div>

            {/* inscription tabs */}

            <div className="relative z-10 grid w-full shrink-0 grid-cols-2 gap-2">

              {WORDS.map(
                (item, index) => (

                  <button
                    type="button"
                    key={item.id}
                    onClick={() =>
                      chooseWord(index)
                    }
                    className={`
                      border
                      px-2
                      py-2
                      font-serif
                      text-xs
                      tracking-[.12em]
                      transition
                      ${
                        activeWord === index
                          ? 'border-[#d2ae69]/60 bg-[#b58d4c] text-[#21180d]'
                          : 'border-[#80653b]/40 bg-[#110e0b]/70 text-[#d7b979] hover:bg-[#241a10]'
                      }
                    `}
                  >

                    {item.label.toUpperCase()}

                    {' '}

                    {
                      checked[item.id] ===
                      'correct'
                        ? '✓'
                        : ''
                    }

                  </button>

                )
              )}

            </div>

            {/* decoded line */}

            <div className="relative z-10 w-full shrink-0">

              <p className="text-[9px] tracking-[.19em] text-amber-200/60">
                YOUR DECODED LINE
              </p>

              <div className="mt-1 flex gap-1.5">

                {word.codes.map(
                  (code, index) => (

                    <div
                      key={`${word.id}-${index}`}
                      className="
                        grid
                        h-10
                        min-w-0
                        flex-1
                        place-items-center
                        border-b-2
                        border-[#9c8153]/70
                        font-serif
                        text-2xl
                        font-bold
                        text-[#f3dfb1]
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

            {/* answer */}

            <form
              onSubmit={submitAnswer}
              className="relative z-10 w-full shrink-0"
            >

              <label
                className="mb-1 block text-[9px] font-bold tracking-[.19em] text-amber-200/60"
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
                    border
                    bg-[#0e0b08]/75
                    px-3
                    py-2
                    font-mono
                    uppercase
                    tracking-[.12em]
                    text-amber-100
                    outline-none
                    placeholder:normal-case
                    placeholder:tracking-normal
                    placeholder:text-stone-500
                    ${
                      checked[word.id] ===
                      'wrong'
                        ? 'border-rose-500'
                        : checked[word.id] ===
                          'correct'
                          ? 'border-emerald-500'
                          : 'border-[#80653b]/50'
                    }
                  `}
                />

                <button
                  type="submit"
                  className="
                    shrink-0
                    bg-[#b58d4c]
                    px-4
                    py-2
                    text-xs
                    font-bold
                    text-[#21180d]
                    transition
                    hover:bg-[#c6a360]
                  "
                >
                  Check
                </button>

              </div>

              {checked[word.id] === 'wrong' && (
                <p
                  role="alert"
                  className="mt-1.5 text-[11px] font-medium text-rose-400"
                >
                  ✕ Incorrect word. Check the revealed letters and try again.
                </p>
              )}

              {checked[word.id] === 'correct' && (
                <p
                  role="status"
                  className="mt-1.5 text-[11px] font-medium text-emerald-400"
                >
                  ✓ Correct! Inscription decoded.
                </p>
              )}

              {revealed.length !==
                word.codes.length &&
                !checked[word.id] && (

                  <p className="mt-1.5 text-[10px] text-stone-500">
                    Reveal all letters before checking your answer.
                  </p>

                )}

            </form>

          </section>
        </WoodFrame>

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
                Recover the two lost words hidden within the three rings.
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
                    ? `${solvedCount} of ${WORDS.length} inscriptions decoded`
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