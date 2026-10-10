import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CircleHelp,
  Clock3,
  Flag,
  Footprints,
  Heart,
  Play,
  RotateCcw,
  UsersRound,
  X,
} from 'lucide-react'
import { M9B_ASSETS } from './minigameAssets.js'

const {
  forestBackground,
  spriteAtlas,
  groundTexture,
  elderAtlas,
  playerPortrait,
} = M9B_ASSETS


const BOARD_COLUMNS = 10
const BOARD_ROWS = 7
const GAME_DURATION_SECONDS = 30
const MAX_LIVES = 3
const STORAGE_KEY = 'm9b_forest_session'

function saveLocalSession(state) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage errors in private browsing or quota limits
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

const START_POSITION = { x: 0, y: 0 }
const FINAL_POSITION = { x: 9, y: 6 }

const ELDERS = [
  { id: 'elder-1', name: 'Asha', portrait: 0, position: { x: 3, y: 0 } },
  { id: 'elder-2', name: 'Joseph', portrait: 1, position: { x: 8, y: 0 } },
  { id: 'elder-3', name: 'Meera', portrait: 2, position: { x: 6, y: 2 } },
  { id: 'elder-4', name: 'Harish', portrait: 3, position: { x: 0, y: 4 } },
  { id: 'elder-5', name: 'Fatima', portrait: 4, position: { x: 9, y: 4 } },
  { id: 'elder-6', name: 'David', portrait: 5, position: { x: 0, y: 6 } },
  { id: 'elder-7', name: 'Narayan', portrait: 6, position: { x: 6, y: 6 } },
]

const OBSTACLES = [
  { x: 2, y: 0, icon: '🪵', label: 'fallen stump' },
  { x: 4, y: 0, icon: '🌿', label: 'thick bushes' },
  { x: 5, y: 0, icon: '🪵', label: 'fallen log' },
  { x: 6, y: 0, icon: '🪨', label: 'large stone' },
  { x: 7, y: 0, icon: '🌳', label: 'wide tree' },
  { x: 9, y: 0, icon: '🪨', label: 'large stone' },
  { x: 6, y: 1, icon: '🪨', label: 'large stone' },
  { x: 7, y: 1, icon: '🌳', label: 'wide tree' },
  { x: 1, y: 2, icon: '🌿', label: 'thick bushes' },
  { x: 2, y: 2, icon: '🪵', label: 'fallen log' },
  { x: 3, y: 2, icon: '🪨', label: 'large stone' },
  { x: 4, y: 2, icon: '🌿', label: 'thick bushes' },
  { x: 7, y: 2, icon: '🌳', label: 'wide tree' },
  { x: 9, y: 2, icon: '🪨', label: 'large stone' },
  { x: 0, y: 3, icon: '🪵', label: 'fallen log' },
  { x: 3, y: 3, icon: '🌳', label: 'wide tree' },
  { x: 5, y: 3, icon: '🪨', label: 'large stone' },
  { x: 7, y: 3, icon: '🌿', label: 'thick bushes' },
  { x: 9, y: 3, icon: '🌳', label: 'wide tree' },
  { x: 5, y: 4, icon: '🌿', label: 'thick bushes' },
  { x: 7, y: 4, icon: '🌳', label: 'wide tree' },
  { x: 2, y: 5, icon: '🪨', label: 'large stone' },
  { x: 7, y: 5, icon: '🌳', label: 'wide tree' },
  { x: 9, y: 5, icon: '🌿', label: 'thick bushes' },
  { x: 2, y: 6, icon: '🌿', label: 'thick bushes' },
  { x: 3, y: 6, icon: '🌿', label: 'thick bushes' },
  { x: 5, y: 6, icon: '🪨', label: 'large stone' },
]

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

const keyFor = ({ x, y }) => `${x}-${y}`
const samePosition = (first, second) => first.x === second.x && first.y === second.y
const isAdjacent = (first, second) =>
  Math.abs(first.x - second.x) + Math.abs(first.y - second.y) === 1

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

const obstacleByPosition = new Map(
  OBSTACLES.map((obstacle) => [keyFor(obstacle), obstacle]),
)

// The prop sheet is four square cells across and three down.
const PROP_FRAMES = {
  '🪵': '1086 362 362 362',
  '🌿': '0 724 362 362',
  '🪨': '362 724 362 362',
  '🌳': '724 724 362 362',
  shrine: '1086 724 362 362',
}

// Every elder has a unique portrait, reused on the board, in the chain, and in the roster.
const ELDER_PORTRAITS = Array.from({ length: 7 }, (_, index) => ({
  source: elderAtlas,
  frame: `${(index % 4) * 384} ${Math.floor(index / 4) * 384} 384 384`,
  width: 1536,
  height: 768,
}))

function Sprite({ avatar, portrait, className = '' }) {
  const { source, frame, width: sheetWidth, height: sheetHeight } = portrait === undefined
    ? { source: spriteAtlas, frame: PROP_FRAMES[avatar], width: 1448, height: 1086 }
    : ELDER_PORTRAITS[portrait]
  const clipId = useId()
  const [x, y, width, height] = frame.split(' ')
  return (
    <svg className={`pointer-events-none block aspect-square overflow-hidden ${portrait === undefined ? '' : 'brightness-115 contrast-105 drop-shadow-[0_1px_1px_rgba(255,246,219,0.45)]'} ${className}`} viewBox={frame} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><clipPath id={clipId}><rect x={x} y={y} width={width} height={height} /></clipPath></defs>
      <image href={source} width={sheetWidth} height={sheetHeight} clipPath={`url(#${clipId})`} />
    </svg>
  )
}

function ForestPanel({ children, className = '' }) {
  return (
    <section
      className={`relative isolate w-full max-w-3xl overflow-hidden rounded-[2rem] border border-amber-300/65 bg-stone-950 px-[clamp(12px,3vw,32px)] py-[clamp(12px,3dvh,28px)] text-center shadow-[0_20px_60px_rgba(0,0,0,0.6)] ${className}`}
      style={{ backgroundImage: `linear-gradient(180deg, rgba(28,21,13,0.72), rgba(19,16,12,0.96)), url(${forestBackground})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="pointer-events-none absolute -bottom-3 -left-8 -z-10 w-44 -rotate-12 opacity-30"><Sprite avatar="🌿" /></div>
      <div className="pointer-events-none absolute -bottom-3 -right-8 -z-10 w-44 rotate-12 opacity-30"><Sprite avatar="🌿" /></div>
      {children}
    </section>
  )
}

function MoveButton({ direction, icon: Icon, onMove }) {
  return (
    <button
      type="button"
      onClick={() => onMove(direction)}
      aria-label={`Move ${direction}`}
      className="grid aspect-square max-h-[7dvh] w-full place-items-center rounded-xl border-2 border-amber-100/60 bg-gradient-to-b from-amber-100 to-amber-400 text-stone-950 shadow-[0_4px_0_#92551c,0_8px_20px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-1 active:shadow-[0_2px_0_#92551c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
    >
      <Icon className="h-[55%] w-[55%]" strokeWidth={3} aria-hidden="true" />
    </button>
  )
}

function GameInstructions({ compact = false }) {
  return (
    <ol className={`mx-auto max-w-xl text-left leading-snug text-stone-100/85 ${compact ? 'space-y-2 text-[clamp(11px,1.7dvh,14px)]' : 'mt-[clamp(8px,2dvh,20px)] space-y-[clamp(6px,1.5dvh,12px)] text-[clamp(11px,1.8dvh,16px)]'}`}>
      <li className="flex gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-300/15 font-bold text-amber-200" aria-hidden="true">1</span>
        <span><strong className="text-white">Move</strong> with arrow keys, WASD, or the D-pad. Avoid obstacles and dead ends.</span>
      </li>
      <li className="flex gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-300/15 font-bold text-amber-200" aria-hidden="true">2</span>
        <span><strong className="text-white">Stand directly beside an elder:</strong> above, below, left, or right — not diagonally.</span>
      </li>
      <li className="flex gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-300/15 font-bold text-amber-200" aria-hidden="true">3</span>
        <span><strong className="text-amber-200">Click or tap their glowing portrait</strong> to add them to your chain. Moving beside them alone does not collect them.</span>
      </li>
      <li className="flex gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-300/15 font-bold text-amber-200" aria-hidden="true">4</span>
        <span><strong className="text-white">Collect all seven, then enter the glowing shrine square</strong> with your player before the 35-second timer ends.</span>
      </li>
    </ol>
  )
}

function ResultOverlay({ status, livesRemaining, collectedCount, onRestart, onContinue, continueMessage }) {
  const won = status === 'won'
  const canRetry = status === 'retry' && livesRemaining > 0

  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-stone-950/25 p-[clamp(8px,2dvh,24px)] backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="m9b-result-title">
      <ForestPanel>
        <h2 id="m9b-result-title" className="text-[clamp(20px,4dvh,44px)] font-serif font-bold leading-tight text-amber-50">
          {won ? 'You brought them home!' : canRetry ? 'Take another path and try again.' : 'You could not gather everyone in time.'}
        </h2>
        <p className="mx-auto mt-[clamp(8px,2dvh,20px)] max-w-xl text-[clamp(12px,1.8dvh,18px)] leading-relaxed text-stone-100/75">
          {won
            ? 'All seven elders reached the forest shrine together.'
            : canRetry
              ? `${collectedCount} of 7 elders joined your group. You have ${livesRemaining} ${livesRemaining === 1 ? 'heart' : 'hearts'} left. Try again with a fresh 35-second timer.`
              : `${collectedCount} of 7 elders joined your group. The story will continue along the failure path.`}
        </p>

        {continueMessage && (
          <p className="mt-2 rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-xs text-amber-100" role="status">
            {continueMessage}
          </p>
        )}

        <div className="mx-auto mt-[clamp(10px,2dvh,24px)] flex max-w-lg flex-col gap-2">
          {canRetry && (
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-3 rounded-2xl border border-amber-300/60 bg-amber-100/10 px-5 py-[clamp(8px,1.8dvh,16px)] text-base font-bold text-white transition hover:bg-amber-100/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            <RotateCcw size={18} aria-hidden="true" />
            Try Again
          </button>
          )}
          {!canRetry && (
          <button
            type="button"
            onClick={onContinue}
            className="mx-auto inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-2xl border border-amber-200/60 bg-gradient-to-b from-amber-200 to-amber-500 px-5 py-[clamp(8px,1.8dvh,16px)] text-base font-black text-stone-950 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            Continue
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          )}
        </div>
      </ForestPanel>
    </div>
  )
}

export default function M9b({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || 'MG9B'
  const [status, setStatus] = useState('ready')
  const [livesRemaining, setLivesRemaining] = useState(
    session?.livesLeft ?? MAX_LIVES,
  )
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || GAME_DURATION_SECONDS,
  )
  const [playerPosition, setPlayerPosition] = useState(START_POSITION)
  const [collectedIds, setCollectedIds] = useState([])
  const [trailPositions, setTrailPositions] = useState([])
  const [timeRemaining, setTimeRemaining] = useState(GAME_DURATION_SECONDS)
  const [message, setMessage] = useState('Press Start Game when you are ready.')
  const [continueMessage, setContinueMessage] = useState('')
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const instructionsDialogRef = useRef(null)
  const sessionInitRef = useRef(false)
  const handleCompleteRef = useRef(false)
  const deadlineRef = useRef(null)

  const outcome = status === 'won'
    ? { won: true, retries: MAX_LIVES - livesRemaining }
    : status === 'lost'
    ? { won: false, retries: MAX_LIVES - livesRemaining }
    : null
  useMinigameOutcome(outcome, onComplete)

  const collectedSet = useMemo(() => new Set(collectedIds), [collectedIds])

  useEffect(() => {
    const dialog = instructionsDialogRef.current
    if (instructionsOpen && !dialog.open) dialog.showModal()
    else if (!instructionsOpen && dialog.open) dialog.close()
  }, [instructionsOpen])

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'M9b — The Ancient Forest'
    return () => {
      document.title = previousTitle
    }
  }, [])

  const beginGame = useCallback((duration = timerDurationSeconds) => {
    deadlineRef.current = Date.now() + duration * 1000
    setPlayerPosition(START_POSITION)
    setCollectedIds([])
    setTrailPositions([])
    setTimeRemaining(duration)
    setMessage('Find an elder, stand beside them, then click their portrait.')
    setContinueMessage('')
    setStatus('playing')
  }, [timerDurationSeconds])

  const startNewGame = async () => {
    let duration = timerDurationSeconds
    let syncedLives = false
    try {
      const { data } = await api.post('/minigames/start', { minigameId })
      if (data?.game) {
        if (data.game.livesLeft !== undefined) {
          setLivesRemaining(data.game.livesLeft)
          syncedLives = true
        }
        if (data.game.timerSeconds) {
          duration = data.game.timerSeconds
          setTimerDurationSeconds(duration)
        }
        onSessionUpdate?.(data.game)
      }
    } catch (err) {
      console.warn('Could not start minigame on server:', err)
    }
    if (!syncedLives) setLivesRemaining(MAX_LIVES)
    beginGame(duration || GAME_DURATION_SECONDS)
  }

  // Sync with server on mount: resume active sessions so reload keeps timer,
  // lives, board and skips the start overlay. StrictMode-guarded: one GET hit.
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`)
        const game = data?.game
        if (!game) return
        const duration = game.timerSeconds || data.rules?.timerSeconds || GAME_DURATION_SECONDS
        setTimerDurationSeconds(duration)
        if (game.livesLeft !== undefined) setLivesRemaining(game.livesLeft)

        if (game.completed) {
          clearLocalSession()
          handleCompleteRef.current = true
          setStatus(game.won ? 'won' : 'lost')
          return
        }

        if (game.startedAt) {
          const saved = loadLocalSession()
          if (saved?.deadline) {
            const remaining = Math.max(0, Math.ceil((saved.deadline - Date.now()) / 1000))
            deadlineRef.current = saved.deadline
            if (Array.isArray(saved.playerPosition)) setPlayerPosition({ x: saved.playerPosition[0], y: saved.playerPosition[1] })
            else if (saved.playerPosition) setPlayerPosition(saved.playerPosition)
            if (Array.isArray(saved.collectedIds)) setCollectedIds(saved.collectedIds)
            if (Array.isArray(saved.trailPositions)) setTrailPositions(saved.trailPositions)
            setTimeRemaining(remaining)
            setStatus('playing')
            setMessage('Welcome back. The forest kept your place.')
          } else {
            beginGame(duration)
          }
        }
      } catch (err) {
        console.warn('Could not sync minigame status from server:', err)
      }
    }

    syncSession()
  }, [minigameId, beginGame])

  // Persist board + attempt deadline locally (no backend hits while playing).
  useEffect(() => {
    if (status !== 'playing') return
    saveLocalSession({
      playerPosition,
      collectedIds,
      trailPositions,
      livesRemaining,
      deadline: deadlineRef.current,
      timerDuration: timerDurationSeconds,
    })
  }, [status, playerPosition, collectedIds, trailPositions, livesRemaining, timerDurationSeconds])

  // Record final loss on the server exactly once.
  useEffect(() => {
    if (status !== 'lost' || handleCompleteRef.current) return
    handleCompleteRef.current = true
    clearLocalSession()
    api
      .post('/minigames/complete', {
        minigameId,
        won: false,
        retries: MAX_LIVES - livesRemaining,
      })
      .catch((err) => {
        console.warn('Could not record loss on server:', err)
      })
  }, [status, minigameId, livesRemaining])

  useEffect(() => {
    if (status !== 'playing' || instructionsOpen) return undefined

    const timeoutId = window.setTimeout(() => {
      if (timeRemaining <= 1) {
        const nextLives = Math.max(0, livesRemaining - 1)
        setTimeRemaining(0)
        setLivesRemaining(nextLives)
        setStatus(nextLives > 0 ? 'retry' : 'lost')
        setMessage('Time ran out before everyone reached the meeting place.')
        api.post('/minigames/retry-reset', { minigameId, deductLife: true }).then(({ data }) => {
          if (data?.livesLeft !== undefined) setLivesRemaining(data.livesLeft)
          onSessionUpdate?.({ retries: data?.retries, livesLeft: data?.livesLeft })
        }).catch((err) => {
          console.warn('Could not record retry on server:', err)
        })
      } else {
        setTimeRemaining(timeRemaining - 1)
      }
    }, 1000)

    return () => window.clearTimeout(timeoutId)
  }, [status, timeRemaining, livesRemaining, instructionsOpen, minigameId, onSessionUpdate])

  const movePlayer = useCallback(
    (direction) => {
      if (status !== 'playing' || instructionsOpen) return

      const movement = DIRECTIONS[direction]
      const nextPosition = {
        x: playerPosition.x + movement.x,
        y: playerPosition.y + movement.y,
      }

      if (
        nextPosition.x < 0 ||
        nextPosition.x >= BOARD_COLUMNS ||
        nextPosition.y < 0 ||
        nextPosition.y >= BOARD_ROWS
      ) {
        setMessage('The edge of the forest blocks that path.')
        return
      }

      if (obstacleByPosition.has(keyFor(nextPosition))) {
        setMessage('That path is blocked. Find another way around.')
        return
      }

      const waitingElder = ELDERS.find(
        (elder) =>
          !collectedSet.has(elder.id) && samePosition(elder.position, nextPosition),
      )

      if (waitingElder) {
        setMessage(`Stand beside ${waitingElder.name} and click their portrait to help them.`)
        return
      }

      setTrailPositions((current) =>
        [playerPosition, ...current].slice(0, collectedIds.length),
      )
      setPlayerPosition(nextPosition)

      if (samePosition(nextPosition, FINAL_POSITION)) {
        if (collectedIds.length === ELDERS.length) {
          clearLocalSession()
          setStatus('won')
          setMessage('Everyone made it to the forest shrine!')
          api
            .post('/minigames/complete', {
              minigameId,
              won: true,
              retries: MAX_LIVES - livesRemaining,
            })
            .catch((err) => {
              console.warn('Could not record win on server:', err)
            })
        } else {
          setMessage(`${ELDERS.length - collectedIds.length} elders are still waiting for you.`)
        }
      } else {
        setMessage('Keep moving. Nearby elders glow when they can be collected.')
      }
    },
    [collectedIds.length, collectedSet, playerPosition, status, instructionsOpen, minigameId, livesRemaining],
  )

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (instructionsOpen) return
      const keyToDirection = {
        ArrowUp: 'up',
        w: 'up',
        W: 'up',
        ArrowDown: 'down',
        s: 'down',
        S: 'down',
        ArrowLeft: 'left',
        a: 'left',
        A: 'left',
        ArrowRight: 'right',
        d: 'right',
        D: 'right',
      }
      const direction = keyToDirection[event.key]

      if (!direction) return
      event.preventDefault()
      movePlayer(direction)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [movePlayer, instructionsOpen])

  const collectElder = (elder) => {
    if (status !== 'playing' || instructionsOpen || collectedSet.has(elder.id)) return

    if (!isAdjacent(playerPosition, elder.position)) {
      setMessage(`Move onto a square beside ${elder.name} before clicking them.`)
      return
    }

    const nextCollectedIds = [...collectedIds, elder.id]
    const tailAnchor =
      trailPositions.length > 0
        ? trailPositions[trailPositions.length - 1]
        : playerPosition

    setCollectedIds(nextCollectedIds)
    setTrailPositions((current) => [...current, tailAnchor])
    setMessage(
      nextCollectedIds.length === ELDERS.length
        ? 'Everyone is together. Lead the group to the shrine meeting place!'
        : `${elder.name} joined the group. ${ELDERS.length - nextCollectedIds.length} elders remain.`,
    )
  }

  const continueGame = () => {
    if (onComplete) {
      onComplete(status === 'won')
      return
    }

    setContinueMessage(
      status === 'won'
        ? 'Success callback ready. The next story scene will connect here.'
        : 'Failure callback ready. The alternate story scene will connect here.',
    )
  }

  const urgentTimer = status === 'playing' && timeRemaining <= 15

  return (
    <main
      className="flex h-dvh min-h-0 items-center justify-center overflow-hidden bg-stone-950 bg-cover bg-center p-[clamp(6px,2dvh,24px)] text-white"
      style={{ backgroundImage: `linear-gradient(rgba(24,17,9,0.16), rgba(24,17,9,0.42)), url(${forestBackground})` }}
    >
      <section className="mx-auto flex h-full min-h-0 w-full max-w-[1460px] flex-col overflow-hidden rounded-[clamp(12px,2vw,24px)] border border-amber-200/30 bg-stone-950/55 shadow-[0_30px_90px_rgba(0,0,0,0.5)] backdrop-blur-[2px]">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-amber-100/10 bg-black/15 px-[clamp(12px,2vw,28px)] py-[clamp(8px,2dvh,20px)]">
          <div className="min-w-0">
            <p className="text-[clamp(8px,1.4dvh,12px)] font-black uppercase tracking-[0.25em] text-amber-300">M9b · The Ancient Forest</p>
            <h1 className="mt-1 text-[clamp(16px,3dvh,30px)] font-serif font-bold leading-tight tracking-tight">Bring every elder to safety</h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              className="flex items-center gap-1.5 rounded-xl border border-amber-100/25 bg-white/10 px-3 py-2"
              role="status"
              aria-label={`${livesRemaining} of ${MAX_LIVES} lives remaining`}
            >
              {Array.from({ length: MAX_LIVES }, (_, index) => (
                <Heart
                  key={index}
                  size={18}
                  fill={index < livesRemaining ? 'currentColor' : 'none'}
                  className={index < livesRemaining ? 'text-rose-400' : 'text-white/25'}
                  aria-hidden="true"
                />
              ))}
            </div>
            <div
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-[clamp(16px,2.5dvh,22px)] font-black tabular-nums ${
                urgentTimer
                  ? 'motion-safe:animate-pulse border-rose-300/50 bg-rose-500/10 text-rose-100'
                  : 'border-amber-200/30 bg-amber-200/10 text-amber-100'
              }`}
            >
              <Clock3 size={20} aria-hidden="true" />
              {formatTime(timeRemaining)}
            </div>
            <button
              type="button"
              onClick={() => setInstructionsOpen(true)}
              aria-label="Open instructions"
              aria-haspopup="dialog"
              aria-expanded={instructionsOpen}
              aria-controls="m9b-instructions"
              title="Instructions"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-200/30 bg-amber-200/10 text-amber-100 transition hover:bg-amber-200/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              <CircleHelp size={22} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="relative grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-[clamp(8px,2dvh,20px)] p-[clamp(8px,2dvh,20px)] md:grid-cols-[minmax(0,1fr)_clamp(180px,22vw,260px)] md:grid-rows-[minmax(0,1fr)]">
          <div className="grid min-h-0 min-w-0 place-items-center [container-type:size]">
          <div className="w-[min(100cqw,calc((100cqh-14px)*10/7))] max-w-full overflow-hidden rounded-2xl border-[3px] border-amber-800/90 bg-stone-950 p-1 shadow-[inset_0_0_0_2px_rgba(217,173,94,0.18),0_24px_60px_rgba(0,0,0,0.35)]">
            <div
              className="grid aspect-[10/7] w-full grid-cols-10 grid-rows-7 gap-[2px] overflow-hidden rounded-xl bg-stone-950"
              role="grid"
              aria-label="Ancient forest rescue board"
            >
              {Array.from({ length: BOARD_COLUMNS * BOARD_ROWS }, (_, index) => {
                const position = {
                  x: index % BOARD_COLUMNS,
                  y: Math.floor(index / BOARD_COLUMNS),
                }
                const positionKey = keyFor(position)
                const obstacle = obstacleByPosition.get(positionKey)
                const elder = ELDERS.find(
                  (candidate) =>
                    !collectedSet.has(candidate.id) &&
                    samePosition(candidate.position, position),
                )
                const trailIndex = trailPositions.findIndex((trailPosition) =>
                  samePosition(trailPosition, position),
                )
                const trailElder =
                  trailIndex >= 0
                    ? ELDERS.find((candidate) => candidate.id === collectedIds[trailIndex])
                    : null
                const isPlayer = samePosition(playerPosition, position)
                const isFinal = samePosition(FINAL_POSITION, position)
                const canCollect = elder && isAdjacent(playerPosition, elder.position)

                return (
                  <div
                    key={positionKey}
                    role="gridcell"
                    className={`relative grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-[4px] border border-amber-200/25 bg-cover shadow-[inset_0_0_8px_rgba(20,42,15,0.3)] ${
                      (position.x + position.y) % 2 === 0 ? 'bg-emerald-900' : 'bg-emerald-800'
                    }`}
                    style={{ backgroundImage: `linear-gradient(rgba(20,42,15,${index % 3 === 0 ? '0.03' : '0.1'}), rgba(20,42,15,0.1)), url(${groundTexture})`, backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) % 2 ? '100%' : '0%'}` }}
                  >

                    {isFinal && (
                      <div className="absolute inset-0 grid place-items-center rounded-lg border-2 border-amber-200/80 bg-amber-300/20 shadow-[inset_0_0_18px_rgba(146,64,14,0.45),0_0_18px_rgba(217,173,94,0.5)]" title="Final meeting place: forest shrine">
                        <Sprite avatar="shrine" className="w-full" />
                        <Flag className="absolute right-0.5 top-0.5 h-3 w-3 text-amber-100 drop-shadow-md sm:h-4 sm:w-4" fill="currentColor" aria-hidden="true" />
                      </div>
                    )}

                    {obstacle && (
                      <span
                        className="relative z-10 block w-[94%] max-w-24 select-none"
                        role="img"
                        aria-label={obstacle.label}
                      >
                        <span aria-hidden="true" className="absolute bottom-[2%] left-[8%] h-[19%] w-[84%] rounded-full bg-black/65 blur-[3px]" />
                        <Sprite avatar={obstacle.icon} className="relative -translate-y-[4%] brightness-115 contrast-110 drop-shadow-[0_6px_3px_rgba(0,0,0,0.85)]" />
                      </span>
                    )}

                    {elder && (
                      <button
                        type="button"
                        onClick={() => collectElder(elder)}
                        aria-label={`Collect ${elder.name}${canCollect ? ', in reach' : ', move closer first'}`}
                        className={`relative z-20 grid aspect-square w-[94%] max-w-24 place-items-center bg-transparent transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-amber-200 ${
                          canCollect
                            ? '[filter:drop-shadow(0_0_2px_#fffbeb)_drop-shadow(0_0_6px_#fcd34d)_drop-shadow(0_0_12px_rgba(251,191,36,0.95))]'
                            : 'drop-shadow-[0_3px_3px_rgba(0,0,0,0.85)]'
                        }`}
                      >
                        {canCollect && (
                          <span aria-hidden="true" className="pointer-events-none absolute inset-[8%] rounded-full bg-amber-300/45 blur-md motion-safe:animate-pulse" />
                        )}
                        <Sprite portrait={elder.portrait} className="relative w-full" />
                      </button>
                    )}

                    {trailElder && !isPlayer && (
                      <div
                        className="relative z-20 grid aspect-square w-[94%] max-w-24 place-items-center drop-shadow-[0_0_3px_rgba(167,243,208,0.8)]"
                        title={`${trailElder.name}, following`}
                      >
                        <Sprite portrait={trailElder.portrait} className="w-full" />
                      </div>
                    )}

                    {isPlayer && (
                      <div className="relative z-30 grid aspect-square w-[94%] max-w-24 place-items-center drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]" title="You">
                        <img src={playerPortrait} alt="" aria-hidden="true" draggable="false" className="pointer-events-none block aspect-square w-full select-none object-contain" />
                        <span className="absolute -bottom-0.5 rounded-full bg-stone-950/90 px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wide text-amber-100 sm:text-[8px]">
                          You
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

          </div>
          </div>

          <aside className="grid min-h-0 min-w-0 grid-cols-2 content-center gap-[clamp(6px,1.5dvh,14px)] md:flex md:flex-col md:justify-center">
            <section className="min-w-0 rounded-2xl border border-amber-100/10 bg-black/20 p-[clamp(8px,1.5dvh,16px)]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[clamp(10px,1.6dvh,14px)] font-black uppercase tracking-wider text-stone-100">
                  <UsersRound size={16} aria-hidden="true" />
                  Group
                </span>
                <strong className="rounded-full bg-amber-300 px-2 py-0.5 text-xs text-stone-950">
                  {collectedIds.length} / {ELDERS.length}
                </strong>
              </div>

              <div className="mt-[clamp(6px,1.5dvh,12px)] grid grid-cols-4 gap-1">
                {ELDERS.map((elder) => {
                  const collected = collectedSet.has(elder.id)
                  return (
                    <div
                      key={elder.id}
                      className={`grid aspect-square max-h-[7dvh] place-items-center transition ${
                        collected
                          ? 'drop-shadow-[0_0_4px_rgba(253,230,138,0.9)]'
                          : 'drop-shadow-[0_3px_3px_rgba(0,0,0,0.7)]'
                      }`}
                      title={`${elder.name}: ${collected ? 'following' : 'waiting'}`}
                    >
                      <Sprite portrait={elder.portrait} className="w-full" />
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="min-w-0 rounded-2xl border border-amber-100/10 bg-black/20 p-[clamp(8px,1.5dvh,16px)]">
              <div className="flex items-center gap-1.5 text-[clamp(10px,1.6dvh,14px)] font-black uppercase tracking-wider text-stone-100">
                <Footprints size={16} aria-hidden="true" />
                Move
              </div>
              <div className="mx-auto mt-[clamp(6px,1.5dvh,12px)] grid w-full max-w-[calc(clamp(30px,7dvh,56px)*3+12px)] grid-cols-3 gap-1.5 pb-1">
                <span />
                <MoveButton direction="up" icon={ArrowUp} onMove={movePlayer} />
                <span />
                <MoveButton direction="left" icon={ArrowLeft} onMove={movePlayer} />
                <MoveButton direction="down" icon={ArrowDown} onMove={movePlayer} />
                <MoveButton direction="right" icon={ArrowRight} onMove={movePlayer} />
              </div>
              <p className="mt-[clamp(6px,1dvh,10px)] text-center text-[clamp(9px,1.4dvh,12px)] leading-tight text-stone-100/60">
                D-pad, arrow keys, or WASD.
              </p>
            </section>

            <section className="col-span-2 rounded-2xl border border-amber-200/15 bg-amber-100/10 p-[clamp(8px,1.5dvh,16px)]">
              <div className="flex items-start gap-2">
                <Flag className="mt-0.5 shrink-0 text-amber-300" size={16} aria-hidden="true" />
                <p className="text-[clamp(10px,1.7dvh,14px)] leading-snug text-amber-50/85" aria-live="polite">
                  {message}
                </p>
              </div>
            </section>

          </aside>

          {status === 'ready' && (
            <div className="absolute inset-0 z-40 grid place-items-center rounded-2xl bg-cover bg-center p-[clamp(8px,2dvh,24px)]" style={{ backgroundImage: `linear-gradient(rgba(28,21,13,0.22), rgba(28,21,13,0.4)), url(${forestBackground})` }} role="dialog" aria-modal="true" aria-labelledby="m9b-start-title">
              <ForestPanel>
                <h2 id="m9b-start-title" className="text-[clamp(20px,4dvh,40px)] font-serif font-bold leading-tight text-amber-50">Gather the seven elders</h2>
                <GameInstructions />
                <p className="mx-auto mt-[clamp(8px,1.5dvh,16px)] max-w-xl text-[clamp(11px,1.7dvh,14px)] leading-snug text-stone-100/75">
                  Three hearts. Each timeout costs one heart; retry while you have hearts left.
                </p>
                <button
                  type="button"
                  onClick={startNewGame}
                  className="mt-[clamp(10px,2dvh,24px)] inline-flex items-center justify-center gap-3 rounded-2xl border border-amber-200/60 bg-gradient-to-b from-amber-200 to-amber-500 px-8 py-[clamp(8px,1.8dvh,16px)] text-base font-black text-stone-950 shadow-lg transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-100"
                >
                  <Play size={18} fill="currentColor" aria-hidden="true" />
                  Start Game
                </button>
              </ForestPanel>
            </div>
          )}

          {(status === 'won' || status === 'retry' || status === 'lost') && (
            <ResultOverlay
              status={status}
              livesRemaining={livesRemaining}
              collectedCount={collectedIds.length}
              onRestart={() => beginGame()}
              onContinue={continueGame}
              continueMessage={continueMessage}
            />
          )}
        </div>
      </section>
      <dialog
        ref={instructionsDialogRef}
        id="m9b-instructions"
        aria-labelledby="m9b-instructions-title"
        onCancel={() => setInstructionsOpen(false)}
        onClose={() => setInstructionsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setInstructionsOpen(false)
        }}
        className="fixed inset-0 m-auto w-[calc(100%-24px)] max-w-md overflow-hidden rounded-2xl border border-amber-200/40 bg-stone-950 p-[clamp(12px,2dvh,20px)] text-white shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="m9b-instructions-title" className="flex items-center gap-2 text-lg font-black text-amber-100">
            <CircleHelp size={20} aria-hidden="true" />
            How to play
          </h2>
          <button
            type="button"
            aria-label="Close instructions"
            onClick={() => setInstructionsOpen(false)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-amber-100/20 bg-white/5 text-amber-100 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <GameInstructions compact />
        <p className="mt-3 text-[clamp(11px,1.7dvh,14px)] leading-snug text-stone-100/75">
          Three hearts. Each timeout costs one heart; retry while you have hearts left.
        </p>
        {status === 'playing' && (
          <p className="mt-3 rounded-lg bg-amber-200/10 px-3 py-2 text-xs font-semibold text-amber-100">
            Game paused. Close this panel to resume.
          </p>
        )}
      </dialog>
    </main>
  )
}
