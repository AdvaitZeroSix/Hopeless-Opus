import { useEffect, useMemo, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { beginMinigame } from '../lib/beginMinigame.js'
import LifeHearts from '../components/LifeHearts.jsx'

import { M4C_ASSETS } from './minigameAssets.js'

const {
  sudokuGrid: SUDOKU_GRID_IMAGE,
  sudokuBackground: SUDOKU_BACKGROUND_IMAGE,
  hallway: HALLWAY_IMAGE,
  win: WIN_IMAGE,
  failVideo: FAIL_VIDEO,
} = M4C_ASSETS

const EMPTY = 'EMPTY'
const SHAPES = ['CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON']
const CYCLE = [EMPTY, ...SHAPES]
// What each internal shape id actually looks like on the board (see M4C_ASSETS.symbols).
const SYMBOL_NAMES = {
  CIRCLE: 'sun',
  TRIANGLE: 'moon',
  SQUARE: 'star',
  STAR: 'lotus',
  DIAMOND: 'diamond',
  HEXAGON: 'bow',
}
// Both endings (path reveal + hallway, or the 10 s fail video) finish with
// their own Continue, which reports the result; this is only a fallback.
const ENDING_FALLBACK_MS = 20000

const SOLUTION = [
  ['CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON'],
  ['STAR', 'DIAMOND', 'HEXAGON', 'CIRCLE', 'TRIANGLE', 'SQUARE'],
  ['TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND', 'HEXAGON', 'CIRCLE'],
  ['DIAMOND', 'HEXAGON', 'CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR'],
  ['SQUARE', 'STAR', 'DIAMOND', 'HEXAGON', 'CIRCLE', 'TRIANGLE'],
  ['HEXAGON', 'CIRCLE', 'TRIANGLE', 'SQUARE', 'STAR', 'DIAMOND'],
]

const FIXED = new Set([
  '0-0',
  '0-2',
  '0-3',
  '1-0',
  '1-3',
  '1-4',
  '2-3',
  '2-5',
  '3-1',
  '3-4',
  '4-0',
  '4-2',
  '5-1',
  '5-3',
  '5-5',
])

const keyFor = (row, column) => `${row}-${column}`

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60,
  ).padStart(2, '0')}`

const initialBoard = () =>
  SOLUTION.map((row, r) =>
    row.map((value, c) =>
      FIXED.has(keyFor(r, c)) ? value : EMPTY,
    ),
  )

const regionKeyFor = (row, column) =>
  `${Math.floor(row / 2)}-${Math.floor(column / 3)}`

const regionValueCounts = SOLUTION.reduce((counts, row, rowIndex) => {
  row.forEach((value, columnIndex) => {
    const region = regionKeyFor(rowIndex, columnIndex)
    const values = counts.get(region) ?? new Map()

    values.set(value, (values.get(value) ?? 0) + 1)
    counts.set(region, values)
  })

  return counts
}, new Map())

function collectConflicts(board) {
  const invalid = new Set()
  const groups = []

  for (let row = 0; row < 6; row += 1) {
    groups.push(
      Array.from({ length: 6 }, (_, col) => [row, col]),
    )
  }

  for (let col = 0; col < 6; col += 1) {
    groups.push(
      Array.from({ length: 6 }, (_, row) => [row, col]),
    )
  }

  for (let startRow = 0; startRow < 6; startRow += 2) {
    for (let startCol = 0; startCol < 6; startCol += 3) {
      const region = []

      for (
        let row = startRow;
        row < startRow + 2;
        row += 1
      ) {
        for (
          let col = startCol;
          col < startCol + 3;
          col += 1
        ) {
          region.push([row, col])
        }
      }

      groups.push({
        cells: region,
        limits: regionValueCounts.get(
          regionKeyFor(startRow, startCol),
        ),
      })
    }
  }

  groups.forEach((group) => {
    const cells = Array.isArray(group) ? group : group.cells
    const placements = new Map()

    cells.forEach(([row, col]) => {
      const value = board[row][col]

      if (value !== EMPTY) {
        placements.set(value, [
          ...(placements.get(value) ?? []),
          [row, col],
        ])
      }
    })

    placements.forEach((valueCells, value) => {
      const limit = group.limits?.get(value) ?? 1

      if (valueCells.length > limit) {
        valueCells.forEach(([row, col]) =>
          invalid.add(keyFor(row, col)),
        )
      }
    })
  })

  return invalid
}


const REVEAL_PATH = [
  '0-0',
  '0-1',
  '0-2',
  '1-2',
  '2-2',
  '2-3',
  '3-3',
  '4-3',
  '4-4',
  '5-4',
  '5-5',
]

const SYMBOL_IMAGES = M4C_ASSETS.symbols

const STORAGE_KEY = 'm4c_temple_session'
const MINIGAME_ID = 'MG4C'
const DEFAULT_DURATION = 240
const MAX_LIVES = 3
const MAX_HINTS = 2

function saveLocalSession(data) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data))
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

function Shape({
  value,
  small = false,
  glowing = false,
  dim = false,
}) {
  if (value === EMPTY) return null

  return (
    <img
      src={SYMBOL_IMAGES[value]}
      alt=""
      aria-hidden="true"
      draggable="false"
      className={[
        small
          ? 'h-7 w-7 scale-[1.2]'
          : 'h-[74%] w-[74%] max-h-[66px] max-w-[66px] scale-[1.08]',
        'pointer-events-none relative select-none object-contain mix-blend-screen',
        glowing
          ? 'drop-shadow-[0_0_10px_rgba(255,226,132,0.95)]'
          : 'drop-shadow-[0_1px_#f6dcaa55]',
        dim && !glowing ? 'opacity-55' : '',
      ].join(' ')}
    />
  )
}



function Hallway({
  visible,
  exiting,
  onContinue,
  image,
}) {
  return (
    <div
      className={[
        'fixed inset-0 z-50 overflow-hidden bg-black',
        'transition-opacity duration-700 ease-in-out',
        exiting
          ? 'pointer-events-none opacity-0'
          : visible
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0',
      ].join(' ')}
    >
      <img
        src={image}
        alt="Ancient temple hallway"
        className={[
          'absolute inset-0 h-full w-full object-cover',
          'transition-transform duration-[1100ms] ease-in-out',
          exiting ? 'scale-110' : 'scale-100',
        ].join(' ')}
      />

      <button
        type="button"
        onClick={onContinue}
        className={[
          'absolute bottom-[7%] left-1/2 -translate-x-1/2',
          'min-w-[170px] rounded-lg border border-[#9a6a2d]',
          'bg-[linear-gradient(135deg,#4a2c12,#160c05)]',
          'px-10 py-3 font-serif text-sm font-bold uppercase tracking-[0.18em] text-[#e0b35e]',
          'shadow-[0_0_22px_rgba(205,147,55,0.18),inset_0_1px_rgba(255,214,129,0.16)]',
          'transition duration-300 hover:-translate-y-0.5 hover:border-[#d09a43]',
          'hover:bg-[linear-gradient(135deg,#633d18,#1d0f06)]',
          'hover:shadow-[0_0_30px_rgba(221,163,67,0.32)]',
        ].join(' ')}
      >
        Next <span className="ml-2">›</span>
      </button>
    </div>
  )
}


function M4c({
  globalTimer = null,
  onSolved,
  onComplete,
  session,
  onSessionUpdate,
}) {
  const minigameId = session?.minigameId || MINIGAME_ID

  const initialDuration = session?.timerSeconds ?? DEFAULT_DURATION
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const computeInitialTime = () => session?.startedAt
    ? Math.max(0, initialDuration - Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
    : initialDuration

  const initialLives = session?.livesLeft ?? MAX_LIVES
  const initialHints = MAX_HINTS - (session?.hintsUsed ?? 0)
  const alreadyCompleted = session?.completed === true

  const [board, setBoard] = useState(initialBoard)
  const [lives, setLives] = useState(initialLives)
  const [hints, setHints] = useState(initialHints)
  const [retries, setRetries] = useState(session?.retries ?? 0)
  const [errors, setErrors] = useState(new Set())
  const [hinted, setHinted] = useState(new Set())
  const [instructionsOpen, setInstructionsOpen] =
    useState(false)
  // MinigameLoader creates the session (startedAt) before mounting us, so only
  // begunAt (set when Start is pressed) or a saved board means "already playing".
  const [hasStarted, setHasStarted] = useState(() =>
    alreadyCompleted || ((session?.begunAt != null || Boolean(loadLocalSession()?.board)) && computeInitialTime() > 0)
  )
  const [secondsRemaining, setSecondsRemaining] =
    useState(computeInitialTime)
  const [complete, setComplete] = useState(
    alreadyCompleted && session?.won === true,
  )
  const [skipped, setSkipped] = useState(false)
  const [message, setMessage] = useState('')
  const [hallwayMode, setHallwayMode] = useState('none')
  const [pathRevealed, setPathRevealed] =
    useState(false)
  const [litPathCells, setLitPathCells] =
    useState(new Set())
  const [gameOver, setGameOver] = useState(
    alreadyCompleted && session?.won === false,
  )

  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(alreadyCompleted)

  // Restore board state from sessionStorage on mount
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    if (alreadyCompleted) {
      clearLocalSession()
      return
    }

    const currentTimeRemaining = computeInitialTime()
    const begun = session?.begunAt != null || Boolean(loadLocalSession()?.board)
    if (currentTimeRemaining <= 0 && session?.startedAt && begun) {
      clearLocalSession()
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGameOver(true)
       
      setHasStarted(true)
      return
    }

    const saved = loadLocalSession()
    if (saved?.board && session?.startedAt) {
      setBoard(saved.board)
    }
  }, [alreadyCompleted, computeInitialTime, session?.startedAt, session?.begunAt])

  // Refresh: re-sync authoritative server state so a reload resumes
  // instead of restarting (lives / retries / timer / completed).
  useEffect(() => {
    let cancelled = false
    api.get(`/minigames/status/${minigameId}`).then(({ data }) => {
      if (cancelled || !data?.game) return
      const game = data.game
      if (game.completed) {
        clearLocalSession()
        handleLoseRef.current = true
        setHasStarted(true)
        if (game.won) {
          setComplete(true)
          setPathRevealed(false)
        } else {
          setGameOver(true)
        }
        return
      }
      // Not begun yet (the loader's session): stay on the briefing.
      if (game.startedAt && (game.begunAt || loadLocalSession()?.board)) {
        const duration = game.timerSeconds ?? initialDuration
        const elapsed = Math.max(
          0,
          Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000),
        )
        const remaining = Math.max(0, duration - elapsed)
        if (remaining <= 0) {
          clearLocalSession()
          setHasStarted(true)
          setGameOver(true)
          return
        }
        setSecondsRemaining(remaining)
        setHasStarted(true)
        if (game.livesLeft !== undefined) setLives(game.livesLeft)
        if (game.retries !== undefined) setRetries(game.retries)
        if (game.hintsUsed !== undefined) setHints(MAX_HINTS - game.hintsUsed)
      }
    }).catch((err) => console.warn('Could not sync M4C session:', err))
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minigameId])

  const timeUp =
    hasStarted && secondsRemaining === 0

  const locked =
    !hasStarted ||
    lives === 0 ||
    complete ||
    timeUp ||
    gameOver

  const showPath =
    complete && pathRevealed

  const gameLost = !complete && (lives === 0 || timeUp || gameOver)

  const hintsUsed = MAX_HINTS - hints
  const outcome = useMemo(() => {
    if (skipped) return { won: false, skipped: true, hintsUsed, retries }
    if (complete) return { won: true, hintsUsed, retries }
    if (gameLost) return { won: false, hintsUsed, retries }
    return null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipped, complete, gameLost, hints, retries])

  useMinigameOutcome(outcome, onComplete, ENDING_FALLBACK_MS)

  useEffect(() => {
    if (!showPath) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLitPathCells(new Set())
      return undefined
    }

    setLitPathCells(new Set())

    const timers = REVEAL_PATH.map((key, index) =>
      window.setTimeout(() => {
        setLitPathCells((current) =>
          new Set([...current, key]),
        )
      }, index * 140),
    )

    return () =>
      timers.forEach((timer) => window.clearTimeout(timer))
  }, [showPath])

  // Loss handler — record on server
  useEffect(() => {
    if (!gameLost || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()
    api.post('/minigames/complete', { minigameId, won: false }).catch((err) => {
      console.warn('Loss record failed:', err)
    })
  }, [gameLost, minigameId])



  useEffect(() => {
    if (
      !hasStarted ||
      secondsRemaining === 0 ||
      complete ||
      gameOver
    ) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setSecondsRemaining((current) =>
        Math.max(0, current - 1),
      )
    }, 1000)

    return () =>
      window.clearInterval(timer)
  }, [
    hasStarted,
    secondsRemaining,
    complete,
    gameOver,
  ])

  

  useEffect(() => {
    if (!instructionsOpen) {
      return undefined
    }

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setInstructionsOpen(false)
      }
    }

    window.addEventListener(
      'keydown',
      closeOnEscape,
    )

    return () =>
      window.removeEventListener(
        'keydown',
        closeOnEscape,
      )
  }, [instructionsOpen])

  

  const cycleCell = (row, col) => {
    const key = keyFor(row, col)

    if (
      locked ||
      FIXED.has(key)
    ) {
      return
    }

    setBoard((current) => {
      const next = current.map((line, r) =>
        line.map((value, c) =>
          r === row && c === col
            ? CYCLE[
                (CYCLE.indexOf(value) + 1) %
                  CYCLE.length
              ]
            : value,
        ),
      )
      saveLocalSession({ board: next })
      return next
    })

    setErrors((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })

    setHinted((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })

    setMessage('')
  }

  

  const startGame = async () => {
    if (!hasStarted) {
      // Starts the server clock now (once per session), so the countdown and
      // the elapsed-time score exclude the time spent on the briefing.
      const game = await beginMinigame(minigameId)
      if (game) {
        if (game.retries !== undefined) setRetries(game.retries)
        if (game.livesLeft !== undefined) setLives(game.livesLeft)
        if (game.hintsUsed !== undefined) setHints(MAX_HINTS - game.hintsUsed)
        const duration = game.timerSeconds ?? DEFAULT_DURATION
        const elapsed = game.startedAt
          ? Math.max(0, Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000))
          : 0
        setSecondsRemaining(Math.max(0, duration - elapsed))
        onSessionUpdate?.(game)
      }
      setHasStarted(true)
      setHallwayMode('enter')
      saveLocalSession({ board: board })
    }
  }

  

  const submit = async () => {
    if (locked) return

    const conflicts =
      collectConflicts(board)

    setErrors(conflicts)

    if (conflicts.size) {
      const nextLives = Math.max(0, lives - 1)
      const nextRetries = retries + 1

      setMessage(
        'Conflicting shapes are marked in red.',
      )

      // Record the retry on the server BEFORE updating local lives: setting
      // lives to 0 here would flip `gameLost` immediately, firing the loss
      // effect's /minigames/complete while this retry-reset call (which may
      // be the one that deducts the final life) is still in flight — a race
      // that can 500 and leave the session's retries/livesLeft out of sync.
      try {
        const { data } = await api.post('/minigames/retry-reset', {
          minigameId,
          deductLife: true,
        })
        setRetries(data?.retries ?? nextRetries)
        setLives(data?.livesLeft ?? nextLives)
        onSessionUpdate?.({ retries: data?.retries ?? nextRetries, livesLeft: data?.livesLeft ?? nextLives })
      } catch (err) {
        console.warn('Could not record retry on server:', err)
        setRetries(nextRetries)
        setLives(nextLives)
      }

      saveLocalSession({ board })
      return
    }

    if (
      board.some((row) =>
        row.includes(EMPTY),
      )
    ) {
      setMessage(
        'The board is incomplete. Fill every cell before submitting.',
      )

      return
    }

    const matchesSolution =
      board.every((row, r) =>
        row.every(
          (value, c) =>
            value === SOLUTION[r][c],
        ),
      )

    if (!matchesSolution) {
      setMessage(
        'This arrangement is valid but does not match the temple pattern.',
      )

      return
    }

    clearLocalSession()
    try {
      await api.post('/minigames/complete', { minigameId, won: true })
    } catch (err) {
      console.warn('Win record failed:', err)
    }

    setComplete(true)
    setPathRevealed(true)

    setMessage(
      'The temple lights awaken. Puzzle completed!',
    )

  }

  

  const nextFromPath = () => {
    setPathRevealed(false)
    setLitPathCells(new Set())
    setHallwayMode('enter')
  }


  useEffect(() => {
    if (hallwayMode !== 'exit') {
      return undefined
    }

    const transitionTimer = window.setTimeout(() => {
      setHallwayMode('none')
    }, 1100)

    return () => window.clearTimeout(transitionTimer)
  }, [hallwayMode])

  

  const continueFromHallway = () => {
    setHallwayMode('exit')
    // The same overlay is also the intro shown after Start Game; leaving that
    // one must only reveal the board. Only the winning hallway (after the path
    // reveal) finishes the game - otherwise Next would skip the puzzle as a win.
    if (!complete) return
    onSolved?.({ board })
    // MinigameLoader only injects onComplete (onSolved is never passed),
    // so route explicitly — reportComplete guards double-calls.
    onComplete?.(outcome ?? { won: true, hintsUsed, retries })
  }

  const hint = async () => {
    if (
      locked ||
      hints === 0
    ) {
      return
    }

    const editable = []

    board.forEach((row, r) =>
      row.forEach((value, c) => {
        if (
          !FIXED.has(
            keyFor(r, c),
          )
        ) {
          editable.push({
            r,
            c,
            value,
          })
        }
      }),
    )

    const target =
      editable.find(
        ({ value }) =>
          value === EMPTY,
      ) ??
      editable.find(
        ({
          value,
          r,
          c,
        }) =>
          value !== SOLUTION[r][c],
      )

    if (!target) return

    const key = keyFor(
      target.r,
      target.c,
    )

    const nextBoard = board.map((row, r) =>
      row.map((value, c) =>
        r === target.r &&
        c === target.c
          ? SOLUTION[r][c]
          : value,
      ),
    )

    setBoard(nextBoard)

    const nextHints = hints - 1
    setHints(nextHints)

    setHinted(
      (current) =>
        new Set([
          ...current,
          key,
        ]),
    )

    setErrors((current) => {
      const next = new Set(current)
      next.delete(key)
      return next
    })

    saveLocalSession({ board: nextBoard })

    try {
      const { data } = await api.post('/minigames/hint', { minigameId })
      if (data?.hintsUsed !== undefined) {
        setHints(MAX_HINTS - data.hintsUsed)
        onSessionUpdate?.({ hintsUsed: data.hintsUsed })
      }
    } catch (err) {
      console.warn('Could not record hint on server:', err)
    }

    setMessage(
      'One correct light has been revealed.',
    )
  }

  return (
    <main
      className="relative min-h-screen overflow-hidden bg-[#050403] font-serif text-[#f2d59a]"
      style={{
        backgroundImage: `linear-gradient(rgba(3,2,1,0.16), rgba(3,2,1,0.16)), url("${SUDOKU_BACKGROUND_IMAGE}")`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
      aria-label="Temple shape puzzle"
    >

      

      <Hallway
        visible={
          hallwayMode !== 'none'
        }
        exiting={
          hallwayMode === 'exit'
        }
        onContinue={continueFromHallway}
        image={
          complete
            ? WIN_IMAGE
            : HALLWAY_IMAGE
        }
      />

      

      <section
        className={[
          'relative isolate mx-auto box-border w-full max-w-[1100px] rounded-sm border border-[#c89548]/45 bg-[#090706]/72 p-[clamp(18px,2.6vw,32px)] shadow-[0_18px_60px_rgba(0,0,0,0.55),inset_0_0_30px_rgba(0,0,0,0.45)] backdrop-blur-[1px]',
          'transition-[transform,opacity] duration-[1100ms] ease-in-out',
          hallwayMode === 'enter'
            ? 'scale-95 translate-y-10 opacity-0'
            : 'scale-100 translate-y-0 opacity-100',
        ].join(' ')}
      >

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-y border-[#4a321e99] px-2 py-2">

          <span className="flex min-w-[100px] items-center justify-center rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-1.5 shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            <LifeHearts lives={lives} max={MAX_LIVES} sizeClass="size-6" />
          </span>

          {globalTimer && (
            <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold text-[#211508]">
              {globalTimer}
            </span>
          )}

          <span className="min-w-[100px] rounded border border-[#624015] bg-[linear-gradient(135deg,#f0d481,#a9782f)] px-3 py-2 text-center text-sm font-bold tabular-nums text-[#211508] shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680]">
            Time:{' '}
            {formatTime(
              secondsRemaining,
            )}
          </span>

          <span className="min-w-[100px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-sm font-bold text-[#211508]">
            Hints: {hints}
          </span>

          <button
            className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2 text-sm font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:-translate-y-px hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            onClick={() =>
              setInstructionsOpen(true)
            }
            aria-expanded={
              instructionsOpen
            }
          >
            Instructions
          </button>

          <button
            className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2 text-sm font-bold shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:-translate-y-px hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            onClick={async () => {
              try {
                clearLocalSession()
                await api.post('/minigames/skip', { minigameId })
                setSkipped(true)
              } catch (err) {
                console.warn('Could not skip minigame on server:', err)
                setSkipped(true)
              }
            }}
            disabled={locked}
          >
            Skip
          </button>
        </div>

        <div className="flex items-center justify-center">

          <div
            className="relative mx-auto aspect-square w-full max-w-[600px] overflow-hidden rounded-[2px] border border-[#c89548]/45 shadow-[0_18px_45px_rgba(0,0,0,0.55),0_0_35px_rgba(196,139,49,0.08)]"
            style={{
              backgroundImage: `url("${SUDOKU_GRID_IMAGE}")`,
              backgroundPosition: 'center',
              backgroundSize: 'cover',
            }}
          >
                        <div className="absolute left-[11.3%] right-[11.3%] top-[9.6%] bottom-[11.8%] z-20 grid grid-cols-6 grid-rows-6">

            {board.map(
              (row, r) =>
                row.map(
                  (value, c) => {
                    const key =
                      keyFor(r, c)

                    const fixed =
                      FIXED.has(key)

                    const inPath =
                      showPath &&
                      REVEAL_PATH.includes(
                        key,
                      )

                    const hidden =
                      showPath &&
                      !inPath
                    const lit =
                      inPath &&
                      litPathCells.has(key)

                    const classes = [
                      'relative grid min-w-0 place-items-center border-0 bg-transparent p-0 text-[#f4cf82] outline-none transition-all duration-500',
                      'hover:text-[#ffe9ad] focus-visible:ring-2 focus-visible:ring-[#f2c86c]/70',
                      fixed && 'text-[#f5d58f] drop-shadow-[0_0_7px_rgba(245,213,143,0.45)]',
                      hinted.has(key) &&
                        'text-[#ffe9a9] drop-shadow-[0_0_14px_rgba(255,226,132,0.8)]',
                      errors.has(key) &&
                        'text-[#ffd0c5] drop-shadow-[0_0_12px_rgba(173,55,44,0.95)]',
                      inPath &&
                        'z-10 text-[#fff0bb] drop-shadow-[0_0_18px_rgba(255,208,91,1)]',
                      lit &&
                        'animate-pulse scale-110 drop-shadow-[0_0_28px_rgba(255,208,91,1)]',
                      hidden &&
                        'scale-75 opacity-0 pointer-events-none',
                    ]
                      .filter(Boolean)
                      .join(' ')

                    return (
                      <button
                        key={key}
                        type="button"
                        className={classes}
                        onClick={() =>
                          cycleCell(
                            r,
                            c,
                          )
                        }
                        disabled={
                          locked ||
                          fixed ||
                          showPath
                        }
                        aria-label={`Row ${
                          r + 1
                        }, Column ${
                          c + 1
                        }, ${
                          value ===
                          EMPTY
                            ? 'empty'
                            : SYMBOL_NAMES[value]
                        }, ${
                          fixed
                            ? 'fixed'
                            : 'editable'
                        }${errors.has(key) ? ', conflicting' : ''}`}
                      >
                        {/* Clear red outline on clashing cells (the glow alone was invisible on the dark stone). */}
                        {errors.has(key) && (
                          <span
                            className="pointer-events-none absolute inset-[5%] rounded-sm bg-[#a3241a]/35 shadow-[0_0_14px_rgba(255,90,70,0.65)] ring-2 ring-[#ff7a6b]"
                            aria-hidden="true"
                          />
                        )}
                        <Shape
                          value={
                            value
                          }
                          glowing={
                            lit
                          }
                          dim={
                            fixed
                          }
                        />
                      </button>
                    )
                  },
                ),
            )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2">

          {!showPath ? (
            <>
              <button
                className="min-w-[172px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e0bb62,#a87627)] px-4 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={submit}
                disabled={locked}
              >
                Submit
              </button>

              <button
                className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] px-4 py-2.5 font-bold text-[#211508] shadow-[inset_0_1px_#ffe8a8,inset_0_-3px_#5a391e99,0_3px_#4b302080] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                type="button"
                onClick={hint}
                disabled={
                  locked ||
                  hints === 0
                }
              >
                Hint
              </button>
            </>
          ) : (
            <button
              className="min-w-[148px] rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e8c66f,#9e6c23)] px-6 py-2.5 font-bold text-[#211508] shadow-[0_0_18px_rgba(232,198,111,0.45)] transition hover:brightness-110"
              type="button"
              onClick={
                nextFromPath
              }
            >
              Next
            </button>
          )}

        </div>

        {timeUp ? (
          <p
            className="mt-4 min-h-6 border border-[#57251f] bg-[#6e3029cc] p-2.5 text-center font-bold text-[#ffe0c0]"
            role="alert"
          >
            Time&apos;s Up
          </p>
        ) : lives === 0 ? (
          <p
            className="mt-4 min-h-6 border border-[#57251f] bg-[#6e3029cc] p-2.5 text-center font-bold text-[#ffe0c0]"
            role="alert"
          >
            Out of Lives
          </p>
        ) : (
          <p
            className={`mt-4 min-h-6 text-center font-bold ${
              complete
                ? 'border border-[#75511d] bg-[#d4ae5d] p-2.5 text-[#31200c] shadow-[inset_0_0_14px_#ffeeb58a]'
                : ''
            }`}
            aria-live="polite"
          >
            {message}
          </p>
        )}
      </section>

      

      {!hasStarted && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#17100b9c] p-5 backdrop-blur-[2px]">

          <section
            className="relative w-[min(430px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m4c-briefing-title"
          >

            <div className="mx-auto mb-2.5 grid h-12 w-12 place-items-center rounded-full border border-[#755024] bg-[radial-gradient(circle,#f4d98e_0_42%,#a87833_44%_48%,#573b22_50%)] shadow-[0_0_0_3px_#d3aa60,inset_0_0_0_5px_#e9c77e,0_3px_7px_#3d24125e]">

              <svg
                viewBox="0 0 100 100"
                className="h-8 w-8 fill-none stroke-[#4c2f19] stroke-[5]"
              >
                <polygon points="50,17 58,41 84,41 63,56 71,83 50,67 29,83 37,56 16,41 42,41" />
              </svg>

            </div>

            <h2
              id="m4c-briefing-title"
              className="mb-2 text-xl font-bold uppercase tracking-[.12em]"
            >
              Temple Challenge
            </h2>

            <p className="mx-auto mb-4 max-w-[285px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              Prepare yourself for the puzzle hidden within the temple.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <p className="text-base font-bold">
              Click a cell to cycle through the six temple symbols: sun, moon,
              star, lotus, diamond and bow. Fill the grid so every row,
              column, and 2&times;3 block holds each symbol exactly once, then
              submit. A submission with a repeated symbol costs a life; a hint
              reveals one correct symbol for you. The timer starts when you
              press Start Game.
            </p>

            <div className="my-4 h-2 border-y border-[#7c572d]" />

            <div className="my-4 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-left text-sm font-bold text-[#4a2e17]">
              <span>Lives</span>
              <strong>3</strong>

              <span>Hints</span>
              <strong>2</strong>

              <span>Time</span>
              <strong>4:00</strong>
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

      

      {instructionsOpen && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-[#17100b87] p-5 backdrop-blur-[2px]"
          onMouseDown={() =>
            setInstructionsOpen(false)
          }
        >

          <section
            className="relative w-[min(470px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-8 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m4c-instructions-heading"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >

            <button
              className="absolute right-2.5 top-2.5 h-8 w-8 rounded border border-[#4b321d] bg-[linear-gradient(135deg,#d6b46d,#987039)] text-xl font-bold text-[#211508]"
              type="button"
              onClick={() =>
                setInstructionsOpen(
                  false,
                )
              }
              aria-label="Close instructions"
            >
              ×
            </button>

            <h2
              id="m4c-instructions-heading"
              className="mb-4 border-b border-[#7c572d] pb-2 text-base font-bold uppercase tracking-widest"
            >
              Temple Inscription
            </h2>

            <p className="font-bold">
              Click any open cell to cycle it through the six symbols&mdash;
              sun, moon, star, lotus, diamond, bow&mdash;and click again to
              continue cycling, back to empty after the bow.
              Shaded cells are already fixed and cannot be changed. Complete
              the grid so every row, every column, and every 2&times;3 block
              contains each symbol exactly once, matching the temple's true
              pattern, then press Submit. Submitting an arrangement with a
              repeated symbol in any row, column, or block outlines the
              clashing cells in red and costs a life; three lost lives end the attempt. If
              you are stuck, press Hint to have the temple reveal one correct
              symbol for you&mdash;you have a limited number of hints. Solve
              the puzzle before time runs out.
            </p>

          </section>
        </div>
      )}



      {gameLost && !complete && (
        <div className="fixed inset-0 z-[100] overflow-hidden bg-black">
          <video
            src={FAIL_VIDEO}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
            onEnded={() =>
              onComplete?.({ won: false, hintsUsed, retries })
            }
          />
          <button
            type="button"
            onClick={() =>
              onComplete?.({ won: false, hintsUsed, retries })
            }
            className="absolute bottom-[7%] left-1/2 min-w-[170px] -translate-x-1/2 rounded-lg border border-[#9a6a2d] bg-[linear-gradient(135deg,#4a2c12,#160c05)] px-10 py-3 font-serif text-sm font-bold uppercase tracking-[0.18em] text-[#e0b35e]"
          >
            Continue <span className="ml-2">›</span>
          </button>
        </div>
      )}
    </main>
  )
}

export default M4c