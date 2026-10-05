import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clock3,
  Flag,
  Footprints,
  Heart,
  Play,
  RotateCcw,
  UsersRound,
} from 'lucide-react'
import forestBackground from '../assets/M9b/forest.png'
import spriteAtlas from '../assets/M9b/sprites.png'
import groundTexture from '../assets/M9b/ground.png'
import additionalElders from '../assets/M9b/additional-elders.png'
import playerPortrait from '../assets/M9b/player-reference.png'

const BOARD_COLUMNS = 10
const BOARD_ROWS = 7
const GAME_DURATION_SECONDS = 35
const MAX_LIVES = 3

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

const SPRITE_INDEX = { '🪵': 4, '🌿': 5, '🪨': 6, '🌳': 7 }
const SPRITE_FRAMES = [
  '0 110 313 505', '313 110 313 505', '626 110 313 505', '939 110 315 505',
  '0 735 313 365', '313 700 313 400', '626 730 313 365', '939 630 315 485',
]

// Every elder has a unique portrait, reused on the board, in the chain, and in the roster.
const ELDER_PORTRAITS = [
  { source: spriteAtlas, frame: SPRITE_FRAMES[0], size: 1254 },
  { source: spriteAtlas, frame: SPRITE_FRAMES[2], size: 1254 },
  { source: additionalElders, frame: '500 0 500 500', size: 1000 },
  { source: spriteAtlas, frame: SPRITE_FRAMES[1], size: 1254 },
  { source: additionalElders, frame: '500 500 500 500', size: 1000 },
  { source: additionalElders, frame: '0 0 500 500', size: 1000 },
  { source: additionalElders, frame: '0 500 500 500', size: 1000 },
]

function Sprite({ avatar, portrait, className = '' }) {
  const { source, frame, size } = portrait === undefined
    ? { source: spriteAtlas, frame: SPRITE_FRAMES[SPRITE_INDEX[avatar]], size: 1254 }
    : ELDER_PORTRAITS[portrait]
  const clipId = useId()
  const [x, y, width, height] = frame.split(' ')
  return (
    <svg className={`pointer-events-none block aspect-square overflow-hidden ${className}`} viewBox={frame} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs><clipPath id={clipId}><rect x={x} y={y} width={width} height={height} /></clipPath></defs>
      <image href={source} width={size} height={size} clipPath={`url(#${clipId})`} />
    </svg>
  )
}

function ForestPanel({ children, className = '' }) {
  return (
    <section
      className={`relative isolate w-full max-w-3xl overflow-hidden rounded-[2rem] border border-yellow-300/65 bg-emerald-950 px-6 py-9 text-center shadow-[0_20px_60px_rgba(0,0,0,0.6)] sm:px-10 sm:py-12 ${className}`}
      style={{ backgroundImage: `linear-gradient(180deg, rgba(2,24,15,0.65), rgba(2,18,12,0.96)), url(${forestBackground})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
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
      className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-yellow-100/60 bg-gradient-to-b from-yellow-200 to-amber-300 text-emerald-950 shadow-[0_6px_0_#92551c,0_10px_24px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-1 active:shadow-[0_2px_0_#92551c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100 sm:h-16 sm:w-16"
    >
      <Icon size={28} strokeWidth={3} aria-hidden="true" />
    </button>
  )
}

function ResultOverlay({ status, livesRemaining, collectedCount, onRestart, onContinue, continueMessage }) {
  const won = status === 'won'
  const canRetry = status === 'retry'

  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-emerald-950/25 p-3 backdrop-blur-md sm:p-8" role="dialog" aria-modal="true" aria-labelledby="m9b-result-title">
      <ForestPanel>
        <h2 id="m9b-result-title" className={`text-2xl font-black leading-tight text-white sm:text-4xl ${won ? 'lg:text-6xl' : 'lg:text-5xl'}`}>
          {won ? 'You brought them home!' : canRetry ? 'Take another path and try again.' : 'You could not gather everyone in time.'}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-emerald-100/75 sm:text-lg">
          {won
            ? 'All seven elders reached the meeting place together.'
            : canRetry
              ? `${collectedCount} of 7 elders joined your group. You have ${livesRemaining} ${livesRemaining === 1 ? 'heart' : 'hearts'} left. Try again with a fresh 35-second timer.`
              : `${collectedCount} of 7 elders joined your group. The story will continue along the failure path.`}
        </p>

        {continueMessage && (
          <p className="mt-4 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-100" role="status">
            {continueMessage}
          </p>
        )}

        <div className="mx-auto mt-7 flex max-w-lg flex-col gap-3 sm:mt-9">
          {!won && (
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-3 rounded-2xl border border-yellow-300/60 bg-yellow-100/10 px-5 py-3 text-lg font-bold text-white transition hover:bg-yellow-100/20 sm:py-4 sm:text-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-200"
          >
            <RotateCcw size={18} aria-hidden="true" />
            {canRetry ? 'Try Again' : 'Play Again'}
          </button>
          )}
          {!canRetry && (
          <button
            type="button"
            onClick={onContinue}
            className="mx-auto inline-flex w-full max-w-xs items-center justify-center gap-3 rounded-2xl border border-yellow-200/60 bg-gradient-to-b from-yellow-300 to-amber-300 px-5 py-3 text-lg font-black text-emerald-950 transition hover:brightness-110 sm:py-4 sm:text-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-200"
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

export default function M9b({ onComplete }) {
  const [status, setStatus] = useState('ready')
  const [livesRemaining, setLivesRemaining] = useState(MAX_LIVES)
  const [playerPosition, setPlayerPosition] = useState(START_POSITION)
  const [collectedIds, setCollectedIds] = useState([])
  const [trailPositions, setTrailPositions] = useState([])
  const [timeRemaining, setTimeRemaining] = useState(GAME_DURATION_SECONDS)
  const [message, setMessage] = useState('Press Start Game when you are ready.')
  const [continueMessage, setContinueMessage] = useState('')

  const collectedSet = useMemo(() => new Set(collectedIds), [collectedIds])

  useEffect(() => {
    const previousTitle = document.title
    document.title = 'M9b — The Gathering Path'
    return () => {
      document.title = previousTitle
    }
  }, [])

  const beginGame = useCallback(() => {
    setPlayerPosition(START_POSITION)
    setCollectedIds([])
    setTrailPositions([])
    setTimeRemaining(GAME_DURATION_SECONDS)
    setMessage('Find an elder, stand beside them, then click their portrait.')
    setContinueMessage('')
    setStatus('playing')
  }, [])

  const startNewGame = () => {
    setLivesRemaining(MAX_LIVES)
    beginGame()
  }

  useEffect(() => {
    if (status !== 'playing') return undefined

    const timeoutId = window.setTimeout(() => {
      if (timeRemaining <= 1) {
        const nextLives = Math.max(0, livesRemaining - 1)
        setTimeRemaining(0)
        setLivesRemaining(nextLives)
        setStatus(nextLives > 0 ? 'retry' : 'lost')
        setMessage('Time ran out before everyone reached the meeting place.')
      } else {
        setTimeRemaining(timeRemaining - 1)
      }
    }, 1000)

    return () => window.clearTimeout(timeoutId)
  }, [status, timeRemaining, livesRemaining])

  const movePlayer = useCallback(
    (direction) => {
      if (status !== 'playing') return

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
        setMessage('The edge of the garden blocks that path.')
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
          setStatus('won')
          setMessage('Everyone made it to the meeting place!')
        } else {
          setMessage(`${ELDERS.length - collectedIds.length} elders are still waiting for you.`)
        }
      } else {
        setMessage('Keep moving. Nearby elders glow when they can be collected.')
      }
    },
    [collectedIds.length, collectedSet, playerPosition, status],
  )

  useEffect(() => {
    const handleKeyDown = (event) => {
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
  }, [movePlayer])

  const collectElder = (elder) => {
    if (status !== 'playing' || collectedSet.has(elder.id)) return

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
        ? 'Everyone is together. Lead the group to the golden meeting place!'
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

  const filledTimerSegments = Math.ceil(
    (timeRemaining * 10) / GAME_DURATION_SECONDS,
  )
  const urgentTimer = status === 'playing' && timeRemaining <= 15

  return (
    <main
      className="min-h-screen overflow-x-hidden bg-emerald-950 bg-cover bg-center bg-fixed px-3 py-5 text-white sm:px-6 lg:grid lg:place-items-center lg:px-10 lg:py-8"
      style={{ backgroundImage: `linear-gradient(rgba(3,22,12,0.12), rgba(3,22,12,0.3)), url(${forestBackground})` }}
    >
      <section className="mx-auto w-full max-w-[1460px] overflow-hidden rounded-[2rem] border border-yellow-100/25 bg-emerald-950/80 shadow-[0_30px_90px_rgba(0,0,0,0.5)] backdrop-blur-sm">
        <header className="flex flex-col gap-4 border-b border-yellow-100/10 bg-black/15 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 lg:py-6">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.34em] text-amber-300">M9b · The Gathering Path</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Bring every elder to safety</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex items-center gap-2 rounded-2xl border border-yellow-100/25 bg-white/10 px-4 py-3"
              role="status"
              aria-label={`${livesRemaining} of ${MAX_LIVES} lives remaining`}
            >
              {Array.from({ length: MAX_LIVES }, (_, index) => (
                <Heart
                  key={index}
                  size={22}
                  fill={index < livesRemaining ? 'currentColor' : 'none'}
                  className={index < livesRemaining ? 'text-rose-400' : 'text-white/25'}
                  aria-hidden="true"
                />
              ))}
            </div>
            <div
              className={`flex min-w-32 items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xl font-black tabular-nums ${
                urgentTimer
                  ? 'motion-safe:animate-pulse border-rose-300/50 bg-rose-500/10 text-rose-100'
                  : 'border-yellow-200/30 bg-yellow-200/10 text-yellow-100'
              }`}
            >
              <Clock3 size={20} aria-hidden="true" />
              {formatTime(timeRemaining)}
            </div>
          </div>
        </header>

        <div className="grid items-start gap-5 p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-6 lg:p-6">
          <div className="relative overflow-hidden rounded-3xl border-[3px] border-yellow-700/70 bg-emerald-950 p-1 shadow-[inset_0_0_0_2px_rgba(253,224,71,0.18),0_24px_60px_rgba(0,0,0,0.35)]">
            <div
              className="grid aspect-[10/11] w-full grid-cols-10 grid-rows-7 gap-[2px] overflow-hidden rounded-2xl bg-emerald-950 sm:aspect-[10/7]"
              role="grid"
              aria-label="Garden rescue board"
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
                    className={`relative grid min-h-0 min-w-0 place-items-center overflow-hidden rounded-[4px] border border-yellow-200/20 bg-cover shadow-[inset_0_0_14px_rgba(9,35,12,0.55)] ${
                      (position.x + position.y) % 2 === 0 ? 'bg-lime-900' : 'bg-lime-800'
                    }`}
                    style={{ backgroundImage: `linear-gradient(rgba(39,65,14,${index % 3 === 0 ? '0.1' : '0.3'}), rgba(14,40,14,0.25)), url(${groundTexture})`, backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) % 2 ? '100%' : '0%'}` }}
                  >

                    {isFinal && (
                      <div className="absolute inset-1 grid place-items-center rounded-xl border-2 border-dashed border-yellow-100 bg-yellow-300/65 shadow-[inset_0_0_18px_rgba(146,64,14,0.45),0_0_18px_rgba(253,224,71,0.5)]" title="Final meeting place">
                        <Flag className="h-4 w-4 text-amber-950 sm:h-6 sm:w-6" fill="currentColor" aria-hidden="true" />
                      </div>
                    )}

                    {obstacle && (
                      <span
                        className="relative z-10 block w-[92%] max-w-24 select-none drop-shadow-lg"
                        role="img"
                        aria-label={obstacle.label}
                      >
                        <Sprite avatar={obstacle.icon} />
                      </span>
                    )}

                    {elder && (
                      <button
                        type="button"
                        onClick={() => collectElder(elder)}
                        aria-label={`Collect ${elder.name}${canCollect ? ', in reach' : ', move closer first'}`}
                        className={`relative z-20 grid aspect-square w-[94%] max-w-24 place-items-center rounded-xl transition focus-visible:outline-2 focus-visible:outline-yellow-200 ${
                          canCollect
                            ? 'bg-yellow-200/10 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)] ring-2 ring-yellow-200/80 hover:scale-105'
                            : 'drop-shadow-lg hover:scale-105'
                        }`}
                      >
                        <Sprite portrait={elder.portrait} className="w-full" />
                      </button>
                    )}

                    {trailElder && !isPlayer && (
                      <div
                        className="relative z-20 grid aspect-square w-[85%] max-w-24 place-items-center rounded-xl bg-cyan-300/10 drop-shadow-[0_0_6px_rgba(103,232,249,0.65)]"
                        title={`${trailElder.name}, following`}
                      >
                        <Sprite portrait={trailElder.portrait} className="w-full" />
                      </div>
                    )}

                    {isPlayer && (
                      <div className="relative z-30 grid aspect-square w-[94%] max-w-24 place-items-center drop-shadow-[0_3px_6px_rgba(0,0,0,0.5)]" title="You">
                        <img src={playerPortrait} alt="" aria-hidden="true" draggable="false" className="pointer-events-none block aspect-square w-full select-none object-contain" />
                        <span className="absolute -bottom-0.5 rounded-full bg-emerald-950/90 px-1.5 py-0.5 text-[6px] font-black uppercase tracking-wide text-yellow-100 sm:text-[8px]">
                          You
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {status === 'ready' && (
              <div className="absolute inset-0 z-40 grid place-items-center bg-cover bg-center p-3 sm:p-8" style={{ backgroundImage: `linear-gradient(rgba(8,30,12,0.25), rgba(8,30,12,0.35)), url(${forestBackground})` }} role="dialog" aria-modal="true" aria-labelledby="m9b-start-title">
                <ForestPanel className="max-h-full overflow-y-auto">
                  <h2 id="m9b-start-title" className="text-2xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">Gather the seven elders</h2>
                  <ol className="mx-auto mt-5 max-w-xl space-y-3 text-left text-sm leading-relaxed text-emerald-100/85 sm:text-base">
                    <li className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-yellow-300/15 font-bold text-yellow-200" aria-hidden="true">1</span>
                      <span><strong className="text-white">Move around the board</strong> using the arrow keys, WASD, or the on-screen D-pad. Avoid obstacles and dead ends.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-yellow-300/15 font-bold text-yellow-200" aria-hidden="true">2</span>
                      <span><strong className="text-white">Stop on a square directly beside an elder</strong> — above, below, left, or right. Diagonal squares do not count.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-yellow-300/15 font-bold text-yellow-200" aria-hidden="true">3</span>
                      <span><strong className="text-yellow-200">Then click or tap the elder’s glowing portrait</strong> to collect them. They join your chain and follow you. Walking beside them does not collect them automatically.</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-yellow-300/15 font-bold text-yellow-200" aria-hidden="true">4</span>
                      <span><strong className="text-white">Collect all seven elders, then lead them to the golden flag</strong> before the 35-second timer runs out. Your player must enter the flag square to win.</span>
                    </li>
                  </ol>
                  <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-emerald-100/75">
                    You have three hearts. Each timeout costs one heart. Try again while you have hearts left.
                  </p>
                  <button
                    type="button"
                    onClick={startNewGame}
                    className="mt-6 inline-flex items-center justify-center gap-3 rounded-2xl border border-yellow-200/60 bg-gradient-to-b from-yellow-300 to-amber-300 px-8 py-3 text-lg font-black text-emerald-950 shadow-lg transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yellow-100 sm:mt-8 sm:min-w-64 sm:py-4 sm:text-xl"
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
                onRestart={status === 'retry' ? beginGame : startNewGame}
                onContinue={continueGame}
                continueMessage={continueMessage}
              />
            )}
          </div>

          <aside className="flex flex-col gap-4">
            <section className="rounded-3xl border border-yellow-100/10 bg-black/20 p-4 lg:min-h-48">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-emerald-100">
                  <UsersRound size={18} aria-hidden="true" />
                  Group
                </span>
                <strong className="rounded-full bg-cyan-300 px-3 py-1 text-sm text-emerald-950">
                  {collectedIds.length} / {ELDERS.length}
                </strong>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 lg:grid-cols-4">
                {ELDERS.map((elder) => {
                  const collected = collectedSet.has(elder.id)
                  return (
                    <div
                      key={elder.id}
                      className={`grid aspect-square place-items-center overflow-hidden rounded-xl border transition ${
                        collected
                          ? 'border-cyan-200/60 bg-cyan-400/20'
                          : 'border-white/5 bg-emerald-100/10'
                      }`}
                      title={`${elder.name}: ${collected ? 'following' : 'waiting'}`}
                    >
                      <Sprite portrait={elder.portrait} className="w-full" />
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-yellow-100/10 bg-black/20 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-sm font-black uppercase tracking-wider text-emerald-100">
                <Footprints size={18} aria-hidden="true" />
                Move
              </div>
              <div className="mx-auto mt-4 grid w-fit grid-cols-3 gap-2">
                <span />
                <MoveButton direction="up" icon={ArrowUp} onMove={movePlayer} />
                <span />
                <MoveButton direction="left" icon={ArrowLeft} onMove={movePlayer} />
                <MoveButton direction="down" icon={ArrowDown} onMove={movePlayer} />
                <MoveButton direction="right" icon={ArrowRight} onMove={movePlayer} />
              </div>
              <p className="mt-4 text-center text-xs leading-5 text-emerald-100/60">
                Use this D-pad, arrow keys, or WASD.
              </p>
            </section>

            <section className="rounded-3xl border border-yellow-200/15 bg-yellow-100/10 p-4">
              <div className="flex items-start gap-3">
                <Flag className="mt-0.5 shrink-0 text-amber-300" size={20} aria-hidden="true" />
                <p className="text-sm leading-6 text-amber-50/85" aria-live="polite">
                  {message}
                </p>
              </div>
            </section>

            <div className="flex gap-1.5" aria-label="Time remaining">
              {Array.from({ length: 10 }, (_, index) => (
                <span
                  key={index}
                  className={`h-2 flex-1 rounded-full transition-colors ${
                    index < filledTimerSegments
                      ? urgentTimer
                        ? 'bg-rose-400'
                        : 'bg-amber-300'
                      : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </aside>
        </div>
      </section>
    </main>
  )
}
