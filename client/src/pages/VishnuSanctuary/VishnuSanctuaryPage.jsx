import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  CircleDot,
  Eye,
  Flower2,
  Hammer,
  RotateCcw,
  Search,
  Shell,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react'
import statueAsset from './Gemini_Generated_Image_isw86visw86visw8.png'
import './VishnuSanctuaryPage.css'

const postureCycle = ['neutral', 'lotus', 'conch', 'mace', 'chakra']

const weapons = [
  {
    id: 'weapon-chakra',
    name: 'Sudarshan Chakra',
    shortName: 'Chakra',
    inscriptionId: 'inscription-chakra',
    posture: 'chakra',
    icon: CircleDot,
    reference: 'Krishna used the spinning discus against Shishupal.',
  },
  {
    id: 'weapon-lotus',
    name: 'Lotus',
    shortName: 'Lotus',
    inscriptionId: 'inscription-lotus',
    posture: 'lotus',
    icon: Flower2,
    reference: 'Krishna stands with Radha, holding a lotus in calm devotion.',
  },
  {
    id: 'weapon-conch',
    name: 'Conch',
    shortName: 'Conch',
    inscriptionId: 'inscription-conch',
    posture: 'conch',
    icon: Shell,
    reference: 'The conch call announces the beginning of the Mahabharata.',
  },
  {
    id: 'weapon-mace',
    name: 'Mace',
    shortName: 'Mace',
    inscriptionId: 'inscription-mace',
    posture: 'mace',
    icon: Hammer,
    reference: 'Krishna raises the mace against the tyrant Kansa.',
  },
]

const inscriptions = [
  {
    id: 'inscription-chakra',
    title: 'The Discus',
    subtitle: 'A wheel of judgment',
    weaponId: 'weapon-chakra',
    position: 'tablet tablet--top-left',
  },
  {
    id: 'inscription-lotus',
    title: 'The Lotus',
    subtitle: 'A bloom beside Radha',
    weaponId: 'weapon-lotus',
    position: 'tablet tablet--top-right',
  },
  {
    id: 'inscription-conch',
    title: 'The Conch',
    subtitle: 'A call before battle',
    weaponId: 'weapon-conch',
    position: 'tablet tablet--bottom-left',
  },
  {
    id: 'inscription-mace',
    title: 'The Mace',
    subtitle: 'Strength against Kansa',
    weaponId: 'weapon-mace',
    position: 'tablet tablet--bottom-right',
  },
]

const palms = [
  { id: 'palm-1', label: 'Upper left palm' },
  { id: 'palm-2', label: 'Upper right palm' },
  { id: 'palm-3', label: 'Lower left palm' },
  { id: 'palm-4', label: 'Lower right palm' },
]

const expectedOrder = [
  'weapon-chakra',
  'weapon-lotus',
  'weapon-conch',
  'weapon-mace',
]

const expectedPalmWeapons = {
  'palm-1': 'weapon-chakra',
  'palm-2': 'weapon-lotus',
  'palm-3': 'weapon-conch',
  'palm-4': 'weapon-mace',
}

const initialMessage = 'Four signs guard the sanctum. Four hands await what is owed. Read the stone, seek the weapons, and let no hand receive what its gesture does not call.'

function findWeapon(weaponId) {
  return weapons.find((weapon) => weapon.id === weaponId)
}

function VishnuSanctuaryPage() {
  const [inspectedId, setInspectedId] = useState(null)
  const [acquiredIds, setAcquiredIds] = useState([])
  const [selectedWeaponId, setSelectedWeaponId] = useState(null)
  const [postures, setPostures] = useState({
    'palm-1': 'neutral',
    'palm-2': 'neutral',
    'palm-3': 'neutral',
    'palm-4': 'neutral',
  })
  const [placements, setPlacements] = useState({})
  const [placementOrder, setPlacementOrder] = useState([])
  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(5)
  const [revealUsed, setRevealUsed] = useState(false)
  const [, setMessage] = useState(initialMessage)
  const [scoreFeedback, setScoreFeedback] = useState(null)
  const [result, setResult] = useState(null)

  const availableWeapons = useMemo(
    () => acquiredIds.filter((weaponId) => !Object.values(placements).includes(weaponId)),
    [acquiredIds, placements],
  )

  const inspectedWeapon = findWeapon(inspectedId ? inscriptions.find((item) => item.id === inspectedId)?.weaponId : null)
  
  const isArrangementComplete = palms.every((palm) => placements[palm.id])
  const canSubmit = acquiredIds.length === weapons.length && isArrangementComplete

  function acquireWeapon(weaponId) {
    if (acquiredIds.includes(weaponId)) return
    setAcquiredIds((current) => [...current, weaponId])
    setScore((current) => current + 10)
    setScoreFeedback({ text: '+10', detail: `${findWeapon(weaponId).shortName} acquired`, tone: 'gain' })
    setMessage(`${findWeapon(weaponId).name} joins your inventory. +10 points.`)
  }

  function inspectInscription(inscriptionId) {
    setInspectedId(inscriptionId)
    const inscription = inscriptions.find((item) => item.id === inscriptionId)
    const weapon = findWeapon(inscription.weaponId)
    setMessage(`The tablet remembers ${weapon.name}. Inspect its story, then claim the weapon.`)
  }

  function cyclePalm(palmId) {
    const currentPosture = postures[palmId]
    const nextPosture = postureCycle[(postureCycle.indexOf(currentPosture) + 1) % postureCycle.length]
    setPostures((current) => ({ ...current, [palmId]: nextPosture }))
    const postureLabel = nextPosture === 'neutral' ? 'open palm' : `the ${nextPosture} posture`
    setMessage(`${palms.find((palm) => palm.id === palmId).label} turns to ${postureLabel}.`)
  }

  function placeWeapon(palmId) {
    if (!selectedWeaponId) {
      setMessage('Select a weapon from the inventory before offering it to a palm.')
      return
    }

    const weapon = findWeapon(selectedWeaponId)
    if (postures[palmId] !== weapon.posture) {
      setScore((current) => Math.max(0, current - 3))
      setScoreFeedback({ text: '-3', detail: 'Wrong mudra', tone: 'loss' })
      setMessage(`The ${weapon.shortName} is rejected by this posture. -3 points.`)
      return
    }

    const previousWeapon = placements[palmId]
    const nextPlacements = { ...placements, [palmId]: selectedWeaponId }
    const nextOrder = [...placementOrder.filter((weaponId) => weaponId !== selectedWeaponId)]
    if (previousWeapon) {
      nextOrder.splice(nextOrder.indexOf(previousWeapon), 1)
    }
    nextOrder.push(selectedWeaponId)
    setPlacements(nextPlacements)
    setPlacementOrder(nextOrder)
    setSelectedWeaponId(null)
    setMessage(`${weapon.name} settles into the ${postures[palmId]} posture.`)
  }

  function removeWeapon(palmId) {
    const removedWeapon = placements[palmId]
    if (!removedWeapon) return
    setPlacements((current) => {
      const next = { ...current }
      delete next[palmId]
      return next
    })
    setPlacementOrder((current) => current.filter((weaponId) => weaponId !== removedWeapon))
    setMessage(`${findWeapon(removedWeapon).name} returns to your inventory.`)
  }

  function useReveal() {
    if (revealUsed || acquiredIds.length === weapons.length) return
    if (score < 15) {
      setScoreFeedback({ text: 'OUT', detail: 'Out of points', tone: 'loss' })
      setMessage('The sanctum is silent. You need 15 points to reveal the weapons.')
      return
    }
    setRevealUsed(true)
    setScore((current) => Math.max(0, current - 15))
    setScoreFeedback({ text: '-15', detail: 'Reveal used', tone: 'loss' })
    setMessage('The sanctum answers with a pale halo around every undiscovered weapon. -15 points.')
  }

  function submitArrangement() {
    if (!canSubmit) return

    const hasCorrectPostures = palms.every(
      (palm) => postures[palm.id] === findWeapon(placements[palm.id])?.posture,
    )
    const hasCorrectHands = palms.every((palm) => placements[palm.id] === expectedPalmWeapons[palm.id])
    const hasCorrectOrder = expectedOrder.every((weaponId, index) => placementOrder[index] === weaponId)

    if (hasCorrectPostures && hasCorrectHands && hasCorrectOrder) {
      setResult('success')
      setMessage('The idol accepts the offering. A lotus petal loosens above the sanctum.')
      return
    }

    const nextLives = lives - 1
    setScore((current) => Math.max(0, current - 10))
    setLives(nextLives)
    setScoreFeedback({ text: '-10', detail: `Wrong offering · ${nextLives} ${nextLives === 1 ? 'life' : 'lives'} left`, tone: 'loss' })
    if (nextLives <= 0) {
      setResult('collapsed')
      setMessage('The fifth mistake wakes the temple. Stone begins to fall around the idol.')
      return
    }
    setMessage(`The arrangement is not yet true. One life is lost. ${nextLives} remain.`)
  }

  function resetGame() {
    setInspectedId(null)
    setAcquiredIds([])
    setSelectedWeaponId(null)
    setPostures({ 'palm-1': 'neutral', 'palm-2': 'neutral', 'palm-3': 'neutral', 'palm-4': 'neutral' })
    setPlacements({})
    setPlacementOrder([])
    setScore(0)
    setLives(5)
    setRevealUsed(false)
    setScoreFeedback(null)
    setResult(null)
    setMessage(initialMessage)
  }

  return (
    <main className="sanctuary-page">
      <section className="screen-gate" role="alert" aria-labelledby="screen-gate-title">
        <div className="screen-gate__seal">HO</div>
        <p className="eyebrow">Sanctum access restricted</p>
        <h1 id="screen-gate-title">A wider view is required.</h1>
        <p>The Vishnu Sanctuary is designed for laptop screens. Please return on a laptop or larger display to explore the inscriptions and interact with the idol.</p>
        <div className="screen-gate__rule" />
        <small>Minimum play area: 1100 × 680</small>
      </section>
      <section className="sanctum-shell">
        <div className="sanctum-toolbar">
          <button type="button" className="quiet-button"><ArrowLeft size={16} /> Leave sanctum</button>
          <div className="game-stats" aria-label="Game status">
            <span>Score <b>{score}</b></span>
            <span>Lives <b className={lives <= 2 ? 'danger-text' : ''}>{'◆'.repeat(lives)}<i>{'◇'.repeat(5 - lives)}</i></b></span>
          </div>
          <p className="objective"><span>Current objective</span> Discover the weapons, set the mudras, and place them in the correct order</p>
          <div className="toolbar-actions">
            <button type="button" className="tool-button" onClick={() => setMessage('Inspect mode: search the four inscription tablets and the pedestal clue.')}><Eye size={16} /> Inspect</button>
            <button type="button" className="tool-button tool-button--reveal" disabled={revealUsed || acquiredIds.length === weapons.length} onClick={useReveal}><Sparkles size={16} /> Reveal <b>-15</b></button>
          </div>
        </div>

        <div className="sanctum-scene" aria-label="Interactive Vishnu temple sanctum">
          <div className="scene-glow" />
          <div className={`halo halo--chakra ${revealUsed && !acquiredIds.includes('weapon-chakra') ? 'is-visible' : ''}`} />
          <div className={`halo halo--lotus ${revealUsed && !acquiredIds.includes('weapon-lotus') ? 'is-visible' : ''}`} />
          <div className={`halo halo--conch ${revealUsed && !acquiredIds.includes('weapon-conch') ? 'is-visible' : ''}`} />
          <div className={`halo halo--mace ${revealUsed && !acquiredIds.includes('weapon-mace') ? 'is-visible' : ''}`} />

          {inscriptions.map((inscription) => {
            const weapon = findWeapon(inscription.weaponId)
            const Icon = weapon.icon
            const acquired = acquiredIds.includes(weapon.id)
            return (
              <button key={inscription.id} type="button" className={`${inscription.position} ${acquired ? 'is-acquired' : ''}`} onClick={() => inspectInscription(inscription.id)} aria-label={`Inspect ${inscription.title} inscription`}>
                <span className="tablet__arch" />
                <span className="tablet__glyph"><Icon size={28} strokeWidth={1.4} /></span>
              </button>
            )
          })}

          <div className="idol-platform">
            <div className="idol-aura" />
            <img className="idol-asset" src={statueAsset} alt="Four-armed Vishnu statue" />
            {palms.map((palm, index) => {
              const posture = postures[palm.id]
              const placedWeapon = placements[palm.id]
              const weapon = placedWeapon ? findWeapon(placedWeapon) : null
              const Icon = weapon?.icon
              return (
                <div key={palm.id} className={`palm palm--${index + 1} palm--${posture} ${selectedWeaponId ? 'is-targetable' : ''}`}>
                  <button type="button" className="palm__button" onClick={() => cyclePalm(palm.id)} aria-label={`${palm.label}, current posture ${posture}. Click to change posture.`}>
                    <span className="palm__fingers" />
                  </button>
                  {selectedWeaponId && <button type="button" className="palm__drop-target" onClick={() => placeWeapon(palm.id)} aria-label={`Place selected weapon on ${palm.label}`} />}
                  {weapon && <button type="button" className="palm__weapon" onClick={() => removeWeapon(palm.id)} aria-label={`Remove ${weapon.name} from ${palm.label}`}><Icon size={22} /></button>}
                </div>
              )
            })}
          </div>

          <div className="pedestal-clue" role="note" aria-label="Offering order clue">
            <ScrollText size={18} />
            <span><b>Offering order</b><small>Wheel · bloom · breath · strength</small></span>
          </div>
          {scoreFeedback && (
            <div className={`score-feedback score-feedback--${scoreFeedback.tone}`} role="status" aria-live="polite">
              <strong>{scoreFeedback.text}</strong><span>{scoreFeedback.detail}</span>
            </div>
          )}
        </div>

        <section className="inventory-panel" aria-label="Weapon inventory">
          <div className="inventory-heading"><span><b>Relics found</b><small>{availableWeapons.length} available to offer</small></span><span className="inventory-rule" /></div>
          <div className="inventory-slots">
            {Array.from({ length: 4 }, (_, index) => acquiredIds[index] ? findWeapon(acquiredIds[index]) : null).map((weapon, index) => {
              const Icon = weapon?.icon
              const acquired = Boolean(weapon)
              const weaponId = weapon?.id
              const placed = weaponId ? Object.values(placements).includes(weaponId) : false
              const selected = selectedWeaponId === weaponId
              return (
                <button key={`inventory-slot-${index}`} type="button" className={`inventory-item ${acquired ? 'is-acquired' : ''} ${placed ? 'is-placed' : ''} ${selected ? 'is-selected' : ''}`} draggable={acquired && !placed} onDragStart={() => weaponId && setSelectedWeaponId(weaponId)} onClick={() => weaponId && acquired && !placed && setSelectedWeaponId(selected ? null : weaponId)} aria-label={acquired ? `Select ${weapon.name}` : `Empty inventory slot ${index + 1}`} title={acquired ? weapon.name : 'Empty inventory slot'}>
                  {acquired && <span className="inventory-item__art"><Icon size={24} strokeWidth={1.35} /></span>}
                </button>
              )
            })}
          </div>
          <div className="inventory-footer"><span><Search size={14} /> Drag a relic to a matching palm</span><button type="button" className="reset-button" onClick={resetGame}><RotateCcw size={14} /> Restart puzzle</button></div>
        </section>

        <button type="button" className="submit-button" onClick={submitArrangement} disabled={!canSubmit || result === 'collapsed'}>Test the offering <ChevronRight size={19} /></button>
      </section>

      {inspectedWeapon && (
        <div className="modal-backdrop" role="presentation" onClick={() => setInspectedId(null)}>
          <section className="inspection-modal" role="dialog" aria-modal="true" aria-labelledby="inspection-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setInspectedId(null)} aria-label="Close inspection"><X size={18} /></button>
            <div className="modal-art"><inspectedWeapon.icon size={68} strokeWidth={1.1} /></div>
            <p className="eyebrow">Inscription record</p>
            <h2 id="inspection-title">{inspectedWeapon.name}</h2>
            <p>{inspectedWeapon.reference}</p>
            {acquiredIds.includes(inspectedWeapon.id) ? <span className="modal-status">Relic acquired</span> : <button type="button" className="acquire-button" onClick={() => { acquireWeapon(inspectedWeapon.id); setInspectedId(null) }}>Acquire relic <ChevronRight size={17} /></button>}
          </section>
        </div>
      )}

      {result && (
        <div className={`result-banner result-banner--${result}`} role="alert">
          {result === 'success' ? <><Flower2 size={28} /><span><b>The lotus remembers.</b><small>A petal reveals the next clue. The road to Kapu opens.</small></span><button type="button" onClick={() => setResult(null)}>Continue <ChevronRight size={16} /></button></> : <><span className="collapse-mark">×</span><span><b>The sanctum collapses.</b><small>The idol falls silent. Restart the puzzle to try again.</small></span><button type="button" onClick={resetGame}>Restart <RotateCcw size={16} /></button></>}
        </div>
      )}
    </main>
  )
}

export default VishnuSanctuaryPage