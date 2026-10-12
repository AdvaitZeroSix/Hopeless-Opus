import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { M11_ASSETS } from './minigameAssets.js'
import lightImg from '../assets/M11/MG_11_light.png'
import energyImg from '../assets/M11/MG_11_energy.png'
import lanternImg from '../assets/M11/MG_11_lantern.png'
import telescopeImg from '../assets/M11/MG_11_telescope.png'
import compassImg from '../assets/M11/MG_11_compass.png'
import workbenchBg from '../assets/M11/WorkbenchBG.png'

/* Staging moved the original five element PNGs to Cloudinary — load those
   through the shared asset map. The newer painted PNGs above are still local. */
const {
  fireflyImg,
  stoneImg,
  starImg,
  navigationImg,
} = M11_ASSETS

const MAX_LIVES = 3
const TIMER_SECONDS = 600
const STORAGE_KEY = 'm11_alchemy_session'
// How long the end card stays up before the story moves on by itself;
// Continue moves on immediately.
const END_SCREEN_MS = 8000
const HEART_TOAST_MS = 1800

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

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

const STARTERS = ['stone', 'light', 'energy', 'star']

/* ------------------------------------------------------------------ */
/* Mini icons: hand-drawn inline SVGs (no icon library, no emoji).     */
/* All use currentColor so Tailwind text color drives the fill.        */
/* ------------------------------------------------------------------ */
function HeartIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true" fill="currentColor">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  )
}

function FlaskIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3h6M10 3v5.2L4.7 17.3c-.5.9.1 2.7 1.6 2.7h11.4c1.5 0 2.1-1.8 1.6-2.7L14 8.2V3" />
      <path d="M7.5 14h9l2 3.2c.2.4 0 .8-.5.8H6c-.5 0-.7-.4-.5-.8L7.5 14z" fill="currentColor" stroke="none" opacity="0.45" />
    </svg>
  )
}

function PlayIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true" fill="currentColor">
      <path d="M7 4l13 8-13 8V4z" />
    </svg>
  )
}

function TrophyIcon({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true" fill="currentColor">
      <path d="M6 2h12v3h3v2.5c0 2.9-2.3 5.2-5.2 5.2h-.5A6 6 0 0 1 13 16.4V19h3.5v2h-9v-2H11v-2.6a6 6 0 0 1-2.3-3.7H8C5.1 12.7 3 10.4 3 7.5V5h3V2zm-1 5v.5c0 1.5 1 2.8 2.4 3.2A9 9 0 0 1 7 7H5zm14 0h-2a9 9 0 0 1-.4 3.7c1.4-.4 2.4-1.7 2.4-3.2V7z" />
    </svg>
  )
}

function SkullIcon({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <path d="M12 2a8 8 0 0 0-8 8c0 2.9 1.6 5.4 4 6.7V19a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3c2.4-1.3 4-3.8 4-6.7a8 8 0 0 0-8-8z" fill="currentColor" />
      <circle cx="9" cy="10.5" r="2" fill="#1c1917" />
      <circle cx="15" cy="10.5" r="2" fill="#1c1917" />
      <rect x="11" y="14" width="2" height="2.4" rx="1" fill="#1c1917" />
    </svg>
  )
}

function WaxSeal({ className = 'h-10 w-10' }) {
  return (
    <svg viewBox="0 0 48 48" className={`${className} shrink-0 drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]`} aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill="#7f1d1d" />
      <circle cx="24" cy="24" r="20" fill="none" stroke="#450a0a" strokeWidth="2" opacity="0.65" />
      <circle cx="24" cy="24" r="14" fill="none" stroke="#d99a4e" strokeWidth="1.5" opacity="0.85" />
      <polygon
        points="24,14 26.5,21 33.8,21.2 27.8,25.4 29.7,32.6 24,28.6 18.3,32.6 20.2,25.4 14.2,21.2 21.5,21"
        fill="#e7b958"
      />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Element art: small inline SVGs (no emoji, no image files).          */
/* Each draws in a 48x48 box; the solid tile color comes from Tailwind */
/* classes on the wrapper so all styling stays in utilities.           */
/* ------------------------------------------------------------------ */
function ElementArt({ id, className = 'h-8 w-8' }) {
  const cls = `${className} shrink-0`
  switch (id) {
    case 'stone':
      return (
        <img
          src={stoneImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-cover`}
        />
      )
    case 'light':
      return (
        <img
          src={lightImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-contain`}
        />
      )
    case 'energy':
      return (
        <img
          src={energyImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-contain`}
        />
      )
    case 'star':
      return (
        <img
          src={starImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-cover`}
        />
      )
    case 'firefly':
      return (
        <img
          src={fireflyImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-cover`}
        />
      )
    case 'lantern':
      return (
        <img
          src={lanternImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-contain`}
        />
      )
    case 'telescope':
      return (
        <img
          src={telescopeImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-contain`}
        />
      )
    case 'constellation':
      return (
        <svg viewBox="0 0 48 48" className={cls} aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="#0f172a" />
          <line x1="12" y1="30" x2="20" y2="16" stroke="#7dd3fc" strokeWidth="1.4" />
          <line x1="20" y1="16" x2="30" y2="20" stroke="#7dd3fc" strokeWidth="1.4" />
          <line x1="30" y1="20" x2="36" y2="32" stroke="#7dd3fc" strokeWidth="1.4" />
          <circle cx="12" cy="30" r="2.6" fill="#fefce8" />
          <circle cx="20" cy="16" r="3.2" fill="#fde047" />
          <circle cx="30" cy="20" r="2.6" fill="#fefce8" />
          <circle cx="36" cy="32" r="2.2" fill="#bae6fd" />
          <circle cx="33" cy="12" r="1.1" fill="#e0f2fe" />
          <circle cx="15" cy="37" r="1.1" fill="#e0f2fe" />
        </svg>
      )
    case 'navigation':
      return (
        <img
          src={navigationImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-cover`}
        />
      )
    case 'compass':
      return (
        <img
          src={compassImg}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${cls} pointer-events-none rounded-lg object-contain`}
        />
      )
    default:
      return (
        <svg viewBox="0 0 48 48" className={cls} aria-hidden="true">
          <circle cx="24" cy="24" r="14" fill="#475569" />
          <text x="24" y="30" textAnchor="middle" fontSize="18" fill="#fff" fontWeight="bold">?</text>
        </svg>
      )
  }
}

const ELEMENTS = {
  stone: { name: 'Stone', tile: 'bg-stone-950', ring: 'border-slate-300/60' },
  light: { name: 'Light', tile: 'bg-stone-950', ring: 'border-amber-200/70' },
  energy: { name: 'Energy', tile: 'bg-stone-950', ring: 'border-orange-200/60' },
  star: { name: 'Star', tile: 'bg-stone-950', ring: 'border-indigo-200/60' },
  firefly: { name: 'Firefly', tile: 'bg-stone-950', ring: 'border-lime-200/60' },
  lantern: { name: 'Lantern', tile: 'bg-stone-950', ring: 'border-amber-200/70' },
  telescope: { name: 'Telescope', tile: 'bg-stone-950', ring: 'border-slate-200/60' },
  constellation: { name: 'Constellation', tile: 'bg-stone-950', ring: 'border-indigo-200/50' },
  navigation: { name: 'Navigation', tile: 'bg-stone-950', ring: 'border-amber-100/70' },
  compass: { name: 'Celestial Compass', tile: 'bg-stone-950', ring: 'border-yellow-100/80' },
}

/* Discovery order (linear chain). */
const DISCOVERY_ORDER = [
  'stone', 'light', 'energy', 'star',
  'firefly', 'lantern', 'telescope',
  'navigation', 'constellation', 'compass',
]

const pairKey = (a, b) => [a, b].sort().join('+')

const RECIPES = {
  [pairKey('light', 'energy')]: { result: 'firefly', hint: '“Give energy a light to carry, and it becomes a glow that moves through the night.”' },
  [pairKey('stone', 'star')]: { result: 'lantern', hint: '“Take the warmth of a distant star and give it a solid shelter to hold its light.”' },
  [pairKey('light', 'star')]: { result: 'telescope', hint: '“One light is within reach, the other lies far beyond it. Find a way to see what is distant.”' },
  [pairKey('lantern', 'star')]: { result: 'navigation', hint: '“A light you can carry and a light in the sky can both help you find your way.”' },
  [pairKey('star', 'telescope')]: { result: 'constellation', hint: '“One star is easy to find. Look beyond it, and the telescope reveals the pattern formed by many.”' },
  [pairKey('telescope', 'energy')]: { result: 'compass', hint: '“Use what lets you see the heavens, and give it the force to guide you.”' },
}

const RECIPE_LIST = Object.entries(RECIPES).map(([key, value]) => {
  const [a, b] = key.split('+')
  return { inputs: [a, b], ...value }
})

/* Deterministic pseudo-random in [0, 1) so ambient particles are stable. */
const seeded = (s) => {
  const x = Math.sin(s * 999.7 + 13.3) * 10000
  return x - Math.floor(x)
}

/* Ambient particle layouts (positions in %). */
const STARS = Array.from({ length: 30 }).map((_, i) => ({
  left: seeded(i + 1) * 100,
  top: seeded(i + 101) * 100,
  size: 2 + seeded(i + 201) * 3,
}))

const EMBERS = Array.from({ length: 12 }).map((_, i) => ({
  left: 4 + seeded(i + 501) * 92,
  bottom: seeded(i + 601) * 12,
  size: 3 + seeded(i + 701) * 4,
  delay: seeded(i + 801) * 4,
  rise: 120 + seeded(i + 901) * 160,
  dur: 4 + seeded(i + 1001) * 4,
}))

const CONFETTI_COUNT = 16

function ElementTile({ id, selected, draggable, dragging, onSelect, onDragStart, onDragEnd }) {
  const meta = ELEMENTS[id]
  return (
    <button
      type="button"
      onClick={onSelect}
      title={meta.name}
      aria-pressed={selected}
      draggable={draggable}
      onDragStart={(event) => onDragStart(event, id)}
      onDragEnd={onDragEnd}
      className={`m11-tile group flex h-24 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-[#2a1808] p-2 shadow-[0_3px_8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.25)] saturate-[.35] sepia-[.45] contrast-[.92] brightness-[.97] transition ${meta.tile} ${
        selected
          ? 'scale-105 ring-2 ring-[#e7b958]'
          : 'hover:-translate-y-0.5 hover:brightness-110'
      } ${draggable ? 'cursor-grab active:cursor-grabbing' : ''} ${dragging ? 'opacity-40' : ''}`}
    >
      <ElementArt id={id} className="h-11 w-11 drop-shadow" />
      <span className="max-w-full truncate font-serif text-xs font-bold leading-none text-[#fdf3d8] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
        {meta.name}
      </span>
    </button>
  )
}

export default function M11({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || 'MG11'
  const [status, setStatus] = useState('ready')
  const [livesRemaining, setLivesRemaining] = useState(MAX_LIVES)
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(TIMER_SECONDS)
  const [secondsLeft, setSecondsLeft] = useState(TIMER_SECONDS)
  const [discovered, setDiscovered] = useState(STARTERS)
  const [slots, setSlots] = useState([null, null])
  const [message, setMessage] = useState('Press Start Alchemy when you are ready.')
  const [wrongFlash, setWrongFlash] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [continueMessage, setContinueMessage] = useState('')
  const [popup, setPopup] = useState(null)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [dragOverSlot, setDragOverSlot] = useState(null)
  const [draggingId, setDraggingId] = useState(null)
  // 'hearts' or 'time' once lost; null when unknown (reload of a finished game)
  const [lostReason, setLostReason] = useState(null)
  // { left, key } while the "heart lost" toast is showing
  const [heartLost, setHeartLost] = useState(null)

  const rootRef = useRef(null)
  const workbenchRef = useRef(null)
  const flashTimer = useRef(0)
  const sessionInitRef = useRef(false)
  const losePostedRef = useRef(false)

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  const discoveredSet = useMemo(() => new Set(discovered), [discovered])

  useEffect(() => {
    const previous = document.title
    document.title = 'M11 — Little Alchemy'
    return () => {
      document.title = previous
    }
  }, [])

  /* Flash-timer cleanup on unmount. */
  useEffect(() => () => window.clearTimeout(flashTimer.current), [])

  /* StrictMode-safe mount sync: server is authoritative for timer/lives,
     sessionStorage only restores frontend puzzle state (discovered/attempts). */
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true
    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`)
        const game = data?.game
        if (!game) return
        const duration = game.timerSeconds || data?.rules?.timerSeconds || TIMER_SECONDS
        setTimerDurationSeconds(duration)
        if (game.livesLeft !== undefined) setLivesRemaining(game.livesLeft)
        if (game.completed) {
          clearLocalSession()
          losePostedRef.current = true
          setSecondsLeft(0)
          setStatus(game.won ? 'won' : 'lost')
          setMessage(game.won ? 'The Celestial Compass spins — and points true. You did it!' : 'The crucible goes cold.')
          return
        }
        if (game.startedAt) {
          const elapsed = Math.max(0, Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000))
          const remaining = Math.max(0, duration - elapsed)
          setSecondsLeft(remaining)
          if (remaining <= 0) {
            setLostReason('time')
            setStatus('lost')
            setMessage('Time has run out! The crucible cools.')
            return
          }
          // The loader always opens the backend session before this mounts, so
          // only a saved board (Start already pressed in this tab) skips the
          // start overlay; otherwise the player still sees the briefing.
          const saved = loadLocalSession()
          if (!saved) return
          if (Array.isArray(saved.discovered) && saved.discovered.length) setDiscovered(saved.discovered)
          if (typeof saved.attempts === 'number') setAttempts(saved.attempts)
          // Never resurrect lives: the lower of the server and local counts wins.
          if (typeof saved.livesRemaining === 'number') setLivesRemaining((prev) => Math.min(prev, saved.livesRemaining))
          setMessage('Combine two elements on the workbench. Follow the whisper below.')
          setStatus('playing')
        }
      } catch (err) {
        console.warn('Could not sync minigame status from server:', err)
      }
    }
    syncSession()
  }, [minigameId])

  /* Persist frontend puzzle state locally while playing (minimal backend hits). */
  useEffect(() => {
    if (status !== 'playing') return
    saveLocalSession({ discovered, attempts, livesRemaining })
  }, [status, discovered, attempts, livesRemaining])

  const startGame = useCallback(async () => {
    // One attempt per game: a finished run is already recorded on the server.
    if (losePostedRef.current) return
    let duration = timerDurationSeconds
    try {
      const { data } = await api.post('/minigames/start', { minigameId })
      if (data?.game) {
        if (data.game.timerSeconds) {
          duration = data.game.timerSeconds
          setTimerDurationSeconds(duration)
        }
        if (data.game.livesLeft !== undefined) setLivesRemaining(data.game.livesLeft)
        // Resumed session (reload): restore local progress, keep server timer.
        if (data.game.startedAt && !data.game.completed) {
          const elapsed = Math.max(0, Math.floor((Date.now() - new Date(data.game.startedAt).getTime()) / 1000))
          duration = Math.max(0, duration - elapsed)
          const saved = loadLocalSession()
          if (saved) {
            if (Array.isArray(saved.discovered) && saved.discovered.length) setDiscovered(saved.discovered)
            else setDiscovered(STARTERS)
            if (typeof saved.attempts === 'number') setAttempts(saved.attempts)
          } else {
            setDiscovered(STARTERS)
          }
        } else {
          setDiscovered(STARTERS)
        }
        onSessionUpdate?.(data.game)
      }
    } catch (err) {
      console.warn('Could not start minigame on server:', err)
      setDiscovered(STARTERS)
    }
    window.clearTimeout(flashTimer.current)
    setWrongFlash(false)
    setSlots([null, null])
    setSecondsLeft(duration)
    setContinueMessage('')
    setPopup(null)
    setMessage('Combine two elements on the workbench. Follow the whisper below.')
    setStatus('playing')
  }, [minigameId, timerDurationSeconds, onSessionUpdate])

  /* Countdown timer while playing */
  useEffect(() => {
    if (status !== 'playing') return undefined
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setLostReason('time')
          setStatus('lost')
          setMessage('Time has run out! The crucible cools.')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [status])

  /* Cinematic discovery overlay auto-vanishes after a short time. */
  useEffect(() => {
    if (!popup) return undefined
    const timer = window.setTimeout(() => setPopup(null), 4500)
    return () => window.clearTimeout(timer)
  }, [popup])

  /* ---- GSAP: ambient cinematic layer (mount once, transform/opacity only) ---- */
  useEffect(() => {
    if (reducedMotion) return undefined
    const ctx = gsap.context(() => {
      gsap.to('.m11-twinkle', {
        opacity: 0.15,
        scale: 0.55,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.12, from: 'random' },
        duration: 1.6,
      })
      gsap.utils.toArray('.m11-ember').forEach((el) => {
        const rise = Number(el.dataset.rise || 160)
        const dur = Number(el.dataset.dur || 6)
        const delay = Number(el.dataset.delay || 0)
        gsap.fromTo(
          el,
          { y: 20, opacity: 0 },
          { y: -rise, opacity: 1, duration: dur, delay, repeat: -1, ease: 'none' },
        )
      })
      gsap.to('.m11-blob-a', { x: 70, y: 46, duration: 13, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to('.m11-blob-b', { x: -60, y: -40, duration: 17, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to('.m11-orbit-spin', { rotation: 360, duration: 16, repeat: -1, ease: 'none' })
      gsap.to('.m11-orbit-spin-rev', { rotation: -360, duration: 24, repeat: -1, ease: 'none' })
      gsap.to('.m11-float-slow', { y: -10, duration: 3, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      /* Hearts bounce boldly on the beam. */
      gsap.to('.m11-heart', {
        y: -7,
        rotation: 6,
        duration: 0.42,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: 0.14,
      })
    }, rootRef)
    return () => ctx.revert()
  }, [reducedMotion])

  /* ---- GSAP: hearts beat-pulse whenever one is lost ---- */
  useEffect(() => {
    if (reducedMotion || livesRemaining >= MAX_LIVES) return
    gsap.fromTo(
      '.m11-hearts',
      { scale: 1 },
      { scale: 1.35, duration: 0.16, yoyo: true, repeat: 1, ease: 'power1.inOut', transformOrigin: 'center' },
    )
  }, [livesRemaining, reducedMotion])

  /* ---- GSAP: start-card entrance + tile stagger when play begins ---- */
  useEffect(() => {
    if (reducedMotion) return undefined
    if (status === 'ready') {
      const ctx = gsap.context(() => {
        gsap.from('.m11-start-card', { scale: 0.88, opacity: 0, y: 24, duration: 0.6, ease: 'back.out(1.4)' })
      }, rootRef)
      return () => ctx.revert()
    }
    if (status === 'playing') {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          '.m11-tile',
          { scale: 0.6, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.35, stagger: 0.03, ease: 'back.out(1.6)', overwrite: true, clearProps: 'scale,opacity' },
        )
      }, rootRef)
      return () => ctx.revert()
    }
    return undefined
  }, [status, reducedMotion])

  /* ---- GSAP: workbench shake on wrong mixture ---- */
  useEffect(() => {
    if (reducedMotion || !wrongFlash || !workbenchRef.current) return
    gsap.fromTo(
      workbenchRef.current,
      { x: 0 },
      { keyframes: [{ x: -9 }, { x: 9 }, { x: -5 }, { x: 5 }, { x: 0 }], duration: 0.4, ease: 'power1.inOut' },
    )
  }, [wrongFlash, reducedMotion])

  /* ---- GSAP: win confetti burst + end-card spring ---- */
  const won = status === 'won'
  useEffect(() => {
    if (!won || reducedMotion) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.m11-confetti',
        { scale: 0, opacity: 1, x: 0, y: 0 },
        {
          scale: 1,
          opacity: 0,
          duration: 1.2,
          stagger: 0.02,
          ease: 'power2.out',
          x: (i) => Math.cos((i / CONFETTI_COUNT) * Math.PI * 2) * (110 + (i % 4) * 30),
          y: (i) => Math.sin((i / CONFETTI_COUNT) * Math.PI * 2) * (110 + (i % 4) * 30),
        },
      )
      gsap.fromTo(
        '.m11-end-card',
        { scale: 0.82, y: 26, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.55, delay: 0.35, ease: 'back.out(1.5)' },
      )
    }, rootRef)
    return () => ctx.revert()
  }, [won, reducedMotion])

  /* Next undiscovered step drives the hint line (the chain is linear). */
  const nextHint = useMemo(() => {
    const next = RECIPE_LIST.find((r) => !discoveredSet.has(r.result))
    return next || null
  }, [discoveredSet])

  const pickElement = (id) => {
    if (status !== 'playing' || popup) return
    setSlots((current) => {
      if (current[0] === id) return [current[1], null]
      if (current[1] === id) return [current[0], null]
      if (!current[0]) return [id, current[1]]
      if (!current[1]) return [current[0], id]
      return [current[1], id]
    })
  }

  const clearSlots = useCallback(() => {
    if (status !== 'playing') return
    setSlots([null, null])
  }, [status])

  const canInteract = status === 'playing' && !popup

  /* ---- Drag and drop (native HTML5; tap/click stays the touch path) ---- */
  const readDropId = (event) => {
    const id =
      event.dataTransfer.getData('text/m11-element') || event.dataTransfer.getData('text/plain')
    return ELEMENTS[id] ? id : null
  }

  const beginDrag = (event, id) => {
    if (!canInteract) {
      event.preventDefault()
      return
    }
    event.dataTransfer.setData('text/m11-element', id)
    event.dataTransfer.effectAllowed = 'copy'
    setDraggingId(id)
  }

  const endDrag = useCallback(() => {
    setDraggingId(null)
    setDragOverSlot(null)
  }, [])

  const placeInSlot = (index, id) => {
    if (!canInteract || !ELEMENTS[id]) return
    setSlots((current) => {
      if (current[index] === id) return current
      const next = [...current]
      const other = index === 0 ? 1 : 0
      if (next[other] === id) next[other] = null
      next[index] = id
      return next
    })
  }

  const dropOnSlot = (event, index) => {
    event.preventDefault()
    event.stopPropagation()
    const id = readDropId(event)
    if (id) placeInSlot(index, id)
    setDragOverSlot(null)
  }

  const dropOnBench = (event) => {
    event.preventDefault()
    const id = readDropId(event)
    if (id) pickElement(id)
  }

  /* Dragging a placed element back to the specimen box lifts it off the bench. */
  const dropOnBox = (event) => {
    event.preventDefault()
    event.stopPropagation()
    const id = readDropId(event)
    if (id) setSlots((current) => current.map((s) => (s === id ? null : s)))
  }

  const recordMistake = useCallback(async () => {
    try {
      const { data } = await api.post('/minigames/retry-reset', { minigameId, deductLife: true })
      // Never resurrect lives: a late/stale response must not overwrite a newer optimistic 0.
      if (data?.livesLeft !== undefined) setLivesRemaining((prev) => Math.min(prev, data.livesLeft))
      onSessionUpdate?.({ retries: data?.retries, livesLeft: data?.livesLeft })
      return data
    } catch (err) {
      console.warn('Could not record retry on server:', err)
      return null
    }
  }, [minigameId, onSessionUpdate])

  const combine = useCallback(async () => {
    if (status !== 'playing' || popup) return
    const [a, b] = slots
    if (!a || !b) {
      setMessage('Place two elements on the workbench first.')
      return
    }
    /* Every Combine press with two slots counts as one combination. */
    setAttempts((n) => n + 1)
    const recipe = RECIPES[pairKey(a, b)]
    const loseHeart = async (msg) => {
      const nextLives = livesRemaining - 1
      setLivesRemaining(nextLives)
      setHeartLost({ left: nextLives, key: Date.now() })
      setWrongFlash(true)
      window.clearTimeout(flashTimer.current)
      flashTimer.current = window.setTimeout(() => setWrongFlash(false), 450)
      if (nextLives <= 0) {
        // Killing blow: persist the final life loss BEFORE flipping to 'lost',
        // so the loss effect's /complete can't save over it and leave 1 life stuck.
        await recordMistake()
        setLostReason('hearts')
        setStatus('lost')
        setMessage('The crucible goes cold. No hearts remain.')
      } else {
        void recordMistake()
        setMessage(msg(nextLives))
      }
      setSlots([null, null])
    }
    if (!recipe) {
      await loseHeart((n) => `Nothing stirs from ${ELEMENTS[a].name} + ${ELEMENTS[b].name}. You lose a heart (${n} left).`)
      return
    }
    if (discoveredSet.has(recipe.result)) {
      setMessage(`${ELEMENTS[recipe.result].name} is already in your collection — no heart lost. Try a new pairing.`)
      setSlots([null, null])
      return
    }
    /* Only the whispered element can be born — a real recipe attempted out of
       order still disturbs the crucible and costs a heart. */
    if (!nextHint || recipe.result !== nextHint.result) {
      await loseHeart((n) => `The whisper seeks something else — ${ELEMENTS[a].name} + ${ELEMENTS[b].name} will not answer yet. You lose a heart (${n} left).`)
      return
    }
    const nextDiscovered = [...discovered, recipe.result]
    setDiscovered(nextDiscovered)
    setSlots([null, null])
    setPopup({ id: recipe.result, hint: recipe.hint, key: `${recipe.result}-${Date.now()}` })
    if (recipe.result === 'compass') {
      // Await /complete before flipping status so story advance never 403s.
      clearLocalSession()
      const retries = MAX_LIVES - livesRemaining
      const timeTakenSeconds = Math.max(0, timerDurationSeconds - secondsLeft)
      try {
        const { data } = await api.post('/minigames/complete', { minigameId, won: true, retries, hintsUsed: 0, timeTakenSeconds })
        onSessionUpdate?.(data?.game)
      } catch (err) {
        console.warn('Could not record win on server:', err)
      }
      losePostedRef.current = true
      setStatus('won')
      setMessage('The Celestial Compass spins — and points true. You did it!')
    } else {
      setMessage('Something new stirs on the workbench. Choose your next pairing.')
    }
  }, [discovered, discoveredSet, livesRemaining, nextHint, slots, status, popup, minigameId, timerDurationSeconds, secondsLeft, onSessionUpdate, recordMistake])

  useEffect(() => {
    if (status !== 'playing') return undefined
    const onKey = (event) => {
      if (instructionsOpen) {
        if (event.key === 'Escape') {
          event.preventDefault()
          setInstructionsOpen(false)
        }
        return
      }
      if (popup) {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
          event.preventDefault()
          setPopup(null)
        }
        return
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        combine()
      } else if (event.key === 'Escape') {
        clearSlots()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [combine, clearSlots, status, popup, instructionsOpen])

  const lost = status === 'lost'
  const finished = won || lost

  const retries = MAX_LIVES - livesRemaining
  const timeTakenSeconds = Math.max(0, timerDurationSeconds - secondsLeft)
  // The Compass discovery reveal plays over the end card; the countdown to
  // auto-advance only starts once it is gone, so the end card is seen.
  const outcome = useMemo(() => {
    if (popup) return null
    if (status === 'won') return { won: true, retries, hintsUsed: 0, timeTakenSeconds }
    if (status === 'lost') return { won: false, retries, hintsUsed: 0, timeTakenSeconds }
    return null
  }, [status, retries, timeTakenSeconds, popup])

  useMinigameOutcome(outcome, onComplete, END_SCREEN_MS)

  useEffect(() => {
    if (!heartLost) return undefined
    const timer = window.setTimeout(() => setHeartLost(null), HEART_TOAST_MS)
    return () => window.clearTimeout(timer)
  }, [heartLost])

  const minutes = Math.round(timerDurationSeconds / 60)

  /* Loss posts once: lives out or timer expired (incl. reload with 0 left). */
  useEffect(() => {
    if (status !== 'lost' || losePostedRef.current) return
    losePostedRef.current = true
    clearLocalSession()
    api.post('/minigames/complete', {
      minigameId,
      won: false,
      retries: MAX_LIVES - livesRemaining,
      hintsUsed: 0,
      timeTakenSeconds: Math.max(0, timerDurationSeconds - secondsLeft),
    }).catch((err) => {
      console.warn('Could not record loss on server:', err)
    })
  }, [status, minigameId, livesRemaining, timerDurationSeconds, secondsLeft])

  const continueGame = () => {
    if (onComplete && outcome) {
      onComplete(outcome)
      return
    }
    setContinueMessage(
      status === 'won'
        ? 'Success callback ready. The next story scene will connect here.'
        : 'Failure callback ready. The alternate story scene will connect here.',
    )
  }

  return (
    <main ref={rootRef} className="relative flex h-svh w-full flex-col overflow-hidden bg-[#160d05] p-4 text-amber-50 sm:p-6">
      {/* Inline texture filters: wood grain + aged paper (feTurbulence, no image files). */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id="m11-wood" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.14" numOctaves="4" seed="11" result="grain" />
            <feColorMatrix
              in="grain"
              type="matrix"
              values="0 0 0 0 0.10  0 0 0 0 0.05  0 0 0 0 0.01  0 0 0 0.65 0"
              result="darkgrain"
            />
            <feComposite in="darkgrain" in2="SourceGraphic" operator="over" />
          </filter>
          <filter id="m11-paper" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="9" result="blotch" />
            <feColorMatrix
              in="blotch"
              type="matrix"
              values="0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 0 0.07  0 0 0 0.48 0"
              result="stain"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.008 0.4" numOctaves="3" seed="14" result="fibers" />
            <feColorMatrix
              in="fibers"
              type="matrix"
              values="0 0 0 0 0.28  0 0 0 0 0.16  0 0 0 0 0.04  0 0 0 0.24 0"
              result="laid"
            />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="grain" />
            <feColorMatrix
              in="grain"
              type="matrix"
              values="0 0 0 0 0.30  0 0 0 0 0.18  0 0 0 0 0.05  0 0 0 0.38 0"
              result="speck"
            />
            <feMerge result="texture">
              <feMergeNode in="stain" />
              <feMergeNode in="laid" />
              <feMergeNode in="speck" />
            </feMerge>
            <feComposite in="texture" in2="SourceGraphic" operator="over" />
          </filter>
        </defs>
      </svg>
      {/* Vintage scrollbar for the specimen drawer list. */}
      <style>{`.m11-specimens{scrollbar-width:thin;scrollbar-color:#8a5a1c #241407}.m11-specimens::-webkit-scrollbar{width:10px}.m11-specimens::-webkit-scrollbar-track{background:#241407;border-radius:8px}.m11-specimens::-webkit-scrollbar-thumb{background:#8a5a1c;border-radius:8px;border:2px solid #241407}.m11-specimens::-webkit-scrollbar-thumb:hover{background:#c9a227}`}</style>
      {/* Ambient candlelit background: warm dust, ember glow, faint chart rings */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="m11-blob-a absolute -left-24 -top-24 h-96 w-96 rounded-full bg-amber-800/25" />
        <div className="m11-blob-b absolute -bottom-28 -right-20 h-[28rem] w-[28rem] rounded-full bg-orange-950/50" />
        {STARS.map((s, i) => (
          <span
            key={i}
            className="m11-twinkle absolute rounded-full bg-amber-200"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, opacity: 0.7 }}
          />
        ))}
        {/* Faint celestial chart rings behind the workbench */}
        <div className="absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2">
          <div className="m11-orbit-spin absolute inset-0">
            <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-200/15" />
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-200 shadow-[0_0_18px_rgba(252,211,77,0.9)]" />
          </div>
          <div className="m11-orbit-spin-rev absolute inset-10">
            <div className="absolute inset-0 rounded-full border border-orange-200/10" />
            <span className="absolute right-6 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-orange-200 shadow-[0_0_14px_rgba(254,215,170,0.9)]" />
          </div>
        </div>
        {EMBERS.map((e, i) => (
          <span
            key={i}
            data-rise={e.rise}
            data-dur={e.dur}
            data-delay={e.delay}
            className="m11-ember absolute rounded-full bg-amber-400"
            style={{ left: `${e.left}%`, bottom: `${e.bottom}%`, width: e.size, height: e.size, opacity: 0 }}
          />
        ))}
      </div>
      {/* Cinematic discovery: full-screen reveal, vanishes on its own (click to skip) */}
      {popup && (
        <div
          key={popup.key}
          role="dialog"
          aria-modal="true"
          aria-label={`New discovery: ${ELEMENTS[popup.id].name}. Activate to continue.`}
          tabIndex={-1}
          onClick={() => setPopup(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') setPopup(null)
          }}
          className="fixed inset-0 z-[60] grid cursor-pointer place-items-center overflow-hidden bg-black/95 p-6"
        >
          {/* Letterbox bars */}
          <div className="absolute inset-x-0 top-0 h-12 bg-black" />
          <div className="absolute inset-x-0 bottom-0 h-12 bg-black" />
          {/* Expanding golden rings */}
          <div className="absolute h-72 w-72 animate-ping rounded-full border-2 border-amber-300/50" />
          <div className="absolute h-72 w-72 animate-ping rounded-full border border-amber-200/40 [animation-delay:450ms]" />
          <div className="absolute h-72 w-72 animate-ping rounded-full border border-yellow-100/30 [animation-delay:900ms]" />
          {/* Slow orbiting ring */}
          <div className="absolute h-96 w-96 animate-spin rounded-full border-2 border-dashed border-amber-400/30 [animation-duration:14s]" />
          {/* Scattered embers */}
          <span className="absolute left-[18%] top-[24%] h-2 w-2 animate-ping rounded-full bg-amber-300" />
          <span className="absolute right-[20%] top-[30%] h-1.5 w-1.5 animate-ping rounded-full bg-orange-400 [animation-delay:700ms]" />
          <span className="absolute bottom-[26%] left-[26%] h-1.5 w-1.5 animate-ping rounded-full bg-yellow-200 [animation-delay:1200ms]" />
          <span className="absolute bottom-[30%] right-[24%] h-2 w-2 animate-ping rounded-full bg-amber-400 [animation-delay:300ms]" />
          <div className="relative flex flex-col items-center gap-4 text-center">
            <p className="animate-pulse font-serif text-xs font-black uppercase tracking-[0.4em] text-amber-300">
              ✦ &nbsp;New discovery&nbsp; ✦
            </p>
            <div className="rounded-full border-4 border-[#c9a227] bg-black/60 p-3 shadow-[0_0_50px_rgba(201,162,39,0.5)] saturate-[.5] sepia-[.4]">
              <ElementArt id={popup.id} className="m11-float-slow h-32 w-32 drop-shadow-[0_0_45px_rgba(251,191,36,0.65)] sm:h-40 sm:w-40" />
            </div>
            <p className="font-serif text-4xl font-black tracking-wide text-amber-100 sm:text-5xl">
              {ELEMENTS[popup.id].name}
            </p>
            <p className="max-w-md font-serif text-base italic leading-7 text-amber-200/85">{popup.hint}</p>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-100/40">
              Tap anywhere to continue
            </p>
          </div>
        </div>
      )}
      <section className="relative z-10 mx-auto flex h-full min-h-0 w-full max-w-none flex-1 flex-col gap-4">
        {/* Wooden beam status bar: true-center hearts, progress script right */}
        <div className="relative grid shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden rounded-xl border-2 border-[#120903] bg-[#3a2412] px-5 py-2.5 text-base shadow-[0_4px_14px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,235,190,0.15)]">
          <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-70" aria-hidden="true" preserveAspectRatio="none">
            <rect width="100%" height="100%" fill="#3a2412" filter="url(#m11-wood)" />
          </svg>
          <span className="relative justify-self-start">
            <button
              type="button"
              onClick={() => setInstructionsOpen(true)}
              className="rounded-lg border border-[#c9a227] bg-[#241407] px-4 py-1.5 font-serif text-sm font-black uppercase tracking-[0.2em] text-[#e8cf9a] shadow-[0_2px_6px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,235,190,0.2)] transition hover:-translate-y-0.5 hover:bg-[#3a2412]"
            >
              Instructions
            </button>
          </span>
          <div className="m11-hearts relative flex items-center justify-center gap-2" role="img" aria-label={`${livesRemaining} of ${MAX_LIVES} hearts left`}>
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
              <HeartIcon
                key={i}
                className={`m11-heart h-8 w-8 drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)] ${i < livesRemaining ? 'text-[#c1272d]' : 'text-amber-100/20'}`}
              />
            ))}
          </div>
          <span className="relative flex items-center gap-3 justify-self-end font-serif text-sm font-bold italic text-[#e8cf9a]" aria-label="Discovery progress">
            <span>{formatTime(secondsLeft)}</span>
            <span>•</span>
            <span>{discovered.length}/{DISCOVERY_ORDER.length} elements found</span>
          </span>
        </div>

        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[340px_1fr]">
          {/* Specimen box in matching desk-parchment tones */}
          <aside
            className="relative flex min-h-0 flex-col overflow-hidden rounded-xl border-4 border-[#1d0f04] bg-[#c69a5e] p-5 shadow-[0_6px_20px_rgba(0,0,0,0.65),inset_0_0_40px_rgba(80,40,10,0.35)]"
            onDragOver={(event) => event.preventDefault()}
            onDrop={dropOnBox}
          >
            <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-60" aria-hidden="true" preserveAspectRatio="none">
              <rect width="100%" height="100%" fill="#c69a5e" filter="url(#m11-wood)" />
            </svg>
            <div className="pointer-events-none absolute inset-x-3 top-1/3 h-px bg-[#4a2c12]/30" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-x-3 top-2/3 h-px bg-[#4a2c12]/30" aria-hidden="true" />
            <span className="absolute left-1.5 top-1.5 h-5 w-5 rounded-tl-md border-l-4 border-t-4 border-[#7a4a1e]" aria-hidden="true" />
            <span className="absolute right-1.5 top-1.5 h-5 w-5 rounded-tr-md border-r-4 border-t-4 border-[#7a4a1e]" aria-hidden="true" />
            <span className="absolute bottom-1.5 left-1.5 h-5 w-5 rounded-bl-md border-b-4 border-l-4 border-[#7a4a1e]" aria-hidden="true" />
            <span className="absolute bottom-1.5 right-1.5 h-5 w-5 rounded-br-md border-b-4 border-r-4 border-[#7a4a1e]" aria-hidden="true" />
            <div className="relative z-10 flex min-h-0 flex-1 flex-col">
            <div className="flex items-center justify-end">
              <span className="font-serif text-xs font-bold italic text-[#4a2c12]">{discovered.length} found</span>
            </div>
            <div className="m11-specimens mt-4 grid max-h-52 min-h-0 grid-cols-3 gap-2.5 overflow-y-auto pr-1 lg:max-h-none lg:flex-1 lg:grid-cols-2">
              {discovered.map((id) => (
                <ElementTile
                  key={id}
                  id={id}
                  selected={slots.includes(id)}
                  draggable={canInteract}
                  dragging={draggingId === id}
                  onSelect={() => pickElement(id)}
                  onDragStart={beginDrag}
                  onDragEnd={endDrag}
                />
              ))}
              {DISCOVERY_ORDER.filter((id) => !discoveredSet.has(id)).map((id) => (
                <div
                  key={id}
                  title="Undiscovered"
                  className="flex h-24 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-[#8a6a2f]/70 bg-black/40 text-[#c9a227]/60 shadow-[inset_0_2px_8px_rgba(0,0,0,0.7)]"
                >
                  <span className="font-serif text-2xl font-black">?</span>
                  <span className="font-serif text-[10px] font-bold uppercase tracking-wider">Locked</span>
                </div>
              ))}
            </div>
            </div>
          </aside>

          {/* Aged-paper workbench on a wooden table */}
          <section
            ref={workbenchRef}
            onDragOver={(event) => event.preventDefault()}
            onDrop={dropOnBench}
            className={`relative flex min-h-0 flex-col overflow-y-auto rounded-xl border-4 border-[#1d0f04] p-4 shadow-[0_6px_20px_rgba(0,0,0,0.65)] transition sm:p-6 ${
              wrongFlash ? 'border-red-900' : ''
            }`}
          >
            <img
              src={workbenchBg}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div className={`pointer-events-none absolute inset-0 ${wrongFlash ? 'shadow-[inset_0_0_70px_rgba(153,27,27,0.65)]' : 'shadow-[inset_0_0_70px_rgba(80,40,10,0.45)]'}`} aria-hidden="true" />
            {heartLost && status === 'playing' && (
              <p
                key={heartLost.key}
                role="status"
                className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg border-2 border-[#450a0a] bg-[#7f1d1d] px-5 py-2 font-serif text-base font-black text-[#f7ead0] shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
              >
                Wrong mixture — a heart is lost ({heartLost.left} left)
              </p>
            )}
            <div className="relative z-10 mx-auto flex min-h-full w-full max-w-3xl flex-col">
            <div className="-mt-2 flex justify-center">
              <div className="flex items-center gap-4 rounded-lg border-2 border-[#1d0f04] bg-[#dcc493] px-6 py-1.5 shadow-[0_4px_0_#1d0f04]">
                <span className="h-px w-10 bg-black/60 sm:w-16" aria-hidden="true" />
                <span className="flex items-center justify-center text-center font-serif text-3xl font-black uppercase tracking-[0.2em] text-black sm:text-4xl">
                  Workbench
                </span>
                <span className="h-px w-10 bg-black/60 sm:w-16" aria-hidden="true" />
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center gap-3 sm:gap-5">
              {[0, 1].map((index) => {
                const id = slots[index]
                if (!id) {
                  return (
                    <div
                      key={index}
                      aria-hidden="true"
                      onDragOver={(event) => {
                        event.preventDefault()
                        event.dataTransfer.dropEffect = 'copy'
                        setDragOverSlot(index)
                      }}
                      onDragLeave={() => setDragOverSlot(null)}
                      onDrop={(event) => dropOnSlot(event, index)}
                      className={`grid h-28 w-28 place-items-center rounded-2xl border-2 border-dashed bg-[#2e1c10]/10 shadow-[inset_0_2px_10px_rgba(62,36,10,0.35)] transition sm:h-40 sm:w-40 xl:h-48 xl:w-48 ${
                        dragOverSlot === index
                          ? 'border-[#e7b958] ring-4 ring-[#e7b958]/60'
                          : 'border-[#7a4a1e]/70'
                      }`}
                    >
                      <span className="font-serif text-4xl font-black text-[#7a4a1e]/50">+</span>
                    </div>
                  )
                }
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => pickElement(id)}
                    draggable={canInteract}
                    onDragStart={(event) => beginDrag(event, id)}
                    onDragEnd={endDrag}
                    onDragOver={(event) => {
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'copy'
                      setDragOverSlot(index)
                    }}
                    onDragLeave={() => setDragOverSlot(null)}
                    onDrop={(event) => dropOnSlot(event, index)}
                    aria-label={`Remove ${ELEMENTS[id].name}`}
                    className={`grid h-28 w-28 cursor-grab place-items-center rounded-2xl border-4 border-solid border-[#8a6a2f] shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] saturate-[.35] sepia-[.45] contrast-[.92] brightness-[.97] transition active:cursor-grabbing sm:h-40 sm:w-40 xl:h-48 xl:w-48 ${ELEMENTS[id].tile} ${
                      dragOverSlot === index ? 'ring-4 ring-[#e7b958]' : ''
                    } ${wrongFlash ? 'animate-pulse' : ''} ${draggingId === id ? 'opacity-40' : ''}`}
                  >
                    <span className="flex flex-col items-center gap-1.5">
                      <ElementArt id={id} className="h-12 w-12 drop-shadow-lg sm:h-20 sm:w-20 xl:h-24 xl:w-24" />
                      <span className="font-serif text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] sm:text-sm">{ELEMENTS[id].name}</span>
                    </span>
                  </button>
                )
              })}
              <span className="font-serif text-3xl font-black text-[#4a2c12]/60" aria-hidden="true">=</span>
              <div className="grid h-28 w-28 place-items-center rounded-2xl border-4 border-[#8a6a2f] bg-[#2e1c10]/10 shadow-[inset_0_2px_10px_rgba(62,36,10,0.35)] sm:h-40 sm:w-40 xl:h-48 xl:w-48">
                <span className="px-2 text-center font-serif text-[10px] font-bold uppercase tracking-widest text-[#7a4a1e]/60 sm:text-xs">
                  Awaits the whispered element
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={combine}
                disabled={status !== 'playing'}
                className="inline-flex items-center gap-2 rounded-lg border border-[#3d2410] bg-[#8a5a1c] px-8 py-3 font-serif text-base font-black text-[#f7ead0] shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,240,200,0.4)] transition hover:-translate-y-0.5 hover:bg-[#75501a] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Combine
              </button>
              <button
                type="button"
                onClick={clearSlots}
                disabled={status !== 'playing'}
                className="inline-flex items-center gap-2 rounded-lg border border-[#7a4a1e] bg-[#2e1c10]/10 px-5 py-3 font-serif text-sm font-bold text-[#4a2c12] transition hover:bg-[#2e1c10]/20 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear
              </button>
            </div>
            <p className="sr-only" aria-live="polite">
              {message}
            </p>

            {nextHint && status === 'playing' && (
              <div className="relative mx-auto mt-3 w-full max-w-3xl rotate-[-0.5deg] overflow-hidden rounded-sm border border-[#6b3f12] bg-[#d2b67f] px-5 py-3 text-center shadow-[0_5px_12px_rgba(0,0,0,0.4)]">
                <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none">
                  <rect width="100%" height="100%" fill="#d2b67f" filter="url(#m11-paper)" />
                </svg>
                <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_22px_rgba(80,40,10,0.5)]" aria-hidden="true" />
                <span className="absolute left-1/2 top-0 z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#5d1a1a] bg-[#9c2b2b] shadow" aria-hidden="true" />
                <p className="relative flex items-center justify-center gap-2 font-serif text-[11px] font-black uppercase tracking-[0.3em] text-[#5f3a10]">
                  A whisper across time
                </p>
                <p className="relative mt-1.5 flex items-start justify-center gap-2 font-serif text-base font-bold leading-7 text-[#3a2410] sm:text-lg">
                  <span>{nextHint.hint}</span>
                </p>
              </div>
            )}
            </div>
          </section>
        </div>

        {/* Instructions overlay: a sealed letter explaining the craft */}
        {instructionsOpen && (
          <div
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/85 p-4 backdrop-blur-sm sm:absolute sm:z-30"
            role="presentation"
            onMouseDown={() => setInstructionsOpen(false)}
          >
            <section
              className="relative w-full max-w-lg overflow-hidden rounded-lg border-4 border-[#1d0f04] bg-[#dcc493] p-6 text-left shadow-2xl sm:p-8"
              role="dialog"
              aria-modal="true"
              aria-labelledby="m11-instructions-title"
              onMouseDown={(event) => event.stopPropagation()}
            >
              <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none">
                <rect width="100%" height="100%" fill="#dcc493" filter="url(#m11-paper)" />
              </svg>
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_50px_rgba(101,53,15,0.5)]" aria-hidden="true" />
              <div className="relative">
                <div className="absolute -right-2 -top-2 rotate-12">
                  <WaxSeal className="h-12 w-12" />
                </div>
                <h2 id="m11-instructions-title" className="pr-12 text-center font-serif text-2xl font-black text-[#2e1c10]">
                  How to Work the Bench
                </h2>
                <ol className="mt-4 list-decimal space-y-2 pl-5 font-serif text-sm leading-6 text-[#4a2c12]">
                  <li>Pick <strong>two discovered elements</strong> from the specimen box — click to place, or drag them onto the bench slots.</li>
                  <li>Press <strong>Combine</strong> (<strong>Enter</strong>). A true pairing discovers a new element; a false one costs <strong>one heart</strong>.</li>
                  <li>You hold <strong>three hearts</strong> and <strong>{minutes} minutes</strong> (top right). Spend every heart or let the time run out and the crucible cools.</li>
                  <li>The <strong>whisper across time</strong> beneath the bench always hints at the next undiscovered step — never the recipe itself.</li>
                  <li>Only the <strong>whispered element</strong> can be born — any other pairing costs a heart, even a true recipe tried too soon.</li>
                  <li>Follow the chain of 6 discoveries to forge the <strong>Celestial Compass</strong>.</li>
                </ol>
                <p className="mt-3 font-serif text-xs italic text-[#5f3a10]">
                  Click a filled slot to lift an element off. Esc clears the bench — or closes this letter.
                </p>
                <button
                  type="button"
                  onClick={() => setInstructionsOpen(false)}
                  autoFocus
                  className="mt-5 w-full rounded-lg border border-[#3d2410] bg-[#8a5a1c] px-6 py-3 font-serif font-black uppercase tracking-[0.2em] text-[#f7ead0] shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,240,200,0.4)] transition hover:bg-[#75501a]"
                >
                  Back to the bench (Esc)
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Start overlay: a sealed letter from the past */}
        {status === 'ready' && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-4 backdrop-blur-sm sm:absolute sm:z-30">
            <section className="m11-start-card relative w-full max-w-lg overflow-hidden rounded-lg border-4 border-[#1d0f04] bg-[#dcc493] p-6 text-center shadow-2xl sm:p-8">
              <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none">
                <rect width="100%" height="100%" fill="#dcc493" filter="url(#m11-paper)" />
              </svg>
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_50px_rgba(101,53,15,0.5)]" aria-hidden="true" />
              <div className="relative">
              <div className="absolute -right-2 -top-2 rotate-12">
                <WaxSeal className="h-12 w-12" />
              </div>
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-[#5d4210] bg-[#8a5a1c] text-[#f7ead0] shadow-[0_3px_8px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,240,200,0.4)]">
                <FlaskIcon className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-serif text-2xl font-black text-[#2e1c10]">The Alchemist&apos;s Workbench</h2>
              <p className="mx-auto mt-3 max-w-md font-serif text-sm leading-6 text-[#4a2c12]">
                Start with Stone, Light, Energy and Star. Combine pairs on the workbench to discover 6 new
                elements, ending with the Celestial Compass. A wrong mixture costs one heart — you have three —
                and you have {minutes} minutes. The whisper beneath the bench hints at each next step, and
                Instructions at the top left reopens these rules at any time.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-6 inline-flex items-center gap-2 rounded-lg border border-[#3d2410] bg-[#8a5a1c] px-7 py-3 font-serif font-black text-[#f7ead0] shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,240,200,0.4)] transition hover:-translate-y-0.5 hover:bg-[#75501a]"
              >
                <PlayIcon className="h-[18px] w-[18px]" />
                Start Alchemy
              </button>
              </div>
            </section>
          </div>
        )}

        {/* End overlay: the verdict, sealed */}
        {finished && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-4 backdrop-blur-sm sm:absolute sm:z-30">
            <section className="m11-end-card relative w-full max-w-md overflow-hidden rounded-lg border-4 border-[#1d0f04] bg-[#dcc493] p-6 text-center shadow-2xl sm:p-8">
              <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none">
                <rect width="100%" height="100%" fill="#dcc493" filter="url(#m11-paper)" />
              </svg>
              <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_50px_rgba(101,53,15,0.5)]" aria-hidden="true" />
              <div className="relative">
              {won && !reducedMotion && (
                <div className="pointer-events-none absolute left-1/2 top-16" aria-hidden="true">
                  {Array.from({ length: CONFETTI_COUNT }).map((_, i) => (
                    <span
                      key={i}
                      className="m11-confetti absolute h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: i % 3 === 0 ? '#c9a227' : i % 3 === 1 ? '#b87333' : '#f0dfb5',
                      }}
                    />
                  ))}
                </div>
              )}
              <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full border-2 shadow-[0_3px_8px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,240,200,0.4)] ${won ? 'border-[#5d4210] bg-[#c9a227] text-[#2e1c10]' : 'border-[#450a0a] bg-[#7f1d1d] text-[#f7ead0]'}`}>
                {won ? <TrophyIcon className="h-8 w-8" /> : <SkullIcon className="h-8 w-8" />}
              </div>
              <p className="mt-5 font-serif text-xs font-black uppercase tracking-[0.3em] text-[#8a5a1c]">
                {won ? 'The stars align' : 'The crucible cools'}
              </p>
              <h2 className="mt-2 font-serif text-3xl font-black text-[#2e1c10]">
                {won ? 'Compass complete!' : lostReason === 'time' ? 'Out of time' : lostReason === 'hearts' ? 'Out of hearts' : 'The compass is lost'}
              </h2>
              <p className="mt-3 font-serif text-sm leading-6 text-[#4a2c12]">
                {won
                  ? `All ${DISCOVERY_ORDER.length} elements discovered in ${attempts} combinations. The story continues on the success path.`
                  : `You discovered ${discovered.length} of ${DISCOVERY_ORDER.length} elements. The story continues on the failure path.`}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={continueGame}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#3d2410] bg-[#8a5a1c] px-5 py-2.5 font-serif text-sm font-black text-[#f7ead0] shadow-[0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,240,200,0.4)] transition hover:bg-[#75501a]"
                >
                  Continue
                </button>
              </div>
              {continueMessage && (
                <p className="mt-4 rounded-lg border border-[#7a4a1e] bg-[#2e1c10]/10 px-3 py-2 font-serif text-xs text-[#4a2c12]">{continueMessage}</p>
              )}
              </div>
            </section>
          </div>
        )}
      </section>
    </main>
  )
}
