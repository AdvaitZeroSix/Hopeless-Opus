import { useEffect, useMemo, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { beginMinigame } from '../lib/beginMinigame.js'


import { M16_ASSETS } from './minigameAssets.js'

const {
  startScreen: START_SCREEN_IMAGE,
  background: BACKGROUND_IMAGE,
  wallTextureH: WALL_TEXTURE_H,
  wallTextureV: WALL_TEXTURE_V,
  loseVideo: LOSE_VIDEO,
} = M16_ASSETS

const TIMER_SECONDS = 5 * 60
const STORAGE_KEY = 'm16_walls_session'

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

// Grid geometry: every wall is a unit-length segment anchored at an integer
// grid point, described as {o: 'H' | 'V', x, y}. A horizontal wall at (x, y)
// spans from (x, y) to (x + 1, y); a vertical wall spans (x, y) to (x, y + 1).

const keyOf = ({ o, x, y }) => `${o}:${x},${y}`

const LEVELS = [
  {
    title: 'Two barriers stray from their place, \nTwo squares emerge in their space.',
    cols: 3,
    rows: 2,
    movesAllowed: 2,
    allowHorizontalReflection: true,
    initial: [
      { o: 'H', x: 1, y: 0 },
      { o: 'V', x: 1, y: 0 },
      { o: 'V', x: 2, y: 0 },
      { o: 'H', x: 1, y: 1 },
      { o: 'H', x: 0, y: 1 },
      { o: 'H', x: 2, y: 1 },
      { o: 'V', x: 1, y: 1 },
      { o: 'V', x: 2, y: 1 },
    ],
    target: [
      { o: 'H', x: 1, y: 0 },
      { o: 'V', x: 1, y: 0 },
      { o: 'V', x: 2, y: 0 },
      { o: 'H', x: 1, y: 1 },
      { o: 'H', x: 2, y: 1 },
      { o: 'V', x: 2, y: 1 },
      { o: 'H', x: 2, y: 2 },
      { o: 'V', x: 3, y: 1 },
    ],
  },
  {
    // Full grid: two complete vertical walls (x=1, x=2) and two complete
    // horizontal walls (y=1, y=2), each overrunning the crossing by one unit
    // on either end. The only pre-formed square is the centre cell.
    title: 'Three walls wander, the pattern transforms, \nThree hidden boxes take their forms ',
    cols: 3,
    rows: 3,
    movesAllowed: 3,
    initial: [
      { o: 'V', x: 1, y: 0 },
      { o: 'V', x: 1, y: 1 },
      { o: 'V', x: 1, y: 2 },
      { o: 'V', x: 2, y: 0 },
      { o: 'V', x: 2, y: 1 },
      { o: 'V', x: 2, y: 2 },
      { o: 'H', x: 0, y: 1 },
      { o: 'H', x: 1, y: 1 },
      { o: 'H', x: 2, y: 1 },
      { o: 'H', x: 0, y: 2 },
      { o: 'H', x: 1, y: 2 },
      { o: 'H', x: 2, y: 2 },
    ],
    requiredSquares: 3,
  },
]


// Count all closed squares, including larger squares made of multiple walls.
function analyzeSquares(level, occupied) {
  let count = 0
  const usedWalls = new Set()
  for (let size = 1; size <= Math.min(level.cols, level.rows); size += 1) {
    for (let x = 0; x + size <= level.cols; x += 1) {
      for (let y = 0; y + size <= level.rows; y += 1) {
        let closed = true
        for (let offset = 0; offset < size; offset += 1) {
          if (!occupied.has(keyOf({ o: 'H', x: x + offset, y })) ||
              !occupied.has(keyOf({ o: 'H', x: x + offset, y: y + size })) ||
              !occupied.has(keyOf({ o: 'V', x, y: y + offset })) ||
              !occupied.has(keyOf({ o: 'V', x: x + size, y: y + offset }))) {
            closed = false
            break
          }
        }
        if (closed) {
          count += 1
          for (let offset = 0; offset < size; offset += 1) {
            usedWalls.add(keyOf({ o: 'H', x: x + offset, y }))
            usedWalls.add(keyOf({ o: 'H', x: x + offset, y: y + size }))
            usedWalls.add(keyOf({ o: 'V', x, y: y + offset }))
            usedWalls.add(keyOf({ o: 'V', x: x + size, y: y + offset }))
          }
        }
      }
    }
  }
  return { count, usedWalls }
}

function isSolvedLayout(level, segments) {
  const actual = new Set(segments.map(keyOf))
  if (segments.length !== level.initial.length || actual.size !== segments.length) return false
  if (!segments.every(({ o, x, y }) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 &&
    (o === 'H' ? x < level.cols && y <= level.rows : o === 'V' && x <= level.cols && y < level.rows))) return false
  if (level.requiredSquares) {
    const { count, usedWalls } = analyzeSquares(level, actual)
    return count === level.requiredSquares && usedWalls.size === actual.size
  }
  const matches = (target) => target.every(segment => actual.has(keyOf(segment)))
  return matches(level.target) || Boolean(level.allowHorizontalReflection && matches(
    level.target.map(segment => ({
      ...segment,
      x: level.cols - segment.x - (segment.o === 'H' ? 1 : 0),
    })),
  ))
}

const UNIT = 130
const THICK = 20
const PAD = 40

const px = (x) => PAD + x * UNIT
const py = (y) => PAD + y * UNIT

const buildSegments = (level) =>
  level.initial.map((seg, index) => ({
    id: `w${index}`,
    ...seg,
  }))

function generateSlots(level) {
  const slots = []

  for (let x = 0; x < level.cols; x += 1) {
    for (let y = 0; y <= level.rows; y += 1) {
      slots.push({ o: 'H', x, y })
    }
  }

  for (let x = 0; x <= level.cols; x += 1) {
    for (let y = 0; y < level.rows; y += 1) {
      slots.push({ o: 'V', x, y })
    }
  }

  return slots
}

function countSquares(level, occupiedKeys) {
  const complete = new Set()

  for (let cx = 0; cx < level.cols; cx += 1) {
    for (let cy = 0; cy < level.rows; cy += 1) {
      const top = keyOf({ o: 'H', x: cx, y: cy })
      const bottom = keyOf({ o: 'H', x: cx, y: cy + 1 })
      const left = keyOf({ o: 'V', x: cx, y: cy })
      const right = keyOf({ o: 'V', x: cx + 1, y: cy })

      if (
        occupiedKeys.has(top) &&
        occupiedKeys.has(bottom) &&
        occupiedKeys.has(left) &&
        occupiedKeys.has(right)
      ) {
        complete.add(`${cx},${cy}`)
      }
    }
  }

  return complete
}

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60,
  ).padStart(2, '0')}`

function CompletedCell({ x, y, glowing }) {
  return (
    <div
      className={[
        'pointer-events-none absolute rounded-[2px] transition-all duration-500',
        'bg-[radial-gradient(circle,rgba(228,194,124,0.25),transparent_72%)]',
        glowing
          ? 'shadow-[inset_0_0_26px_rgba(228,194,124,0.95)]'
          : 'shadow-[inset_0_0_14px_rgba(228,194,124,0.5)]',
      ].join(' ')}
      style={{
        left: px(x) + THICK / 2,
        top: py(y) + THICK / 2,
        width: UNIT - THICK,
        height: UNIT - THICK,
      }}
    />
  )
}

function M16({ globalTimer = null, onSolved, onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || 'MG16'
  const [levelIndex, setLevelIndex] = useState(0)
  const [segments, setSegments] = useState(() =>
    buildSegments(LEVELS[0]),
  )
  const [selectedId, setSelectedId] = useState(null)
  const [movesUsed, setMovesUsed] = useState(0)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [introPhase, setIntroPhase] = useState('instructions')
  const [hasStarted, setHasStarted] = useState(false)
  const [timerDurationSeconds, setTimerDurationSeconds] = useState(
    session?.timerSeconds || TIMER_SECONDS,
  )
  const [secondsRemaining, setSecondsRemaining] = useState(
    session?.timerSeconds || TIMER_SECONDS,
  )
  const [levelSolved, setLevelSolved] = useState(false)
  const [complete, setComplete] = useState(false)
  const [continueRequested, setContinueRequested] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retriesUsed, setRetriesUsed] = useState(
    session?.retries ?? 0,
  )
  const [message, setMessage] = useState('')

  const gameRef = useRef(null)
  const boardRef = useRef(null)
  const [boardScale, setBoardScale] = useState(1)
  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(false)

  const level = LEVELS[levelIndex]
  const movesLeft = Math.max(0, level.movesAllowed - movesUsed)

  const timeUp = hasStarted && secondsRemaining === 0
  const canRetry = failed && !complete && !timeUp
  const finalGameOver = timeUp && !complete

  const locked =
    !hasStarted || complete || failed || timeUp || levelSolved

  const outcome = useMemo(() => {
    if (complete) {
      return { won: true, retries: retriesUsed, timeTakenSeconds: timerDurationSeconds - secondsRemaining }
    }
    if (finalGameOver) {
      return { won: false, retries: retriesUsed, timeTakenSeconds: timerDurationSeconds }
    }
    return null
  }, [complete, finalGameOver, retriesUsed, secondsRemaining, timerDurationSeconds])

  // Keep the solved board visible until the player chooses to continue.
  useMinigameOutcome(
    complete && !continueRequested ? null : outcome,
    onComplete,
    complete ? 0 : 3500,
  )

  // Sync authoritative session once (StrictMode-safe): timer from startedAt,
  // retries from server, board from sessionStorage. Skips intro on reload.
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`)
        if (!data?.game) return
        const game = data.game
        const duration = game.timerSeconds || data.rules?.timerSeconds || TIMER_SECONDS
        setTimerDurationSeconds(duration)
        if (game.retries !== undefined) setRetriesUsed(game.retries)

        if (game.completed) {
          clearLocalSession()
          setHasStarted(true)
          if (game.won) {
            setComplete(true)
          } else {
            handleLoseRef.current = true
            setSecondsRemaining(0)
          }
          return
        }

        // The loader's session only allocates; begunAt (Start pressed) or a
        // saved board marks a returning player. Otherwise keep the briefing up.
        if (game.startedAt && (game.begunAt || loadLocalSession())) {
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
          )
          const remaining = Math.max(0, duration - elapsed)
          setSecondsRemaining(remaining)

          if (remaining <= 0) {
            clearLocalSession()
            setHasStarted(true)
          } else {
            const saved = loadLocalSession()
            if (saved) {
              if (typeof saved.levelIndex === 'number' && LEVELS[saved.levelIndex]) {
                setLevelIndex(saved.levelIndex)
                setSegments(
                  Array.isArray(saved.segments) && saved.segments.length > 0
                    ? saved.segments
                    : buildSegments(LEVELS[saved.levelIndex]),
                )
                if (typeof saved.movesUsed === 'number') setMovesUsed(saved.movesUsed)
                if (typeof saved.levelSolved === 'boolean') setLevelSolved(saved.levelSolved)
              }
            }
            // Backend says started -> never show briefing/start screen again
            setHasStarted(true)
          }
        }
      } catch (err) {
        console.warn('Could not sync minigame status from server:', err)
      }
    }

    syncSession()
  }, [minigameId])

  // Persist board locally (timer stays server-authoritative via startedAt)
  useEffect(() => {
    if (!hasStarted || complete || finalGameOver) return
    saveLocalSession({ levelIndex, segments, movesUsed, levelSolved })
  }, [hasStarted, complete, finalGameOver, levelIndex, segments, movesUsed, levelSolved])

  useEffect(() => {
    if (!hasStarted || complete || finalGameOver) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [hasStarted, complete, finalGameOver])

  // Record loss once when the clock hits zero
  useEffect(() => {
    if (!finalGameOver || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()
    api
      .post('/minigames/complete', { minigameId, won: false, retries: retriesUsed })
      .catch((err) => {
        console.warn('Could not record loss on server:', err)
      })
  }, [finalGameOver, minigameId, retriesUsed])

  useEffect(() => {
    if (!instructionsOpen) {
      return undefined
    }

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setInstructionsOpen(false)
      }
    }

    window.addEventListener('keydown', closeOnEscape)

    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [instructionsOpen])

  const occupiedKeys = useMemo(
    () => new Set(segments.map(keyOf)),
    [segments],
  )

  const completeCells = useMemo(
    () => countSquares(level, occupiedKeys),
    [level, occupiedKeys],
  )

  const emptySlots = useMemo(
    () =>
      generateSlots(level).filter(
        (slot) => !occupiedKeys.has(keyOf(slot)),
      ),
    [level, occupiedKeys],
  )

  // A level resolves the instant it's solved, or the instant the move
  // budget runs dry without a solve — checked right after each move rather
  // than reactively, since placeWall is the only place segments change.
  const resolveAfterMove = (nextSegments, nextMovesUsed) => {
    const solved = isSolvedLayout(level, nextSegments)

    if (solved) {
      setLevelSolved(true)

      if (levelIndex < LEVELS.length - 1) {
        setMessage('The wall aligns. Onward to the next chamber.')
      } else {
        handleWin()
      }

      return
    }

    if (nextMovesUsed >= level.movesAllowed) {
      setFailed(true)
      setMessage('No walls left to shift. The mechanism jams.')
    }
  }

  const handleWin = async () => {
    clearLocalSession()
    try {
      await api.post('/minigames/complete', {
        minigameId,
        won: true,
        retries: retriesUsed,
      })
    } catch (err) {
      console.warn('Could not record win on server:', err)
    }
    setComplete(true)
    setMessage('Every square locks true. The gate rumbles open!')
  }

  const recordRetry = async () => {
    let nextRetries = retriesUsed + 1
    setRetriesUsed(nextRetries)
    try {
      const { data } = await api.post('/minigames/retry-reset', {
        minigameId,
        deductLife: false,
      })
      if (data?.retries !== undefined) {
        nextRetries = data.retries
        setRetriesUsed(data.retries)
      }
      onSessionUpdate?.({ retries: nextRetries })
    } catch (err) {
      console.warn('Could not record retry on server:', err)
    }
  }

  const startGame = async () => {
    let duration = timerDurationSeconds
    // Starts the server clock now (once per session), so the countdown and the
    // elapsed-time score exclude the time spent on the briefing.
    const game = await beginMinigame(minigameId)
    if (game) {
      if (game.timerSeconds) {
        duration = game.timerSeconds
        setTimerDurationSeconds(duration)
      }
      if (game.retries !== undefined) setRetriesUsed(game.retries)
      // Resumed session: restore remaining time + board, skip briefing
      if (game.startedAt) {
        const elapsed = Math.max(
          0,
          Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
        )
        setSecondsRemaining(Math.max(0, duration - elapsed))
        const saved = loadLocalSession()
        if (saved) {
          if (typeof saved.levelIndex === 'number' && LEVELS[saved.levelIndex]) {
            setLevelIndex(saved.levelIndex)
            setSegments(
              Array.isArray(saved.segments) && saved.segments.length > 0
                ? saved.segments
                : buildSegments(LEVELS[saved.levelIndex]),
            )
            if (typeof saved.movesUsed === 'number') setMovesUsed(saved.movesUsed)
            if (typeof saved.levelSolved === 'boolean') setLevelSolved(saved.levelSolved)
          }
          setHasStarted(true)
          onSessionUpdate?.(game)
          return
        }
      }
      onSessionUpdate?.(game)
    }

    setSecondsRemaining(duration)
    setHasStarted(true)
    saveLocalSession({ levelIndex: 0, segments: buildSegments(LEVELS[0]), movesUsed: 0, levelSolved: false })
  }

  const loadLevel = (index) => {
    setLevelIndex(index)
    setSegments(buildSegments(LEVELS[index]))
    setSelectedId(null)
    setMovesUsed(0)
    setLevelSolved(false)
    setMessage('')
  }

  const handlePlayAgain = () => {
    recordRetry()
    setFailed(false)
    loadLevel(levelIndex)
  }

  const selectWall = (id) => {
    if (locked) return
    setSelectedId((current) => (current === id ? null : id))
  }

  const placeWall = (slot) => {
    if (locked || !selectedId || movesLeft === 0) return

    const nextSegments = segments.map((seg) =>
      seg.id === selectedId ? { ...seg, ...slot } : seg,
    )
    const nextMovesUsed = movesUsed + 1

    setSegments(nextSegments)
    setSelectedId(null)
    setMovesUsed(nextMovesUsed)
    resolveAfterMove(nextSegments, nextMovesUsed)
  }

  const handleNext = () => {
    loadLevel(levelIndex + 1)
  }

  useEffect(() => {
    if (complete) {
      onSolved?.({ levelIndex })
    }
    // Fire once, the moment the final level is solved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complete])

  const width = PAD * 2 + level.cols * UNIT
  const height = PAD * 2 + level.rows * UNIT

  useEffect(() => {
    const resizeBoard = () => {
      const game = gameRef.current
      const board = boardRef.current
      if (!game || !board) return
      // The sandbox toolbar remains accessible; standalone play uses the whole viewport.
      game.style.setProperty('--m16-top', `${Math.max(0, game.getBoundingClientRect().top)}px`)
      setBoardScale(Math.min((board.clientWidth - 32) / width, (board.clientHeight - 32) / height, 1.65))
    }
    const observer = new ResizeObserver(resizeBoard)
    observer.observe(boardRef.current)
    window.addEventListener('resize', resizeBoard)
    resizeBoard()
    return () => { observer.disconnect(); window.removeEventListener('resize', resizeBoard) }
  }, [width, height])

  return (
    <main
      ref={gameRef}
      className="m16-game relative h-[calc(100dvh-var(--m16-top,0px))] min-h-0 overflow-hidden bg-[#0b0704] font-serif text-[#f2d59a]
        [&_.m16-chamber]:flex [&_.m16-chamber]:flex-col [&_.m16-chamber]:w-full [&_.m16-chamber]:max-w-none [&_.m16-chamber]:h-full [&_.m16-chamber]:p-[clamp(10px,1.5vw,22px)] [&_.m16-chamber]:gap-[clamp(8px,1.5vh,16px)] [&_.m16-chamber]:rounded-none
        [&_.m16-toolbar]:flex-none [&_.m16-toolbar]:m-0 [&_.m16-toolbar]:px-3 [&_.m16-toolbar]:py-2 [&_.m16-toolbar]:gap-3 [&_.m16-toolbar>span]:text-[#211508] [&_.m16-toolbar_button]:text-[#211508]
        [&_.m16-clue]:flex-none [&_.m16-clue]:m-0 [&_.m16-clue]:text-[clamp(14px,1.3vw,20px)] [&_.m16-clue]:leading-normal [&_.m16-clue]:whitespace-pre-line
        [&_.m16-board-area]:flex-1 [&_.m16-board-area]:min-h-0 [&_.m16-board]:w-full [&_.m16-board]:max-w-none [&_.m16-board]:h-full [&_.m16-board]:min-h-0 [&_.m16-board]:bg-[#120e09] [&_.m16-board>img]:object-cover [&_.m16-board>img]:opacity-[.86]
        [&_.m16-wall]:z-[2] [&_.m16-wall]:transition-[left,top,width,height,transform,filter,box-shadow] [&_.m16-wall]:[transition-duration:480ms,480ms,480ms,480ms,240ms,240ms,240ms] [&_.m16-wall]:ease-[cubic-bezier(.22,1,.36,1)]
        [&_.m16-wall[aria-pressed=true]]:z-[3] [&_.m16-wall[aria-pressed=true]]:[transform:translateY(-4px)_scale(1.06)] [&_.m16-wall[aria-pressed=true]]:brightness-[1.18] [&_.m16-wall[aria-pressed=true]]:shadow-[0_10px_18px_#0009,0_0_18px_#f2c86c99]
        [&_.m16-wall:focus-visible]:outline-2 [&_.m16-wall:focus-visible]:outline-[#ffe3a1] [&_.m16-wall:focus-visible]:outline-offset-4 [&_[data-slot]:focus-visible]:outline-2 [&_[data-slot]:focus-visible]:outline-[#ffe3a1] [&_[data-slot]:focus-visible]:outline-offset-4
        [&_.m16-next]:flex-none [&_.m16-next]:m-0 [&_.m16-feedback]:flex-none [&_.m16-feedback]:m-0 [&_.m16-feedback:empty]:hidden motion-reduce:[&_.m16-wall]:transition-none motion-reduce:[&_.m16-chamber]:transition-none"
      aria-label="Temple wall-and-square puzzle"
    >
      <section
        className={[
          'm16-chamber relative isolate mx-auto box-border w-full max-w-[1100px] rounded-sm border border-[#c89548]/45 bg-[#090706]/72 p-[clamp(18px,2.6vw,32px)] shadow-[0_18px_60px_rgba(0,0,0,0.55),inset_0_0_30px_rgba(0,0,0,0.45)] backdrop-blur-[1px]',
          'transition-[transform,opacity] duration-[1100ms] ease-in-out',
          hasStarted
            ? 'scale-100 translate-y-0 opacity-100'
            : 'scale-95 translate-y-10 opacity-0',
        ].join(' ')}
      >
        <div className="m16-toolbar mb-5 flex flex-wrap items-center justify-between gap-2 border-y border-[#4a321e99] px-2 py-2">
          <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            Moves Left: {movesLeft}
          </span>

          {globalTimer && (
            <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold">
              {globalTimer}
            </span>
          )}

          <span className="min-w-[100px] rounded border border-[#624015] bg-[linear-gradient(135deg,#f0d481,#a9782f)] px-3 py-2 text-center text-sm font-bold tabular-nums shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            Time: {formatTime(secondsRemaining)}
          </span>

          <div className="flex items-center gap-2">
            <button
              className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2 text-sm font-bold shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:-translate-y-px hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              onClick={() => {
                recordRetry()
                loadLevel(levelIndex)
              }}
              disabled={locked && !failed}
            >
              Reset
            </button>
            <button
              className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2 text-sm font-bold shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:-translate-y-px hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              onClick={() => setInstructionsOpen(true)}
              aria-expanded={instructionsOpen}
            >
              Instructions
            </button>
          </div>
        </div>

        <h2 className="m16-clue mb-4 text-center text-lg font-bold uppercase tracking-[0.14em] text-[#f0dba8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
          {level.title}
        </h2>

        <div className="m16-board-area flex items-center justify-center">
          <div
            ref={boardRef}
            className="m16-board relative mx-auto w-full max-w-[760px] overflow-hidden rounded-[2px] border border-[#c89548]/45 bg-black shadow-[0_18px_45px_rgba(0,0,0,0.55),0_0_35px_rgba(196,139,49,0.08)]"

          >
            <img
              src={BACKGROUND_IMAGE}
              alt="The temple chamber floor"
              className="absolute inset-0 h-full w-full object-contain"
            />

            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ width, height, transform: `translate(-50%, -50%) scale(${boardScale})`, translate: 'none' }}
            >
            {/* grid rivet dots */}
            {Array.from({ length: level.cols + 1 }).map((_, x) =>
              Array.from({ length: level.rows + 1 }).map((_, y) => (
                <span
                  key={`dot-${x}-${y}`}
                  className="pointer-events-none absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#7a5a34]"
                  style={{ left: px(x), top: py(y) }}
                />
              )),
            )}

            {/* glow for completed squares */}
            {[...completeCells].map((cellKey) => {
              const [cx, cy] = cellKey.split(',').map(Number)

              return (
                <CompletedCell
                  key={cellKey}
                  x={cx}
                  y={cy}
                  glowing={levelSolved}
                />
              )
            })}

            {/* empty slot targets, only interactive while a wall is selected */}
            {emptySlots.map((slot) => {
              const slotKey = keyOf(slot)
              const isHorizontal = slot.o === 'H'

              return (
                <button
                  key={slotKey}
                  type="button"
                  onClick={() => placeWall(slot)}
                  disabled={locked || !selectedId || movesLeft === 0}
                  data-slot={slotKey}
                  aria-label={`Empty ${isHorizontal ? 'horizontal' : 'vertical'} slot`}
                  className={[
                    'absolute rounded-sm border border-dashed transition-all duration-200',
                    selectedId && !locked
                      ? 'border-[#f2c86c]/70 bg-[#f2c86c0f] hover:bg-[#f2c86c2e]'
                      : 'pointer-events-none border-transparent',
                  ].join(' ')}
                  style={
                    isHorizontal
                      ? {
                          left: px(slot.x),
                          top: py(slot.y) - THICK / 2,
                          width: UNIT,
                          height: THICK,
                        }
                      : {
                          left: px(slot.x) - THICK / 2,
                          top: py(slot.y),
                          width: THICK,
                          height: UNIT,
                        }
                  }
                />
              )
            })}

            {/* the movable walls, textured with the actual pebble-stone
                beam artwork cropped from the level art */}
            {segments.map((seg) => {
              const isHorizontal = seg.o === 'H'
              const selected = selectedId === seg.id
              const rivetOffset = THICK * 0.65

              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => selectWall(seg.id)}
                  disabled={locked}
                  data-wall={keyOf(seg)}
                  aria-label="Movable wall"
                  aria-pressed={selected}
                  className={[
                    'm16-wall absolute rounded-[3px] border border-[#4a4535] bg-[#a39a82] transition-all duration-300',
                    'shadow-[inset_0_1px_rgba(255,255,255,0.35),inset_0_-2px_rgba(0,0,0,0.4),0_2px_5px_rgba(0,0,0,0.55)]',
                    selected &&
                      'scale-105 border-[#f2c86c] shadow-[0_0_16px_rgba(242,200,108,0.85)]',
                    locked && !complete
                      ? 'cursor-not-allowed'
                      : 'cursor-pointer hover:brightness-105',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={
                    isHorizontal
                      ? {
                          left: px(seg.x),
                          top: py(seg.y) - THICK / 2,
                          width: UNIT,
                          height: THICK,
                          backgroundImage: `url("${WALL_TEXTURE_H}")`,
                          backgroundRepeat: 'repeat-x',
                          backgroundSize: 'auto 100%',
                        }
                      : {
                          left: px(seg.x) - THICK / 2,
                          top: py(seg.y),
                          width: THICK,
                          height: UNIT,
                          backgroundImage: `url("${WALL_TEXTURE_V}")`,
                          backgroundRepeat: 'repeat-y',
                          backgroundSize: '100% auto',
                        }
                  }
                >
                  <span
                    className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle,#4a4535_0%,#2a2619_70%)] shadow-[inset_0_1px_rgba(255,255,255,0.3)]"
                    style={
                      isHorizontal
                        ? { left: rivetOffset, top: '50%', width: THICK * 0.5, height: THICK * 0.5, transform: 'translate(-50%, -50%)' }
                        : { left: '50%', top: rivetOffset, width: THICK * 0.5, height: THICK * 0.5, transform: 'translate(-50%, -50%)' }
                    }
                  />
                  <span
                    className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle,#4a4535_0%,#2a2619_70%)] shadow-[inset_0_1px_rgba(255,255,255,0.3)]"
                    style={
                      isHorizontal
                        ? { right: rivetOffset, top: '50%', width: THICK * 0.5, height: THICK * 0.5, transform: 'translate(50%, -50%)' }
                        : { left: '50%', bottom: rivetOffset, width: THICK * 0.5, height: THICK * 0.5, transform: 'translate(-50%, 50%)' }
                    }
                  />
                </button>
              )
            })}
            </div>
          </div>
        </div>

        {levelSolved && !complete && (
          <div className="m16-next mt-5 flex flex-wrap justify-center gap-2">
            <button
              className="min-w-[148px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-6 py-2.5 font-bold text-[#211508] shadow-[0_0_18px_rgba(232,198,111,0.45)] transition hover:brightness-110"
              type="button"
              onClick={handleNext}
            >
              Next
            </button>
          </div>
        )}

        {timeUp ? (
          <p
            className="mt-4 min-h-6 border border-[#57251f] bg-[#6e3029cc] p-2.5 text-center font-bold text-[#ffe0c0]"
            role="alert"
          >
            Time&apos;s Up
          </p>
        ) : failed ? (
          <p
            className="mt-4 min-h-6 border border-[#57251f] bg-[#6e3029cc] p-2.5 text-center font-bold text-[#ffe0c0]"
            role="alert"
          >
            Out of Moves
          </p>
        ) : (
          <p
            className={`m16-feedback mt-4 min-h-6 text-center font-bold ${
              levelSolved
                ? 'border border-[#75511d] bg-[#d4ae5d] p-2.5 text-[#31200c] shadow-[inset_0_0_14px_#ffeeb58a]'
                : ''
            }`}
            aria-live="polite"
          >
            {message}
          </p>
        )}
      </section>

      {!hasStarted && introPhase === 'instructions' && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#17100b9c] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(470px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-8 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m16-briefing-title"
          >
            <div className="mx-auto mb-2.5 grid h-12 w-12 place-items-center rounded-full border border-[#755024] bg-[radial-gradient(circle,#f4d98e_0_42%,#a87833_44%_48%,#573b22_50%)] shadow-[0_0_0_3px_#d3aa60,inset_0_0_0_5px_#e9c77e,0_3px_7px_#3d24125e]">
              <svg
                viewBox="0 0 100 100"
                className="h-8 w-8 fill-none stroke-[#4c2f19] stroke-[5]"
              >
                <rect x="24" y="24" width="52" height="52" />
              </svg>
            </div>

            <h2
              id="m16-briefing-title"
              className="mb-2 text-xl font-bold uppercase tracking-[.12em]"
            >
              Trial Of Shifting Walls
            </h2>

            <p className="mx-auto mb-4 max-w-[320px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              Ancient walls lie dormant within the temple, waiting to be
              realigned into perfect squares.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <p className="text-base font-bold">
              Select a wall to lift it, then choose an empty slot to set it
              down. Each chamber grants only as many moves as walls named in
              its title&mdash;use them all without forming the required squares and
              the mechanism jams. Should the walls or the clock defeat you,
              the temple grants two more attempts before the trial ends for
              good.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <p className="text-left text-sm font-bold text-[#4a2e17]">
              Complete the trial before the timer ends.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <button
              className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-8 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110"
              type="button"
              onClick={() => setIntroPhase('start')}
            >
              Continue
            </button>
          </section>
        </div>
      )}

      {!hasStarted && introPhase === 'start' && (
        <div className="fixed inset-0 z-40 overflow-hidden">
          <img
            src={START_SCREEN_IMAGE}
            alt="The temple chamber of shifting walls"
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,3,1,0.9),rgba(5,3,1,0.15)_45%,rgba(5,3,1,0.55))]" />

          <div className="relative z-10 flex h-full flex-col items-center justify-end gap-4 px-5 pb-[8%] text-center">
            <h2 className="text-2xl font-bold uppercase tracking-[.14em] text-[#f0dba8] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              Trial Of Shifting Walls
            </h2>

            <p className="max-w-[340px] text-sm font-semibold text-[#e7d2a8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
              The ancient mechanism waits in the dark. Step forward and set
              the walls in motion.
            </p>

            <button
              className="min-w-[170px] rounded-lg border border-[#9a6a2d] bg-[linear-gradient(135deg,#4a2c12,#160c05)] px-10 py-3 font-serif text-sm font-bold uppercase tracking-[0.18em] text-[#e0b35e] shadow-[0_0_22px_rgba(205,147,55,0.18),inset_0_1px_rgba(255,214,129,0.16)] transition duration-300 hover:-translate-y-0.5 hover:border-[#d09a43] hover:bg-[linear-gradient(135deg,#633d18,#1d0f06)] hover:shadow-[0_0_30px_rgba(221,163,67,0.32)]"
              type="button"
              onClick={startGame}
            >
              Start Game
            </button>
          </div>
        </div>
      )}

      {instructionsOpen && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-[#17100b87] p-5 backdrop-blur-[2px]"
          onMouseDown={() => setInstructionsOpen(false)}
        >
          <section
            className="relative w-[min(470px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-8 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m16-instructions-heading"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-2.5 top-2.5 h-8 w-8 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] text-xl font-bold"
              type="button"
              onClick={() => setInstructionsOpen(false)}
              aria-label="Close instructions"
            >
              ×
            </button>

            <h2
              id="m16-instructions-heading"
              className="mb-4 border-b border-[#7c572d] pb-2 text-base font-bold uppercase tracking-widest"
            >
              Temple Inscription
            </h2>

            <p className="font-bold">
              Tap any wall to lift it&mdash;it will glow to show it is held.
              Tap an open slot in the grid to set it down there. Each chamber
              allows only as many wall-shifts as the number named in its
              title; the moment you spend your last move without forming the required
              squares, the trial ends immediately. Form two squares in the first
              chamber and any three squares in the second, with no spare walls, before the timer
              runs out. If you fail, you may press Play Again and try the
              whole trial afresh&mdash;but only twice. A third failure ends
              the trial for good.
            </p>
          </section>
        </div>
      )}

      {canRetry && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(420px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="mb-2 text-xl font-bold uppercase tracking-[.12em]">
              The Mechanism Jams
            </h2>

            <p className="mx-auto mb-5 max-w-[300px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              You ran out of moves before the walls aligned.
            </p>

            <button
              className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-8 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110"
              type="button"
              onClick={handlePlayAgain}
            >
              Try Again
            </button>
          </section>
        </div>
      )}

      {finalGameOver && (
        <div className="fixed inset-0 z-[100] overflow-hidden bg-black">
          <video
            src={LOSE_VIDEO}
            autoPlay
            muted
            playsInline
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {complete && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(400px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="mb-2 text-xl font-bold uppercase tracking-[.12em]">
              Solved!
            </h2>

            <p className="mx-auto max-w-[280px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              Every wall rests true. You solved the puzzle correctly.
            </p>
            <button
              type="button"
              className="mt-6 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-8 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110 disabled:opacity-60"
              onClick={() => setContinueRequested(true)}
              disabled={continueRequested}
            >
              Next
            </button>
          </section>
        </div>
      )}
    </main>
  )
}

export default M16
