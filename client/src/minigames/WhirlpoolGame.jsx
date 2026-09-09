import { useCallback, useEffect, useRef, useState } from 'react'
import { Heart, Info, Waves } from 'lucide-react'
import oceanImage from '../assets/ocean-whirlpool.png'
import './WhirlpoolGame.css'

const GAME_SECONDS = 15 * 60
const ROUND_SECONDS = 15
const RING_BOUNDS = [180, 135, 90, 45, 0]
const PETAL_PERIOD = 72

const instructions = [
  'Start the game to begin the fifteen-minute global countdown.',
  'On the ocean surface, press IN to descend into the whirlpool.',
  'Inside, click one of the four rings. Only the selected ring will glow.',
  'Drag clockwise or anticlockwise to align the scattered pieces into one flower.',
  'The local timer runs for fifteen seconds: green, then yellow, then red.',
  'As the local timer falls, the puzzle becomes blurrier and woozier.',
  'Press OUT before time runs out to return safely. Re-entering reshuffles the flower.',
  'If the local timer reaches zero, you lose one life and return to the surface.',
  'Solve the flower to win. Lose all three lives, or run out of global time, and the game ends.',
]

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds))
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}

function GlobalTimer({ seconds }) {
  return (
    <div className="global-timer" aria-label={formatTime(seconds) + ' remaining'}>
      <span className="timer-label">GLOBAL</span>
      <strong>{formatTime(seconds)}</strong>
    </div>
  )
}

function Lives({ lives }) {
  return (
    <div className="lives" aria-label={lives + ' lives remaining'}>
      {[0, 1, 2].map((heart) => (
        <Heart
          key={heart}
          aria-hidden="true"
          className={heart < lives ? 'heart alive' : 'heart'}
          fill="currentColor"
        />
      ))}
    </div>
  )
}

function InfoPanel({ onClose }) {
  return (
    <div className="info-panel">
      <div className="info-panel-head">
        <span>HOW TO SURVIVE</span>
        <button type="button" onClick={onClose} aria-label="Close instructions">×</button>
      </div>
      <ol>
        {instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
      </ol>
    </div>
  )
}

function GameHud({ globalSeconds, lives, infoOpen, onInfo }) {
  return (
    <>
      <button
        type="button"
        className={'icon-button info-button' + (infoOpen ? ' active' : '')}
        onClick={onInfo}
        aria-label="Toggle game instructions"
      >
        <Info aria-hidden="true" />
      </button>
      <GlobalTimer seconds={globalSeconds} />
      <Lives lives={lives} />
    </>
  )
}

function InstructionScreen({ onStart }) {
  return (
    <section className="screen instruction-screen">
      <div className="instruction-water" aria-hidden="true" />
      <article className="instruction-card">
        <p className="eyebrow">HOPELESS OPUS · THE DROWNED BLOOM</p>
        <h1>Before you descend</h1>
        <p className="intro">A broken flower waits below the turning water. Restore it before the sea takes your time—and your lives.</p>
        <ol className="instruction-list">
          {instructions.map((instruction, index) => (
            <li key={instruction}><span>{String(index + 1).padStart(2, '0')}</span><p>{instruction}</p></li>
          ))}
        </ol>
        <button type="button" className="primary-button" onClick={onStart}>
          Start game <Waves aria-hidden="true" />
        </button>
      </article>
    </section>
  )
}

function OceanScreen({ globalSeconds, lives, infoOpen, onInfo, onEnter }) {
  return (
    <section className="screen ocean-screen" style={{ backgroundImage: 'url(' + oceanImage + ')' }}>
      <div className="ocean-shade" />
      <GameHud globalSeconds={globalSeconds} lives={lives} infoOpen={infoOpen} onInfo={onInfo} />
      {infoOpen && <InfoPanel onClose={onInfo} />}
      <div className="ocean-copy">
        <p className="eyebrow">THE WATER IS WAITING</p>
        <h1>The drowned bloom lies beneath.</h1>
      </div>
      <button type="button" className="in-button" onClick={onEnter}>
        <span>IN</span>
        <small>descend</small>
      </button>
      <div className="surface-ripples" aria-hidden="true"><i /><i /><i /></div>
    </section>
  )
}

function LocalTimer({ seconds }) {
  const ratio = Math.max(0, seconds / ROUND_SECONDS)
  const stage = seconds > 10 ? 'green' : seconds > 5 ? 'yellow' : 'red'

  return (
    <aside className={'local-timer ' + stage}>
      <span className="local-label">ROUND</span>
      <div className="level-track">
        <div className="level-fill" style={{ height: (ratio * 100) + '%' }} />
        <span className="level-mark mark-one" />
        <span className="level-mark mark-two" />
      </div>
      <strong>{Math.ceil(seconds)}</strong>
    </aside>
  )
}

function FlowerPuzzle({ scrambleKey, onSolved }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const size = 400
    const center = 200
    const base = Math.random() * PETAL_PERIOD
    const offsets = [0, 18, 39, 59]
    const angles = offsets.map((offset) => base + offset)
    let selected = -1
    let dragging = false
    let lastAngle = 0
    let solved = false
    let solveTimer = null

    const drawFlower = () => {
      for (let petal = 0; petal < 5; petal += 1) {
        context.save()
        context.rotate((petal * Math.PI * 2) / 5 - Math.PI / 2)
        context.beginPath()
        context.ellipse(78, 0, 95, 47, 0, 0, Math.PI * 2)
        context.fillStyle = '#9fd9cc'
        context.strokeStyle = '#d9fff7'
        context.lineWidth = 3
        context.fill()
        context.stroke()
        context.restore()
      }
      context.beginPath()
      context.arc(0, 0, 25, 0, Math.PI * 2)
      context.fillStyle = '#e9c977'
      context.strokeStyle = '#fff1bd'
      context.lineWidth = 3
      context.fill()
      context.stroke()
    }

    const clipToRing = (ring) => {
      const outer = RING_BOUNDS[ring]
      const inner = RING_BOUNDS[ring + 1]
      context.beginPath()
      context.arc(center, center, outer, 0, Math.PI * 2)
      if (inner > 0) context.arc(center, center, inner, 0, Math.PI * 2, true)
      context.clip('evenodd')
    }

    const draw = () => {
      const width = canvas.clientWidth || 540
      const dpr = Math.max(1, window.devicePixelRatio || 1)
      const scale = width / size
      context.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
      context.clearRect(0, 0, size, size)

      const glow = context.createRadialGradient(center, center, 20, center, center, 188)
      glow.addColorStop(0, 'rgba(64, 149, 158, .12)')
      glow.addColorStop(1, 'rgba(0, 18, 33, .28)')
      context.fillStyle = glow
      context.beginPath()
      context.arc(center, center, 188, 0, Math.PI * 2)
      context.fill()

      for (let ring = 0; ring < 4; ring += 1) {
        context.save()
        clipToRing(ring)
        context.translate(center, center)
        context.rotate((angles[ring] * Math.PI) / 180)
        drawFlower()
        context.restore()
      }

      if (selected >= 0 && !solved) {
        const outer = RING_BOUNDS[selected]
        const inner = RING_BOUNDS[selected + 1]
        context.save()
        context.shadowColor = '#96f5e4'
        context.shadowBlur = 18
        context.strokeStyle = 'rgba(145, 246, 226, .42)'
        context.fillStyle = 'rgba(145, 246, 226, .14)'
        context.lineWidth = Math.max(3, outer - inner - 5)
        context.beginPath()
        if (inner === 0) {
          context.arc(center, center, outer - 2, 0, Math.PI * 2)
          context.fill()
          context.lineWidth = 3
        } else {
          context.arc(center, center, (outer + inner) / 2, 0, Math.PI * 2)
        }
        context.stroke()
        context.restore()
      }

      context.strokeStyle = 'rgba(213, 250, 245, .76)'
      context.lineWidth = 2
      RING_BOUNDS.slice(0, 4).forEach((radius) => {
        context.beginPath()
        context.arc(center, center, radius, 0, Math.PI * 2)
        context.stroke()
      })
    }

    const resize = () => {
      const width = canvas.clientWidth || 540
      const height = canvas.clientHeight || width
      const dpr = Math.max(1, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      draw()
    }

    const point = (event) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((event.clientX - rect.left) * size) / rect.width,
        y: ((event.clientY - rect.top) * size) / rect.height,
      }
    }

    const pointerAngle = (event) => {
      const position = point(event)
      return (Math.atan2(position.y - center, position.x - center) * 180) / Math.PI
    }

    const ringAt = (event) => {
      const position = point(event)
      const radius = Math.hypot(position.x - center, position.y - center)
      if (radius > RING_BOUNDS[0]) return -1
      if (radius > RING_BOUNDS[1]) return 0
      if (radius > RING_BOUNDS[2]) return 1
      if (radius > RING_BOUNDS[3]) return 2
      return 3
    }

    const difference = (a, b) => Math.abs(
      ((((a - b + PETAL_PERIOD / 2) % PETAL_PERIOD) + PETAL_PERIOD) % PETAL_PERIOD)
      - PETAL_PERIOD / 2,
    )

    const finish = (event) => {
      if (!dragging) return
      dragging = false
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      if (angles.slice(1).every((angle) => difference(angle, angles[0]) <= 4)) {
        solved = true
        selected = -1
        delete canvas.dataset.selectedRing
        angles.fill(angles[0])
        draw()
        solveTimer = window.setTimeout(onSolved, 350)
      }
    }

    const pointerDown = (event) => {
      if (solved) return
      selected = ringAt(event)
      if (selected < 0) return
      canvas.dataset.selectedRing = String(selected + 1)
      dragging = true
      lastAngle = pointerAngle(event)
      canvas.setPointerCapture(event.pointerId)
      draw()
    }

    const pointerMove = (event) => {
      if (!dragging || selected < 0 || solved) return
      const nextAngle = pointerAngle(event)
      const delta = ((nextAngle - lastAngle + 540) % 360) - 180
      angles[selected] += delta
      canvas.dataset.rotation = angles[selected].toFixed(2)
      lastAngle = nextAngle
      draw()
    }

    canvas.addEventListener('pointerdown', pointerDown)
    canvas.addEventListener('pointermove', pointerMove)
    canvas.addEventListener('pointerup', finish)
    canvas.addEventListener('pointercancel', finish)
    window.addEventListener('resize', resize)
    resize()

    return () => {
      if (solveTimer) window.clearTimeout(solveTimer)
      canvas.removeEventListener('pointerdown', pointerDown)
      canvas.removeEventListener('pointermove', pointerMove)
      canvas.removeEventListener('pointerup', finish)
      canvas.removeEventListener('pointercancel', finish)
      window.removeEventListener('resize', resize)
    }
  }, [scrambleKey, onSolved])

  return <canvas ref={canvasRef} className="flower-canvas" aria-label="Four rotatable rings containing one scattered flower" />
}

function GameScreen({
  globalSeconds,
  lives,
  localSeconds,
  infoOpen,
  onInfo,
  onExit,
  onSolved,
  scrambleKey,
}) {
  const danger = 1 - localSeconds / ROUND_SECONDS
  return (
    <section className="screen game-screen">
      <div className="underwater-light" aria-hidden="true" />
      <GameHud globalSeconds={globalSeconds} lives={lives} infoOpen={infoOpen} onInfo={onInfo} />
      {infoOpen && <InfoPanel onClose={onInfo} />}
      <div className="game-layout">
        <div
          className="puzzle-shell"
          style={{
            '--blur': Math.max(0, danger - 0.18) * 3.8 + 'px',
            '--woozy': danger,
          }}
        >
          <div className="puzzle-orbit" aria-hidden="true" />
          <FlowerPuzzle scrambleKey={scrambleKey} onSolved={onSolved} />
        </div>
        <LocalTimer seconds={localSeconds} />
      </div>
      <button type="button" className="out-button" onClick={onExit}>OUT <span>return to surface</span></button>
    </section>
  )
}

function EndScreen({ win, onRestart }) {
  return (
    <section className={'screen end-screen ' + (win ? 'win' : 'loss')}>
      <div className="end-rings" aria-hidden="true"><i /><i /><i /></div>
      <p className="eyebrow">{win ? 'THE BLOOM REMEMBERS' : 'THE SEA HAS CLOSED'}</p>
      <h1>{win ? 'You Win' : 'Game Over'}</h1>
      <p>{win ? 'The scattered flower is whole again.' : 'The drowned bloom remains beneath the turning water.'}</p>
      <button type="button" className="primary-button" onClick={onRestart}>Play again</button>
    </section>
  )
}

function TransitionLayer({ type }) {
  if (!type) return null
  return (
    <div className={'transition-layer ' + type} aria-hidden="true">
      <div className="transition-vortex" />
      {Array.from({ length: 18 }, (_, index) => (
        <i
          key={index}
          style={{
            '--x': 7 + ((index * 29) % 88) + '%',
            '--delay': (index % 7) * 0.08 + 's',
            '--size': 8 + (index % 5) * 9 + 'px',
          }}
        />
      ))}
    </div>
  )
}

function WhirlpoolGame() {
  const [screen, setScreen] = useState('instructions')
  const [transition, setTransition] = useState(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [globalSeconds, setGlobalSeconds] = useState(GAME_SECONDS)
  const [localSeconds, setLocalSeconds] = useState(ROUND_SECONDS)
  const [lives, setLives] = useState(3)
  const [scrambleKey, setScrambleKey] = useState(0)
  const globalDeadline = useRef(null)
  const localDeadline = useRef(null)
  const transitionTimer = useRef(null)
  const localExpired = useRef(false)

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimer.current) window.clearTimeout(transitionTimer.current)
    transitionTimer.current = null
  }, [])

  const startGame = () => {
    clearTransitionTimer()
    globalDeadline.current = Date.now() + GAME_SECONDS * 1000
    localDeadline.current = null
    localExpired.current = false
    setGlobalSeconds(GAME_SECONDS)
    setLocalSeconds(ROUND_SECONDS)
    setLives(3)
    setInfoOpen(false)
    setTransition(null)
    setScreen('ocean')
  }

  const enterWater = () => {
    if (transition) return
    setInfoOpen(false)
    setTransition('dive')
    clearTransitionTimer()
    transitionTimer.current = window.setTimeout(() => {
      localDeadline.current = Date.now() + ROUND_SECONDS * 1000
      localExpired.current = false
      setLocalSeconds(ROUND_SECONDS)
      setScrambleKey((key) => key + 1)
      setScreen('game')
      setTransition(null)
    }, 1150)
  }

  const returnToSurface = () => {
    if (transition) return
    setInfoOpen(false)
    setTransition('surface')
    localDeadline.current = null
    clearTransitionTimer()
    transitionTimer.current = window.setTimeout(() => {
      localExpired.current = false
      setLocalSeconds(ROUND_SECONDS)
      setScreen('ocean')
      setTransition(null)
    }, 950)
  }

  const solveGame = useCallback(() => {
    clearTransitionTimer()
    globalDeadline.current = null
    localDeadline.current = null
    setInfoOpen(false)
    setTransition(null)
    setScreen('win')
  }, [clearTransitionTimer])

  useEffect(() => {
    if (screen !== 'ocean' && screen !== 'game') return undefined

    const tick = () => {
      const remaining = Math.max(0, (globalDeadline.current - Date.now()) / 1000)
      setGlobalSeconds(remaining)
      if (remaining <= 0) {
        clearTransitionTimer()
        globalDeadline.current = null
        localDeadline.current = null
        setInfoOpen(false)
        setTransition(null)
        setScreen('gameover')
      }
    }

    tick()
    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  }, [screen, clearTransitionTimer])

  useEffect(() => {
    if (screen !== 'game' || transition || !localDeadline.current) return undefined

    const tick = () => {
      const remaining = Math.max(0, (localDeadline.current - Date.now()) / 1000)
      setLocalSeconds(remaining)
      if (remaining <= 0 && !localExpired.current) {
        localExpired.current = true
        localDeadline.current = null
        const nextLives = lives - 1
        setLives(nextLives)
        if (nextLives <= 0) {
          clearTransitionTimer()
          globalDeadline.current = null
          setInfoOpen(false)
          setTransition(null)
          setScreen('gameover')
          return
        }
        setInfoOpen(false)
        setTransition('surface')
        clearTransitionTimer()
        transitionTimer.current = window.setTimeout(() => {
          setLocalSeconds(ROUND_SECONDS)
          setScreen('ocean')
          setTransition(null)
          localExpired.current = false
        }, 950)
      }
    }

    tick()
    const timer = window.setInterval(tick, 100)
    return () => window.clearInterval(timer)
  }, [lives, screen, transition, clearTransitionTimer])

  useEffect(() => () => clearTransitionTimer(), [clearTransitionTimer])

  return (
    <div className="app-shell">
      {screen === 'instructions' && <InstructionScreen onStart={startGame} />}
      {screen === 'ocean' && (
        <OceanScreen
          globalSeconds={globalSeconds}
          lives={lives}
          infoOpen={infoOpen}
          onInfo={() => setInfoOpen((open) => !open)}
          onEnter={enterWater}
        />
      )}
      {screen === 'game' && (
        <GameScreen
          globalSeconds={globalSeconds}
          lives={lives}
          localSeconds={localSeconds}
          infoOpen={infoOpen}
          onInfo={() => setInfoOpen((open) => !open)}
          onExit={returnToSurface}
          onSolved={solveGame}
          scrambleKey={scrambleKey}
        />
      )}
      {screen === 'gameover' && <EndScreen win={false} onRestart={startGame} />}
      {screen === 'win' && <EndScreen win onRestart={startGame} />}
      <TransitionLayer type={transition} />
    </div>
  )
}

export default WhirlpoolGame
