import { useMemo, useState } from 'react'
import { ChevronRight, CircleDot, Flower2, Hammer, RotateCcw, Shell, ScrollText, Sparkles } from 'lucide-react'
import statueAsset from '../assets/vishnu-sanctuary/Statue.png'
import sanctuaryBackgroundAsset from '../assets/vishnu-sanctuary/Background.png'
import bowImage from '../assets/vishnu-sanctuary/BowSculpt.png'
import swordImage from '../assets/vishnu-sanctuary/Swordsculpt.png'
import spearImage from '../assets/vishnu-sanctuary/SpearSculpt.png'
import shieldImage from '../assets/vishnu-sanctuary/ShieldSculpt.png'

const cycle = ['bow', 'sword', 'spear', 'shield']

const weapons = [
  { id: 'weapon-bow', name: 'Bow', short: 'Bow', posture: 'bow', icon: CircleDot, reference: 'Bow of the warrior.' },
  { id: 'weapon-sword', name: 'Sword', short: 'Sword', posture: 'sword', icon: Flower2, reference: 'Sword of the hero.' },
  { id: 'weapon-spear', name: 'Spear', short: 'Spear', posture: 'spear', icon: Shell, reference: 'Spear of the hunter.' },
  { id: 'weapon-shield', name: 'Shield', short: 'Shield', posture: 'shield', icon: Hammer, reference: 'Shield of the guardian.' },
]

const sculptures = [
  { id: 'weapon-bow', title: 'Bow', subtitle: 'Bow of the warrior', image: bowImage, position: 'left-[5%] top-[26%]' },
  { id: 'weapon-sword', title: 'Sword', subtitle: 'Sword of the hero', image: swordImage, position: 'right-[5%] top-[26%]' },
  { id: 'weapon-spear', title: 'Spear', subtitle: 'Spear of the hunter', image: spearImage, position: 'left-[5%] top-[58%]' },
  { id: 'weapon-shield', title: 'Shield', subtitle: 'Shield of the guardian', image: shieldImage, position: 'right-[5%] top-[58%]' },
]

const palms = [
  ['palm-1', 'Upper left palm', 'left-[10%] top-[17%]'],
  ['palm-2', 'Upper right palm', 'right-[10%] top-[17%]'],
  ['palm-3', 'Lower left palm', 'bottom-[18%] left-[8%]'],
  ['palm-4', 'Lower right palm', 'bottom-[18%] right-[8%]'],
].map(([id, label, position]) => ({ id, label, position }))

const order = ['weapon-bow', 'weapon-sword', 'weapon-spear', 'weapon-shield']
const expectedHands = { 'palm-1': 'weapon-bow', 'palm-2': 'weapon-sword', 'palm-3': 'weapon-spear', 'palm-4': 'weapon-shield' }
const initialPostures = { 'palm-1': 'bow', 'palm-2': 'sword', 'palm-3': 'spear', 'palm-4': 'shield' }
const getWeapon = (id) => weapons.find((weapon) => weapon.id === id)

export default function M4A() {
  const [inspectedId, setInspectedId] = useState(null)
  const [acquiredIds, setAcquiredIds] = useState([])
  const [selected, setSelected] = useState(null)
  const [postures, setPostures] = useState(initialPostures)
  const [placements, setPlacements] = useState({})
  const [placementOrder, setPlacementOrder] = useState([])
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(5)
  const [revealUsed, setRevealUsed] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [result, setResult] = useState(null)

  const available = useMemo(
    () => acquiredIds.filter((id) => !Object.values(placements).includes(id)),
    [acquiredIds, placements]
  )
  const inspectedSculpture = inspectedId ? sculptures.find((sculpture) => sculpture.id === inspectedId) : null
  const canSubmit = acquiredIds.length === 4 && palms.every((palm) => placements[palm.id])
  const say = (text, tone) => setFeedback({ text, tone })

  function cyclePalm(id) {
    setPostures((value) => ({
      ...value,
      [id]: cycle[(cycle.indexOf(value[id]) + 1) % cycle.length],
    }))
  }

  function place(palmId, weaponId = selected) {
    if (!weaponId) return
    const weapon = getWeapon(weaponId)
    if (postures[palmId] !== weapon.posture) {
      setScore((value) => Math.max(0, value - 3))
      say('-3 Wrong mudra', 'loss')
      return
    }

    const old = placements[palmId]
    const next = placementOrder.filter((id) => id !== weaponId && id !== old)
    setPlacements({ ...placements, [palmId]: weaponId })
    setPlacementOrder([...next, weaponId])
    setSelected(null)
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
    setPlacements((value) => {
      const next = { ...value }
      delete next[palmId]
      return next
    })
    setPlacementOrder((value) => value.filter((id) => id !== removed))
  }

  function acquire(id) {
    if (!id || acquiredIds.includes(id)) return
    setAcquiredIds((value) => [...value, id])
    setScore((value) => value + 10)
    say('+10 Relic acquired', 'gain')
    setInspectedId(null)
  }

  function reveal() {
    if (revealUsed || acquiredIds.length === 4) return
    if (score < 15) {
      say('Need 15 points to reveal', 'loss')
      return
    }
    setRevealUsed(true)
    setScore((value) => value - 15)
    say('-15 Reveal used', 'loss')
  }

  function submit() {
    if (!canSubmit) return

    const correct =
      palms.every(
        (palm) =>
          postures[palm.id] === getWeapon(placements[palm.id])?.posture &&
          placements[palm.id] === expectedHands[palm.id]
      ) &&
      order.every((id, index) => placementOrder[index] === id)

    if (correct) {
      setResult('success')
      return
    }

    const nextLives = lives - 1
    setScore((value) => Math.max(0, value - 10))
    setLives(nextLives)
    say(`-10 Wrong offering · ${nextLives} lives left`, 'loss')
    if (nextLives <= 0) setResult('collapsed')
  }

  function reset() {
    setInspectedId(null)
    setAcquiredIds([])
    setSelected(null)
    setPostures(initialPostures)
    setPlacements({})
    setPlacementOrder([])
    setScore(0)
    setLives(5)
    setRevealUsed(false)
    setFeedback(null)
    setResult(null)
  }

  const colors = {
    neutral: 'border-[#a78d6d]',
    bow: 'border-[#e99aaf]',
    sword: 'border-[#d9d1bc]',
    spear: 'border-[#d49455]',
    shield: 'border-[#62e2c6]',
  }

  return (
    <main className="h-screen overflow-hidden bg-[#0e0d0c] font-sans text-[#e8dcc4] selection:bg-[#d6ae67]/40">
      <section className="relative flex h-full flex-col overflow-hidden" aria-label="Interactive Vishnu temple sanctum">
        <img className="absolute inset-0 h-full w-full object-cover" src={sanctuaryBackgroundAsset} alt="" aria-hidden="true" />
        <div className="absolute inset-0 bg-[#100b06]/35 shadow-[inset_0_0_120px_rgba(0,0,0,.72)]" />

        <section className="relative min-h-0 flex-1 overflow-hidden">
          <div className="absolute right-5 top-5 z-20 flex items-center gap-3 border border-[#dfbf7b]/55 bg-[#0a0704]/90 px-3 py-2 text-xs shadow-xl">
            <span>Score <b className="text-[#f2d38b]">{score}</b></span>
            <span>
              Lives{' '}
              <b className={lives <= 2 ? 'text-[#e99a82]' : 'text-[#f2d38b]'}>
                {'◆'.repeat(lives)}
                <i className="not-italic text-[#625846]">{'◇'.repeat(5 - lives)}</i>
              </b>
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-1 border border-[#dfbf7b]/50 px-2 py-1 text-[#dfc891] disabled:opacity-40"
              disabled={revealUsed || acquiredIds.length === 4}
              onClick={reveal}
            >
              <Sparkles size={14} /> Reveal -15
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
                aria-label={`Inspect ${item.title} sculpture`}
                className={`absolute z-10 flex w-auto min-w-20 flex-col items-center gap-0.5 whitespace-nowrap border border-[#b68d53]/60 bg-[#21180f]/85 px-2 py-1 text-center shadow-lg backdrop-blur-[2px] transition hover:-translate-y-0.5 hover:border-[#f0d890] ${item.position} ${acquired ? 'opacity-45 saturate-0' : ''} ${revealUsed && !acquired ? 'ring-2 ring-white ring-offset-2 ring-offset-[#2b2118]' : ''}`}
              >
                <span className="font-serif text-[11px] uppercase tracking-[.2em] text-[#dfc891]">Inspect · {item.title}</span>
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
              const Icon = weapon?.icon

              return (
                <div
                  key={palm.id}
                  onDragOver={allowDrop}
                  onDrop={(event) => dropOnPalm(event, palm.id)}
                  className={`absolute ${palm.position}`}
                >
                  <button
                    type="button"
                    onClick={() => cyclePalm(palm.id)}
                    aria-label={`${palm.label}, current posture ${postures[palm.id]}. Click to change posture.`}
                    className={`grid h-14 w-14 place-items-center rounded-full border-2 bg-[#25180f]/90 shadow-lg hover:scale-105 ${colors[postures[palm.id]]}`}
                  >
                    <span className="text-[9px] uppercase tracking-wide text-[#f0d890]">{postures[palm.id]}</span>
                  </button>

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
                      className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#f5d783] bg-[#342115] text-[#fff0af]"
                    >
                      <Icon size={22} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="absolute bottom-40 left-1/2 z-10 w-[min(92vw,24rem)] -translate-x-1/2 border border-[#dcb66c]/50 bg-[#19120d]/90 px-3 py-2 text-center text-[#d7c298] shadow-lg backdrop-blur-sm">
            <p className="flex items-center justify-center gap-2 font-serif text-[11px] uppercase tracking-[.18em] text-[#dfc891]">
              <ScrollText size={14} /> Pedestal verse — order clue
            </p>
            <p className="mt-1 font-serif text-xs italic leading-relaxed text-[#e8dcc4]">
              First the string is drawn, then the edge is bared,
              <br />
              the point flies true, till the guard has dared.
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-[#998c76]">
              Placeholder · Bow → Sword → Spear → Shield
            </p>
          </div>

          {feedback && (
            <div
              className={`absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 border bg-[#0d0804]/90 px-4 py-2 shadow-xl ${feedback.tone === 'gain' ? 'border-[#b8e5a8] text-[#b8e5a8]' : 'border-[#e99a82] text-[#e99a82]'}`}
              role="status"
            >
              {feedback.text}
            </div>
          )}
        </section>

        <section
          className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 border border-[#dfbf7b]/60 bg-[#0a0704]/90 p-2 shadow-2xl"
          aria-label="Weapon inventory"
        >
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: 4 }, (_, index) => acquiredIds[index] ? getWeapon(acquiredIds[index]) : null).map((weapon, index) => {
              const Icon = weapon?.icon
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
                  className={`grid h-14 w-14 place-items-center border-2 ${weapon ? 'border-[#dfbf7b] text-[#dfc891]' : 'border-[#67543a]'} ${placed ? 'opacity-40' : ''} ${selected === weapon?.id ? 'bg-[#d6ae67]/25 ring-1 ring-[#f2d38b]' : 'bg-[#080604]/80 hover:bg-[#d6ae67]/10'}`}
                >
                  {weapon && (
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-current">
                      <Icon size={24} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <button
          type="button"
          className="absolute bottom-24 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-3 border border-[#d6ae67] bg-[#1c120a]/90 px-5 py-2 font-serif text-xs uppercase tracking-widest text-[#f2d38b] disabled:cursor-not-allowed disabled:opacity-40"
          onClick={submit}
          disabled={!canSubmit || result === 'collapsed'}
        >
          Test the offering <ChevronRight size={19} />
        </button>

        <button
          type="button"
          className="absolute bottom-24 left-5 z-20 inline-flex items-center gap-1 text-xs text-[#dfc891]"
          onClick={reset}
        >
          <RotateCcw size={14} /> Restart
        </button>

        {inspectedSculpture && (() => {
          const weapon = getWeapon(inspectedSculpture.id)
          const acquired = acquiredIds.includes(inspectedSculpture.id)
          return (
          <div
            className="fixed inset-0 z-30 grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
            onClick={() => setInspectedId(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label={`${inspectedSculpture.title} inspection`}
              className="w-full max-w-lg overflow-hidden border border-[#d6ae67]/70 bg-[linear-gradient(145deg,#2b2118,#14100c)] shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={inspectedSculpture.image}
                alt={inspectedSculpture.title}
                className="h-[38vh] w-full bg-black/40 object-contain"
              />
              <div className="p-5 text-left">
                <p className="text-[10px] uppercase tracking-[.24em] text-[#d6ae67]">{inspectedSculpture.subtitle}</p>
                <h2 className="mt-1 font-serif text-2xl text-[#f5df9e]">{inspectedSculpture.title}</h2>
                <p className="mt-2 text-sm text-[#c9b895]">{weapon?.reference}</p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={acquired}
                    onClick={() => acquire(inspectedSculpture.id)}
                    className="flex-1 border border-[#d6ae67] bg-[#d6ae67]/15 px-4 py-2 font-serif text-xs uppercase tracking-widest text-[#f2d38b] hover:bg-[#d6ae67]/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {acquired ? 'In inventory' : 'Claim to inventory · +10'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectedId(null)}
                    className="border border-[#67543a] px-4 py-2 text-xs uppercase tracking-widest text-[#aa9a7d] hover:border-[#f0d890]"
                  >
                    Close
                  </button>
                </div>
              </div>
            </section>
          </div>
          )
        })()}



        {result && (
          <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-5 backdrop-blur-sm" role="alert">
            <section className="w-full max-w-md border border-[#d6ae67] bg-[linear-gradient(145deg,#352a20,#171310)] p-8 text-center shadow-2xl">
              {result === 'success' ? (
                <>
                  <div className="mx-auto grid h-20 w-20 place-items-center rounded-full border border-[#d6ae67] text-[#f0cd86]">
                    <Flower2 size={42} />
                  </div>
                  <p className="mt-5 text-[10px] uppercase tracking-[.24em] text-[#d6ae67]">Sanctum restored</p>
                  <h2 className="mt-2 font-serif text-3xl text-[#f5df9e]">Game completed</h2>
                  <p className="mt-3 text-[#c9b895]">
                    The four sacred relics are restored. You have won the blessing of the sanctuary.
                  </p>
                  <button
                    type="button"
                    className="mt-6 border border-[#d6ae67] px-5 py-2 text-sm text-[#f2d38b]"
                    onClick={() => setResult(null)}
                  >
                    Continue
                  </button>
                </>
              ) : (
                <>
                  <span className="text-xl text-[#c87b66]">×</span>
                  <h2 className="mt-2 font-serif text-2xl">The sanctum collapses.</h2>
                  <p className="mt-3 text-[#aa9a7d]">The idol falls silent. Restart the puzzle to try again.</p>
                  <button
                    type="button"
                    className="mt-6 border border-[#d6ae67] px-5 py-2 text-sm text-[#f2d38b]"
                    onClick={reset}
                  >
                    Restart
                  </button>
                </>
              )}
            </section>
          </div>
        )}
      </section>
    </main>
  )
}
