import { useEffect, useMemo, useRef, useState } from 'react'
import { useMinigameOutcome } from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { beginMinigame } from '../lib/beginMinigame.js'

import { M19_ASSETS } from './minigameAssets.js'

const {
  room: ROOM_IMAGE,
  radio: RADIO_IMAGE,
  clockVideo: CLOCK_VIDEO,
  boxLocked: BOX_LOCKED_IMAGE,
  boxOpen: BOX_OPEN_IMAGE,
  radioAudio: RADIO_AUDIO,
  bgAudio: BG_AUDIO,
  symbols: SYMBOL_IMAGES,
} = M19_ASSETS

const MINIGAME_ID = 'MG19'
const GAME_SECONDS = 8 * 60
const STORAGE_KEY = 'm19_study_session'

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


// The clock face replaces 1-12 with these symbols, in clock-position order.
// Frequency 7139 (from the radio) picks out positions 7, 1, 3, 9 -- the
// combination the box's dial lock expects, in that order.
const CLOCK_SYMBOLS = [
  { pos: 1, id: 'moon', name: 'Moon', size: [1329, 1183], crop: [39, 17, 1284, 1148] },
  { pos: 2, id: 'trident', name: 'Trident', size: [1024, 1536], crop: [49, 18, 897, 1484] },
  { pos: 3, id: 'wave', name: 'Wave', size: [1593, 987], crop: [25, 24, 1538, 963] },
  { pos: 4, id: 'peacock', name: 'Peacock Feather', size: [950, 1656], crop: [35, 0, 897, 1656] },
  { pos: 5, id: 'elephant', name: 'Elephant', size: [1536, 1024], crop: [31, 10, 1491, 1014] },
  { pos: 6, id: 'knot', name: 'Endless Knot', size: [1339, 1175], crop: [41, 0, 1284, 1145] },
  { pos: 7, id: 'tree', name: 'Tree', size: [1295, 1214], crop: [9, 0, 1280, 1214] },
  { pos: 8, id: 'bow', name: 'Bow & Arrow', size: [1261, 1247], crop: [43, 11, 1210, 1209] },
  { pos: 9, id: 'star', name: 'Star', size: [1261, 1247], crop: [9, 0, 1243, 1235] },
  { pos: 10, id: 'flame', name: 'Flame', size: [1024, 1536], crop: [69, 10, 901, 1508] },
  { pos: 11, id: 'sun', name: 'Sun', size: [1268, 1241], crop: [0, 0, 1267, 1225] },
  { pos: 12, id: 'lotus', name: 'Lotus', size: [1472, 1069], crop: [41, 6, 1417, 1063] },
]

const FREQUENCY = [7, 1, 3, 9]
const BOX_SOLUTION = FREQUENCY.map(
  (n) => CLOCK_SYMBOLS.find((symbol) => symbol.pos === n).id,
)

// Circle centers on the 1536 x 1024 locked-chest artwork.
// Keep the artwork and controls in one container so letterboxing never
// shifts the dials away from the engraved circles.
const CHEST_CIRCLES = [
  { left: 39.83, top: 67.06 },
  { left: 50.75, top: 65.43 },
  { left: 61.54, top: 63.75 },
  { left: 72.32, top: 62.12 },
]

const ANSWER_WORD = 'TIME'
const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
)

// Hotspot regions, as percentages of the room artwork, hand-placed to sit
// over the clock, radio, box and door panel in `m19_room.png`.
const HOTSPOTS = [
  { id: 'clock', label: 'Clock', left: 14, top: 27, width: 26, height: 40 },
  { id: 'radio', label: 'Radio', left: 38, top: 44, width: 28, height: 25 },
  { id: 'box', label: 'Box', left: 27, top: 58, width: 31, height: 25 },
  { id: 'panel', label: 'Door Panel', left: 64.5, top: 28.5, width: 15, height: 7 },
]

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60,
  ).padStart(2, '0')}`

function ZoomBackdrop() {
  return (
    <img
      src={ROOM_IMAGE}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl"
    />
  )
}

function BackButton({ onClick, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={compact ? 'Back to Room' : undefined}
      className={[
        'absolute z-10 rounded-lg border border-[#9a6a2d] bg-[linear-gradient(135deg,#4a2c12,#160c05)] font-serif font-bold uppercase text-[#e0b35e] shadow-[0_0_18px_rgba(205,147,55,0.2)] transition hover:-translate-y-0.5 hover:border-[#d09a43] hover:bg-[linear-gradient(135deg,#633d18,#1d0f06)]',
        compact
          ? 'left-2 top-2 px-3 py-1.5 text-xs tracking-[0.06em] sm:left-4 sm:top-4 sm:px-5 sm:py-2.5 sm:text-sm sm:tracking-[0.14em]'
          : 'left-4 top-4 px-5 py-2.5 text-sm tracking-[0.14em]',
      ].join(' ')}
    >
      {compact ? '‹ Back' : '‹ Back to Room'}
    </button>
  )
}

function SymbolDial({ value, index, onChange, disabled }) {
  const entry = CLOCK_SYMBOLS[value]
  const circle = CHEST_CIRCLES[index]
  const changeSymbol = (direction) =>
    onChange((value + direction + CLOCK_SYMBOLS.length) % CLOCK_SYMBOLS.length)

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`Chest symbol ${index + 1}: ${entry.name}`}
      title={entry.name}
      onClick={() => changeSymbol(1)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault()
          changeSymbol(event.key === 'ArrowUp' ? 1 : -1)
        }
      }}
      className="absolute h-[14.6%] w-[8.6%] -translate-x-1/2 -translate-y-1/2 cursor-pointer overflow-hidden rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-m19-brass disabled:cursor-not-allowed"
      style={{ left: `${circle.left}%`, top: `${circle.top}%` }}
    >
      <svg
        viewBox={entry.crop.join(' ')}
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
        className="pointer-events-none absolute inset-[7%] h-[86%] w-[86%]"
      >
        <image
          href={SYMBOL_IMAGES[entry.id]}
          width={entry.size[0]}
          height={entry.size[1]}
        />
      </svg>
    </button>
  )
}

function LetterDial({
  value,
  index,
  onChange,
  onType,
  onMoveFocus,
  inputRef,
  disabled,
}) {
  const letterIndex = LETTERS.indexOf(value)
  const changeLetter = (direction) => {
    const nextIndex = letterIndex < 0
      ? (direction === 1 ? 0 : LETTERS.length - 1)
      : (letterIndex + direction + LETTERS.length) % LETTERS.length
    onChange(LETTERS[nextIndex])
  }

  const arrowButton = (direction) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => changeLetter(direction)}
      aria-label={`${direction === 1 ? 'Next' : 'Previous'} door letter ${index + 1}`}
      className="grid h-8 w-full place-items-center rounded-sm border border-m19-aged bg-linear-to-b from-m19-panel-light to-m19-ink text-m19-parchment shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_2px_4px_rgb(0_0_0/0.4)] transition hover:brightness-125 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
    >
      <svg
        viewBox="0 0 20 12"
        aria-hidden="true"
        className={`h-2.5 w-4 ${direction === -1 ? 'rotate-180' : ''}`}
      >
        <path
          d="M3 9 10 3 17 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )

  return (
    <div className="flex w-[clamp(40px,12vw,66px)] flex-col items-center gap-2">
      {arrowButton(1)}

      <input
        ref={inputRef}
        type="text"
        value={value}
        maxLength={1}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        disabled={disabled}
        autoFocus={index === 0}
        aria-label={`Door letter ${index + 1}`}
        aria-describedby="m19-panel-controls"
        onFocus={(event) => event.currentTarget.select()}
        onClick={(event) => event.currentTarget.select()}
        onChange={(event) => onType(event.target.value)}
        onPaste={(event) => {
          event.preventDefault()
          onType(event.clipboardData.getData('text'))
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            changeLetter(event.key === 'ArrowUp' ? 1 : -1)
          } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            onMoveFocus(event.key === 'ArrowLeft' ? -1 : 1)
          } else if (event.key === 'Backspace' && !value) {
            event.preventDefault()
            onMoveFocus(-1)
          }
        }}
        className="h-[clamp(64px,15vw,88px)] w-full cursor-text rounded-sm border-2 border-m19-aged bg-[radial-gradient(ellipse_at_top,var(--color-m19-panel-dark),var(--color-m19-ink))] text-center font-cinzel text-[clamp(26px,7vw,40px)] font-bold uppercase text-m19-parchment caret-m19-brass shadow-[inset_0_3px_12px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.12)] outline-none selection:bg-m19-brass/25 focus:border-m19-brass focus:ring-1 focus:ring-m19-brass/40 disabled:opacity-50"
      />

      {arrowButton(-1)}
    </div>
  )
}

function M19({ onComplete, session, onSessionUpdate, globalTimer = null, onSolved }) {
  const minigameId = session?.minigameId || MINIGAME_ID
  const initialDuration = session?.timerSeconds || GAME_SECONDS

  const [timerDurationSeconds, setTimerDurationSeconds] = useState(initialDuration)
  // The loader's startedAt only allocates a session; begunAt (Start pressed)
  // or a saved board means the player is already playing.
  const [secondsRemaining, setSecondsRemaining] = useState(() => {
    if (session?.startedAt && (session.begunAt || loadLocalSession())) {
      const elapsed = Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
      return Math.max(0, initialDuration - elapsed)
    }
    return initialDuration
  })
  const [hasStarted, setHasStarted] = useState(() => Boolean(session?.startedAt && (session.begunAt || loadLocalSession())))
  const [view, setView] = useState('room')
  const [dials, setDials] = useState(() => {
    const saved = loadLocalSession()
    return Array.isArray(saved?.dials) && saved.dials.length === 4 ? saved.dials : [0, 0, 0, 0]
  })
  const [boxSolved, setBoxSolved] = useState(() => {
    const saved = loadLocalSession()
    return Boolean(saved?.boxSolved)
  })
  const [panelOpen, setPanelOpen] = useState(false)
  const [letters, setLetters] = useState(() => {
    const saved = loadLocalSession()
    return Array.isArray(saved?.letters) && saved.letters.length === 4 ? saved.letters : ['A', 'A', 'A', 'A']
  })
  const letterInputRefs = useRef([])
  const [won, setWon] = useState(() => Boolean(session?.won))
  const [bgMuted, setBgMuted] = useState(false)
  const bgAudioRef = useRef(null)

  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(false)
  const handleWinRef = useRef(false)
  const startedAtRef = useRef(session?.startedAt ? new Date(session.startedAt).getTime() : null)

  const timeUp = hasStarted && secondsRemaining === 0 && !won
  const locked = !hasStarted || won || timeUp

  const outcome = useMemo(() => {
    if (won) {
      return {
        won: true,
        timeTakenSeconds: Math.max(1, timerDurationSeconds - secondsRemaining),
        retries: 0,
        hintsUsed: 0,
      }
    }
    if (timeUp) {
      return {
        won: false,
        timeTakenSeconds: timerDurationSeconds,
        retries: 0,
        hintsUsed: 0,
      }
    }
    return null
  }, [won, timeUp, timerDurationSeconds, secondsRemaining])

  useMinigameOutcome(outcome, onComplete)

  // Sync session and server timer directly on mount
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`)
        if (data?.game) {
          const game = data.game
          const rules = data.rules
          const duration = game.timerSeconds || rules?.timerSeconds || session?.timerSeconds || GAME_SECONDS
          setTimerDurationSeconds(duration)

          if (game.completed) {
            clearLocalSession()
            setHasStarted(true)
            if (game.won) {
              setWon(true)
            } else {
              handleLoseRef.current = true
              setSecondsRemaining(0)
            }
            return
          }

          if (game.startedAt && (game.begunAt || loadLocalSession())) {
            startedAtRef.current = new Date(game.startedAt).getTime()
            const elapsed = Math.max(
              0,
              Math.floor((Date.now() - startedAtRef.current) / 1000),
            )
            const remaining = Math.max(0, duration - elapsed)
            setSecondsRemaining(remaining)
            setHasStarted(true)

            if (remaining <= 0) {
              clearLocalSession()
              handleLoseRef.current = true
            } else {
              const saved = loadLocalSession()
              if (saved) {
                if (Array.isArray(saved.dials) && saved.dials.length === 4) setDials(saved.dials)
                if (typeof saved.boxSolved === 'boolean') setBoxSolved(saved.boxSolved)
                if (Array.isArray(saved.letters) && saved.letters.length === 4) setLetters(saved.letters)
              }
            }
          }
        }
      } catch (err) {
        console.warn('Could not sync minigame status from server:', err)
      }
    }

    syncSession()
  }, [minigameId, session?.timerSeconds])

  // Timer interval with wall-clock delta against startedAt
  useEffect(() => {
    if (!hasStarted || secondsRemaining === 0 || won) {
      return undefined
    }

    const timer = window.setInterval(() => {
      if (startedAtRef.current) {
        const elapsed = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))
        setSecondsRemaining(Math.max(0, timerDurationSeconds - elapsed))
      } else {
        setSecondsRemaining((current) => Math.max(0, current - 1))
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [hasStarted, secondsRemaining, won, timerDurationSeconds])

  // Record loss on server when time expires
  useEffect(() => {
    if (!timeUp || won || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()

    api
      .post('/minigames/complete', {
        minigameId,
        won: false,
        retries: 0,
        hintsUsed: 0,
        timeTakenSeconds: timerDurationSeconds,
      })
      .then(({ data }) => {
        if (data?.game) {
          onSessionUpdate?.(data.game)
        }
      })
      .catch((err) => {
        console.warn('Could not record loss on server:', err)
      })
  }, [timeUp, won, minigameId, timerDurationSeconds, onSessionUpdate])

  useEffect(() => {
    const backgroundAudio = bgAudioRef.current
    if (!backgroundAudio) return

    if (!hasStarted || view === 'radio' || won || timeUp) {
      backgroundAudio.pause()
      return
    }

    backgroundAudio.play().catch(() => {})
  }, [hasStarted, view, won, timeUp])

  const openView = (id) => {
    if (locked) return

    if (id === 'panel') {
      setPanelOpen(true)
      return
    }

    setView(id)
  }

  const closeView = () => setView('room')

  const setDial = (index, value) => {
    if (locked || boxSolved) return

    const next = dials.map((d, i) => (i === index ? value : d))
    setDials(next)

    const solved = next.every(
      (d, i) => CLOCK_SYMBOLS[d].id === BOX_SOLUTION[i],
    )

    if (solved) {
      setBoxSolved(true)
      saveLocalSession({ dials: next, boxSolved: true, letters })
    } else {
      saveLocalSession({ dials: next, boxSolved: false, letters })
    }
  }

  const handleWin = async () => {
    if (handleWinRef.current || won) return
    handleWinRef.current = true
    setWon(true)
    setPanelOpen(false)
    clearLocalSession()

    const timeTaken = Math.max(1, timerDurationSeconds - secondsRemaining)

    try {
      const { data } = await api.post('/minigames/complete', {
        minigameId,
        won: true,
        retries: 0,
        hintsUsed: 0,
        timeTakenSeconds: timeTaken,
      })
      if (data?.game) {
        onSessionUpdate?.(data.game)
      }
    } catch (err) {
      console.warn('Could not record win on server:', err)
    }

    onSolved?.()
  }

  const setLetter = (index, value) => {
    if (locked) return

    const next = [...letters]
    if (!value) {
      next[index] = ''
    } else {
      for (let offset = 0; offset < value.length && index + offset < next.length; offset += 1) {
        next[index + offset] = value[offset]
      }
    }
    setLetters(next)

    if (next.join('') === ANSWER_WORD) {
      handleWin()
    } else {
      saveLocalSession({ dials, boxSolved, letters: next })
    }
  }

  const focusLetter = (index) => {
    letterInputRefs.current[Math.max(0, Math.min(3, index))]?.focus()
  }

  const typeLetters = (index, rawValue) => {
    if (locked) return
    const value = rawValue.replace(/[^a-z]/gi, '').toUpperCase()
    if (rawValue && !value) return

    setLetter(index, value)
    if (value && index + value.length < letters.length) {
      focusLetter(index + value.length)
    }
  }

  const startGame = async () => {
    setHasStarted(true)
    startedAtRef.current = Date.now()
    let duration = timerDurationSeconds

    // Starts the server clock now (once per session), so the countdown and the
    // elapsed-time score exclude the time spent on the instructions.
    const game = await beginMinigame(minigameId)
    if (game) {
      if (game.timerSeconds) {
        duration = game.timerSeconds
        setTimerDurationSeconds(duration)
      }
      if (game.startedAt) {
        startedAtRef.current = new Date(game.startedAt).getTime()
        const elapsed = Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000))
        setSecondsRemaining(Math.max(0, duration - elapsed))
      }
      onSessionUpdate?.(game)
    }

    saveLocalSession({ dials, boxSolved, letters, hasStarted: true })
  }

  return (
    <main
      className="fixed inset-0 overflow-clip bg-[#0b0704] font-serif text-[#f2d59a]"
      aria-label="The Keeper's Study"
    >
      <div
        className="absolute inset-0 touch-pan-x overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="region"
        aria-label="Study room"
      >
        <div className="relative top-1/2 aspect-[3/2] w-[max(100%,150dvh)] -translate-y-1/2">
          <img
            src={ROOM_IMAGE}
            alt="A study filled with books, a radio, a carved clock and a locked box"
            className="absolute inset-0 h-full w-full object-contain"
          />

          {HOTSPOTS.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => openView(spot.id)}
              disabled={locked}
              aria-label={`Inspect the ${spot.label.toLowerCase()}`}
              className="absolute cursor-pointer disabled:cursor-not-allowed"
              style={{
                left: `${spot.left}%`,
                top: `${spot.top}%`,
                width: `${spot.width}%`,
                height: `${spot.height}%`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-4">
        <span className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-xs font-bold shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680] sm:text-sm">
          The Keeper&apos;s Study
        </span>

        {globalTimer && (
          <span className="rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] px-3 py-2 text-center text-xs font-bold sm:text-sm">
            {globalTimer}
          </span>
        )}

        <span className="rounded border border-[#624015] bg-[linear-gradient(135deg,#f0d481,#a9782f)] px-3 py-2 text-center text-xs font-bold tabular-nums shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680] sm:text-sm">
          Time: {formatTime(secondsRemaining)}
        </span>

        <button
          type="button"
          onClick={() => setBgMuted((current) => !current)}
          aria-label={bgMuted ? 'Unmute background music' : 'Mute background music'}
          aria-pressed={bgMuted}
          className="pointer-events-auto grid size-9 place-items-center rounded border border-[#4b321d] bg-[linear-gradient(135deg,#e3c886,#a97d3e)] text-sm font-bold shadow-[inset_0_1px_#fff0bd,inset_0_-2px_#61421f99,0_2px_#5a3d2680] transition hover:brightness-110 sm:size-10"
        >
          {bgMuted ? '🔇' : '🔊'}
        </button>
      </div>

      <audio ref={bgAudioRef} src={BG_AUDIO} loop muted={bgMuted} />

      {/* Radio zoom */}
      {view === 'radio' && (
        <div className="fixed inset-0 z-50 overflow-clip bg-black">
          <ZoomBackdrop />
          <BackButton onClick={closeView} />
          <img
            src={RADIO_IMAGE}
            alt="An old radio tuned to frequency 7139"
            className="absolute inset-0 h-full w-full object-contain p-[6%]"
          />
          <audio src={RADIO_AUDIO} autoPlay loop />
        </div>
      )}

      {/* Clock zoom (looping video) */}
      {view === 'clock' && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-clip bg-black">
          <div className="relative aspect-[848/478] w-[min(100%,177.4dvh)]">
            <video
              src={CLOCK_VIDEO}
              aria-label="Symbol clock"
              autoPlay
              loop
              muted
              playsInline
              className="absolute inset-0 h-full w-full object-contain"
            />
            <BackButton onClick={closeView} compact />
          </div>
        </div>
      )}

      {/* Box zoom: locked dial puzzle, then the opened box */}
      {view === 'box' && (
        <div className="fixed inset-0 z-50 overflow-clip bg-black">
          <ZoomBackdrop />
          <BackButton onClick={closeView} />

          <div className="absolute inset-0 grid place-items-center p-[6%]">
            <div className="relative aspect-[3/2] w-[min(100%,132vh)] max-w-[1400px]">
              <img
                src={boxSolved ? BOX_OPEN_IMAGE : BOX_LOCKED_IMAGE}
                alt={
                  boxSolved
                    ? 'The opened box, showing roman numerals and four words'
                    : 'A locked box with a four-symbol dial lock'
                }
                className="block h-full w-full object-contain"
              />

              {!boxSolved && dials.map((dial, index) => (
                <SymbolDial
                  key={index}
                  value={dial}
                  index={index}
                  onChange={(value) => setDial(index, value)}
                  disabled={locked}
                />
              ))}
            </div>
          </div>

          {boxSolved && (
            <p className="absolute bottom-[6%] left-1/2 w-[min(420px,88vw)] -translate-x-1/2 rounded-lg border border-[#5fd98a] bg-[#0b2a16e6] px-5 py-3 text-center text-sm font-bold text-[#c9f2d6] shadow-[0_10px_30px_rgba(0,0,0,0.6)]">
              Chest successfully opened. Read the numerals on the lid against the
              four words below&mdash;they spell your key.
            </p>
          )}
        </div>
      )}

      {/* Door panel: 4-letter word lock */}
      {panelOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-m19-ink/90 p-4 backdrop-blur-sm"
          role="presentation"
        >
          <section
            className="relative my-auto w-full max-w-[540px] rounded-sm border-4 border-m19-bronze bg-[radial-gradient(ellipse_at_top,var(--color-m19-panel-light),transparent_65%),repeating-linear-gradient(92deg,transparent_0_4px,var(--color-m19-grain)_5px_6px,transparent_7px_12px),linear-gradient(100deg,var(--color-m19-panel-dark),var(--color-m19-panel-light)_45%,var(--color-m19-panel-dark))] px-5 py-8 text-center text-m19-parchment shadow-[0_0_0_1px_var(--color-m19-aged),0_0_0_7px_var(--color-m19-panel-dark),0_24px_70px_rgb(0_0_0/0.75),inset_0_0_0_1px_var(--color-m19-aged),inset_0_0_30px_rgb(0_0_0/0.65)] sm:px-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m19-panel-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') setPanelOpen(false)
            }}
          >
            {['left-3 top-3', 'left-3 bottom-3', 'right-3 bottom-3'].map((position) => (
              <span
                key={position}
                aria-hidden="true"
                className={`absolute ${position} size-2.5 rounded-full border border-m19-bronze bg-linear-to-br from-m19-brass to-m19-aged shadow-[inset_0_1px_1px_rgb(255_255_255/0.3),0_1px_3px_rgb(0_0_0/0.8)]`}
              />
            ))}
            <button
              className="absolute right-2.5 top-2.5 grid size-8 place-items-center rounded-sm border border-m19-aged bg-linear-to-br from-m19-panel-light to-m19-ink text-xl text-m19-parchment transition hover:brightness-125"
              type="button"
              onClick={() => setPanelOpen(false)}
              aria-label="Close panel"
            >
              ×
            </button>

            <div className="mx-auto mb-4 flex max-w-[260px] items-center gap-3 text-m19-aged" aria-hidden="true">
              <span className="h-px flex-1 bg-linear-to-r from-transparent to-m19-aged" />
              <svg viewBox="0 0 64 32" className="h-6 w-12" fill="none" stroke="currentColor" strokeWidth="1.3">
                <path d="M32 2 40 16 32 30 24 16Z M4 16H24 M40 16H60 M12 16C12 6 21 6 24 16 M12 16C12 26 21 26 24 16 M52 16C52 6 43 6 40 16 M52 16C52 26 43 26 40 16" />
                <circle cx="32" cy="16" r="3" />
              </svg>
              <span className="h-px flex-1 bg-linear-to-l from-transparent to-m19-aged" />
            </div>

            <h2
              id="m19-panel-title"
              className="mb-2 font-cinzel text-lg font-bold uppercase tracking-[.16em] sm:text-xl"
            >
              The Door Panel
            </h2>
            <p className="mb-6 text-sm text-m19-parchment/75">
              Set the four-letter key.
            </p>

            <div className="mx-auto flex w-fit max-w-full justify-center gap-2 rounded-sm border border-m19-aged/70 bg-m19-ink/85 p-3 shadow-[inset_0_2px_15px_rgb(0_0_0/0.85),0_1px_0_rgb(255_255_255/0.12)] sm:gap-3 sm:p-4">
              {letters.map((letter, index) => (
                <LetterDial
                  key={index}
                  value={letter}
                  index={index}
                  inputRef={(input) => { letterInputRefs.current[index] = input }}
                  onChange={(value) => setLetter(index, value)}
                  onType={(value) => typeLetters(index, value)}
                  onMoveFocus={(direction) => focusLetter(index + direction)}
                  disabled={locked}
                />
              ))}
            </div>

            <p id="m19-panel-controls" className="mx-auto mt-5 max-w-[320px] text-xs leading-relaxed tracking-wide text-m19-parchment/70">
              Type your word, or turn each letter with the arrows.
            </p>
          </section>
        </div>
      )}

      {!hasStarted && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#17100b9c] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(400px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="m19-briefing-title"
          >
            <h2
              id="m19-briefing-title"
              className="mb-6 text-xl font-bold"
            >
              Inspect the room.
            </h2>

            <ul className="mb-6 list-disc space-y-2 pl-5 text-left text-sm leading-relaxed">
              <li>Click the radio, the clock, the locked box and the door panel to examine them.</li>
              <li>Clues from one object help you work out the next.</li>
              <li>Set the dials on the box to open it, then use what you find inside to enter the four-letter key on the door panel.</li>
              <li>The timer starts when you press Start Game and keeps running if you reload.</li>
            </ul>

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

      {timeUp && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(420px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="mb-2 text-2xl font-black uppercase tracking-[.16em] text-[#6e2f23]">
              Time&apos;s Up
            </h2>

            <p className="mx-auto max-w-[300px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              The candles gutter out before the door reveals its secret.
            </p>
          </section>
        </div>
      )}

      {won && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#0b0704ea] p-5 backdrop-blur-[2px]">
          <section
            className="relative w-[min(420px,calc(100vw-44px))] rounded-lg border-[7px] border-[#38291e] bg-[linear-gradient(135deg,#f0dba8,#c69b60)] p-7 text-center text-[#352317] shadow-[0_0_0_2px_#b6813d,0_0_0_7px_#20160e,0_24px_50px_#110b08c7,inset_0_0_0_2px_#f9e6b7,inset_0_0_26px_#55361966]"
            role="dialog"
            aria-modal="true"
          >
            <h2 className="mb-2 text-2xl font-black uppercase tracking-[.16em] text-[#2f5a2b]">
              The Door Opens
            </h2>

            <p className="mx-auto max-w-[300px] text-sm font-semibold leading-relaxed text-[#5b3d22]">
              The panel clicks into place. The door swings open.
            </p>
          </section>
        </div>
      )}
    </main>
  )
}

export default M19
