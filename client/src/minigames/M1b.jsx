import { useEffect, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'

import MG1B1 from '../assets/M1b/MG_1B_1 (1).png'
import MG1B2 from '../assets/M1b/MG_1B_2 (1).png'
import MG1B3 from '../assets/M1b/MG_1B_3 (1).png'
import Creepy1 from '../assets/M1b/MG_1B_creepy1.jpeg'
import Creepy2 from '../assets/M1b/MG_1B_creepy2.png'

const GAME_SECONDS = 15 * 60

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(
    seconds % 60
  ).padStart(2, '0')}`

const STAGES = [
  {
    kind: 'flowers',
    answer: 9,
    choices: [8, 9, 10],
  },
  {
    kind: 'fibonacci',
    answer: 8,
    choices: [7, 8, 9],
  },
  {
    kind: 'squares',
    answer: 36,
    choices: [32, 40, 36],
  },
]

const STAGE_IMAGES = [
  MG1B1,
  MG1B2,
  MG1B3,
]

function LibraryDoor({
  value,
  disabled,
  onChoose,
  doorIndex,
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChoose(value, doorIndex)}
      aria-label={`Choose ${value}`}
      onMouseDown={(event) => event.preventDefault()}
      className={`absolute top-0 h-full w-[29%] select-none appearance-none border-0 bg-transparent outline-none ring-0 transition-all duration-200 focus:outline-none focus:ring-0 focus-visible:outline-none active:bg-transparent ${
        doorIndex === 0
          ? 'left-[4%]'
          : doorIndex === 1
            ? 'left-[35.5%]'
            : 'right-[4%]'
      } ${
        disabled
          ? 'cursor-not-allowed'
          : 'cursor-pointer'
      }`}
    />
  )
}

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

        <p className="font-bold">
          Instructions to be added
        </p>

        <div className="my-4 h-px bg-[#66665c]" />

        <dl className="mx-3 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-left font-bold">
          <dt>Lives</dt>
          <dd className="text-right">3</dd>

          <dt>Time</dt>
          <dd className="text-right">15:00</dd>
        </dl>

        <div className="my-4 h-px bg-[#66665c]" />

        <button
          className="border border-[#565b52] bg-[#30352f] px-6 py-3 font-bold text-[#e1ded0] shadow-[inset_0_1px_#85877c33,0_2px_#000] transition hover:bg-[#3b403a]"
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
          className="absolute right-2.5 top-2.5 h-7 w-7 border border-[#4d514b] bg-[#30342f] text-xl font-bold leading-none text-[#dbd9ca]"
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

        <p className="font-bold">
          Instructions to be added
        </p>
      </section>
    </div>
  )
}

function OneB({ globalTimer = null, onSolved, onComplete }) {
  const [started, setStarted] = useState(false)
  const [seconds, setSeconds] = useState(GAME_SECONDS)
  const [lives, setLives] = useState(3)
  const [stage, setStage] = useState(0)
  const [feedback, setFeedback] = useState(null)
  const [instructionsOpen, setInstructionsOpen] = useState(false)
  const [complete, setComplete] = useState(false)
  useMinigameOutcome(complete ? true : lives === 0 || seconds === 0 ? false : null, onComplete)

  const timeUp = started && seconds === 0

  const locked =
    !started ||
    lives === 0 ||
    timeUp ||
    complete ||
    feedback !== null

  const current = STAGES[stage]

  useEffect(() => {
    if (
      !started ||
      seconds === 0 ||
      complete ||
      lives === 0
    ) {
      return undefined
    }

    const timer = window.setInterval(
      () =>
        setSeconds((remaining) =>
          Math.max(0, remaining - 1)
        ),
      1000
    )

    return () => window.clearInterval(timer)
  }, [started, seconds, complete, lives])

  useEffect(() => {
    if (!feedback) return undefined

    const timeout = window.setTimeout(() => {
      if (feedback.type === 'wrong') {
        setFeedback(null)
      } else if (stage === STAGES.length - 1) {
        setComplete(true)
        onSolved?.({ stages: 3 })
      } else {
        const nextStage = stage + 1
        setStage(nextStage)
        setFeedback(null)
      }
    }, feedback.type === 'wrong' ? 1150 : 750)

    return () => window.clearTimeout(timeout)
  }, [feedback, stage, onSolved])

  useEffect(() => {
    if (!instructionsOpen) return undefined

    const onKey = (event) => {
      if (event.key === 'Escape') {
        setInstructionsOpen(false)
      }
    }

    window.addEventListener('keydown', onKey)

    return () =>
      window.removeEventListener('keydown', onKey)
  }, [instructionsOpen])

  const chooseDoor = (value, doorIndex) => {
    if (locked) return

    if (value === current.answer) {
      setFeedback({
        type: 'correct',
        value,
      })
      return
    }

    setLives((currentLives) =>
      Math.max(0, currentLives - 1)
    )

    setFeedback({
      type: 'wrong',
      value,
      scare:
        doorIndex === 0
          ? 'creepy1'
          : 'creepy2',
    })
  }

  const currentImage = STAGE_IMAGES[stage]

  const creepyImage =
    feedback?.type === 'wrong'
      ? feedback.scare === 'creepy1'
        ? Creepy1
        : Creepy2
      : null

  return (
    <main
      className="relative min-h-screen w-full overflow-hidden bg-black font-sans"
      aria-label="Ancient library door puzzle"
    >
      {!started ? (
        <Briefing
          onStart={() => setStarted(true)}
        />
      ) : (
        <div className="relative min-h-screen w-full">

          <img
            src={creepyImage || currentImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />

          <div className="pointer-events-none absolute inset-0 bg-black/10" />

          <div className="absolute left-0 right-0 top-0 z-10 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-b from-black/70 via-black/30 to-transparent px-4 pb-12 pt-4 sm:px-6">

            <div className="flex flex-wrap gap-2">

              <span className="rounded border border-[#c8a96b]/60 bg-black/50 px-3 py-2 text-sm font-bold text-[#ead9a7] shadow-lg backdrop-blur-sm">
                Lives: {lives}
              </span>

              {globalTimer && (
                <span className="rounded border border-[#c8a96b]/60 bg-black/50 px-3 py-2 text-sm font-bold text-[#ead9a7] shadow-lg backdrop-blur-sm">
                  {globalTimer}
                </span>
              )}

              <span className="rounded border border-[#c8a96b]/60 bg-black/50 px-3 py-2 text-sm font-bold tabular-nums text-[#ead9a7] shadow-lg backdrop-blur-sm">
                Time: {formatTime(seconds)}
              </span>

            </div>

            <button
              className="rounded border border-[#c8a96b]/60 bg-black/50 px-3 py-2 text-sm font-bold text-[#ead9a7] shadow-lg backdrop-blur-sm transition hover:bg-black/70"
              type="button"
              onClick={() =>
                setInstructionsOpen(true)
              }
            >
              Instructions
            </button>

          </div>

<div className="absolute left-1/2 top-2 z-10 -translate-x-1/2 rounded border border-[#c8a96b]/50 bg-black/40 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.15em] text-[#ead9a7] shadow-lg backdrop-blur-sm">
  Stage {stage + 1} of 3
</div>

          {!feedback &&
            !complete &&
            !timeUp &&
            lives > 0 && (
              <div className="absolute inset-0 z-20">

                <LibraryDoor
                  value={current.choices[0]}
                  disabled={locked}
                  onChoose={chooseDoor}
                  doorIndex={0}
                />

                <LibraryDoor
                  value={current.choices[1]}
                  disabled={locked}
                  onChoose={chooseDoor}
                  doorIndex={1}
                />

                <LibraryDoor
                  value={current.choices[2]}
                  disabled={locked}
                  onChoose={chooseDoor}
                  doorIndex={2}
                />

              </div>
            )}

          {feedback?.type === 'correct' && (
            <div className="pointer-events-none absolute inset-0 z-30 bg-white/10" />
          )}

          {complete ? (
            <p className="absolute bottom-8 left-1/2 z-40 -translate-x-1/2 rounded border border-[#c8a96b] bg-black/75 px-6 py-3 text-center font-bold text-[#ead9a7] shadow-2xl backdrop-blur-sm">
              The restricted library passage has opened.
            </p>
          ) : timeUp ? (
            <p
              className="absolute bottom-8 left-1/2 z-40 -translate-x-1/2 rounded border border-red-900/70 bg-black/80 px-6 py-3 text-center font-bold text-red-200 shadow-2xl backdrop-blur-sm"
              role="alert"
            >
              Time&apos;s Up
            </p>
          ) : lives === 0 ? (
            <p
              className="absolute bottom-8 left-1/2 z-40 -translate-x-1/2 rounded border border-red-900/70 bg-black/80 px-6 py-3 text-center font-bold text-red-200 shadow-2xl backdrop-blur-sm"
              role="alert"
            >
              Out of Lives
            </p>
          ) : feedback?.type === 'wrong' ? (
            <p
              className="absolute bottom-8 left-1/2 z-40 -translate-x-1/2 rounded border border-red-900/60 bg-black/70 px-6 py-3 text-center font-bold text-[#e0c8b8] shadow-2xl backdrop-blur-sm"
              aria-live="polite"
            >
              The door leads into darkness.
            </p>
          ) : feedback?.type === 'correct' ? (
            <p
              className="absolute bottom-8 left-1/2 z-40 -translate-x-1/2 rounded border border-[#c8a96b]/70 bg-black/70 px-6 py-3 text-center font-bold text-[#ead9a7] shadow-2xl backdrop-blur-sm"
              aria-live="polite"
            >
              The door opens into weak light.
            </p>
          ) : null}

        </div>
      )}

      {instructionsOpen && (
        <Instructions
          onClose={() =>
            setInstructionsOpen(false)
          }
        />
      )}
    </main>
  )
}

export default OneB