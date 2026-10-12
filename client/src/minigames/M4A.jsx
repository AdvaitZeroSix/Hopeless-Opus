import { useEffect, useMemo, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { ChevronLeft, ChevronRight, ScrollText } from 'lucide-react'
import { M4A_ASSETS } from './minigameAssets.js'

const {
  statue: statueAsset,
  sanctuaryBackground: sanctuaryBackgroundAsset,
  bowImage,
  swordImage,
  spearImage,
  shieldImage,
  bowItemImage,
  swordItemImage,
  spearItemImage,
  shieldItemImage,
  winningImage,
  loseVideo,
} = M4A_ASSETS;

const weapons = [
  { id: 'weapon-bow', name: 'Bow', short: 'Bow', image: bowItemImage, reference: 'Bow of the warrior.' },
  { id: 'weapon-sword', name: 'Sword', short: 'Sword', image: swordItemImage, reference: 'Sword of the hero.' },
  { id: 'weapon-spear', name: 'Spear', short: 'Spear', image: spearItemImage, reference: 'Spear of the hunter.' },
  { id: 'weapon-shield', name: 'Shield', short: 'Shield', image: shieldItemImage, reference: 'Shield of the guardian.' },
]

const sculptures = [
  { id: 'weapon-bow', title: 'Bow', subtitle: 'Bow of the warrior', image: bowImage, position: 'left-[10.5%] top-[37%]' },
  { id: 'weapon-sword', title: 'Sword', subtitle: 'Sword of the hero', image: swordImage, position: 'right-[10.5%] top-[37%]' },
  { id: 'weapon-spear', title: 'Spear', subtitle: 'Spear of the hunter', image: spearImage, position: 'left-[10.5%] top-[80%]' },
  { id: 'weapon-shield', title: 'Shield', subtitle: 'Shield of the guardian', image: shieldImage, position: 'right-[10.5%] top-[80%]' },
]

const palms = [
  ['palm-1', 'Upper left palm', 'left-[12%] top-[21%]'],
  ['palm-2', 'Upper right palm', 'right-[12%] top-[21%]'],
  ['palm-3', 'Lower left palm', 'bottom-[45%] left-[15%]'],
  ['palm-4', 'Lower right palm', 'bottom-[45%] right-[15%]'],
].map(([id, label, position]) => ({ id, label, position }))

const order = ['weapon-bow', 'weapon-spear', 'weapon-shield', 'weapon-sword']
const TIME_LIMIT = 120
const poemStanzas = [
  [
    'Where dusk bids farewell to the sun, beneath the northern heavens, let the bow be drawn,',
    'Its curved form shall rest where the last light lingers till night is born.',
  ],
  [
    'Where dusk surrenders to the southern night, where western shadows fall below, let the spear arise,',
    'Its solemn point shall keep the darkened earth where evening embers softly glow.',
  ],
  [
    'Where dawn first crowns the southern sky, where eastern light returns, let the shield be found,',
    'A steadfast guardian of secrets that wake beneath the brightened ground.',
  ],
  [
    'Where dawn ascends the northern dome, where eastern fires are crowned, let the sword be bound,',
    'Its tempered edge shall guard the ancient heights where morning light is found.',
  ],
]
const expectedHands = { 'palm-1': 'weapon-bow', 'palm-2': 'weapon-sword', 'palm-3': 'weapon-spear', 'palm-4': 'weapon-shield' }
const getWeapon = (id) => weapons.find((weapon) => weapon.id === id)

const MINIGAME_ID = 'MG4A'
const STORAGE_KEY = 'm4a_sanctuary_session'
// How long an end screen stays up before the story moves on by itself;
// Continue moves on immediately.
const END_SCREEN_MS = 8000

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

export default function M4A({ onComplete }) {
  const [inspectedId, setInspectedId] = useState(null)
  const [acquiredIds, setAcquiredIds] = useState([])
  const [selected, setSelected] = useState(null)
  const [placements, setPlacements] = useState({})
  const [placementOrder, setPlacementOrder] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [result, setResult] = useState(null)
  const [poemPage, setPoemPage] = useState(0)
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT)
  const [started, setStarted] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [loseShown, setLoseShown] = useState(false)

  // Guards against double-firing in React 18 StrictMode
  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(false)
  // When Start was pressed; saved with the board so a reload resumes the same clock.
  const [startedAt, setStartedAt] = useState(null)

  const outcome = useMemo(() => {
    if (result === 'success') return { won: true, timeTakenSeconds: TIME_LIMIT - timeLeft }
    // Held back until the lose cinematic ends, so the result panel is actually seen
    if (result === 'timeout' && loseShown) return { won: false, timeTakenSeconds: TIME_LIMIT }
    return null
  }, [result, timeLeft, loseShown])

  useMinigameOutcome(outcome, onComplete, END_SCREEN_MS)

  const persist = (state) => saveLocalSession({ startedAt, ...state })

  // On mount: read the server session so the timer survives page reload.
  // sessionInitRef prevents the double-fire from React 18 StrictMode.
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${MINIGAME_ID}`)
        if (!data?.game) return

        const game = data.game
        const duration = game.timerSeconds || data.rules?.timerSeconds || TIME_LIMIT

        if (game.completed) {
          // Session already finished — jump straight to outcome screen
          clearLocalSession()
          setStarted(true)
          if (game.won) {
            setResult('success')
          } else {
            handleLoseRef.current = true
            setResult('timeout')
          }
          return
        }

        // A saved board means Start was already pressed in this tab; without
        // one the briefing stays up and Start gives the full countdown.
        const saved = loadLocalSession()
        if (game.startedAt && saved) {
          // The countdown began at Start, not when the loader opened the
          // session, so prefer the saved Start time when there is one.
          const anchor = saved.startedAt || game.startedAt
          const elapsed = Math.max(
            0,
            Math.floor((Date.now() - new Date(anchor).getTime()) / 1000),
          )
          const remaining = Math.max(0, duration - elapsed)
          setStartedAt(anchor)
          setTimeLeft(remaining)
          setStarted(true)

          if (remaining <= 0) {
            // Time expired while the user was away
            clearLocalSession()
            setResult('timeout')
          } else {
            if (Array.isArray(saved.acquiredIds)) setAcquiredIds(saved.acquiredIds)
            if (saved.placements && typeof saved.placements === 'object') setPlacements(saved.placements)
            if (Array.isArray(saved.placementOrder)) setPlacementOrder(saved.placementOrder)
          }
        }
      } catch (err) {
        console.warn('Could not sync M4A session from server:', err)
      }
    }

    syncSession()
  }, [])

  // 2-minute countdown: runs only after Start, time out ends the game.
  // Opening the instructions never pauses it.
  useEffect(() => {
    if (!started || result) return undefined
    if (timeLeft <= 0) {
      const timer = setTimeout(() => setResult('timeout'), 0)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setTimeLeft((value) => value - 1), 1000)
    return () => clearTimeout(timer)
  }, [timeLeft, result, started])

  // Record a loss on the server when time runs out.
  // handleLoseRef prevents duplicate calls under StrictMode and on reloads.
  useEffect(() => {
    if (result !== 'timeout' || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()
    api
      .post('/minigames/complete', { minigameId: MINIGAME_ID, won: false })
      .catch((err) => {
        console.warn('Could not record M4A timeout on server:', err)
      })
  }, [result])

  // Auto-dismiss toasts: start fading after 2s, remove after 2.5s
  useEffect(() => {
    if (!feedback || feedback.fading) return undefined
    const fadeTimer = setTimeout(() => setFeedback((value) => (value ? { ...value, fading: true } : value)), 2000)
    return () => clearTimeout(fadeTimer)
  }, [feedback])

  useEffect(() => {
    if (!feedback?.fading) return undefined
    const clearTimer = setTimeout(() => setFeedback(null), 500)
    return () => clearTimeout(clearTimer)
  }, [feedback])

  // Inspection popup: Escape closes it (backdrop click does too)
  useEffect(() => {
    if (!inspectedId) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setInspectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inspectedId])

  // Instructions overlay: Escape resumes (the timer never pauses)
  useEffect(() => {
    if (!showHelp) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setShowHelp(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showHelp])

  const available = useMemo(
    () => acquiredIds.filter((id) => !Object.values(placements).includes(id)),
    [acquiredIds, placements]
  )
  const inspectedSculpture = inspectedId ? sculptures.find((sculpture) => sculpture.id === inspectedId) : null
  const canSubmit = acquiredIds.length === 4 && palms.every((palm) => placements[palm.id])
  const say = (text, tone) => setFeedback({ text, tone, fading: false })

  function place(palmId, weaponId = selected) {
    if (!weaponId) return

    const old = placements[palmId]
    const next = placementOrder.filter((id) => id !== weaponId && id !== old)
    const nextPlacements = { ...placements, [palmId]: weaponId }
    const nextOrder = [...next, weaponId]
    setPlacements(nextPlacements)
    setPlacementOrder(nextOrder)
    setSelected(null)
    persist({ acquiredIds, placements: nextPlacements, placementOrder: nextOrder })
  }

  function allowDrop(event) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }

  function dropOnPalm(event, palmId) {
    event.preventDefault()
    place(palmId, event.dataTransfer.getData('application/x-vishnu-weapon'))
  }

  function remove(palmId) {
    const removed = placements[palmId]
    if (!removed) return
    const nextPlacements = { ...placements }
    delete nextPlacements[palmId]
    const nextOrder = placementOrder.filter((id) => id !== removed)
    setPlacements(nextPlacements)
    setPlacementOrder(nextOrder)
    persist({ acquiredIds, placements: nextPlacements, placementOrder: nextOrder })
  }

  function acquire(id) {
    if (!id || acquiredIds.includes(id)) return
    const nextAcquired = [...acquiredIds, id]
    setAcquiredIds(nextAcquired)
    say('Relic acquired', 'gain')
    setInspectedId(null)
    persist({ acquiredIds: nextAcquired, placements, placementOrder })
  }

  async function submit() {
    if (!canSubmit) return

    const correct =
      palms.every((palm) => placements[palm.id] === expectedHands[palm.id]) &&
      order.every((id, index) => placementOrder[index] === id)

    if (correct) {
      clearLocalSession()
      try {
        await api.post('/minigames/complete', { minigameId: MINIGAME_ID, won: true })
      } catch (err) {
        console.warn('Could not record M4A win on server:', err)
      }
      setResult('success')
      return
    }

    // Wrong arrangement — record a retry (MG4A has no lives, so deductLife: false)
    say('Wrong offering', 'loss')
    api
      .post('/minigames/retry-reset', { minigameId: MINIGAME_ID, deductLife: false })
      .catch((err) => {
        console.warn('Could not record M4A retry on server:', err)
      })
  }

  return (
    <main className="h-screen overflow-hidden bg-[#0e0d0c] font-sans text-[#e8dcc4] selection:bg-[#d6ae67]/40">
      <section className="relative flex h-full flex-col overflow-hidden" aria-label="Interactive Vishnu temple sanctum" inert={!started || inspectedId || showHelp || result ? true : undefined}>
        <img className="absolute inset-0 h-full w-full object-cover" src={sanctuaryBackgroundAsset} alt="" aria-hidden="true" />
        <div className="absolute inset-0 bg-[#100b06]/35 shadow-[inset_0_0_120px_rgba(0,0,0,.72)]" />

        <section className="relative min-h-0 flex-1 overflow-hidden">
          <div className="absolute left-1/2 top-5 z-20 flex -translate-x-1/2 items-center gap-4 border border-[#dfbf7b]/55 bg-[#0a0704]/90 px-4 py-2 text-sm shadow-xl">
            <span aria-hidden="true" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[conic-gradient(from_210deg,#8b5a2b,#f2d78f,#8b5a2b,#5d3a15,#8b5a2b)] shadow-[0_2px_6px_rgba(0,0,0,.6)]">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[radial-gradient(circle_at_50%_35%,#2b1d12,#0d0805)] shadow-[inset_0_0_0_1px_rgba(242,215,143,.35)]">
                <span className="mt-1.5 font-serif text-[11px] font-bold leading-none text-[#f2d38b]">N</span>
              </span>
              <span className="absolute left-1/2 top-[2px] h-0 w-0 -translate-x-1/2 border-x-[5px] border-b-[8px] border-x-transparent border-b-[#e8b65c] drop-shadow-[0_1px_1px_rgba(0,0,0,.7)]" />
            </span>
            <span>
              Time{' '}
              <b className={`font-serif text-xl tracking-wider ${timeLeft <= 15 ? 'text-[#e99a82]' : 'text-[#f2d38b]'}`}>
                {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
              </b>
            </span>
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              aria-label="Show instructions"
              title="Instructions"
              className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-[#dfbf7b]/70 font-serif text-sm italic text-[#f2d38b] hover:bg-[#d6ae67]/15"
            >
              i
            </button>
          </div>

          <div className="absolute inset-x-[20%] top-0 h-44 bg-[#e3b665]/10 blur-3xl" />

          {sculptures.map((item) => {
            const weapon = getWeapon(item.id)
            const acquired = acquiredIds.includes(weapon.id)

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setInspectedId(item.id)}
                aria-label={`Observe ${item.title} sculpture`}
                className={`absolute z-20 flex w-auto min-w-20 cursor-pointer flex-col items-center gap-0.5 whitespace-nowrap border border-[#b68d53]/60 bg-[#21180f]/85 px-2 py-1 text-center shadow-lg backdrop-blur-[2px] transition hover:-translate-y-0.5 hover:border-[#f0d890] ${item.position} ${acquired ? 'opacity-45 saturate-0' : ''}`}
              >
                <span className="font-serif text-[11px] uppercase tracking-[.2em] text-[#dfc891]">Observe</span>
              </button>
            )
          })}


          <div className="absolute left-1/2 top-[8%] h-[520px] w-[440px] -translate-x-1/2">
            <div className="absolute inset-[20%] rounded-full bg-[#d6ae67]/15 blur-3xl" />
            <img
              className="relative h-full w-full object-contain drop-shadow-[0_20px_35px_rgba(0,0,0,.7)] [mask-image:radial-gradient(ellipse_48%_62%_at_center,black_35%,transparent_78%)] [-webkit-mask-image:radial-gradient(ellipse_48%_62%_at_center,black_35%,transparent_78%)]"
              src={statueAsset}
              alt="Four-armed Vishnu statue"
            />

            {palms.map((palm) => {
              const weapon = getWeapon(placements[palm.id])

              return (
                <div
                  key={palm.id}
                  role="group"
                  aria-label={palm.label}
                  onDragOver={allowDrop}
                  onDrop={(event) => dropOnPalm(event, palm.id)}
                  className={`absolute ${palm.position}`}
                >
                  <div
                    className="grid h-14 w-14 place-items-center rounded-full border-2 border-[#a78d6d] bg-[#25180f]/90 shadow-lg"
                    aria-hidden="true"
                  />

                  {selected && (
                    <button
                      type="button"
                      onClick={() => place(palm.id)}
                      aria-label={`Place selected weapon on ${palm.label}`}
                      className="absolute -inset-2 rounded-full border border-dashed border-[#f0d890] bg-[#d6ae67]/10"
                    />
                  )}

                  {weapon && (
                    <button
                      type="button"
                      onClick={() => remove(palm.id)}
                      aria-label={`Remove ${weapon.name} from ${palm.label}`}
                      className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center overflow-hidden rounded-full border border-[#f5d783] bg-[#342115] text-[#fff0af]"
                    >
                      <img src={weapon.image} alt={weapon.name} draggable={false} className="h-full w-full object-cover" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="pointer-events-none absolute bottom-40 left-1/2 z-10 w-[min(94vw,46rem)] -translate-x-1/2 border border-[#dcb66c]/50 bg-[#19120d]/90 px-3 py-2 text-center text-[#d7c298] shadow-lg backdrop-blur-sm">
            <p className="flex items-center justify-center gap-2 font-serif text-[11px] uppercase tracking-[.18em] text-[#dfc891]">
              <ScrollText size={14} /> Pedestal verse — order and resting-place clue
            </p>
            <p className="mt-0.5 text-[11px] uppercase tracking-widest text-[#dfc891]">
              North above · dawn kindles the east, right side · dusk rests in the west, left side
            </p>
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPoemPage((page) => Math.max(0, page - 1))}
                disabled={poemPage === 0}
                aria-label="Previous verse lines"
                className="pointer-events-auto grid h-7 w-7 shrink-0 place-items-center border border-[#dcb66c]/50 text-[#dfc891] hover:bg-[#d6ae67]/10 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={16} />
              </button>
              <p className="min-h-[4.5rem] flex-1 font-serif text-base italic leading-relaxed text-[#e8dcc4]">
                {poemStanzas[poemPage][0]}
                <br />
                {poemStanzas[poemPage][1]}
              </p>
              <button
                type="button"
                onClick={() => setPoemPage((page) => Math.min(poemStanzas.length - 1, page + 1))}
                disabled={poemPage === poemStanzas.length - 1}
                aria-label="Next verse lines"
                className="pointer-events-auto grid h-7 w-7 shrink-0 place-items-center border border-[#dcb66c]/50 text-[#dfc891] hover:bg-[#d6ae67]/10 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-[#998c76]">
              {poemPage + 1} / {poemStanzas.length}
            </p>
          </div>

          {feedback && (
            <div
              className={`absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 border bg-[#0d0804]/90 px-4 py-2 shadow-xl transition-opacity duration-500 ${feedback.fading ? 'opacity-0' : 'opacity-100'} ${feedback.tone === 'gain' ? 'border-[#b8e5a8] text-[#b8e5a8]' : 'border-[#e99a82] text-[#e99a82]'}`}
              role="status"
            >
              {feedback.text}
            </div>
          )}
        </section>

        <section
          className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 border border-[#dfbf7b]/60 bg-[#0a0704]/90 p-3 shadow-2xl"
          aria-label="Weapon inventory"
        >
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }, (_, index) => acquiredIds[index] ? getWeapon(acquiredIds[index]) : null).map((weapon, index) => {
              const placed = weapon && !available.includes(weapon.id)

              return (
                <button
                  key={index}
                  type="button"
                  draggable={Boolean(weapon && !placed)}
                  onDragStart={(event) => {
                    if (!weapon || placed) return
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('application/x-vishnu-weapon', weapon.id)
                    setSelected(weapon.id)
                  }}
                  onClick={() => weapon && !placed && setSelected(selected === weapon.id ? null : weapon.id)}
                  aria-label={weapon ? `Select ${weapon.name}` : `Empty inventory slot ${index + 1}`}
                  className={`grid h-20 w-20 place-items-center border-2 ${weapon ? 'border-[#dfbf7b] text-[#dfc891]' : 'border-[#67543a]'} ${placed ? 'opacity-40' : ''} ${selected === weapon?.id ? 'bg-[#d6ae67]/25 ring-1 ring-[#f2d38b]' : 'bg-[#080604]/80 hover:bg-[#d6ae67]/10'}`}
                >
                  {weapon && (
                    <img
                      src={weapon.image}
                      alt={weapon.name}
                      draggable={false}
                      className="h-14 w-14 rounded-full border border-current object-cover"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <button
          type="button"
          className="absolute bottom-5 right-5 z-20 inline-flex items-center gap-3 border border-[#d6ae67] bg-[#1c120a]/90 px-5 py-3 font-serif text-xs uppercase tracking-widest text-[#f2d38b] disabled:cursor-not-allowed disabled:opacity-40"
          onClick={submit}
          disabled={!canSubmit || Boolean(result)}
        >
          Test the offering <ChevronRight size={19} />
        </button>



      </section>

      {/* Overlays live at main level so the game layer above can go inert behind them. */}
      {inspectedSculpture && (() => {
        const acquired = acquiredIds.includes(inspectedSculpture.id)
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={acquired ? `${inspectedSculpture.title}, already in inventory` : `Claim ${inspectedSculpture.title}`}
            className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-black/65 p-4 backdrop-blur-md"
            onClick={() => setInspectedId(null)}
          >
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  if (acquired) {
                    setInspectedId(null)
                    return
                  }
                  acquire(inspectedSculpture.id)
                }}
                aria-label={acquired ? `${inspectedSculpture.title} already in inventory — click to close` : `Claim ${inspectedSculpture.title} — click the photo to claim`}
                className={`block cursor-pointer bg-transparent p-0 transition hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-[#f0d890] ${acquired ? 'opacity-60 saturate-50' : ''}`}
              >
                <img
                  src={inspectedSculpture.image}
                  alt={inspectedSculpture.title}
                  draggable={false}
                  className="max-h-[70vh] max-w-[90vw] object-contain drop-shadow-[0_20px_50px_rgba(0,0,0,.8)]"
                />
              </button>
              <p className="mt-3 text-center text-xs uppercase tracking-[.24em] text-[#e8dcc4]/90 [text-shadow:1px_2px_4px_rgba(0,0,0,.9)]">
                {acquired ? 'In inventory ✓' : `Click the ${inspectedSculpture.title} to claim`}
              </p>
            </div>
          </div>
        )
      })()}

      {result === 'success' ? (
        <div className="fixed inset-0 z-40" role="alert">
          <img
            src={winningImage}
            alt="Sanctum restored — the idol holds all four relics"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/10 to-transparent" aria-hidden="true" />
          <section className="absolute inset-x-0 top-0 mx-auto w-full max-w-xl p-8 pt-10 text-center">
            <p className="text-[10px] uppercase tracking-[.24em] text-[#d6ae67]">Sanctum restored</p>
            <h2 className="mt-2 font-serif text-4xl text-[#f5df9e] [text-shadow:2px_3px_6px_rgba(0,0,0,.8)]">Game completed</h2>
            <p className="mx-auto mt-3 max-w-md text-[#e8dcc4] [text-shadow:1px_2px_4px_rgba(0,0,0,.9)]">
              The four sacred relics are restored. You have won the blessing of the sanctuary.
            </p>
            <button
              type="button"
              className="mt-6 border border-[#d6ae67] bg-[#0a0704]/80 px-6 py-2 text-sm text-[#f2d38b]"
              onClick={() => {
                // In the story flow the win is reported by useMinigameOutcome
                // after a short delay; clearing result first would cancel that
                // callback, so complete immediately instead. Direct-play has
                // no onComplete, so just dismiss the screen there.
                if (onComplete) onComplete(outcome)
                else setResult(null)
              }}
            >
              Continue
            </button>
          </section>
        </div>
      ) : result ? (
        <div className="fixed inset-0 z-40 bg-black" role="alert" aria-label="Time ran out">
          <video
            key={result}
            src={loseVideo}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setLoseShown(true)}
            onError={() => setLoseShown(true)}
            onClick={() => setLoseShown(true)}
            aria-label="Sanctum seals itself cinematic. Activate to skip."
            className="absolute inset-0 h-full w-full cursor-pointer object-cover"
          />
          {!loseShown && (
            <p className="pointer-events-none absolute bottom-6 right-6 text-xs uppercase tracking-widest text-[#e8dcc4]/70">
              Click to skip
            </p>
          )}
          {loseShown && (
            <div className="absolute inset-0 grid place-items-center bg-black/70 p-5 backdrop-blur-sm">
              <section className="w-full max-w-md border border-[#d6ae67] bg-[linear-gradient(145deg,#352a20,#171310)] p-8 text-center shadow-2xl">
                <>
                  <span className="text-xl text-[#c87b66]">×</span>
                  <h2 className="mt-2 font-serif text-2xl">Time Ran Out — You Lose</h2>
                  <p className="mt-3 text-[#aa9a7d]">The sanctum seals itself, and its secrets with it.</p>
                  <button
                    type="button"
                    className="mt-6 border border-[#d6ae67] px-5 py-2 text-sm text-[#f2d38b]"
                    onClick={() => onComplete?.(outcome)}
                  >
                    Continue
                  </button>
                </>
              </section>
            </div>
          )}
        </div>
      ) : null}

      {(!started || showHelp) && (
        <div className="fixed inset-0 z-30 grid place-items-center overflow-y-auto bg-black/55 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="How to play">
          <section className="w-full max-w-md border border-[#d6ae67] bg-[linear-gradient(145deg,#352a20,#171310)] p-8 text-center shadow-2xl">
            <p className="text-[10px] uppercase tracking-[.24em] text-[#d6ae67]">Vishnu Sanctuary</p>
            <h2 className="mt-2 font-serif text-3xl text-[#f5df9e]">The Sacred Rite</h2>
            {started && (
              <p className="mt-3 font-serif text-lg tracking-wider text-[#f2d38b]" aria-live="off">
                Time left{' '}
                <b className={timeLeft <= 15 ? 'text-[#e99a82]' : undefined}>
                  {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                </b>{' '}
                <span className="text-xs uppercase tracking-widest text-[#998c76]">— the sands keep falling</span>
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-[#c9b895]">
              The sanctuary has fallen silent, but its final ritual remains unfinished.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#c9b895]">
              Four relics await their rightful places.
            </p>
            <div className="mt-4 space-y-3 text-left text-sm leading-relaxed text-[#c9b895]">
              <p><b className="text-[#f2d38b]">Observe the carvings.</b><br />The walls bear the memory of the God and the relics he once carried.</p>
              <p><b className="text-[#f2d38b]">Read the verses.</b><br />The words beneath the statue conceal the order of the rite and the resting place of each relic.</p>
              <p><b className="text-[#f2d38b]">Restore what was lost.</b><br />Place each relic upon the hand ordained by the ancient verses, in the order they are sung. Drag a relic onto a palm, or click a relic and then a palm. Click a placed relic to take it back.</p>
              <p><b className="text-[#f2d38b]">Complete the offering.</b><br />When the rite is restored, press <i>Test the offering</i>. A wrong offering can be rearranged and tested again.</p>
            </div>
            <p className="mt-4 text-[10px] uppercase tracking-[.24em] text-[#e99a82]">Beware.</p>
            <p className="mt-1 text-sm leading-relaxed text-[#c9b895]">
              The temple is crumbling.
              You have 2 minutes before its secrets are buried forever.
            </p>
            <button
              type="button"
              className="mt-6 border border-[#d6ae67] bg-[#d6ae67]/15 px-6 py-2 font-serif text-sm uppercase tracking-widest text-[#f2d38b] hover:bg-[#d6ae67]/25"
              onClick={async () => {
                if (started) {
                  // Resuming from the help overlay — timer never paused
                  setShowHelp(false)
                  return
                }
                // First start — register session on the server
                let duration = TIME_LIMIT
                try {
                  const { data } = await api.post('/minigames/start', { minigameId: MINIGAME_ID })
                  if (data?.game?.timerSeconds) duration = data.game.timerSeconds
                } catch (err) {
                  console.warn('Could not start M4A session on server:', err)
                }
                const startTime = new Date().toISOString()
                setStartedAt(startTime)
                setTimeLeft(duration)
                setStarted(true)
                setShowHelp(false)
                persist({ acquiredIds: [], placements: {}, placementOrder: [], startedAt: startTime })
              }}
            >
              {started ? 'Resume' : 'Start'}
            </button>
          </section>
        </div>
      )}
    </main>
  )
}
