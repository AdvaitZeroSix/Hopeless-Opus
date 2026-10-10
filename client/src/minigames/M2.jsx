import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import {
  ChevronLeft,
  ChevronRight,
  Clock3,
  GripVertical,
  Info,
  KeyRound,
  Skull,
  Trophy,
  X,
} from 'lucide-react'
import { M2_ASSETS } from './minigameAssets.js'

const GOOGLE_FONTS_URL = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700&display=swap'
const ASSETS = M2_ASSETS

const styles = {
  screen: "relative isolate h-svh min-h-svh w-full overflow-y-auto bg-[#090b0d] text-[#e9e1cd] font-['Manrope',sans-serif] [scrollbar-color:rgba(207,174,112,0.38)_transparent] [scrollbar-width:thin]",
  grain: 'pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle_at_76%_37%,rgba(255,198,111,0.12),transparent_32%),radial-gradient(circle_at_16%_82%,rgba(34,17,8,0.26),transparent_34%)]',
  kicker: 'm-0 block text-[0.61rem] font-bold tracking-[0.22em] text-[#c59b5b] uppercase',
  primaryButton: 'inline-flex min-w-[180px] cursor-pointer items-center justify-center gap-[0.65rem] rounded-full border border-[rgba(231,194,125,0.48)] bg-[linear-gradient(135deg,rgba(157,112,51,0.32),rgba(49,39,25,0.72))] px-5 py-[0.9rem] text-[0.73rem] font-bold tracking-[0.11em] text-[#f0e8d8] uppercase shadow-[0_15px_38px_rgba(0,0,0,0.27),inset_0_0_20px_rgba(237,196,119,0.05)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-[#efc980] hover:shadow-[0_19px_43px_rgba(0,0,0,0.34),0_0_22px_rgba(230,184,99,0.11)] [&_svg]:w-[17px]',
  instructionList: 'm-0 list-none border-t border-[rgba(88,55,29,0.3)] p-0',
  instructionItem: 'grid grid-cols-[2.25rem_1fr] gap-[0.85rem] border-b border-[rgba(88,55,29,0.18)] py-[0.76rem]',
  instructionNumber: "font-['DM_Mono',monospace] text-[0.67rem] leading-[1.65] font-medium text-[#7a451d]",
  instructionText: 'm-0 text-[0.75rem] leading-[1.6] text-[#4b3423]',
  poemLine: 'grid min-h-[58px] items-center border border-[rgba(104,67,36,0.3)] bg-[rgba(239,208,158,0.9)] px-4 py-[0.8rem] shadow-[0_8px_24px_rgba(43,22,8,0.2)] backdrop-blur-sm transition-[opacity,transform,border-color,background] duration-200 max-[800px]:px-3 max-[800px]:py-[0.7rem]',
  poemLineText: "m-0 font-['DM_Mono',monospace] text-[clamp(0.72rem,1.3vw,0.9rem)] leading-[1.5] font-medium text-[#4a3526] opacity-[var(--ink-opacity,1)] transition-opacity duration-200",
}

const GAME_DURATION_MS = 15 * 60 * 1000
const INK_FADE_START_MS = 30 * 1000
const ACTIVE_SCREENS = new Set(['cipher', 'order'])
const CIPHER_SENTENCE_IDS = [0, 2, 4, 6]

const INSTRUCTIONS = [
  'Press Start Game to begin a single 15-minute countdown. It keeps running while you decode, rearrange, or read the instructions.',
  'First, decode four encrypted lines shown in random order. Use Known Symbols to match each symbol to its English letter; A–N are provided, and the remaining mappings must be discovered.',
  'Type your answer into the dashes. Only letters are checked: spaces, commas, full stops, and other non-letter characters are ignored. Punctuation is shown automatically.',
  'Correct letters turn green and reveal every matching symbol in the current line. Mistakes turn red. Each discovered mapping is added to Known Symbols for use on every line.',
  'Use the on-screen arrows or progress markers to switch lines and revisit your answers. Navigation loops. Each line keeps its own revealed letters, even if you delete your answer.',
  'Click a dash to move the cursor and edit a letter. Keyboard arrows move the cursor while typing; when the answer is not focused, left and right arrows switch lines.',
  'Once all four answers are correct, you move automatically to the rearranging stage with all eight English poem lines.',
  'Arrange the poem according to its rhyme scheme. Lines 1 and 8 are fixed; drag and drop the six middle lines into their correct order.',
  'Press Check Order to submit your arrangement. If it is wrong, a message appears. Start dragging a line to clear the message, then rearrange and check again. A correct order wins the game.',
  'During the final 30 seconds, the poem’s ink fades slightly but stays readable. If time runs out, the verse is lost and the trial ends.',
  'Use the info button to open or close these instructions during either stage. Your session and retries are recorded on the server.',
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

function SceneBackdrop({ src, overlayClass = 'bg-[rgba(25,12,4,0.45)]' }) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden" aria-hidden="true">
      <img
        className="h-full w-full object-cover"
        src={src}
        alt=""
      />
      <div className={`absolute inset-0 ${overlayClass}`} />
    </div>
  )
}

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

const STORAGE_KEY = 'm2_buried_verse_session'

function saveLocalSession(session) {
  try {
    if (ACTIVE_SCREENS.has(session.screen)) {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          screen: session.screen,
          cipherOrder: session.cipherOrder,
          currentCipherIndex: session.currentCipherIndex,
          answers: session.answers,
          unlockedLetters: session.unlockedLetters,
          sentenceUnlocks: session.sentenceUnlocks,
          middleOrder: session.middleOrder,
        }),
      )
    }
  } catch {
    // Ignore storage errors in private browsing or constrained environments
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

function normalizedAnswer(answer) {
  return answer.toUpperCase().replace(/[^A-Z]/g, '')
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
}

function InstructionsList() {
  return (
    <ol className={styles.instructionList}>
      {INSTRUCTIONS.map((instruction, index) => (
        <li className={styles.instructionItem} key={instruction}>
          <span className={styles.instructionNumber}>{String(index + 1).padStart(2, '0')}</span>
          <p className={styles.instructionText}>{instruction}</p>
        </li>
      ))}
    </ol>
  )
}

function InstructionsScreen({ onStart }) {
  return (
    <section className={`${styles.screen} grid place-items-center p-[clamp(1rem,3vw,2.5rem)]`}>
      <SceneBackdrop src={ASSETS.parchmentScene} overlayClass="bg-[rgba(38,18,6,0.08)]" />
      <div className={styles.grain} aria-hidden="true" />
      <article className="max-h-[calc(100svh_-_2rem)] w-[min(610px,100%)] overflow-y-auto border border-[rgba(113,70,34,0.28)] bg-[rgba(238,205,151,0.78)] p-[clamp(1.4rem,3vw,2.5rem)] text-[#3f291a] shadow-[0_28px_70px_rgba(35,17,5,0.35),inset_0_0_45px_rgba(112,67,29,0.08)] backdrop-blur-[2px] [scrollbar-width:thin] max-[470px]:max-h-[calc(100svh_-_1.2rem)] max-[470px]:px-[1.1rem] max-[470px]:py-[1.35rem]">
        <p className={`${styles.kicker} text-[#7a451d]`}>HOPELESS OPUS · THE BURIED VERSE</p>
        <h1 className="mt-[0.52rem] mb-0 max-w-[540px] font-['Cinzel',serif] text-[clamp(1.8rem,4vw,3.25rem)] leading-[1.04] font-medium tracking-[-0.035em] text-[#3b2719]">Read before the ink wakes.</h1>
        <p className="mt-[0.75rem] mb-[1.2rem] max-w-[540px] text-[0.78rem] leading-[1.6] text-[#6b4b32]">Restore an encrypted poem, then return its scattered lines to their rightful order.</p>
        <InstructionsList />
        <button type="button" className={`${styles.primaryButton} mt-[1.55rem]`} onClick={onStart}>
          Start game <ChevronRight aria-hidden="true" />
        </button>
      </article>
    </section>
  )
}

function GlobalTimer({ remaining }) {
  return (
    <div
      className={`fixed top-[1.15rem] left-1/2 z-50 flex min-w-[174px] -translate-x-1/2 items-center justify-center gap-[0.7rem] rounded-full border bg-[rgba(12,14,15,0.76)] px-4 py-[0.58rem] text-[#e9e1cd] shadow-[0_10px_30px_rgba(0,0,0,0.28),inset_0_0_18px_rgba(219,179,104,0.04)] backdrop-blur-xl max-[470px]:top-[0.8rem] max-[470px]:min-w-[152px] max-[470px]:px-3 ${remaining <= 60_000 ? 'animate-pulse border-[rgba(217,82,73,0.7)] text-[#f09b92] shadow-[0_0_26px_rgba(209,60,53,0.18)] motion-reduce:animate-none' : 'border-[rgba(217,186,130,0.27)]'}`}
      aria-label={formatTime(remaining) + ' remaining'}
    >
      <Clock3 className="w-[17px] text-[#c59b5b]" aria-hidden="true" />
      <div>
        <span className="block text-[0.48rem] font-bold tracking-[0.18em] text-[#887f70]">GLOBAL TIME</span>
        <strong className="block font-['DM_Mono',monospace] text-[1.15rem] leading-[1.1] font-medium tracking-[0.08em]">{formatTime(remaining)}</strong>
      </div>
    </div>
  )
}

function InfoPanel({ onClose }) {
  return (
    <aside
      className="fixed top-[4.85rem] right-[clamp(1rem,3vw,2rem)] z-60 max-h-[min(73svh,575px)] w-[min(345px,calc(100vw_-_2rem))] overflow-y-auto border border-[rgba(92,56,28,0.35)] bg-[#e7c58d] bg-[length:auto_180%] bg-center bg-no-repeat px-[1.05rem] pt-4 pb-[1.15rem] text-[#3f291a] shadow-[0_22px_65px_rgba(0,0,0,0.48)] [scrollbar-width:thin] max-[470px]:top-[4.4rem] max-[470px]:right-[0.75rem] max-[470px]:w-[calc(100vw_-_1.5rem)] [&_li]:grid-cols-[1.7rem_1fr] [&_li]:py-[0.58rem] [&_li_p]:text-[0.67rem]"
      style={{ backgroundImage: `url(${ASSETS.cipherParchment})` }}
    >
      <header className="mb-[0.65rem] flex items-center justify-between text-[0.63rem] font-bold tracking-[0.18em] text-[#6d3e1d]">
        <span>HOW TO PLAY</span>
        <button className="grid h-[27px] w-[27px] cursor-pointer place-items-center border-0 bg-transparent p-0 text-[#54331e] [&_svg]:w-4" type="button" onClick={onClose} aria-label="Close instructions"><X aria-hidden="true" /></button>
      </header>
      <InstructionsList />
    </aside>
  )
}

function GameChrome({ remaining, infoOpen, onToggleInfo, onSkip }) {
  const [confirmSkip, setConfirmSkip] = useState(false)

  useEffect(() => {
    if (!confirmSkip) return undefined
    const timer = setTimeout(() => setConfirmSkip(false), 4000)
    return () => clearTimeout(timer)
  }, [confirmSkip])

  return (
    <>
      {onSkip && (
        <button
          type="button"
          onClick={() => {
            if (!confirmSkip) {
              setConfirmSkip(true)
            } else {
              onSkip()
            }
          }}
          className={`fixed top-[1.15rem] left-[clamp(1rem,3vw,2rem)] z-62 flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[0.72rem] font-bold tracking-[0.1em] uppercase backdrop-blur-xl transition-[color,background,transform,border-color] duration-200 hover:scale-105 max-[470px]:top-[0.8rem] max-[470px]:left-[0.75rem] max-[470px]:px-3 max-[470px]:text-[0.65rem] ${
            confirmSkip
              ? 'border-[#bd6963] bg-[rgba(139,47,37,0.85)] text-[#fce8e6] shadow-[0_0_15px_rgba(189,105,99,0.35)]'
              : 'border-[rgba(217,186,130,0.28)] bg-[rgba(13,15,16,0.72)] text-[#d9cfbc] hover:border-[rgba(238,200,130,0.65)] hover:bg-[rgba(97,72,36,0.46)] hover:text-[#efc980]'
          }`}
          aria-label={confirmSkip ? 'Confirm skipping minigame' : 'Skip minigame challenge'}
        >
          <span>{confirmSkip ? 'Confirm Skip (-5)?' : 'Skip Challenge'}</span>
        </button>
      )}
      <button
        type="button"
        className={`fixed top-[1.15rem] right-[clamp(1rem,3vw,2rem)] z-62 grid h-[46px] w-[46px] cursor-pointer place-items-center rounded-full border border-[rgba(217,186,130,0.28)] bg-[rgba(13,15,16,0.72)] text-[#d9cfbc] backdrop-blur-xl transition-[color,background,transform] duration-200 hover:scale-105 hover:bg-[rgba(97,72,36,0.46)] hover:text-[#efc980] max-[470px]:top-[0.8rem] max-[470px]:right-[0.75rem] [&_svg]:w-[19px] ${infoOpen ? 'scale-105 bg-[rgba(97,72,36,0.46)] text-[#efc980]' : ''}`}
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
    <p className="mb-[2.4rem] min-h-[5.2rem] text-center font-['DM_Mono',monospace] text-[clamp(1.35rem,2.8vw,2.35rem)] leading-[1.55] font-medium tracking-[0.055em] text-[#49301f] max-[800px]:text-[clamp(1.06rem,4.2vw,1.45rem)]" aria-label="Encrypted sentence">
      {sentence.split(' ').map((word, wordIndex) => (
        <span className="mr-[0.48em] inline-block whitespace-nowrap last:mr-0" key={wordIndex}>
          {Array.from(word).map((glyph, glyphIndex) => {
            const letter = GLYPH_TO_LETTER[glyph]
            const isRevealed = letter && unlocked.has(letter)
            return (
              <span className={isRevealed ? 'text-[#9a431f] [text-shadow:0_0_12px_rgba(151,70,31,0.22)] transition-all duration-300' : ''} key={glyphIndex}>
                {isRevealed ? letter : glyph}
              </span>
            )
          })}
        </span>
      ))}
    </p>
  )
}

function AnswerSlots({ expected, value, caretIndex, caretVisible, onMoveCaret }) {
  const words = expected.split(' ').map((word) => ({
    letters: normalizedAnswer(word),
    punctuation: word.replace(/[A-Z]/gi, ''),
  }))
  const expectedLength = normalizedAnswer(expected).length

  return (
    <div
      className="flex min-h-[94px] cursor-text flex-wrap content-center justify-center gap-x-[0.9rem] gap-y-4 px-4 py-5 pr-[3.6rem] font-['DM_Mono',monospace] text-[clamp(0.82rem,1.3vw,1rem)] font-medium tracking-[0.025em] uppercase"
      aria-hidden="true"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onMoveCaret(value.length)
      }}
    >
      {words.map((word, wordIndex) => {
        const startIndex = words
          .slice(0, wordIndex)
          .reduce((offset, precedingWord) => offset + precedingWord.letters.length, 0)

        return (
          <span className="relative inline-flex items-end gap-[0.2rem] whitespace-nowrap" key={`${word.letters}-${wordIndex}`}>
            {Array.from(word.letters).map((expectedCharacter, characterIndex) => {
              const answerIndex = startIndex + characterIndex
              const typedCharacter = value[answerIndex] || ''
              const isCorrect = typedCharacter === expectedCharacter
              const isCurrent = answerIndex === value.length
              const slotColor = typedCharacter
                ? isCorrect
                  ? 'border-[#52724f] text-[#36543b]'
                  : 'border-[#b24b3e] text-[#a1362d]'
                : isCurrent
                  ? 'border-[#9a431f] shadow-[0_2px_0_rgba(154,67,31,0.16)]'
                  : 'border-[rgba(86,53,30,0.46)] text-[#3d291c]'

              return (
                <span
                  className={`relative grid h-7 min-w-[1.05rem] place-items-center border-b-2 transition-[border-color,color,box-shadow] duration-150 ${slotColor}`}
                  data-answer-index={answerIndex}
                  key={answerIndex}
                  onPointerDown={(event) => {
                    event.preventDefault()
                    const bounds = event.currentTarget.getBoundingClientRect()
                    const clickedAfterCharacter = event.clientX > bounds.left + bounds.width / 2
                    onMoveCaret(answerIndex + (clickedAfterCharacter ? 1 : 0))
                  }}
                >
                  {typedCharacter}
                  {caretVisible && caretIndex === answerIndex && (
                    <span className="absolute top-[0.16rem] bottom-[0.16rem] -left-[0.08rem] w-px animate-[pulse_0.85s_steps(2,end)_infinite] bg-[#5b2b18]" />
                  )}
                </span>
              )
            })}
            {word.punctuation && (
              <span className="self-center text-[#4b3423]" aria-hidden="true">{word.punctuation}</span>
            )}
            {wordIndex === words.length - 1 && caretVisible && caretIndex === expectedLength && (
              <span className="absolute top-[0.16rem] right-[-0.12rem] bottom-[0.16rem] w-px animate-[pulse_0.85s_steps(2,end)_infinite] bg-[#5b2b18]" />
            )}
          </span>
        )
      })}
    </div>
  )
}

function CipherScreen({ session, setSession, remaining, infoOpen, onToggleInfo, onDecoded, onSkip, retries }) {
  const answerRef = useRef(null)
  const [caretIndex, setCaretIndex] = useState(0)
  const [answerFocused, setAnswerFocused] = useState(false)
  const sentenceId = session.cipherOrder[session.currentCipherIndex]
  const current = SENTENCES[sentenceId]
  const currentAnswer = session.answers[sentenceId]
  const currentExpectedAnswer = normalizedAnswer(current.answer)
  const currentIsCorrect = currentAnswer === currentExpectedAnswer
  const completedCount = CIPHER_SENTENCE_IDS.filter((id) => session.answers[id] === normalizedAnswer(SENTENCES[id].answer)).length
  const cipherCount = session.cipherOrder.length

  const navigate = useCallback((direction) => {
    setSession((currentSession) => ({
      ...currentSession,
      currentCipherIndex: (currentSession.currentCipherIndex + direction + currentSession.cipherOrder.length) % currentSession.cipherOrder.length,
    }))
  }, [setSession])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return
      event.preventDefault()
      navigate(event.key === 'ArrowRight' ? 1 : -1)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [navigate])

  useEffect(() => {
    answerRef.current?.focus()
    const nextCaretIndex = answerRef.current?.value.length ?? 0
    answerRef.current?.setSelectionRange(nextCaretIndex, nextCaretIndex)
    setCaretIndex(nextCaretIndex)
    setAnswerFocused(true)
  }, [session.currentCipherIndex])

  const moveCaret = (nextIndex) => {
    const clampedIndex = Math.max(0, Math.min(nextIndex, currentAnswer.length))
    answerRef.current?.focus()
    answerRef.current?.setSelectionRange(clampedIndex, clampedIndex)
    setCaretIndex(clampedIndex)
    setAnswerFocused(true)
  }

  const handleAnswer = (event) => {
    const rawAnswer = event.target.value
    const rawCaretIndex = event.target.selectionStart ?? rawAnswer.length
    const nextAnswer = normalizedAnswer(rawAnswer).slice(0, currentExpectedAnswer.length)
    const nextCaretIndex = Math.min(normalizedAnswer(rawAnswer.slice(0, rawCaretIndex)).length, nextAnswer.length)
    setCaretIndex(nextCaretIndex)
    window.requestAnimationFrame(() => answerRef.current?.setSelectionRange(nextCaretIndex, nextCaretIndex))
    const nextAnswers = session.answers.map((answer, index) => index === sentenceId ? nextAnswer : answer)
    const nextUnlocked = new Set(session.unlockedLetters)
    const nextSentenceUnlocks = session.sentenceUnlocks.map((letters) => [...letters])
    const currentSentenceUnlocks = new Set(nextSentenceUnlocks[sentenceId])

    Array.from(nextAnswer).forEach((character, index) => {
      if (character === currentExpectedAnswer[index]) {
        nextUnlocked.add(character)
        currentSentenceUnlocks.add(character)
      }
    })
    nextSentenceUnlocks[sentenceId] = [...currentSentenceUnlocks]

    const allCorrect = CIPHER_SENTENCE_IDS.every((id) => nextAnswers[id] === normalizedAnswer(SENTENCES[id].answer))
    const nextSession = {
      ...session,
      answers: nextAnswers,
      unlockedLetters: [...nextUnlocked],
      sentenceUnlocks: nextSentenceUnlocks,
      screen: allCorrect ? 'order' : session.screen,
    }
    saveLocalSession(nextSession)
    setSession(nextSession)
    if (allCorrect) onDecoded()
  }

  const answerState = currentAnswer.length === 0 ? 'empty' : currentIsCorrect ? 'correct' : 'incorrect'
  const answerShellState = answerState === 'correct'
    ? 'border-[rgba(52,117,70,0.72)] bg-[rgba(59,126,77,0.13)] shadow-[0_0_20px_rgba(59,126,77,0.1)]'
    : answerState === 'incorrect'
      ? 'border-[rgba(163,57,45,0.7)] bg-[rgba(139,47,37,0.1)] shadow-[inset_0_0_25px_rgba(139,47,37,0.06)]'
      : 'border-[rgba(91,57,30,0.28)] bg-[rgba(80,45,20,0.08)]'
  const answerStatusColor = answerState === 'correct'
    ? 'text-[#6fbb8b]'
    : answerState === 'incorrect'
      ? 'text-[#bd6963]'
      : 'text-[#72563f]'

  return (
    <section className={`${styles.screen} grid grid-cols-[minmax(230px,310px)_minmax(0,1fr)] overflow-hidden max-[800px]:block max-[800px]:h-svh max-[800px]:overflow-y-auto`}>
      <SceneBackdrop src={ASSETS.lineScenes[sentenceId]} overlayClass="bg-[rgba(31,15,5,0.58)]" />
      <div className={styles.grain} aria-hidden="true" />
      <GameChrome remaining={remaining} infoOpen={infoOpen} onToggleInfo={onToggleInfo} onSkip={onSkip} />

      <aside
        className="relative flex min-h-svh flex-col border-r border-[rgba(92,56,28,0.35)] bg-[#e5c28b] bg-[length:auto_115%] bg-center bg-no-repeat px-[clamp(1.2rem,2.5vw,2.1rem)] py-[clamp(1.5rem,3vw,2.8rem)] text-[#3f291a] shadow-[16px_0_60px_rgba(0,0,0,0.38)] max-[800px]:min-h-0 max-[800px]:border-r-0 max-[800px]:border-b max-[800px]:bg-[length:auto_340%] max-[800px]:px-[1.2rem] max-[800px]:pt-20 max-[800px]:pb-4 max-[470px]:px-[0.7rem]"
        style={{ backgroundImage: `url(${ASSETS.cipherParchment})` }}
      >
        <div className="flex items-center gap-[0.85rem] border-b border-[rgba(88,55,29,0.25)] pb-[1.35rem] max-[800px]:pb-[0.8rem] max-[470px]:px-2">
          <KeyRound className="w-6 text-[#7a451d]" aria-hidden="true" />
          <div><span className={`${styles.kicker} text-[#7a451d]`}>DECRYPTION KEY</span><h2 className="mt-[0.22rem] mb-0 font-['Cinzel',serif] text-[1.28rem] leading-[1.1] font-semibold text-[#3f291a]">Known symbols</h2></div>
        </div>
        <div className="mt-[1.2rem] grid grid-cols-2 gap-x-4 gap-y-[0.35rem] max-[800px]:mt-[0.8rem] max-[800px]:grid-cols-7 max-[800px]:gap-[0.35rem] max-[470px]:grid-cols-5">
          {[...KNOWN_SYMBOLS, ...DISCOVERABLE_SYMBOLS.filter(([letter]) => session.unlockedLetters.includes(letter))].map(([letter, glyph]) => (
            <div
              className={`grid min-h-9 grid-cols-[1.4rem_1fr_1.8rem] items-center text-[#3f291a] transition-[color,transform] duration-200 max-[800px]:min-h-[3.65rem] max-[800px]:grid-cols-1 max-[800px]:justify-items-center max-[800px]:gap-[0.1rem] max-[800px]:border max-[800px]:border-[rgba(88,55,29,0.24)] max-[800px]:bg-[rgba(247,220,174,0.4)] max-[800px]:p-1 ${KNOWN_SYMBOLS.some(([knownLetter]) => knownLetter === letter) ? '' : 'translate-x-0.5 text-[#913f1e] max-[800px]:-translate-y-0.5 max-[800px]:translate-x-0'}`}
              key={letter}
            >
              <span className="font-['DM_Mono',monospace] text-[1.1rem] leading-tight font-bold">{letter}</span>
              <i className="mx-2 border-t border-[rgba(88,55,29,0.24)] max-[800px]:hidden" aria-hidden="true" />
              <strong className={`text-center font-['DM_Mono',monospace] text-[1.5rem] leading-tight font-bold ${KNOWN_SYMBOLS.some(([knownLetter]) => knownLetter === letter) ? 'text-[#3f291a]' : 'text-[#913f1e] [text-shadow:0_0_12px_rgba(151,70,31,0.22)]'}`}>{glyph}</strong>
            </div>
          ))}
        </div>
        <div className="mt-auto flex items-end justify-between gap-4 border-t border-[rgba(88,55,29,0.25)] pt-[1.1rem] text-[0.62rem] tracking-[0.12em] text-[#6a4b34] uppercase max-[800px]:hidden">
          <span>Symbols known</span>
          <strong className="font-['DM_Mono',monospace] text-[1.55rem] leading-none font-medium text-[#7a451d]">{new Set([...KNOWN_SYMBOLS.map(([letter]) => letter), ...session.unlockedLetters]).size}<small className="text-[0.75rem] text-[#806b58]">/26</small></strong>
        </div>
        {retries > 0 && (
          <div className="mt-2 flex items-end justify-between gap-4 text-[0.62rem] tracking-[0.12em] text-[#6a4b34] uppercase max-[800px]:hidden">
            <span>Retries</span>
            <strong className="font-['DM_Mono',monospace] text-[1.1rem] leading-none font-medium text-[#7a451d]">{retries}</strong>
          </div>
        )}
      </aside>

      <main className="m-auto w-[min(100%,1120px)] px-[clamp(1.4rem,6vw,6.5rem)] pt-[clamp(6.4rem,11vh,8rem)] pb-8 max-[800px]:px-4 max-[800px]:pt-[1.6rem] max-[800px]:pb-8">
        <header className="mb-[clamp(1.5rem,4vh,3.1rem)] flex items-end justify-between gap-8 max-[800px]:mb-5 max-[800px]:items-start">
          <div><p className={styles.kicker}>TRIAL I · DECIPHER</p><h1 className="mt-[0.45rem] mb-0 font-['Cinzel',serif] text-[clamp(1.8rem,3.8vw,3.75rem)] leading-[1.08] font-medium tracking-[-0.035em] text-[#eee6d5] max-[800px]:max-w-[400px] max-[800px]:text-[clamp(1.65rem,7vw,2.5rem)]">Restore what time concealed.</h1></div>
          <div className="shrink-0 font-['DM_Mono',monospace] text-[0.8rem] font-medium text-[#766f63]" aria-label={completedCount + ' of ' + cipherCount + ' sentences restored'}>
            <strong className="text-[2.1rem] text-[#efc980] max-[800px]:text-[1.55rem]">{String(session.currentCipherIndex + 1).padStart(2, '0')}</strong><span>/ {String(cipherCount).padStart(2, '0')}</span>
          </div>
        </header>

        <div className="relative flex min-h-[355px] flex-col justify-center border border-[rgba(105,65,31,0.38)] bg-[rgba(238,205,151,0.96)] p-[clamp(1.5rem,4vw,3.4rem)] text-[#3f291a] shadow-[0_30px_80px_rgba(28,13,4,0.42),inset_0_0_70px_rgba(117,69,29,0.07)] backdrop-blur-sm max-[800px]:min-h-[340px] max-[470px]:px-4 max-[470px]:py-[1.35rem]">
          <span className="absolute top-[13px] left-[13px] h-8 w-8 border-t border-l border-[rgba(105,65,31,0.46)]" aria-hidden="true" />
          <span className="absolute top-[13px] right-[13px] h-8 w-8 border-t border-r border-[rgba(105,65,31,0.46)]" aria-hidden="true" />
          <CipherText sentence={current.cipher} unlockedLetters={session.sentenceUnlocks[sentenceId]} />
          <label className="mb-[0.55rem] flex justify-between text-[0.64rem] font-bold tracking-[0.16em] text-[#67462e] uppercase" htmlFor="decoded-answer">
            Your translation <span className="font-['DM_Mono',monospace] tracking-[0.04em] text-[#816248]">{currentAnswer.length}/{currentExpectedAnswer.length}</span>
          </label>
          <div className={`relative min-h-[96px] border transition-[border-color,box-shadow,background] duration-200 focus-within:border-[rgba(231,193,124,0.52)] focus-within:shadow-[0_0_0_3px_rgba(221,176,96,0.06)] ${answerShellState}`}>
            <AnswerSlots
              expected={current.answer}
              value={currentAnswer}
              caretIndex={caretIndex}
              caretVisible={answerFocused}
              onMoveCaret={moveCaret}
            />
            <textarea
              className="pointer-events-none absolute inset-0 z-10 block h-full w-full resize-none border-0 bg-transparent p-0 opacity-0 outline-0"
              ref={answerRef}
              id="decoded-answer"
              value={currentAnswer}
              onChange={handleAnswer}
              onFocus={() => setAnswerFocused(true)}
              onBlur={() => setAnswerFocused(false)}
              onSelect={(event) => setCaretIndex(event.currentTarget.selectionStart)}
              rows="2"
              spellCheck="false"
              autoComplete="off"
              aria-invalid={answerState === 'incorrect'}
              aria-describedby="answer-status"
            />
            <span className={`pointer-events-none absolute top-1/2 right-4 z-20 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full border font-['DM_Mono',monospace] text-base font-medium ${answerState === 'correct' ? 'border-[rgba(52,117,70,0.42)] text-[#347546]' : answerState === 'incorrect' ? 'border-[rgba(163,57,45,0.42)] text-[#a3392d]' : 'border-transparent'}`} aria-hidden="true">
              {answerState === 'correct' ? '✓' : answerState === 'incorrect' ? '×' : ''}
            </span>
          </div>
          <p className={`mt-[0.55rem] mb-0 min-h-[1.2rem] text-[0.66rem] ${answerStatusColor}`} id="answer-status" aria-live="polite">
            {answerState === 'correct'
              ? 'Sentence restored.'
              : answerState === 'incorrect'
                ? 'The inscription resists. Check each visible letter; spaces and punctuation are ignored.'
                : 'Type the letters only. Spaces and punctuation are optional.'}
          </p>
        </div>

        <footer className="mt-[1.65rem] grid grid-cols-[48px_minmax(180px,290px)_48px] items-center justify-center gap-4 max-[470px]:grid-cols-[42px_minmax(160px,1fr)_42px] max-[470px]:gap-[0.45rem]">
          <button className="grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-[rgba(213,187,139,0.28)] bg-[rgba(26,26,24,0.72)] text-[#d6cbb7] transition-[color,border-color,transform] duration-200 hover:scale-105 hover:border-[rgba(238,200,130,0.65)] hover:text-[#efc980] max-[470px]:h-[42px] max-[470px]:w-[42px] [&_svg]:w-5" type="button" onClick={() => navigate(-1)} aria-label="Previous sentence"><ChevronLeft aria-hidden="true" /></button>
          <div className="flex justify-center gap-[0.65rem] max-[470px]:gap-[0.35rem]" aria-label={completedCount + ' of ' + cipherCount + ' sentences restored'}>
            {session.cipherOrder.map((id, index) => (
              <button
                type="button"
                key={id}
                className={`h-1 cursor-pointer rounded-full border-0 p-0 transition-[width,background,box-shadow] duration-200 max-[470px]:w-[13px] ${index === session.currentCipherIndex ? 'w-[38px] bg-[#efc980] shadow-[0_0_10px_rgba(239,201,128,0.35)] max-[470px]:w-[23px]' : session.answers[id] === normalizedAnswer(SENTENCES[id].answer) ? 'w-[23px] bg-[#568166]' : 'w-[23px] bg-[#393936]'}`}
                onClick={() => setSession((state) => ({ ...state, currentCipherIndex: index }))}
                aria-label={'Go to encrypted sentence ' + (index + 1)}
              />
            ))}
          </div>
          <button className="grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-[rgba(213,187,139,0.28)] bg-[rgba(26,26,24,0.72)] text-[#d6cbb7] transition-[color,border-color,transform] duration-200 hover:scale-105 hover:border-[rgba(238,200,130,0.65)] hover:text-[#efc980] max-[470px]:h-[42px] max-[470px]:w-[42px] [&_svg]:w-5" type="button" onClick={() => navigate(1)} aria-label="Next sentence"><ChevronRight aria-hidden="true" /></button>
        </footer>
        <p className="mt-[0.8rem] mb-0 text-center text-[0.61rem] tracking-[0.08em] text-[#5f5b54] uppercase max-[470px]:text-[0.52rem]">Use ← → to move between inscriptions · navigation loops</p>
      </main>
    </section>
  )
}

function OrderScreen({ session, setSession, remaining, infoOpen, onToggleInfo, onWin, onSkip }) {
  const [draggingId, setDraggingId] = useState(null)
  const [previewOrder, setPreviewOrder] = useState(null)
  const [dragGhost, setDragGhost] = useState(null)
  const [checkState, setCheckState] = useState('idle')
  const pointerDragId = useRef(null)
  const previewOrderRef = useRef(null)
  const listRef = useRef(null)
  const feedbackRef = useRef(null)
  const linePositions = useRef(new Map())
  const displayOrder = previewOrder || session.middleOrder
  const inkOpacity = remaining >= INK_FADE_START_MS
    ? 1
    : 0.55 + (0.45 * remaining / INK_FADE_START_MS)

  useEffect(() => {
    if (checkState === 'incorrect') {
      feedbackRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [checkState])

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
      setSession((currentSession) => {
        const nextSession = { ...currentSession, middleOrder: finalOrder }
        saveLocalSession(nextSession)
        return nextSession
      })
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
    <section className={`${styles.screen} bg-[#2b1a0d]`} style={{ '--ink-opacity': inkOpacity }}>
      <SceneBackdrop src={ASSETS.parchmentScene} overlayClass="bg-[rgba(38,18,6,0.07)]" />
      <div className={styles.grain} aria-hidden="true" />
      <GameChrome remaining={remaining} infoOpen={infoOpen} onToggleInfo={onToggleInfo} onSkip={onSkip} />

      <main className="mx-auto w-[min(690px,calc(100%_-_2rem))] pt-[6.1rem] pb-12 max-[800px]:w-[min(calc(100%_-_1.2rem),690px)] max-[800px]:pt-24">
        <header className="mb-[1.65rem] text-center">
          <p className={`${styles.kicker} text-[#7a451d]`}>TRIAL II · REASSEMBLE</p>
          <h1 className="mt-[0.45rem] mb-[0.55rem] font-['Cinzel',serif] text-[clamp(1.8rem,4vw,3.3rem)] leading-[1.08] font-medium tracking-[-0.04em] text-[#3b2719]">Return the verse to memory.</h1>
          <p className="mx-auto max-w-[580px] text-[0.85rem] leading-[1.6] font-semibold text-[#4b3423]">Arrange all eight lines according to the rhyme scheme. The first and final lines are anchored; drag the six middle lines into their true order.</p>
        </header>

        <ol ref={listRef} className="m-0 grid list-none gap-[0.55rem] p-0">
          <li className={`${styles.poemLine} grid-cols-[34px_1fr_auto] gap-[0.8rem] border-[rgba(111,67,30,0.42)] bg-[linear-gradient(90deg,rgba(214,166,100,0.94),rgba(242,213,164,0.94))] max-[800px]:grid-cols-[27px_1fr]`}>
            <span className="font-['Cinzel',serif] text-[1.15rem] font-medium text-[#8c431f]">1</span>
            <p className={styles.poemLineText}>{SENTENCES[0].answer}</p>
            <span className="text-[0.53rem] font-bold tracking-[0.16em] text-[#78583d] max-[800px]:hidden">FIXED</span>
          </li>

          {displayOrder.map((id) => (
            <li
              key={id}
              className={`${styles.poemLine} grid-cols-[25px_1fr] gap-[0.65rem] touch-none cursor-grab select-none active:cursor-grabbing [&>svg]:w-[17px] [&>svg]:text-[#765437] ${draggingId === id ? 'border-dashed border-[rgba(128,74,32,0.58)] bg-[rgba(210,165,106,0.42)] opacity-[0.18]' : `hover:translate-x-[3px] hover:border-[rgba(126,72,30,0.56)] hover:bg-[rgba(247,220,174,0.97)] ${checkState === 'incorrect' ? 'border-[rgba(177,67,61,0.48)]' : ''}`}`}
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
              <p className={styles.poemLineText}>{SENTENCES[id].answer}</p>
            </li>
          ))}

          <li className={`${styles.poemLine} grid-cols-[34px_1fr_auto] gap-[0.8rem] border-[rgba(111,67,30,0.42)] bg-[linear-gradient(90deg,rgba(214,166,100,0.94),rgba(242,213,164,0.94))] max-[800px]:grid-cols-[27px_1fr]`}>
            <span className="font-['Cinzel',serif] text-[1.15rem] font-medium text-[#8c431f]">8</span>
            <p className={styles.poemLineText}>{SENTENCES[7].answer}</p>
            <span className="text-[0.53rem] font-bold tracking-[0.16em] text-[#78583d] max-[800px]:hidden">FIXED</span>
          </li>
        </ol>

        {dragGhost && (
          <div
            className={`${styles.poemLine} pointer-events-none fixed z-100 grid-cols-[25px_1fr] gap-[0.65rem] origin-center scale-[1.035] rotate-[var(--drag-tilt)] cursor-grabbing border-[rgba(126,72,30,0.7)] bg-[linear-gradient(100deg,rgba(249,221,173,0.98),rgba(218,171,110,0.98))] shadow-[0_25px_48px_rgba(39,19,6,0.52),0_0_28px_rgba(224,180,101,0.18)] will-change-[top,left,transform] [&>svg]:w-[17px] [&>svg]:text-[#8c431f]`}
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
            <p className={styles.poemLineText}>{SENTENCES[draggingId].answer}</p>
          </div>
        )}

        <div className="mt-[1.35rem] flex flex-col items-center gap-4 text-center">
          {checkState === 'incorrect' ? (
            <div ref={feedbackRef} role="alert" className="w-full rounded-lg border-2 border-[#a4382c] bg-[#f5d4bb] px-5 py-4 text-[#82291f] shadow-[0_10px_28px_rgba(104,36,23,0.22)]">
              <p className="m-0 flex items-center justify-center gap-2 text-[1.1rem] leading-[1.4] font-bold">
                <X className="h-6 w-6 shrink-0" aria-hidden="true" /> The order isn’t correct yet.
              </p>
              <p className="mt-2 mb-0 text-[0.9rem] leading-[1.6] font-semibold">Follow the rhyme scheme, rearrange the middle lines, and try again.</p>
            </div>
          ) : (
            <p className="m-0 text-[0.8rem] leading-[1.5] text-[#4b3423]">Read the poem from beginning to end before checking.</p>
          )}
          <button type="button" className={styles.primaryButton} onClick={checkOrder}>Check order</button>
        </div>
      </main>
    </section>
  )
}

function CompletionScreen() {
  return (
    <section className={`${styles.screen} grid place-items-center overflow-hidden bg-[#2b1a0d] text-center`}>
      <SceneBackdrop src={ASSETS.finalPoem} overlayClass="bg-[rgba(36,17,5,0.04)]" />
      <div className={styles.grain} aria-hidden="true" />
      <article className="absolute inset-0">
        <div className="absolute top-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[rgba(100,60,27,0.35)] bg-[rgba(238,205,151,0.9)] px-5 py-2 text-[#3f291a] shadow-[0_12px_32px_rgba(38,18,5,0.3)] backdrop-blur-sm">
          <Trophy className="w-5 text-[#8c431f]" aria-hidden="true" />
          <div className="text-left">
            <p className="m-0 text-[0.52rem] font-bold tracking-[0.2em] text-[#8c431f] uppercase">Game completed</p>
            <h1 className="m-0 font-['Cinzel',serif] text-base leading-tight font-semibold">The Buried Verse</h1>
          </div>
        </div>

        <div className="sr-only">
          {SENTENCES.map((sentence) => <p key={sentence.answer}>{sentence.answer}</p>)}
        </div>
      </article>
    </section>
  )
}

function GameOverScreen() {
  return (
    <section className={`${styles.screen} grid place-items-center bg-[radial-gradient(circle_at_center,rgba(88,27,24,0.28),transparent_36%),#0d090a] p-8 text-center`}>
      <SceneBackdrop src={ASSETS.background} overlayClass="bg-[rgba(42,10,8,0.68)]" />
      <div className={styles.grain} aria-hidden="true" />
      <article className="w-[min(670px,100%)] rounded-sm border border-[rgba(143,75,52,0.32)] bg-[rgba(24,10,8,0.68)] p-[clamp(1.5rem,4vw,3rem)] shadow-[0_28px_80px_rgba(0,0,0,0.45)] backdrop-blur-sm">
        <Skull className="w-9 text-[#b45d58]" aria-hidden="true" />
        <p className={`${styles.kicker} mt-[0.8rem] text-[#b96c65]`}>THE INK HAS DRIED</p>
        <h1 className="mt-[0.55rem] mb-[0.8rem] font-['Cinzel',serif] text-[clamp(2.4rem,7vw,6rem)] leading-none font-medium tracking-[-0.045em]">Time has taken the verse.</h1>
        <p className="mx-auto mt-0 mb-0 text-[0.82rem] text-[#9e8e88]">The time has expired, and the verse is lost to the ages.</p>
      </article>
    </section>
  )
}

function M2({ onComplete }) {
  const [session, setSession] = useState(emptySession)
  const [remaining, setRemaining] = useState(GAME_DURATION_MS)
  const [infoOpen, setInfoOpen] = useState(false)
  const [timerDurationMs, setTimerDurationMs] = useState(GAME_DURATION_MS)
  const [retries, setRetries] = useState(0)
  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(false)

  useMinigameOutcome(
    session.screen === 'complete' ? true : session.screen === 'gameover' ? false : null,
    onComplete,
  )

  // Call game lose API on gameover
  useEffect(() => {
    if (session.screen !== 'gameover' || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()
    api.post('/minigames/complete', {
      minigameId: 'MG2',
      won: false,
    }).catch((err) => {
      console.warn('Could not record loss on server:', err)
    })
  }, [session.screen])

  // Sync state with backend on mount
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get('/minigames/status/MG2')
        if (data?.game) {
          const game = data.game
          const rules = data.rules
          const duration = (game.timerSeconds || rules?.timerSeconds || 300) * 1000
          setTimerDurationMs(duration)
          if (game.retries !== undefined) setRetries(game.retries)

          if (game.completed) {
            clearLocalSession()
            setSession((s) => ({ ...s, screen: game.won ? 'complete' : 'gameover', deadline: null }))
            return
          }

          if (game.startedAt) {
            const elapsedMs = Math.max(0, Date.now() - new Date(game.startedAt).getTime())
            const remMs = Math.max(0, duration - elapsedMs)
            setRemaining(remMs)

            if (remMs <= 0) {
              clearLocalSession()
              setSession((s) => ({ ...s, screen: 'gameover', deadline: null }))
            } else {
              const saved = loadLocalSession()
              const base = emptySession()
              setSession({
                ...base,
                ...(saved || {}),
                screen: saved?.screen === 'order' ? 'order' : 'cipher',
                deadline: Date.now() + remMs,
                cipherOrder:
                  saved?.cipherOrder && saved.cipherOrder.length === CIPHER_SENTENCE_IDS.length
                    ? saved.cipherOrder
                    : shuffle(CIPHER_SENTENCE_IDS),
                middleOrder:
                  saved?.middleOrder && saved.middleOrder.length === 6
                    ? saved.middleOrder
                    : shuffle([1, 2, 3, 4, 5, 6]),
              })
            }
          }
        }
      } catch (err) {
        console.warn('Could not sync minigame status from server:', err)
      }
    }

    syncSession()
  }, [])

  useEffect(() => {
    if (!ACTIVE_SCREENS.has(session.screen) || !session.deadline) return undefined

    const tick = () => {
      const nextRemaining = Math.max(0, session.deadline - Date.now())
      setRemaining(nextRemaining)
      if (nextRemaining <= 0) {
        clearLocalSession()
        setSession((currentSession) =>
          ACTIVE_SCREENS.has(currentSession.screen)
            ? { ...currentSession, screen: 'gameover', deadline: null }
            : currentSession,
        )
        setInfoOpen(false)
      }
    }

    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  }, [session.deadline, session.screen])

  const startGame = async () => {
    let duration = timerDurationMs
    try {
      const { data } = await api.post('/minigames/start', { minigameId: 'MG2' })
      if (data?.game) {
        if (data.game.retries !== undefined) setRetries(data.game.retries)
        if (data.game.timerSeconds) {
          duration = data.game.timerSeconds * 1000
          setTimerDurationMs(duration)
        }
      }
    } catch (err) {
      console.warn('Could not start minigame on server:', err)
    }

    const deadline = Date.now() + duration
    const initial = {
      ...emptySession(),
      screen: 'cipher',
      deadline,
      cipherOrder: shuffle(CIPHER_SENTENCE_IDS),
      middleOrder: shuffle([1, 2, 3, 4, 5, 6]),
    }
    setSession(initial)
    saveLocalSession(initial)
    setRemaining(duration)
    setInfoOpen(false)
  }

  const handleSkip = async () => {
    try {
      await api.post('/minigames/skip', { minigameId: 'MG2' })
    } catch (err) {
      console.warn('Could not skip minigame on server:', err)
    }
    clearLocalSession()
    if (onComplete) {
      onComplete(false)
    }
  }

  const handleWin = async () => {
    setInfoOpen(false)
    clearLocalSession()
    try {
      await api.post('/minigames/complete', {
        minigameId: 'MG2',
        won: true,
      })
    } catch (err) {
      console.warn('Could not record win on server:', err)
    }
  }

  let activeScreen

  if (session.screen === 'instructions') activeScreen = <InstructionsScreen onStart={startGame} />
  else if (session.screen === 'gameover') activeScreen = <GameOverScreen />
  else if (session.screen === 'complete') activeScreen = <CompletionScreen />
  if (session.screen === 'order') {
    activeScreen = (
      <OrderScreen
        session={session}
        setSession={setSession}
        remaining={remaining}
        infoOpen={infoOpen}
        onToggleInfo={() => setInfoOpen((open) => !open)}
        onWin={handleWin}
        onSkip={handleSkip}
      />
    )
  }
  if (!activeScreen) {
    activeScreen = (
      <CipherScreen
        session={session}
        setSession={setSession}
        remaining={remaining}
        infoOpen={infoOpen}
        onToggleInfo={() => setInfoOpen((open) => !open)}
        onDecoded={() => setInfoOpen(false)}
        onSkip={handleSkip}
        retries={retries}
      />
    )
  }

  return (
    <>
      <title>The Buried Verse | Hopeless Opus</title>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
      {activeScreen}
    </>
  )
}

export default M2
