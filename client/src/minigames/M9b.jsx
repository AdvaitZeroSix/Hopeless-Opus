import { useCallback, useEffect, useMemo, useState } from 'react'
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

const BOARD_COLUMNS = 10
const BOARD_ROWS = 7
const GAME_DURATION_SECONDS = 60
const MAX_LIVES = 3

const START_POSITION = { x: 0, y: 0 }
const FINAL_POSITION = { x: 9, y: 6 }

const ELDERS = [
  { id: 'elder-1', name: 'Asha', avatar: '👵🏻', position: { x: 3, y: 0 } },
  { id: 'elder-2', name: 'Joseph', avatar: '👴🏽', position: { x: 8, y: 0 } },
  { id: 'elder-3', name: 'Meera', avatar: '👵🏽', position: { x: 6, y: 2 } },
  { id: 'elder-4', name: 'Harish', avatar: '👴🏻', position: { x: 0, y: 4 } },
  { id: 'elder-5', name: 'Fatima', avatar: '👵🏾', position: { x: 9, y: 4 } },
  { id: 'elder-6', name: 'David', avatar: '👴🏾', position: { x: 0, y: 6 } },
  { id: 'elder-7', name: 'Lakshmi', avatar: '👵🏼', position: { x: 6, y: 6 } },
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

function MoveButton({ direction, icon: Icon, onMove }) {
  return (
    <button
      type="button"
      onClick={() => onMove(direction)}
      aria-label={`Move ${direction}`}
      className="grid h-14 w-14 place-items-center rounded-2xl border border-amber-200/50 bg-amber-100 text-emerald-950 shadow-[0_6px_0_rgb(120_53_15),0_10px_24px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5 hover:bg-white active:translate-y-1 active:shadow-[0_2px_0_rgb(120_53_15)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-100"
    >
      <Icon size={28} strokeWidth={3} aria-hidden="true" />
    </button>
  )
}

function ResultOverlay({ status, livesRemaining, collectedCount, onRestart, onContinue, continueMessage }) {
  const won = status === 'won'
  const canRetry = status === 'retry'

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-emerald-950/85 p-4 backdrop-blur-sm sm:absolute sm:z-30">
      <section className="w-full max-w-md rounded-[2rem] border border-amber-200/30 bg-slate-950/95 p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-300 text-3xl shadow-[0_0_40px_rgba(252,211,77,0.35)]">
          {won ? '🎉' : '🌙'}
        </div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.3em] text-amber-300">
          {won ? 'Everyone is safe' : canRetry ? 'You lost a heart' : 'No hearts left'}
        </p>
        <h2 className="mt-2 text-3xl font-black text-white">
          {won ? 'You brought them home!' : canRetry ? 'Take another path and try again.' : 'You could not gather everyone in time.'}
        </h2>
        <p className="mt-3 text-sm leading-6 text-emerald-100/75">
          {won
            ? 'All seven elders reached the meeting place together.'
            : canRetry
              ? `${collectedCount} of 7 elders joined your group. You have ${livesRemaining} ${livesRemaining === 1 ? 'heart' : 'hearts'} left. Try again with a fresh one-minute timer.`
              : `${collectedCount} of 7 elders joined your group. The story will continue along the failure path.`}
        </p>

        {continueMessage && (
          <p className="mt-4 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-100" role="status">
            {continueMessage}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-3 font-bold text-white transition hover:bg-white/15"
          >
            <RotateCcw size={18} aria-hidden="true" />
            {canRetry ? 'Try Again' : 'Play Again'}
          </button>
          {!canRetry && (
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 py-3 font-black text-emerald-950 transition hover:bg-amber-200"
          >
            Continue
            <ArrowRight size={18} aria-hidden="true" />
          </button>
          )}
        </div>
      </section>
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
  const urgentTimer = status === 'playing' && timeRemaining <= 60

  return (
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,#365314_0%,#052e16_45%,#020617_100%)] px-3 py-5 text-white sm:px-6 lg:grid lg:place-items-center lg:py-8">
      <section className="mx-auto w-full max-w-7xl overflow-hidden rounded-[2rem] border border-lime-200/20 bg-emerald-950/80 shadow-[0_30px_90px_rgba(0,0,0,0.5)] backdrop-blur">
        <header className="flex flex-col gap-4 border-b border-white/10 bg-black/20 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.34em] text-amber-300">M9b · The Gathering Path</p>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">Bring every elder to safety</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex items-center gap-1.5 rounded-2xl border border-rose-200/30 bg-rose-300/10 px-3 py-3"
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
                  ? 'animate-pulse border-rose-300/70 bg-rose-500/20 text-rose-100'
                  : 'border-amber-200/30 bg-amber-300/10 text-amber-100'
              }`}
            >
              <Clock3 size={20} aria-hidden="true" />
              {formatTime(timeRemaining)}
            </div>
          </div>
        </header>

        <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-6">
          <div className="relative overflow-hidden rounded-3xl border-4 border-amber-950/70 bg-lime-800 p-1 shadow-[inset_0_0_45px_rgba(20,83,45,0.65),0_24px_60px_rgba(0,0,0,0.35)]">
            <div
              className="grid aspect-[10/7] w-full grid-cols-10 grid-rows-7 overflow-hidden rounded-2xl bg-lime-600"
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
                    className={`relative grid min-h-0 min-w-0 place-items-center border border-emerald-950/25 ${
                      (position.x + position.y) % 2 === 0 ? 'bg-lime-500/65' : 'bg-lime-400/55'
                    }`}
                  >
                    <span className="pointer-events-none absolute inset-1 rounded-lg border border-lime-100/10" />

                    {isFinal && (
                      <div className="absolute inset-1 grid place-items-center rounded-xl border-2 border-dashed border-amber-100 bg-amber-300/50 shadow-[inset_0_0_18px_rgba(146,64,14,0.45),0_0_18px_rgba(253,224,71,0.4)]" title="Final meeting place">
                        <Flag className="h-4 w-4 text-amber-950 sm:h-6 sm:w-6" fill="currentColor" aria-hidden="true" />
                      </div>
                    )}

                    {obstacle && (
                      <span
                        className="relative z-10 select-none text-[clamp(1rem,4vw,2.5rem)] drop-shadow-lg"
                        role="img"
                        aria-label={obstacle.label}
                      >
                        {obstacle.icon}
                      </span>
                    )}

                    {elder && (
                      <button
                        type="button"
                        onClick={() => collectElder(elder)}
                        aria-label={`Collect ${elder.name}${canCollect ? ', in reach' : ', move closer first'}`}
                        className={`relative z-20 grid aspect-square w-[72%] max-w-14 place-items-center rounded-full border-2 text-[clamp(0.9rem,3vw,1.8rem)] shadow-lg transition ${
                          canCollect
                            ? 'animate-pulse border-amber-100 bg-amber-300 ring-4 ring-amber-200/60 hover:scale-110'
                            : 'border-white/70 bg-rose-500 hover:scale-105'
                        }`}
                      >
                        <span aria-hidden="true">{elder.avatar}</span>
                      </button>
                    )}

                    {trailElder && !isPlayer && (
                      <div
                        className="relative z-20 grid aspect-square w-[68%] max-w-12 place-items-center rounded-full border-2 border-cyan-100 bg-cyan-500 text-[clamp(0.8rem,2.6vw,1.55rem)] shadow-[0_0_18px_rgba(34,211,238,0.65)]"
                        title={`${trailElder.name}, following`}
                      >
                        <span aria-hidden="true">{trailElder.avatar}</span>
                      </div>
                    )}

                    {isPlayer && (
                      <div className="relative z-30 grid aspect-square w-[75%] max-w-14 place-items-center rounded-full border-2 border-white bg-violet-600 text-[clamp(0.9rem,3vw,1.9rem)] shadow-[0_0_22px_rgba(196,181,253,0.9)]" title="You">
                        <span aria-hidden="true">🧑🏽</span>
                        <span className="absolute -bottom-2 rounded-full bg-slate-950 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wide text-white sm:text-[9px]">
                          You
                        </span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {status === 'ready' && (
              <div className="fixed inset-0 z-50 grid place-items-center bg-emerald-950/85 p-4 backdrop-blur-sm sm:absolute sm:z-30">
                <section className="w-full max-w-lg rounded-[2rem] border border-amber-200/30 bg-slate-950/95 p-6 text-center shadow-2xl sm:p-8">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-300 text-emerald-950">
                    <UsersRound size={31} strokeWidth={2.5} aria-hidden="true" />
                  </div>
                  <p className="mt-5 text-xs font-black uppercase tracking-[0.3em] text-amber-300">Your duty</p>
                  <h2 className="mt-2 text-3xl font-black text-white">Gather the seven elders</h2>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-emerald-100/75">
                    Choose your route carefully: several paths end in dead ends. Stand next to an elder and click them to add them to your chain, then reach the golden flag before one minute runs out.
                    {' '}You have three hearts. Each timed-out attempt costs one heart.
                  </p>
                  <button
                    type="button"
                    onClick={startNewGame}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-300 px-7 py-3 font-black text-emerald-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-200"
                  >
                    <Play size={18} fill="currentColor" aria-hidden="true" />
                    Start Game
                  </button>
                </section>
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
            <section className="rounded-3xl border border-white/10 bg-black/20 p-4">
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
                      className={`grid aspect-square place-items-center rounded-xl border text-lg transition ${
                        collected
                          ? 'border-cyan-200/60 bg-cyan-400/20 grayscale-0'
                          : 'border-white/10 bg-white/5 grayscale'
                      }`}
                      title={`${elder.name}: ${collected ? 'following' : 'waiting'}`}
                    >
                      <span aria-hidden="true">{elder.avatar}</span>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-white/10 bg-black/20 p-4">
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

            <section className="rounded-3xl border border-amber-200/15 bg-amber-200/10 p-4">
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
