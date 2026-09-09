import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  GripVertical,
  Info,
  KeyRound,
  RotateCcw,
  Skull,
  Trophy,
  X,
} from 'lucide-react'
import './PoemCipherScreen.css'

const GAME_DURATION_MS = 15 * 60 * 1000
const INK_FADE_START_MS = 5 * 60 * 1000
const ACTIVE_SCREENS = new Set(['cipher', 'order'])

const INSTRUCTIONS = [
  'You have fifteen minutes to restore the buried verse. The timer begins when you press Start Game and never pauses.',
  'Decode eight encrypted sentences using the known-symbol key. Type every letter, space, and punctuation mark exactly.',
  'A correctly placed letter reveals that symbol throughout the current sentence. New mappings are added to Known Symbols.',
  'Use the left and right arrows—or the on-screen controls—to move between sentences. The navigation loops.',
  'After decoding all eight lines, arrange the six movable middle lines into the poem’s true order.',
  'The first and last lines are fixed. Press Check Order when you believe the poem is complete.',
  'Finish both trials before the global timer reaches zero.',
]

const KNOWN_SYMBOLS = [
  ['A', 'ʚ'], ['B', '∩'], ['C', '○'], ['D', '┐'], ['E', 'Ɛ'], ['F', '~'], ['G', 'ಗ'],
  ['H', 'ಳ'], ['I', '•'], ['J', 'ಜ'], ['K', '<'], ['L', 'ಲ'], ['M', 'ಮ'], ['N', 'ʃ'],
]

const DISCOVERABLE_SYMBOLS = [
  ['O', 'ಒ'], ['P', '∪'], ['Q', 'ಝ'], ['R', 'ರ'], ['S', 'ಸ'], ['T', 'ತ'], ['U', 'ಉ'],
  ['V', 'ವ'], ['W', 'ϟ'], ['X', '/'], ['Y', 'ಯ'],
]

const GLYPH_TO_LETTER = {
  'ʚ': 'A', '∩': 'B', '○': 'C', '┐': 'D', 'Ɛ': 'E', '~': 'F', 'ಗ': 'G',
  'ಳ': 'H', 'ળ': 'H', '•': 'I', 'ಜ': 'J', '<': 'K', 'ಲ': 'L', 'લ': 'L',
  'ಮ': 'M', 'ʃ': 'N', 'ಒ': 'O', '∪': 'P', 'ಝ': 'Q', 'ರ': 'R', 'ર': 'R',
  'ಸ': 'S', 'ತ': 'T', 'ત': 'T', 'ಉ': 'U', 'ವ': 'V', 'વ': 'V', 'ϟ': 'W',
  '/': 'X', 'ಯ': 'Y', 'ય': 'Y',
}

const SENTENCES = [
  {
    cipher: 'ϟಳƐʃ <•ʃಗ┐ಒಮಸ ಸಲƐ∪ತ ∩ƐʃƐʚತಳ ತಳƐ ϟƐ•ಗಳತ ಒ~ ತ•ಮƐ,',
    answer: 'WHEN KINGDOMS SLEPT BENEATH THE WEIGHT OF TIME,',
  },
  {
    cipher: 'ʚʃ┐ ಸʚ○ರƐ┐ ಳʚಲಲಸ ಗರƐϟ ಸತ•ಲಲ •ʃ ತಳƐ•ರ ┐Ɛ○ಲ•ʃƐ,',
    answer: 'AND SACRED HALLS GREW STILL IN THEIR DECLINE,',
  },
  {
    cipher: 'ತಳƐ ಝಉ•ಲಲ ಮʚಯ ∪Ɛರ•ಸಳ, ʚʃ┐ ತಳƐ ϟರ•ತತƐʃ ϟಒರ┐ ┐Ɛ○ʚಯ,',
    answer: 'THE QUILL MAY PERISH, AND THE WRITTEN WORD DECAY,',
  },
  {
    cipher: 'ಯƐತ ϟಳʚತ ʚʃ○•Ɛʃತ ಳʚʃ┐ಸ ಳʚವƐ ϟರಒಉಗಳತ ಸળʚಲಲ ʃಒತ ~ʚ┐Ɛ ʚϟʚಯ.',
    answer: 'YET WHAT ANCIENT HANDS HAVE WROUGHT SHALL NOT FADE AWAY.',
  },
  {
    cipher: 'ಸƐƐ< ϟળƐರƐ ಸತಒʃƐ ʚʃ┐ ○રʚ~ત ∪રƐಸƐરવƐ ತળƐ ∪ʚಸತ,',
    answer: 'SEEK WHERE STONE AND CRAFT PRESERVE THE PAST,',
  },
  {
    cipher: 'ϟળƐરƐ ƐવƐરಯ ○ʚರವƐ┐ ~ಒરಮ ಮʚ<Ɛಸ ಮƐಮಒરಯ ಲʚಸತ.',
    answer: 'WHERE EVERY CARVED FORM MAKES MEMORY LAST.',
  },
  {
    cipher: '∩ƐʃƐʚತળ ϟળʚತ ಸ•લƐʃತ ಳʚʃ┐ಸ ಳʚವƐ લƐ~ತ ∩Ɛಳ•ʃ┐,',
    answer: 'BENEATH WHAT SILENT HANDS HAVE LEFT BEHIND,',
  },
  {
    cipher: 'ತಳƐ ʃƐ/ત ~ಒરಗಒತತƐʃ ತರಉತಳ ʚϟʚ•ತಸ ತಒ ∩Ɛ ┐•ವ•ʃƐ┐',
    answer: 'THE NEXT FORGOTTEN TRUTH AWAITS TO BE DIVINED',
  },
]

function shuffle(values) {
  let result
  do {
    result = [...values]
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
    }
  } while (result.length > 1 && result.every((value, index) => value === values[index]))
  return result
}

function emptySession() {
  return {
    screen: 'instructions',
    deadline: null,
    cipherOrder: [],
    currentCipherIndex: 0,
    answers: SENTENCES.map(() => ''),
    unlockedLetters: [],
    sentenceUnlocks: SENTENCES.map(() => []),
    middleOrder: [],
  }
}

function normalizedAnswer(answer) {
  return answer.trimEnd()
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
}

function InstructionsList() {
  return (
    <ol className="verse-instruction-list">
      {INSTRUCTIONS.map((instruction, index) => (
        <li key={instruction}>
          <span>{String(index + 1).padStart(2, '0')}</span>
          <p>{instruction}</p>
        </li>
      ))}
    </ol>
  )
}

function InstructionsScreen({ onStart }) {
  return (
    <section className="verse-screen verse-instructions-screen">
      <div className="verse-grain" aria-hidden="true" />
      <article className="verse-instructions-card">
        <p className="verse-kicker">HOPELESS OPUS · THE BURIED VERSE</p>
        <h1>Read before the ink wakes.</h1>
        <p className="verse-intro">Restore an encrypted poem, then return its scattered lines to their rightful order.</p>
        <InstructionsList />
        <button type="button" className="verse-primary-button" onClick={onStart}>
          Start game <ChevronRight aria-hidden="true" />
        </button>
      </article>
    </section>
  )
}

function GlobalTimer({ remaining }) {
  return (
    <div className={'verse-global-timer' + (remaining <= 60_000 ? ' danger' : '')} aria-label={formatTime(remaining) + ' remaining'}>
      <Clock3 aria-hidden="true" />
      <div>
        <span>GLOBAL TIME</span>
        <strong>{formatTime(remaining)}</strong>
      </div>
    </div>
  )
}

function InfoPanel({ onClose }) {
  return (
    <aside className="verse-info-panel">
      <header>
        <span>HOW TO PLAY</span>
        <button type="button" onClick={onClose} aria-label="Close instructions"><X aria-hidden="true" /></button>
      </header>
      <InstructionsList />
    </aside>
  )
}

function GameChrome({ remaining, infoOpen, onToggleInfo }) {
  return (
    <>
      <button
        type="button"
        className={'verse-info-button' + (infoOpen ? ' active' : '')}
        onClick={onToggleInfo}
        aria-label="Toggle complete instructions"
        aria-expanded={infoOpen}
      >
        <Info aria-hidden="true" />
      </button>
      <GlobalTimer remaining={remaining} />
      {infoOpen && <InfoPanel onClose={onToggleInfo} />}
    </>
  )
}

function CipherText({ sentence, unlockedLetters }) {
  const unlocked = new Set(unlockedLetters)

  return (
    <p className="cipher-text" aria-label="Encrypted sentence">
      {sentence.split(' ').map((word, wordIndex) => (
        <span className="cipher-word" key={wordIndex}>
          {Array.from(word).map((glyph, glyphIndex) => {
            const letter = GLYPH_TO_LETTER[glyph]
            const isRevealed = letter && unlocked.has(letter)
            return (
              <span className={isRevealed ? 'revealed-glyph' : ''} key={glyphIndex}>
                {isRevealed ? letter : glyph}
              </span>
            )
          })}
        </span>
      ))}
    </p>
  )
}

function CipherScreen({ session, setSession, remaining, infoOpen, onToggleInfo, onDecoded }) {
  const answerRef = useRef(null)
  const sentenceId = session.cipherOrder[session.currentCipherIndex]
  const current = SENTENCES[sentenceId]
  const currentAnswer = session.answers[sentenceId]
  const currentIsCorrect = normalizedAnswer(currentAnswer) === current.answer
  const completedCount = session.answers.filter((answer, index) => normalizedAnswer(answer) === SENTENCES[index].answer).length

  const navigate = useCallback((direction) => {
    setSession((currentSession) => ({
      ...currentSession,
      currentCipherIndex: (currentSession.currentCipherIndex + direction + SENTENCES.length) % SENTENCES.length,
    }))
  }, [setSession])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      navigate(event.key === 'ArrowRight' ? 1 : -1)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [navigate])

  useEffect(() => {
    answerRef.current?.focus()
  }, [session.currentCipherIndex])

  const handleAnswer = (event) => {
    const nextAnswer = event.target.value.toUpperCase().replace(/\n/g, '')
    const nextAnswers = session.answers.map((answer, index) => index === sentenceId ? nextAnswer : answer)
    const nextUnlocked = new Set(session.unlockedLetters)
    const nextSentenceUnlocks = session.sentenceUnlocks.map((letters) => [...letters])
    const currentSentenceUnlocks = new Set(nextSentenceUnlocks[sentenceId])

    Array.from(nextAnswer).forEach((character, index) => {
      if (/[A-Z]/.test(character) && character === current.answer[index]) {
        nextUnlocked.add(character)
        currentSentenceUnlocks.add(character)
      }
    })
    nextSentenceUnlocks[sentenceId] = [...currentSentenceUnlocks]

    const allCorrect = nextAnswers.every((answer, index) => normalizedAnswer(answer) === SENTENCES[index].answer)
    setSession((currentSession) => ({
      ...currentSession,
      answers: nextAnswers,
      unlockedLetters: [...nextUnlocked],
      sentenceUnlocks: nextSentenceUnlocks,
      screen: allCorrect ? 'order' : currentSession.screen,
    }))
    if (allCorrect) onDecoded()
  }

  const answerState = currentAnswer.length === 0 ? 'empty' : currentIsCorrect ? 'correct' : 'incorrect'

  return (
    <section className="verse-screen poem-cipher-screen">
      <div className="verse-grain" aria-hidden="true" />
      <GameChrome remaining={remaining} infoOpen={infoOpen} onToggleInfo={onToggleInfo} />

      <aside className="known-symbols-panel">
        <div className="known-symbols-heading">
          <KeyRound aria-hidden="true" />
          <div><span>DECRYPTION KEY</span><h2>Known symbols</h2></div>
        </div>
        <div className="symbol-grid">
          {[...KNOWN_SYMBOLS, ...DISCOVERABLE_SYMBOLS.filter(([letter]) => session.unlockedLetters.includes(letter))].map(([letter, glyph]) => (
            <div className={KNOWN_SYMBOLS.some(([knownLetter]) => knownLetter === letter) ? 'symbol-pair' : 'symbol-pair discovered'} key={letter}>
              <span>{letter}</span><i aria-hidden="true" /><strong>{glyph}</strong>
            </div>
          ))}
        </div>
        <div className="discovery-meter">
          <span>Symbols known</span>
          <strong>{new Set([...KNOWN_SYMBOLS.map(([letter]) => letter), ...session.unlockedLetters]).size}<small>/26</small></strong>
        </div>
      </aside>

      <main className="cipher-stage">
        <header className="cipher-stage-header">
          <div><p className="verse-kicker">TRIAL I · DECIPHER</p><h1>Restore what time concealed.</h1></div>
          <div className="sentence-count" aria-label={completedCount + ' of 8 sentences restored'}>
            <strong>{String(session.currentCipherIndex + 1).padStart(2, '0')}</strong><span>/ 08</span>
          </div>
        </header>

        <div className="cipher-card">
          <span className="card-corner top-left" aria-hidden="true" />
          <span className="card-corner top-right" aria-hidden="true" />
          <CipherText sentence={current.cipher} unlockedLetters={session.sentenceUnlocks[sentenceId]} />
          <label className="answer-label" htmlFor="decoded-answer">
            Your translation <span>{normalizedAnswer(currentAnswer).length}/{current.answer.length}</span>
          </label>
          <div className={'answer-shell ' + answerState}>
            <textarea
              ref={answerRef}
              id="decoded-answer"
              value={currentAnswer}
              onChange={handleAnswer}
              rows="2"
              spellCheck="false"
              autoComplete="off"
              aria-invalid={answerState === 'incorrect'}
              aria-describedby="answer-status"
              placeholder="Type the sentence exactly, including spaces and punctuation…"
            />
            <span className="answer-mark" aria-hidden="true">
              {answerState === 'correct' ? '✓' : answerState === 'incorrect' ? '×' : ''}
            </span>
          </div>
          <p className={'answer-status ' + answerState} id="answer-status" aria-live="polite">
            {answerState === 'correct'
              ? 'Sentence restored.'
              : answerState === 'incorrect'
                ? 'The inscription resists. Check every letter, space, and mark.'
                : 'Correct letters reveal their symbol throughout this sentence and remain unlocked here.'}
          </p>
        </div>

        <footer className="cipher-navigation">
          <button type="button" onClick={() => navigate(-1)} aria-label="Previous sentence"><ChevronLeft aria-hidden="true" /></button>
          <div className="progress-track" aria-label={completedCount + ' of 8 sentences restored'}>
            {session.cipherOrder.map((id, index) => (
              <button
                type="button"
                key={id}
                className={(index === session.currentCipherIndex ? 'current ' : '') + (normalizedAnswer(session.answers[id]) === SENTENCES[id].answer ? 'solved' : '')}
                onClick={() => setSession((state) => ({ ...state, currentCipherIndex: index }))}
                aria-label={'Go to encrypted sentence ' + (index + 1)}
              />
            ))}
          </div>
          <button type="button" onClick={() => navigate(1)} aria-label="Next sentence"><ChevronRight aria-hidden="true" /></button>
        </footer>
        <p className="keyboard-hint">Use ← → to move between inscriptions · navigation loops</p>
      </main>
    </section>
  )
}

function OrderScreen({ session, setSession, remaining, infoOpen, onToggleInfo, onWin }) {
  const [draggingId, setDraggingId] = useState(null)
  const [previewOrder, setPreviewOrder] = useState(null)
  const [dragGhost, setDragGhost] = useState(null)
  const [checkState, setCheckState] = useState('idle')
  const pointerDragId = useRef(null)
  const previewOrderRef = useRef(null)
  const listRef = useRef(null)
  const linePositions = useRef(new Map())
  const displayOrder = previewOrder || session.middleOrder
  const inkOpacity = remaining >= INK_FADE_START_MS ? 1 : Math.max(0.06, remaining / INK_FADE_START_MS)

  useLayoutEffect(() => {
    if (!listRef.current) return
    const nextPositions = new Map()
    const lines = listRef.current.querySelectorAll('[data-line-id]')

    lines.forEach((line) => {
      const id = Number(line.dataset.lineId)
      const top = line.getBoundingClientRect().top
      const previousTop = linePositions.current.get(id)
      nextPositions.set(id, top)

      if (previousTop !== undefined && previousTop !== top && id !== draggingId) {
        line.animate(
          [{ transform: 'translateY(' + (previousTop - top) + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 180, easing: 'cubic-bezier(.2,.75,.25,1)' },
        )
      }
    })

    linePositions.current = nextPositions
  }, [displayOrder, draggingId])

  const updateDragPreview = (event) => {
    const sourceId = pointerDragId.current
    if (!sourceId || !listRef.current) return

    const otherLines = [...listRef.current.querySelectorAll('[data-line-id]')]
      .filter((line) => Number(line.dataset.lineId) !== sourceId)
      .map((line) => {
        const bounds = line.getBoundingClientRect()
        return { id: Number(line.dataset.lineId), center: bounds.top + bounds.height / 2 }
      })
      .sort((first, second) => first.center - second.center)
    const insertionIndex = otherLines.filter((line) => event.clientY > line.center).length
    const nextOrder = previewOrderRef.current.filter((id) => id !== sourceId)
    nextOrder.splice(insertionIndex, 0, sourceId)

    if (nextOrder.some((id, index) => id !== previewOrderRef.current[index])) {
      previewOrderRef.current = nextOrder
      setPreviewOrder(nextOrder)
    }

    setDragGhost((ghost) => ghost ? {
      ...ghost,
      left: event.clientX - ghost.pointerOffsetX,
      top: event.clientY - ghost.pointerOffsetY,
      tilt: Math.max(-2.2, Math.min(2.2, (event.clientX - ghost.startX) / 45)),
    } : ghost)
  }

  const finishDrag = (event, commit) => {
    if (commit && previewOrderRef.current) {
      const finalOrder = [...previewOrderRef.current]
      setSession((currentSession) => ({ ...currentSession, middleOrder: finalOrder }))
      setCheckState('idle')
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    pointerDragId.current = null
    previewOrderRef.current = null
    setDraggingId(null)
    setPreviewOrder(null)
    setDragGhost(null)
  }

  const checkOrder = () => {
    const correct = session.middleOrder.every((id, index) => id === index + 1)
    if (correct) {
      setSession((currentSession) => ({ ...currentSession, screen: 'complete', deadline: null }))
      onWin()
      return
    }
    setCheckState('incorrect')
  }

  return (
    <section className="verse-screen order-screen" style={{ '--ink-opacity': inkOpacity }}>
      <div className="verse-grain" aria-hidden="true" />
      <GameChrome remaining={remaining} infoOpen={infoOpen} onToggleInfo={onToggleInfo} />

      <main className="order-stage">
        <header className="order-header">
          <p className="verse-kicker">TRIAL II · REASSEMBLE</p>
          <h1>Return the verse to memory.</h1>
          <p>The first and final lines are anchored. Drag the six loose lines into their true order.</p>
        </header>

        <ol ref={listRef} className={'poem-order-list ' + checkState}>
          <li className="poem-line fixed-line">
            <span className="fixed-number">1</span>
            <p>{SENTENCES[0].answer}</p>
            <span className="fixed-label">FIXED</span>
          </li>

          {displayOrder.map((id) => (
            <li
              key={id}
              className={'poem-line movable-line' + (draggingId === id ? ' dragging' : '')}
              data-line-id={id}
              onPointerDown={(event) => {
                if (event.button !== 0) return
                event.preventDefault()
                const bounds = event.currentTarget.getBoundingClientRect()
                pointerDragId.current = id
                previewOrderRef.current = [...session.middleOrder]
                setPreviewOrder([...session.middleOrder])
                setDraggingId(id)
                setCheckState('idle')
                setDragGhost({
                  left: bounds.left,
                  top: bounds.top,
                  width: bounds.width,
                  height: bounds.height,
                  pointerOffsetX: event.clientX - bounds.left,
                  pointerOffsetY: event.clientY - bounds.top,
                  startX: event.clientX,
                  tilt: 0,
                })
                event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerMove={updateDragPreview}
              onPointerUp={(event) => finishDrag(event, true)}
              onPointerCancel={(event) => finishDrag(event, false)}
              aria-label={'Movable poem line: ' + SENTENCES[id].answer}
            >
              <GripVertical aria-hidden="true" />
              <p>{SENTENCES[id].answer}</p>
            </li>
          ))}

          <li className="poem-line fixed-line">
            <span className="fixed-number">8</span>
            <p>{SENTENCES[7].answer}</p>
            <span className="fixed-label">FIXED</span>
          </li>
        </ol>

        {dragGhost && (
          <div
            className="poem-line drag-ghost"
            style={{
              left: dragGhost.left,
              top: dragGhost.top,
              width: dragGhost.width,
              height: dragGhost.height,
              '--drag-tilt': dragGhost.tilt + 'deg',
            }}
            aria-hidden="true"
          >
            <GripVertical aria-hidden="true" />
            <p>{SENTENCES[draggingId].answer}</p>
          </div>
        )}

        <div className="order-actions">
          <p className={checkState} aria-live="polite">
            {checkState === 'incorrect' ? 'The rhythm is broken. Rearrange the middle lines and try again.' : 'Read the poem from beginning to end before checking.'}
          </p>
          <button type="button" className="verse-primary-button" onClick={checkOrder}>Check order</button>
        </div>
      </main>
    </section>
  )
}

function CompletionScreen({ onRestart }) {
  return (
    <section className="verse-screen completion-screen">
      <div className="verse-grain" aria-hidden="true" />
      <div className="completion-halo" aria-hidden="true" />
      <article className="completed-poem-card">
        <Trophy aria-hidden="true" />
        <p className="verse-kicker">THE VERSE REMEMBERS</p>
        <h1>The Buried Verse</h1>
        <div className="completed-poem">
          {SENTENCES.map((sentence) => <p key={sentence.answer}>{sentence.answer}</p>)}
        </div>
        <p className="victory-line">The forgotten truth is whole again.</p>
        <button type="button" className="verse-secondary-button" onClick={onRestart}>
          <RotateCcw aria-hidden="true" /> Play again
        </button>
      </article>
    </section>
  )
}

function GameOverScreen({ onRestart }) {
  return (
    <section className="verse-screen gameover-screen">
      <div className="verse-grain" aria-hidden="true" />
      <article>
        <Skull aria-hidden="true" />
        <p className="verse-kicker">THE INK HAS DRIED</p>
        <h1>Time has taken the verse.</h1>
        <p>The fifteen minutes are over, but the poem can still be sought again.</p>
        <button type="button" className="verse-primary-button" onClick={onRestart}>
          <RotateCcw aria-hidden="true" /> Restart game
        </button>
      </article>
    </section>
  )
}

function PoemCipherScreen() {
  const [session, setSession] = useState(emptySession)
  const [remaining, setRemaining] = useState(GAME_DURATION_MS)
  const [infoOpen, setInfoOpen] = useState(false)

  useEffect(() => {
    if (!ACTIVE_SCREENS.has(session.screen) || !session.deadline) return undefined

    const tick = () => {
      const nextRemaining = Math.max(0, session.deadline - Date.now())
      setRemaining(nextRemaining)
      if (nextRemaining <= 0) {
        setSession((currentSession) => ACTIVE_SCREENS.has(currentSession.screen)
          ? { ...currentSession, screen: 'gameover', deadline: null }
          : currentSession)
        setInfoOpen(false)
      }
    }

    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  }, [session.deadline, session.screen])

  const startGame = () => {
    const deadline = Date.now() + GAME_DURATION_MS
    setSession({
      ...emptySession(),
      screen: 'cipher',
      deadline,
      cipherOrder: shuffle(SENTENCES.map((_, index) => index)),
      middleOrder: shuffle([1, 2, 3, 4, 5, 6]),
    })
    setRemaining(GAME_DURATION_MS)
    setInfoOpen(false)
  }

  const restart = () => {
    setSession(emptySession())
    setRemaining(GAME_DURATION_MS)
    setInfoOpen(false)
  }

  if (session.screen === 'instructions') return <InstructionsScreen onStart={startGame} />
  if (session.screen === 'gameover') return <GameOverScreen onRestart={restart} />
  if (session.screen === 'complete') return <CompletionScreen onRestart={restart} />
  if (session.screen === 'order') {
    return (
      <OrderScreen
        session={session}
        setSession={setSession}
        remaining={remaining}
        infoOpen={infoOpen}
        onToggleInfo={() => setInfoOpen((open) => !open)}
        onWin={() => setInfoOpen(false)}
      />
    )
  }

  return (
    <CipherScreen
      session={session}
      setSession={setSession}
      remaining={remaining}
      infoOpen={infoOpen}
      onToggleInfo={() => setInfoOpen((open) => !open)}
      onDecoded={() => setInfoOpen(false)}
    />
  )
}

export default PoemCipherScreen
