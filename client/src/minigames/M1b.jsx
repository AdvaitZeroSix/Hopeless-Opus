import { useEffect, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { M1B_ASSETS } from './minigameAssets.js'

const { MG1B1, MG1B2, MG1B3, Creepy1, Creepy2 } = M1B_ASSETS

const STAGE_IMAGES = [MG1B1, MG1B2, MG1B3]
const GAME_SECONDS = 300 // 5 minutes matching minigameRules.js MG1B
const MAX_LIVES = 3

const formatTime = (totalSeconds) => {
  const mins = Math.floor(Math.max(0, totalSeconds) / 60)
  const secs = Math.max(0, totalSeconds) % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

/**
 * Chamber configurations:
 * Chamber 1: Plaque displays 5, 7, 6, 8, 7 -> ? (Answer is 9)
 *   - Door 0 (Left): 10
 *   - Door 1 (Middle): 9 (CORRECT)
 *   - Door 2 (Right): 8
 *
 * Chamber 2: Plaque displays 1, 1, 2, 3, 5 -> ? (Answer is 8)
 *   - Door 0 (Left): 7
 *   - Door 1 (Middle): 8 (CORRECT)
 *   - Door 2 (Right): 9
 *
 * Chamber 3: Plaque displays I, IV, IX, XVI, XXV -> ? (Answer is 36 / XXXVI)
 *   - Door 0 (Left): 32 (XXXII)
 *   - Door 1 (Middle): 40 (XL)
 *   - Door 2 (Right): 36 (XXXVI - CORRECT)
 */
const STAGES = [
  {
    kind: 'chamber1',
    answer: 9,
    doors: [
      { index: 0, value: 10, label: 'Door 1' },
      { index: 1, value: 9, label: 'Door 2' },
      { index: 2, value: 8, label: 'Door 3' },
    ],
  },
  {
    kind: 'chamber2',
    answer: 8,
    doors: [
      { index: 0, value: 7, label: 'Door 1' },
      { index: 1, value: 8, label: 'Door 2' },
      { index: 2, value: 9, label: 'Door 3' },
    ],
  },
  {
    kind: 'chamber3',
    answer: 36,
    doors: [
      { index: 0, value: 32, label: 'Door 1' },
      { index: 1, value: 40, label: 'Door 2' },
      { index: 2, value: 36, label: 'Door 3' },
    ],
  },
]

/**
 * Exact hitboxes matching the physical arched doors on the 1670x941 background artwork:
 * Top 0-22% is upper wall + pattern sequence plaque.
 * Bottom 94-100% is wooden floor.
 * Columns between doors are solid library wall frames.
 */
const DOOR_LAYOUTS = [
  {
    left: '4.5%',
    width: '25.5%',
    top: '22%',
    height: '72%',
    rounded: 'rounded-t-[42%]',
  },
  {
    left: '38.5%',
    width: '23%',
    top: '22%',
    height: '72%',
    rounded: 'rounded-t-[42%]',
  },
  {
    left: '70%',
    width: '25.5%',
    top: '22%',
    height: '72%',
    rounded: 'rounded-t-[42%]',
  },
]

function Briefing({ onStart }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur-sm"
      role="presentation"
    >
      <section
        className="w-full max-w-[430px] border-4 border-[#1c120c] bg-[#b6af99] p-7 text-center text-[#292b27] shadow-[0_0_0_2px_#77766c,0_18px_44px_#000d,inset_0_0_0_1px_#d7d0ba]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="oneb-briefing-title"
      >
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center border-2 border-[#77796d] bg-[#42473e] text-xl text-[#d0ceb9] shadow-[inset_0_0_0_4px_#252923]">
          ▣
        </div>

        <h2
          id="oneb-briefing-title"
          className="mb-3 text-lg font-bold uppercase tracking-[0.1em]"
        >
          Restricted Archive
        </h2>

        <p className="font-bold leading-relaxed">
          Three doors stand before you. Only one holds the correct path.
        </p>

        <div className="my-4 h-px bg-[#66665c]" />

        <div className="space-y-2 text-left text-xs sm:text-sm font-semibold leading-relaxed text-[#2f312c]">
          <p>
            • Inspect the sequence engraved on the archway plaque above the doors.
          </p>
          <p>
            • Deduce the missing term and click the door displaying the completing value.
          </p>
          <p>
            • Wrong doors plunge into darkness and consume 1 life.
          </p>
        </div>

        <div className="my-4 h-px bg-[#66665c]" />

        <dl className="mx-3 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-left font-bold">
          <dt>Lives</dt>
          <dd className="text-right">3</dd>

          <dt>Time</dt>
          <dd className="text-right">5:00</dd>
        </dl>

        <div className="my-4 h-px bg-[#66665c]" />

        <button
          className="border border-[#565b52] bg-[#30352f] px-6 py-3 font-bold text-[#e1ded0] shadow-[inset_0_1px_#85877c33,0_2px_#000] transition hover:bg-[#3b403a] cursor-pointer"
          type="button"
          onClick={onStart}
        >
          Start Game
        </button>
      </section>
    </div>
  )
}

function Instructions({ onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-5 backdrop-blur-sm"
      role="presentation"
      onMouseDown={onClose}
    >
      <section
        className="relative w-full max-w-[430px] border-4 border-[#20221f] bg-[#b6af99] p-7 text-center text-[#292b27] shadow-[0_0_0_1px_#77766c,0_18px_44px_#000d,inset_0_0_0_1px_#d7d0ba]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="oneb-instructions-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          className="absolute right-2.5 top-2.5 h-7 w-7 border border-[#4d514b] bg-[#30342f] text-xl font-bold leading-none text-[#dbd9ca] hover:bg-[#40453f] transition cursor-pointer"
          type="button"
          aria-label="Close instructions"
          onClick={onClose}
        >
          ×
        </button>

        <h2
          id="oneb-instructions-title"
          className="mb-3 text-lg font-bold uppercase tracking-[0.1em]"
        >
          Library Notice
        </h2>

        <div className="space-y-2 text-left text-xs sm:text-sm font-semibold leading-relaxed text-[#2f312c]">
          <p>
            • Inspect the sequence engraved on the archway plaque above the doors.
          </p>
          <p>
            • Deduce the missing term and click the door displaying the completing value.
          </p>
          <p>
            • Beware: Opening a wrong door plunges you into darkness and consumes 1 life.
          </p>
          <p className="border-t border-[#66665c] pt-2">
            • Clear all 3 chambers before your lives or time expire to unseal the archives.
          </p>
        </div>
      </section>
    </div>
  )
}

export default function OneB({
  session,
  onSessionUpdate,
  globalTimer = null,
  onSolved,
  onComplete,
}) {
  const minigameId = session?.minigameId || 'MG1B'
  const timerDurationSeconds = session?.timerSeconds || GAME_SECONDS

  const [started, setStarted] = useState(false)
  const [seconds, setSeconds] = useState(() => {
    if (session?.startedAt) {
      const elapsed = Math.floor(
        (Date.now() - new Date(session.startedAt).getTime()) / 1000
      )
      return Math.max(0, timerDurationSeconds - elapsed)
    }
    return timerDurationSeconds
  })
  const [lives, setLives] = useState(session?.livesLeft ?? MAX_LIVES)
  const [retryCount, setRetryCount] = useState(session?.retries ?? 0)
  const [stage, setStage] = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [gameStatus, setGameStatus] = useState('playing') // 'playing' | 'won' | 'lost' | 'timed-out'
  const [isSubmitting, setIsSubmitting] = useState(false)

  const completeHandledRef = useRef(false)
  const secondsRef = useRef(seconds)
  const retryCountRef = useRef(retryCount)
  const onSolvedRef = useRef(onSolved)

  useEffect(() => {
    secondsRef.current = seconds
    retryCountRef.current = retryCount
    onSolvedRef.current = onSolved
  })

  // Sync session state from server if not mounted via loader
  useEffect(() => {
    let cancelled = false
    api
      .get(`/minigames/status/${minigameId}`)
      .then(({ data }) => {
        if (cancelled || !data?.game) return
        const game = data.game
        if (game.completed) {
          setGameStatus(game.won ? 'won' : 'lost')
          setStarted(true)
          return
        }
        if (game.startedAt) {
          const duration = game.timerSeconds || timerDurationSeconds
          const elapsed = Math.floor(
            (Date.now() - new Date(game.startedAt).getTime()) / 1000
          )
          setSeconds(Math.max(0, duration - elapsed))
        }
        if (typeof game.livesLeft === 'number') {
          setLives(game.livesLeft)
        }
        if (typeof game.retries === 'number') {
          setRetryCount(game.retries)
        }
      })
      .catch(() => {
        // Fallback to initial props
      })
    return () => {
      cancelled = true
    }
  }, [minigameId, timerDurationSeconds])

  const timeUp = started && seconds === 0
  const complete = gameStatus === 'won'
  const isGameOver =
    gameStatus === 'won' ||
    gameStatus === 'lost' ||
    gameStatus === 'timed-out' ||
    complete ||
    lives === 0 ||
    timeUp

  const locked =
    !started ||
    isGameOver ||
    gameStatus !== 'playing' ||
    feedback !== null

  const current = STAGES[stage]

  // Countdown timer effect
  useEffect(() => {
    if (!started || seconds === 0 || gameStatus !== 'playing') {
      return undefined
    }

    const timer = window.setInterval(() => {
      setSeconds((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(timer)
          setGameStatus('timed-out')
          if (!completeHandledRef.current) {
            completeHandledRef.current = true
            api
              .post('/minigames/complete', {
                minigameId,
                won: false,
                retries: retryCountRef.current,
                hintsUsed: 0,
                timeTakenSeconds: timerDurationSeconds,
              })
              .catch(() => {})
          }
          return 0
        }
        return remaining - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [started, seconds, gameStatus, minigameId, timerDurationSeconds])

  // Handle feedback timeouts (stage progression or wrong door return)
  // CRITICAL: Must depend ONLY on feedback to avoid seconds interval resetting the timer!
  useEffect(() => {
    if (!feedback) return undefined

    const isWrong = feedback.type === 'wrong'
    const duration = isWrong ? 1200 : 800

    const timeout = window.setTimeout(() => {
      if (isWrong) {
        setFeedback(null)
        if (feedback.isTerminal) {
          setGameStatus('lost')
          if (!completeHandledRef.current) {
            completeHandledRef.current = true
            const elapsed = Math.max(1, timerDurationSeconds - secondsRef.current)
            api
              .post('/minigames/complete', {
                minigameId,
                won: false,
                retries: retryCountRef.current,
                hintsUsed: 0,
                timeTakenSeconds: elapsed,
              })
              .catch(() => {})
          }
        }
      } else {
        setFeedback(null)
        setStage((prev) => {
          if (prev >= STAGES.length - 1) {
            setGameStatus('won')
            onSolvedRef.current?.({ stages: 3 })
            if (!completeHandledRef.current) {
              completeHandledRef.current = true
              const elapsed = Math.max(1, timerDurationSeconds - secondsRef.current)
              api
                .post('/minigames/complete', {
                  minigameId,
                  won: true,
                  retries: retryCountRef.current,
                  hintsUsed: 0,
                  timeTakenSeconds: elapsed,
                })
                .catch(() => {})
            }
            return prev
          }
          return prev + 1
        })
      }
    }, duration)

    return () => window.clearTimeout(timeout)
  }, [feedback, minigameId, timerDurationSeconds])

  // Instructions modal ESC listener
  useEffect(() => {
    if (!instructionsOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setInstructionsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [instructionsOpen])

  // Start game handler
  const handleStartGame = () => {
    setStarted(true)
    api.post('/minigames/start', { minigameId }).catch(() => {})
  }

  // Door click handler: verifies chosen door value against current stage answer
  const chooseDoor = async (value, doorIndex) => {
    if (locked || isSubmitting) return

    if (value === current.answer) {
      setFeedback({
        type: 'correct',
        value,
        doorIndex,
      })
      return
    }

    // Wrong door picked: triggers fullscreen static darkness image & deducts life
    const nextLives = Math.max(0, lives - 1)
    const nextRetries = retryCount + 1
    setLives(nextLives)
    setRetryCount(nextRetries)
    onSessionUpdate?.({ retries: nextRetries, livesLeft: nextLives })

    setFeedback({
      type: 'wrong',
      value,
      doorIndex,
      scare: doorIndex === 0 ? 'creepy1' : 'creepy2',
      isTerminal: nextLives === 0,
    })

    setIsSubmitting(true)
    try {
      const { data } = await api.post('/minigames/retry-reset', {
        minigameId,
        deductLife: true,
      })
      if (typeof data?.livesLeft === 'number') {
        setLives(data.livesLeft)
      }
      if (typeof data?.retries === 'number') {
        setRetryCount(data.retries)
      }
      onSessionUpdate?.({
        retries: data?.retries ?? nextRetries,
        livesLeft: data?.livesLeft ?? nextLives,
      })
    } catch {
      // Retain optimistic decrements
    } finally {
      setIsSubmitting(false)
    }
  }

  // Story outcome handoff with 3.5s review delay
  const outcome =
    gameStatus === 'won'
      ? {
          won: true,
          success: true,
          retries: retryCount,
          hintsUsed: 0,
          timeTakenSeconds: Math.max(1, timerDurationSeconds - seconds),
        }
      : gameStatus === 'lost' || gameStatus === 'timed-out'
        ? {
            won: false,
            success: false,
            retries: retryCount,
            hintsUsed: 0,
            timeTakenSeconds: Math.max(1, timerDurationSeconds - seconds),
          }
        : null

  useMinigameOutcome(outcome, onComplete)

  const currentImage = STAGE_IMAGES[stage]
  const creepyImage =
    feedback?.type === 'wrong'
      ? feedback.scare === 'creepy1'
        ? Creepy1
        : Creepy2
      : null

  return (
    <main
      className="relative min-h-screen w-full overflow-hidden bg-black font-sans flex items-center justify-center select-none"
      aria-label="Ancient library door puzzle"
    >
      {/* STATIC FULLSCREEN DARKNESS IMAGE ON WRONG SELECTION (NO ANIMATIONS) */}
      {feedback?.type === 'wrong' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black pointer-events-auto"
          role="alert"
          aria-live="assertive"
        >
          <img
            src={creepyImage}
            alt="The door leads into darkness"
            className="h-full w-full object-cover object-center select-none pointer-events-none"
            draggable={false}
          />
        </div>
      )}

      {!started ? (
        <Briefing onStart={handleStartGame} />
      ) : (
        <div className="relative w-full h-full min-h-screen flex items-center justify-center">
          {/* Top HUD Control Bar */}
          <div className="absolute left-0 right-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent px-4 pb-10 pt-3 sm:px-6 pointer-events-auto">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#c8a96b]/60 bg-black/60 px-3 py-1.5 text-xs sm:text-sm font-bold text-[#ead9a7] shadow-lg backdrop-blur-sm">
                Lives: {lives}
              </span>

              {globalTimer && (
                <span className="rounded border border-[#c8a96b]/60 bg-black/60 px-3 py-1.5 text-xs sm:text-sm font-bold text-[#ead9a7] shadow-lg backdrop-blur-sm">
                  {globalTimer}
                </span>
              )}

              <span className="rounded border border-[#c8a96b]/60 bg-black/60 px-3 py-1.5 text-xs sm:text-sm font-bold tabular-nums text-[#ead9a7] shadow-lg backdrop-blur-sm">
                Time: {formatTime(seconds)}
              </span>
            </div>

            <div className="rounded border border-[#c8a96b]/50 bg-black/50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ead9a7] shadow-lg backdrop-blur-sm">
              Chamber {stage + 1} of 3
            </div>

            {!isGameOver && (
              <button
                className="rounded border border-[#c8a96b]/60 bg-black/60 px-3 py-1.5 text-xs sm:text-sm font-bold text-[#ead9a7] shadow-lg backdrop-blur-sm transition hover:bg-black/80 cursor-pointer"
                type="button"
                onClick={() => setInstructionsOpen(true)}
              >
                Instructions
              </button>
            )}
          </div>

          {/* Responsive aspect container matching 1670x941 background illustrations */}
          <div className="relative w-full max-h-screen aspect-[1670/941] max-w-[calc(100vh*(1670/941))] overflow-hidden shadow-2xl flex items-center justify-center">
            {/* Base chamber artwork remains visible */}
            <img
              src={currentImage}
              alt="Library chamber doors"
              className="w-full h-full object-fill pointer-events-none select-none"
              draggable={false}
            />

            {/* Impassable background overlay - clicking anywhere outside doors does nothing */}
            <div className="pointer-events-none absolute inset-0 bg-black/10" />

            {/* Interactive Door Hitboxes: strictly aligned to the arched door frames */}
            {!feedback && !isGameOver && (
              <div className="absolute inset-0 z-20 pointer-events-auto">
                {current.doors.map((door) => {
                  const layout = DOOR_LAYOUTS[door.index]
                  return (
                    <button
                      key={door.index}
                      type="button"
                      disabled={locked}
                      onClick={() => chooseDoor(door.value, door.index)}
                      aria-label={`Door ${door.index + 1}`}
                      title={`Door ${door.index + 1}`}
                      onMouseDown={(event) => event.preventDefault()}
                      className={`absolute select-none outline-none appearance-none border-0 bg-transparent ${
                        locked ? 'cursor-not-allowed' : 'cursor-pointer'
                      }`}
                      style={{
                        left: layout.left,
                        width: layout.width,
                        top: layout.top,
                        height: layout.height,
                      }}
                    />
                  )
                })}
              </div>
            )}

            {/* Status Feedback Messages */}
            {gameStatus === 'won' ? (
              <p className="absolute bottom-6 left-1/2 z-40 -translate-x-1/2 rounded border border-[#c8a96b] bg-black/85 px-6 py-2.5 text-center font-bold text-[#ead9a7] shadow-2xl backdrop-blur-sm text-sm sm:text-base">
                The restricted library passage has opened.
              </p>
            ) : gameStatus === 'timed-out' ? (
              <p
                className="absolute bottom-6 left-1/2 z-40 -translate-x-1/2 rounded border border-red-900/80 bg-black/90 px-6 py-2.5 text-center font-bold text-red-200 shadow-2xl backdrop-blur-sm text-sm sm:text-base"
                role="alert"
              >
                Time&apos;s Up
              </p>
            ) : lives === 0 ? (
              <p
                className="absolute bottom-6 left-1/2 z-40 -translate-x-1/2 rounded border border-red-900/80 bg-black/90 px-6 py-2.5 text-center font-bold text-red-200 shadow-2xl backdrop-blur-sm text-sm sm:text-base"
                role="alert"
              >
                Out of Lives
              </p>
            ) : feedback?.type === 'correct' ? (
              <p
                className="absolute bottom-6 left-1/2 z-40 -translate-x-1/2 rounded border border-[#c8a96b]/80 bg-black/85 px-6 py-2.5 text-center font-bold text-[#ead9a7] shadow-2xl backdrop-blur-sm text-sm sm:text-base"
                aria-live="polite"
              >
                The door opens into weak light.
              </p>
            ) : null}
          </div>
        </div>
      )}

      {instructionsOpen && !isGameOver && (
        <Instructions onClose={() => setInstructionsOpen(false)} />
      )}
    </main>
  )
}