import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import hintImage from '../assets/M8/parchment_hint.jpeg'
import { beginMinigame } from '../lib/beginMinigame.js'

// The parchment already shows this year (and the key and code row for each word),
// so it is not an inscription the player decodes.
const GIVEN_YEAR = '1564'

const FALLBACK_MINIGAME_ID = 'MG8'
const STORAGE_KEY = 'm8_cipher_session'
const DEFAULT_DURATION = 300
const FALLBACK_LIVES = 3

function saveLocalSession(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors
  }
}

function clearLocalSession() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // Ignore storage errors
  }
  return null
}

const CODES = [
  '01', '10', '11', '00', '101', '110', '011', '001', '111', '100', '010',
  '000', '1010', '1101', '0111', '0011', '1110', '1001', '0101', '1100',
  '0010', '1011', '0110', '1000', '1111', '0100',
]

// One glyph per letter A-Z. U and O are the pictograms shown on the parchment,
// drawn as SVG by SymbolGlyph.
const SYMBOLS = [
  '☉', '☾', '✦', '✧', '✶', '✷', '❖', '◈', '⊕', '⊗', '⌖', '⍟', '⎔',
  '⏣', 'GLYPH_O', '⌬', '⊹', '⋇', '※', '⁂', 'GLYPH_U', '⌘', '⊛', '⟁', '⧖', '⋔',
]

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

const CODE_INDEX = Object.fromEntries(
  CODES.map((code, index) => [code, index])
)

// codes: the codes the player reveals, in order. layout: the line shown under
// "Your decoded line" - a `given` cell is pre-filled, a `count` cell is filled
// by that many reveals (the Roman numeral VI takes two).
const WORDS = [
  {
    id: 'vijaya',
    label: 'Inscription I',
    answer: 'VIJAYA',
    codes: ['1011', '111', '100', '01', '1111', '01'],
    layout: [{ count: 1 }, { count: 1 }, { count: 1 }, { count: 1 }, { count: 1 }, { count: 1 }],
    key: { code: '101', letter: 'U' },
    hint: "The first half of an empire's name: victory.",
  },
  {
    id: 'nagara',
    label: 'Inscription II',
    answer: 'NAGARA',
    codes: ['1101', '01', '011', '01', '1001', '01'],
    layout: [{ count: 1 }, { count: 1 }, { count: 1 }, { count: 1 }, { count: 1 }, { count: 1 }],
    key: { code: '10', letter: 'O' },
    hint: "The second half of an empire's name: a city.",
  },
]

// Lay the revealed letters into the word's cells.
function fillLayout(word, revealed) {
  let used = 0

  return word.layout.map((cell) => {
    if (cell.given) return { text: cell.given, given: true }

    const text = revealed.slice(used, used + cell.count).join('')
    used += cell.count

    return { text, given: false }
  })
}

const GLYPH_PATHS = {
  GLYPH_U: (
    <>
      <path d="M4 15V9h6" />
      <path d="M20 15V9h-6" />
    </>
  ),
  GLYPH_O: (
    <>
      <path d="M10 5 5 19" />
      <path d="M14 5 19 19" />
    </>
  ),
}

function SymbolGlyph({ value }) {
  const glyph = GLYPH_PATHS[value]

  if (!glyph) return value

  return (
    <svg
      viewBox="0 0 24 24"
      width="1.15em"
      height="1.15em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block' }}
      aria-hidden="true"
    >
      {glyph}
    </svg>
  )
}

const MAX_LIVES = FALLBACK_LIVES
const TIME_LIMIT = DEFAULT_DURATION
// How long an end screen stays up before the story moves on by itself;
// Continue moves on immediately.
const END_SCREEN_MS = 8000
const LIFE_TOAST_MS = 1800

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

// Where each entry sits on its disc. With a shift, every entry travels to
// slot (index - shift); odd entries take the long way round so the letters
// cross over each other while they rearrange.
const entryAngle = (index, shift, step) => {
  if (!shift) return index * step

  let delta = -shift * step

  if (delta <= -180) delta += 360

  if (index % 2) delta -= 360 * Math.sign(delta)

  return index * step + delta
}

function RingDisc({ kind, angle, spinning, shift = 0 }) {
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
            transform: `rotate(${entryAngle(index, shift, step)}deg) translateY(-${text}cqw)`,
            transition: `transform 1500ms cubic-bezier(.65,0,.35,1) ${((index * 7) % values.length) * 28}ms`,
          }}
        >
          <span
            key={shift}
            className={`absolute -translate-x-1/2 -translate-y-1/2 select-none font-serif font-bold ${shift ? 'm8-hop' : ''}`}
            style={{
              animationDelay: `${((index * 7) % values.length) * 28}ms`,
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
            {kind === 'symbol' ? <SymbolGlyph value={value} /> : value}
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

function PadlockIcon({ closed }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[56%] w-[56%] drop-shadow-[0_1px_0_rgba(255,230,170,.35)]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="11" width="14" height="10" rx="1.5" fill="currentColor" fillOpacity=".2" />
      <path d={closed ? 'M8 11V7.5a4 4 0 0 1 8 0V11' : 'M8 11V7.5a4 4 0 0 1 7.6-1.7'} />
      <circle cx="12" cy="16" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

function WheelHub({ locked, disabled, onLock }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30">
      <div
        className="absolute inset-[40%] rounded-full border-[0.3cqw] border-[#6e4710] shadow-[0_0_2cqw_rgba(0,0,0,.55),inset_0_0_1.6cqw_rgba(60,35,5,.5)]"
        style={{
          background:
            'radial-gradient(circle at 38% 32%, #e2bb64 0%, #c58f2b 45%, #8e5d16 100%)',
        }}
      />
      <button
        type="button"
        onClick={onLock}
        disabled={disabled}
        aria-label={locked ? 'Lock and reveal the letter' : 'Lock calibration'}
        title={locked ? 'Lock & reveal' : 'Lock calibration'}
        className="
          pointer-events-auto
          absolute
          inset-[43%]
          grid
          cursor-pointer
          place-items-center
          rounded-full
          border-[0.25cqw]
          border-[#4a2f08]
          text-[#2b1804]
          shadow-[inset_0_.2cqw_.3cqw_rgba(255,230,170,.45),0_.3cqw_.8cqw_rgba(0,0,0,.6)]
          transition
          hover:brightness-110
          active:scale-95
          disabled:cursor-default
          disabled:opacity-60
        "
        style={{
          background:
            'radial-gradient(circle at 40% 32%, #f0cc78, #b98228 60%, #8a5a14)',
        }}
      >
        <PadlockIcon closed={locked} />
      </button>
    </div>
  )
}

function ReadingWindow() {
  const step = 360 / RING_LENGTHS.binary
  const edge = (from) =>
    `conic-gradient(from ${from}deg, rgba(255,243,196,.95) 0deg, rgba(255,243,196,.95) .55deg, transparent .55deg)`

  return (
    <div
      className="pointer-events-none absolute inset-[3.4%] z-20 rounded-full"
      style={{
        background: [
          edge(-step / 2),
          edge(step / 2 - 0.55),
          `conic-gradient(from ${-step / 2}deg, rgba(255,214,110,.36) 0deg, rgba(255,214,110,.36) ${step}deg, transparent ${step}deg)`,
        ].join(', '),
        WebkitMask:
          'radial-gradient(circle closest-side, transparent 21.5%, #000 21.7%)',
        mask: 'radial-gradient(circle closest-side, transparent 21.5%, #000 21.7%)',
        filter: 'drop-shadow(0 0 1.2cqw rgba(255,214,110,.7))',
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
const ALL_RINGS = ['binary', 'letter', 'symbol']

function CipherWheel({ angles, setAngles, locked, canLock, onLock, letterShift }) {
  const wheelRef = useRef(null)
  const drag = useRef(null)
  const frame = useRef(0)
  const [moving, setMoving] = useState([])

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

  const spin = (group, delta) =>
    setAngles((current) => {
      const next = { ...current }

      group.forEach((ring) => {
        next[ring] = current[ring] + delta
      })

      return next
    })

  const snap = (group) => {
    setAngles((current) => {
      const next = { ...current }

      group.forEach((ring) => {
        const step = 360 / RING_LENGTHS[ring]

        next[ring] = Math.round(current[ring] / step) * step
      })

      return next
    })
    setMoving([])
  }

  const coast = (group, startVelocity) => {
    let velocity = startVelocity
    let last = performance.now()

    const tick = (now) => {
      const dt = Math.min(now - last, 32)
      last = now
      velocity *= Math.pow(GRAB_FRICTION, dt / 16)

      if (Math.abs(velocity) < MIN_FLING) {
        snap(group)
        return
      }

      spin(group, velocity * dt)
      frame.current = requestAnimationFrame(tick)
    }

    frame.current = requestAnimationFrame(tick)
  }

  const handleDown = (event) => {
    const { radius, angle } = locate(event)
    const ring = ringAtRadius(radius)

    if (!ring) return

    cancelAnimationFrame(frame.current)
    event.currentTarget.setPointerCapture(event.pointerId)

    // once calibration is locked, all three rings turn as one disc
    const group = locked ? ALL_RINGS : [ring]

    drag.current = {
      group,
      id: event.pointerId,
      last: angle,
      time: performance.now(),
      velocity: 0,
    }

    setMoving(group)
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

    spin(grip.group, delta)
  }

  const handleUp = (event) => {
    const grip = drag.current

    if (!grip || grip.id !== event.pointerId) return

    drag.current = null

    const idle = performance.now() - grip.time > 90

    if (idle || Math.abs(grip.velocity) < MIN_FLING) {
      snap(grip.group)
    } else {
      coast(grip.group, grip.velocity)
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
        w-[min(100%,calc(100svh-13rem))]
        touch-none
        select-none
        [container-type:inline-size]
        ${moving.length ? 'cursor-grabbing' : 'cursor-grab'}
      `}
      role="group"
      aria-label="Cipher wheel. Press a ring and drag around the centre to spin it."
    >
      <WheelRim />

      {ALL_RINGS.map((ring) => (
        <RingDisc
          key={ring}
          kind={ring}
          angle={angles[ring]}
          spinning={moving.includes(ring)}
          shift={ring === 'letter' ? letterShift : 0}
        />
      ))}

      <ReadingWindow />
      <WheelHub locked={locked} disabled={!canLock} onLock={onLock} />
      <PointerMarker />
    </div>
  )
}


/* ================================================================
   SAND TIMER — bronze plaque with an hourglass that drains
   ================================================================ */

function SandTimer({ timeLeft, duration = TIME_LIMIT }) {
  const share = duration > 0 ? timeLeft / duration : 0
  const urgent = timeLeft <= 60
  const ink = urgent ? '#e7a08a' : '#f0d9a4'
  const minutes = Math.floor(timeLeft / 60)
  const seconds = String(timeLeft % 60).padStart(2, '0')

  return (
    <div
      className="absolute right-1 top-1 z-20 flex items-center gap-3 border border-[#8b6938]/60 px-3 py-2 shadow-[0_6px_16px_rgba(0,0,0,.55),inset_0_1px_0_rgba(255,226,160,.18),inset_0_0_14px_rgba(0,0,0,.5)]"
      style={{
        background:
          'linear-gradient(160deg, #2c2014 0%, #1a130c 55%, #241a10 100%)',
      }}
      role="timer"
      aria-label={`${minutes} minutes ${seconds} seconds left`}
    >
      {/* engraved inner border */}

      <span className="pointer-events-none absolute inset-[3px] border border-[#c79a52]/25" aria-hidden="true" />

      {/* hourglass: top sand shrinks, bottom sand grows */}

      <svg
        viewBox="0 0 24 32"
        className="relative h-8 w-6"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="m8-glass-top">
            <path d="M6 5h12c0 5-4 8-5.2 11h-1.6C10 13 6 10 6 5z" />
          </clipPath>
          <clipPath id="m8-glass-bottom">
            <path d="M11.2 16h1.6c1.2 3 5.2 6 5.2 11H6c0-5 4-8 5.2-11z" />
          </clipPath>
        </defs>

        <rect
          x="4"
          y={5 + 11 * (1 - share)}
          width="16"
          height={11 * share}
          fill={ink}
          opacity=".85"
          clipPath="url(#m8-glass-top)"
        />
        <rect
          x="4"
          y={27 - 11 * (1 - share)}
          width="16"
          height={11 * (1 - share)}
          fill={ink}
          opacity=".85"
          clipPath="url(#m8-glass-bottom)"
        />
        {share > 0 && share < 1 && (
          <line x1="12" y1="16" x2="12" y2="27" stroke={ink} strokeWidth=".6" opacity=".7" />
        )}

        <path
          d="M6 5h12c0 5-4 8-5.2 11 1.2 3 5.2 6 5.2 11H6c0-5 4-8 5.2-11C10 13 6 10 6 5z"
          fill="none"
          stroke="#c79a52"
          strokeWidth="1.1"
        />
        <rect x="3" y="2" width="18" height="3" rx=".6" fill="#b58d4c" />
        <rect x="3" y="27" width="18" height="3" rx=".6" fill="#b58d4c" />
      </svg>

      <div className="relative flex flex-col items-start leading-none">

        <span className="text-[8px] tracking-[.32em] text-[#c79a52]/80">
          SANDS
        </span>

        <span
          className="mt-1 font-serif text-xl font-bold tracking-[.08em] tabular-nums"
          style={{
            color: ink,
            textShadow: '0 1px 0 rgba(0,0,0,.8), 0 0 10px rgba(255,200,120,.15)',
          }}
        >
          {minutes}:{seconds}
        </span>

      </div>
    </div>
  )
}


/* ================================================================
   LIVES — CSS hearts that bob in place (GSAP)
   ================================================================ */

function Heart({ alive }) {
  const fill = alive ? 'bg-rose-500' : 'bg-stone-700'

  return (
    <span className="relative block h-[12px] w-[12px] -rotate-45">
      <span className={`absolute inset-0 ${fill}`} />
      <span className={`absolute left-0 top-[-50%] h-full w-full rounded-full ${fill}`} />
      <span className={`absolute left-[50%] top-0 h-full w-full rounded-full ${fill}`} />
    </span>
  )
}

function Hearts({ lives }) {
  const scope = useRef(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.m8-heart-alive', {
        y: -6,
        duration: 0.42,
        ease: 'power1.inOut',
        repeat: -1,
        yoyo: true,
        stagger: 0.14,
      })
    }, scope)

    return () => ctx.revert()
  }, [lives])

  return (
    <div
      ref={scope}
      className="flex items-center gap-3 border border-amber-200/20 bg-amber-200/10 px-4 pb-1.5 pt-3"
      aria-label={`${lives} lives left`}
      role="img"
    >
      {Array.from({ length: MAX_LIVES }, (_, index) => (
        <span
          key={index}
          className={`grid h-5 w-5 place-items-center drop-shadow-[0_2px_3px_rgba(0,0,0,.5)] ${
            index < lives ? 'm8-heart-alive' : 'opacity-50'
          }`}
        >
          <Heart alive={index < lives} />
        </span>
      ))}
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
      title: 'Calibrate the wheel',
      description:
        'Drag each ring — binary, letter, symbol — to match the parchment\'s clue for this inscription, then press the centre Lock. A wrong lock costs a life.',
    },
    {
      number: '02',
      title: 'Read the parchment',
      description:
        'The parchment lists the clue and binary codes for both inscriptions. Check it before you lock.',
    },
    {
      number: '03',
      title: 'Reveal, one letter at a time',
      description:
        'Once locked, the three rings move together. Line up the next code and press Reveal. A wrong reveal costs a life too.',
    },
    {
      number: '04',
      title: 'Beat the clock, keep your lives',
      description:
        `Decode both inscriptions before your 3 lives or the 5-minute timer run out. The year, ${GIVEN_YEAR}, is already written on the parchment.`,
    },
  ]

  return (
    <div className="space-y-5">

      <div
        className="
          rounded-none
          border
          border-[#c3a36c]/30
          bg-black/20
          p-5
        "
      >

        <p className="text-[9px] tracking-[.24em] text-amber-300/70">
          YOUR MISSION
        </p>

        <p className="mt-1 font-serif text-xl leading-relaxed text-amber-50">
          Three rings. Two inscriptions. One ancient mystery.
        </p>

      </div>

      <div className="grid gap-3 sm:grid-cols-2">

        {steps.map((step) => (
          <div
            key={step.number}
            className="flex gap-4 border border-amber-200/10 bg-black/15 p-4"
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

              <p className="mt-1.5 text-xs leading-relaxed text-stone-300">
                {step.description}
              </p>

            </div>

          </div>
        ))}

      </div>

    </div>
  )
}


/* ================================================================
   MAIN GAME
   ================================================================ */

export default function M8({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || FALLBACK_MINIGAME_ID

  const [angles, setAngles] = useState({
    binary: 0,
    letter: 0,
    symbol: 0,
  })

  const [activeWord, setActiveWord] = useState(0)

  const [decoded, setDecoded] = useState({})

  const [calibratedWords, setCalibratedWords] = useState({})

  const [checked, setChecked] = useState({})

  const [shaking, setShaking] = useState(false)

  const [lives, setLives] = useState(MAX_LIVES)

  const [retries, setRetries] = useState(0)

  const [timerSeconds, setTimerSeconds] = useState(TIME_LIMIT)

  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT)

  const [finishedWord, setFinishedWord] = useState(null)

  const [gameStarted, setGameStarted] = useState(false)

  const [instructionsOpen, setInstructionsOpen] = useState(true)

  const [complete, setComplete] = useState(false)

  const [gameOver, setGameOver] = useState(false)

  // { left, key } while the "a life is lost" toast is showing
  const [lifeLost, setLifeLost] = useState(null)

  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(false)
  const handleWinRef = useRef(false)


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


  // after calibration the letter ring rearranges itself so every letter sits
  // beside its own binary code; the rings then turn together, so the gap
  // between their pointer indices stays fixed
  const letterShift =
    calibrated
      ? modulo(indices.binary - indices.letter, LETTERS.length)
      : 0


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

  const timeUp = gameStarted && timeLeft <= 0

  const lost =
    gameStarted && !complete && !allSolved && (lives <= 0 || timeUp || gameOver)


  const outcome = complete || allSolved
    ? { won: true, retries, hintsUsed: 0, timeTakenSeconds: timerSeconds - timeLeft }
    : lost
    ? { won: false, retries, hintsUsed: 0, timeTakenSeconds: timerSeconds - timeLeft }
    : null

  useMinigameOutcome(
    outcome,
    onComplete,
    END_SCREEN_MS
  )


  // StrictMode-safe: one status sync per mount, server timer is authoritative.
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`)
        if (data?.game) {
          const game = data.game
          const duration = game.timerSeconds || data.rules?.timerSeconds || DEFAULT_DURATION
          setTimerSeconds(duration)
          if (game.retries !== undefined) setRetries(game.retries)
          if (game.livesLeft !== undefined) setLives(game.livesLeft)

          if (game.completed) {
            clearLocalSession()
            setGameStarted(true)
            setInstructionsOpen(false)
            if (game.won) {
              setComplete(true)
            } else {
              handleLoseRef.current = true
              setGameOver(true)
            }
            return
          }

          if (game.startedAt) {
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
            )
            const remaining = Math.max(0, duration - elapsed)
            setTimeLeft(remaining)

            if (remaining <= 0) {
              clearLocalSession()
              setGameStarted(true)
              setInstructionsOpen(false)
              setGameOver(true)
            } else {
              // Returning player: skip the instructions popup, restore puzzle.
              const saved = loadLocalSession()
              if (saved) {
                if (saved.angles) setAngles(saved.angles)
                if (typeof saved.activeWord === 'number') setActiveWord(saved.activeWord)
                if (saved.decoded) setDecoded(saved.decoded)
                if (saved.calibratedWords) setCalibratedWords(saved.calibratedWords)
                if (saved.checked) setChecked(saved.checked)
                if (typeof saved.lives === 'number') setLives(saved.lives)
                if (typeof saved.retries === 'number') setRetries(saved.retries)
                setGameStarted(true)
                setInstructionsOpen(false)
              }
            }
          }
        }
      } catch (err) {
        console.warn('Could not sync minigame status from server:', err)
      }
    }

    syncSession()
  }, [minigameId])

  // Persist lightweight puzzle state locally; timer/lives/retries stay server-synced.
  useEffect(() => {
    if (!gameStarted || complete || gameOver) return
    saveLocalSession({ angles, activeWord, decoded, calibratedWords, checked, lives, retries })
  }, [angles, activeWord, decoded, calibratedWords, checked, lives, retries, gameStarted, complete, gameOver])


  // Never paused by dialogs: the server times the session from its start,
  // and a paused clock would let a player study a screenshot for free.
  const clockRunning =
    gameStarted &&
    !complete &&
    !allSolved &&
    !lost


  useEffect(() => {

    if (!clockRunning) return undefined

    const timer = setInterval(
      () => setTimeLeft((left) => Math.max(0, left - 1)),
      1000
    )

    return () => clearInterval(timer)

  }, [clockRunning])


  // Loss is recorded once so a reload/timeout can never wipe it.
  useEffect(() => {
    if (!lost || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()
    api
      .post('/minigames/complete', { minigameId, won: false })
      .catch((err) => {
        console.warn('Could not record loss on server:', err)
      })
  }, [lost, minigameId])

  // Win is recorded once, awaited before the story advances (see revealLetter).
  useEffect(() => {
    if (!allSolved || complete || handleWinRef.current) return
    handleWinRef.current = true
    clearLocalSession()
    api
      .post('/minigames/complete', { minigameId, won: true })
      .catch((err) => {
        console.warn('Could not record win on server:', err)
      })
    setComplete(true)
  }, [allSolved, complete, minigameId])


  useEffect(() => {
    if (!lifeLost) return undefined
    const timer = setTimeout(() => setLifeLost(null), LIFE_TOAST_MS)
    return () => clearTimeout(timer)
  }, [lifeLost])


  const resetWheel =
    () => {

      setAngles({
        binary: 0,
        letter: 0,
        symbol: 0,
      })
    }


  const flashError =
    async () => {

      // The shake animation is purely visual and can run immediately.
      setShaking(true)
      setTimeout(
        () => setShaking(false),
        450
      )

      const nextLives = Math.max(0, lives - 1)
      const nextRetries = retries + 1

      // Record the retry on the server BEFORE updating local lives: setting
      // lives to 0 synchronously here would let a loss effect fire
      // /minigames/complete while this retry-reset call (which may be the
      // one deducting the final life) is still in flight — a race that can
      // 500 and leave the session's retries/livesLeft out of sync.
      try {
        const { data } = await api.post('/minigames/retry-reset', { minigameId, deductLife: true })
        setRetries(data?.retries ?? nextRetries)
        setLives(data?.livesLeft ?? nextLives)
        setLifeLost({ left: data?.livesLeft ?? nextLives, key: Date.now() })
        onSessionUpdate?.({ retries: data?.retries ?? nextRetries, livesLeft: data?.livesLeft ?? nextLives })
      } catch (err) {
        console.warn('Could not record retry on server:', err)
        setRetries(nextRetries)
        setLives(nextLives)
        setLifeLost({ left: nextLives, key: Date.now() })
      }
    }


  /* ================================================================
     LOCK
     ================================================================ */

  const lockWheel =
    () => {

      if (lost) return


      if (!calibrated) {

        if (!keyAligned) {

          flashError()

          return
        }

        setCalibratedWords(
          (current) => ({
            ...current,
            [word.id]: true,
          })
        )

        return
      }
    }


  /* ================================================================
     REVEAL
     ================================================================ */

  const revealLetter =
    () => {

      if (lost || !calibrated || !targetCode) return


      if (!aligned) {

        flashError()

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


      // last letter revealed: the inscription is decoded
      if (position + 1 === word.codes.length) {

        setChecked(
          (current) => ({
            ...current,
            [word.id]: 'correct',
          })
        )

        setFinishedWord(word.id)
      }
    }


  /* ================================================================
     CHOOSE WORD
     ================================================================ */

  const chooseWord =
    (index) => {

      setActiveWord(index)

      resetWheel()
    }


  const continueAfterWord =
    () => {

      const next =
        WORDS.findIndex(
          (item) =>
            checked[item.id] !== 'correct'
        )

      setFinishedWord(null)

      if (next !== -1) {
        chooseWord(next)
      }
    }


  /* ================================================================
     START
     ================================================================ */

  const startGame =
    async () => {

      // Resume path: session already active, no extra backend hit.
      if (gameStarted) {
        setInstructionsOpen(false)
        return
      }

      let duration = timerSeconds

      // Starts the server clock now (once per session), so the countdown and the
      // elapsed-time score exclude the time spent on the instructions.
      const game = await beginMinigame(minigameId)
      if (game) {
        if (game.timerSeconds) {
          duration = game.timerSeconds
          setTimerSeconds(duration)
        }
        if (game.retries !== undefined) setRetries(game.retries)
        if (game.livesLeft !== undefined) setLives(game.livesLeft)
        // A repeat call keeps the original startedAt, so a returning player keeps
        // their remaining time instead of a fresh clock.
        if (game.startedAt && game.begunAt) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
          )
          setTimeLeft(Math.max(0, duration - elapsed))
        } else {
          setTimeLeft(duration)
        }
        onSessionUpdate?.(game)
      } else {
        setTimeLeft(duration)
      }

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
            left-3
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
            sm:left-5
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

          <SandTimer timeLeft={timeLeft} duration={timerSeconds} />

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

          {lifeLost && !lost && (
            <p
              key={lifeLost.key}
              role="status"
              className="pointer-events-none absolute left-1/2 top-24 z-40 -translate-x-1/2 whitespace-nowrap border border-rose-300/50 bg-[#2a0f0c]/95 px-4 py-2 font-serif text-sm font-bold text-rose-200 shadow-[0_8px_20px_rgba(0,0,0,.6)]"
            >
              Wrong — a life is lost ({lifeLost.left} {lifeLost.left === 1 ? 'life' : 'lives'} left)
            </p>
          )}

          <div
            className={`w-full ${shaking ? 'm8-shake' : ''} ${lost ? 'pointer-events-none opacity-60' : ''}`}
          >

          <CipherWheel
            angles={angles}
            setAngles={setAngles}
            locked={calibrated}
            letterShift={letterShift}
            canLock={!calibrated && !lost}
            onLock={lockWheel}
          />

          </div>

          <button
            type="button"
            onClick={revealLetter}
            disabled={!calibrated || !targetCode || lost}
            className="
              absolute
              bottom-12
              right-3
              border
              border-[#d2ae69]/25
              bg-[#b58d4c]
              px-10
              py-4
              text-sm
              font-bold
              text-[#21180d]
              shadow-[0_3px_8px_rgba(0,0,0,.3),inset_0_1px_0_rgba(255,231,177,.22)]
              transition
              hover:bg-[#c6a360]
              disabled:opacity-40
            "
          >
            Reveal
          </button>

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

            <div className="relative z-10 flex shrink-0 items-center justify-center gap-3">

              <Hearts lives={lives} />

            </div>

            <p className="relative z-10 shrink-0 text-[9px] tracking-[.28em] text-amber-200/60">
              RECOVERED PARCHMENT
            </p>

            {/* the parchment itself — the inactive inscription is dimmed */}

            <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center">

              <div className="relative inline-block max-h-full max-w-full">

                <img
                  src={hintImage}
                  alt="A parchment showing two inscriptions, each with a calibration clue and a row of binary codes, and the year 1564"
                  className="block max-h-[52svh] w-auto max-w-full drop-shadow-[0_14px_26px_rgba(0,0,0,.75)]"
                  draggable="false"
                />

                <div
                  className={`pointer-events-none absolute inset-x-0 bg-[#0b0703]/85 backdrop-blur-[1px] transition-all duration-300 ${
                    activeWord === 0
                      ? 'top-[47.5%] h-[37.5%]'
                      : activeWord === 1
                      ? 'top-0 h-[47.5%]'
                      : 'hidden'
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

                {fillLayout(word, revealed).map(
                  (cell, index) => (

                    <div
                      key={`${word.id}-${index}`}
                      className={`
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
                        ${cell.given ? 'text-amber-200/60' : 'text-[#f3dfb1]'}
                      `}
                    >
                      {
                        cell.text ||
                        '·'
                      }
                    </div>

                  )
                )}

              </div>

            </div>

          </section>
        </WoodFrame>

      </div>


      {lost && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="sealed-title"
        >

          <div className="w-full max-w-md border border-rose-300/25 bg-[#191612] px-6 py-8 text-center shadow-[0_25px_100px_#000c]">

            <p className="text-[9px] tracking-[.3em] text-rose-300/70">
              ◆ THE CIPHER IS SEALED ◆
            </p>

            <h2
              id="sealed-title"
              className="mt-2 font-serif text-3xl text-amber-50"
            >
              {timeLeft <= 0 ? 'The sands have run out' : 'The wheel has turned against you'}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-stone-400">
              {timeLeft <= 0
                ? 'Time is up — the inscriptions remain unread.'
                : 'Every life is spent — the inscriptions remain unread.'}
            </p>

            <button
              type="button"
              onClick={() => onComplete?.(outcome)}
              className="mt-6 bg-[#b58d4c] px-8 py-3 text-sm font-bold text-[#21180d] shadow-lg transition hover:bg-[#c6a360] active:scale-[.98]"
            >
              Continue
            </button>

          </div>

        </div>

      )}


      <style>{`
        @keyframes m8-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-10px); }
          40% { transform: translateX(9px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(4px); }
        }
        .m8-shake { animation: m8-shake 420ms ease-in-out; }
        @keyframes m8-hop {
          0%, 100% { scale: 1; }
          45% { scale: 1.45; color: #7a3d00; text-shadow: 0 0 1.4cqw rgba(255,214,110,.95); }
        }
        .m8-hop { animation: m8-hop 1500ms cubic-bezier(.65,0,.35,1) both; }
      `}</style>


      {/* ==========================================================
          INSCRIPTION DECODED
          ========================================================== */}

      {finishedWord && !allSolved && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="decoded-title"
        >

          <div className="w-full max-w-md border border-amber-200/25 bg-[#191612] text-center shadow-[0_25px_100px_#000c]">

            <div className="border-b border-amber-200/15 bg-[#241a10] px-6 py-5">

              <p className="text-[9px] tracking-[.3em] text-amber-200/70">
                ◆ INSCRIPTION DECODED ◆
              </p>

              <h2
                id="decoded-title"
                className="mt-2 font-serif text-4xl tracking-[.18em] text-amber-50"
              >
                {WORDS.find((item) => item.id === finishedWord).answer}
              </h2>

            </div>

            <div className="px-6 py-5">

              <p className="text-sm leading-relaxed text-stone-300">
                This inscription is decoded. You may move on to the next one.
              </p>

              <button
                type="button"
                onClick={continueAfterWord}
                className="mt-5 bg-[#b58d4c] px-8 py-3 text-sm font-bold text-[#21180d] shadow-lg transition hover:bg-[#c6a360] active:scale-[.98]"
              >
                Next inscription →
              </button>

            </div>

          </div>

        </div>

      )}


      {/* ==========================================================
          WIN
          ========================================================== */}

      {(complete || allSolved) && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="won-title"
        >

          <div className="w-full max-w-md border border-amber-200/30 bg-[#191612] text-center shadow-[0_25px_100px_#000c]">

            <div className="border-b border-amber-200/15 bg-[#241a10] px-6 py-5">

              <p className="text-[9px] tracking-[.3em] text-amber-200/70">
                ◆ THE CIPHER YIELDS ◆
              </p>

              <h2
                id="won-title"
                className="mt-2 font-serif text-3xl text-amber-50"
              >
                All inscriptions decoded
              </h2>

              <p className="mt-3 font-serif text-2xl tracking-[.18em] text-[#f3dfb1]">
                {[...WORDS.map((item) => item.answer), GIVEN_YEAR].join(' · ')}
              </p>

            </div>

            <div className="px-6 py-5">

              <p className="text-sm leading-relaxed text-stone-300">
                The ancient cipher yields to you. The wheel falls silent.
              </p>

              <button
                type="button"
                onClick={() => onComplete?.(outcome)}
                className="mt-5 bg-[#b58d4c] px-8 py-3 text-sm font-bold text-[#21180d] shadow-lg transition hover:bg-[#c6a360] active:scale-[.98]"
              >
                Continue
              </button>

            </div>

          </div>

        </div>

      )}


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
              max-w-3xl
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
                px-6
                py-6
                sm:px-8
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
                Recover the lost inscriptions hidden within the three rings.
              </p>

            </div>


            <div
              className="
                max-h-[70vh]
                overflow-y-auto
                px-6
                py-6
                sm:px-8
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
                px-6
                py-4
                sm:flex-row
                sm:items-center
                sm:justify-between
                sm:px-8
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