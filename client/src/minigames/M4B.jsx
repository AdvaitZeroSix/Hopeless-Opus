import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import useMinigameOutcome from '../useMinigameOutcome.js'
import { api } from '../lib/api.js'
import { beginMinigame } from '../lib/beginMinigame.js'
import { Info, Waves } from 'lucide-react'
import LifeHearts from '../components/LifeHearts.jsx'
import { M4B_ASSETS } from './minigameAssets.js'

const { pregame: pregameImage, gamebg: gameBackgroundImage, gamecircle: gameCircleImage, foundclue: foundClueImage } = M4B_ASSETS

const MINIGAME_ID = 'MG4B'
const GAME_SECONDS = 7 * 60 // matches minigameRules.js MG4B
const ROUND_SECONDS = 10
const STORAGE_KEY = 'm4b_session'

// ── sessionStorage helpers ────────────────────────────────────────────────
function saveLocalSession(data) {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch { /* ignore */ }
}
function clearLocalSession() {
  try { sessionStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
}
function loadLocalSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return null
}
const RING_BOUNDS = [180, 135, 90, 45, 0]
const ARTWORK_PERIOD = 360

const SCREEN_CLASS = 'relative isolate min-h-svh w-full overflow-hidden'
const EYEBROW_CLASS = 'm-0 font-sans text-[0.69rem] font-semibold uppercase leading-[1.4] tracking-[0.24em] text-[#8fddd5]'
const PRIMARY_BUTTON_CLASS = 'inline-flex min-w-[190px] cursor-pointer items-center justify-center gap-3 rounded-full border border-[#dafff88c] bg-[linear-gradient(135deg,rgba(76,176,166,0.34),rgba(10,50,62,0.86))] px-[1.35rem] py-[0.95rem] font-bold uppercase tracking-[0.08em] text-[#eafffa] shadow-[0_14px_34px_rgba(0,0,0,0.28),inset_0_0_18px_rgba(173,255,243,0.08)] transition duration-300 hover:-translate-y-1 hover:border-[#d9fff7] hover:shadow-[0_18px_40px_rgba(0,0,0,0.35),0_0_24px_rgba(112,221,207,0.18)]'

const instructions = [
  'Your seven-minute global countdown starts when you press Start game.',
  'On the ocean surface, press IN to descend into the whirlpool.',
  'Inside, click one of the four rings. Only the selected ring will glow.',
  'Drag clockwise or anticlockwise to align the scattered pieces into one circular relic.',
  'The local timer runs for ten seconds: green, then yellow, then red.',
  'As the local timer falls, the puzzle becomes blurrier and woozier.',
  'Press OUT before time runs out to surface for air. Your rings stay exactly where you left them.',
  'If the local timer reaches zero, you lose one life, return to the surface, and the relic is reshuffled.',
  'Restore the circular relic to win. Lose all three lives, or run out of global time, and the game ends.',
]

function formatTime(totalSeconds) {
  const seconds = Math.max(0, Math.ceil(totalSeconds))
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}

function GlobalTimer({ seconds }) {
  return (
    <div
      className="absolute left-1/2 top-[clamp(0.8rem,3vw,2rem)] z-20 min-w-[142px] -translate-x-1/2 rounded-full border border-[#c2efe847] bg-[#010f18a1] px-[1.1rem] pb-[0.6rem] pt-[0.52rem] text-center shadow-[inset_0_0_20px_rgba(103,211,198,0.05)] backdrop-blur-xl sm:min-w-[168px]"
      aria-label={formatTime(seconds) + ' remaining'}
    >
      <span className="block font-sans text-[0.52rem] font-semibold leading-[1.1] tracking-[0.2em] text-[#79bab5]">GLOBAL</span>
      <strong className="font-mono text-[1.15rem] font-medium leading-[1.1] tracking-[0.12em] text-[#e8fffb] sm:text-[1.45rem]">{formatTime(seconds)}</strong>
    </div>
  )
}

function Lives({ lives }) {
  return (
    <div className="absolute right-[clamp(1rem,3vw,2rem)] top-[clamp(0.8rem,3vw,2rem)] z-20 rounded-full bg-[#02121b80] p-[0.65rem] backdrop-blur-lg sm:px-[0.85rem] sm:py-[0.6rem]">
      <LifeHearts lives={lives} max={3} sizeClass="size-[22px] sm:size-[26px]" />
    </div>
  )
}

function InfoPanel({ onClose }) {
  return (
    <div className="absolute left-[clamp(1rem,3vw,2rem)] top-[clamp(4.8rem,9vw,6rem)] z-30 max-h-[min(70svh,590px)] w-[min(360px,calc(100vw-2rem))] overflow-auto rounded-[4px_20px_4px_20px] border border-[#bbf0e751] bg-[#031822b8] px-[1.1rem] pb-[1.15rem] pt-4 shadow-[0_20px_60px_rgba(0,0,0,0.32)] backdrop-blur-2xl">
      <div className="flex items-center justify-between text-[0.68rem] font-bold tracking-[0.18em] text-[#aeece4]">
        <span>HOW TO SURVIVE</span>
        <button
          type="button"
          className="cursor-pointer border-0 bg-transparent text-[1.45rem] text-[#dffbf6]"
          onClick={onClose}
          aria-label="Close instructions"
        >
          ×
        </button>
      </div>
      <ol className="mt-[0.9rem] list-decimal space-y-1 pl-5 text-[#d1e2df]">
        {instructions.map((instruction) => (
          <li className="py-1 text-[0.72rem] leading-[1.45]" key={instruction}>{instruction}</li>
        ))}
      </ol>
    </div>
  )
}

function GameHud({ globalSeconds, lives, infoOpen, onInfo }) {
  return (
    <>
      <button
        type="button"
        className={`absolute left-[clamp(1rem,3vw,2rem)] top-[clamp(0.8rem,3vw,2rem)] z-20 grid h-12 w-12 cursor-pointer place-items-center rounded-full border border-[#c4f4ed5c] text-[#dffff8] backdrop-blur-lg transition duration-200 hover:scale-105 sm:top-[clamp(1rem,3vw,2rem)] ${infoOpen ? 'scale-105 bg-[#4aa69e57]' : 'bg-[#03151f94] hover:bg-[#4aa69e57]'
          }`}
        onClick={onInfo}
        aria-label="Toggle game instructions"
      >
        <Info className="w-[21px]" aria-hidden="true" />
      </button>
      <GlobalTimer seconds={globalSeconds} />
      <Lives lives={lives} />
    </>
  )
}

function InstructionScreen({ onStart }) {
  return (
    <section className={`${SCREEN_CLASS} grid place-items-center bg-[radial-gradient(circle_at_15%_20%,rgba(69,159,159,0.18),transparent_32%),radial-gradient(circle_at_90%_82%,rgba(38,110,130,0.2),transparent_35%),linear-gradient(155deg,#03131c,#02080d_70%)] p-[clamp(1rem,4vw,3rem)]`}>
      <div
        className="absolute -inset-[30%] -z-10 bg-[repeating-radial-gradient(ellipse_at_center,transparent_0_52px,rgba(107,212,203,0.055)_54px_56px,transparent_58px_83px)] opacity-80 [transform:perspective(700px)_rotateX(62deg)] motion-safe:animate-pulse"
        aria-hidden="true"
      />
      <article className="max-h-[calc(100svh-2rem)] w-[min(820px,100%)] overflow-auto rounded-[2px_34px_2px_34px] border border-[#adece138] bg-[linear-gradient(145deg,rgba(7,32,43,0.93),rgba(2,13,21,0.94))] p-[clamp(1.4rem,4vw,3.1rem)] shadow-[0_32px_90px_rgba(0,0,0,0.45),inset_0_0_60px_rgba(73,170,162,0.055)]">
        <p className={EYEBROW_CLASS}>HOPELESS OPUS · THE DROWNED BLOOM</p>
        <h1 className="mb-0 mt-[0.55rem] font-serif text-[clamp(2.15rem,5vw,4.1rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-[#f2fffc]">Before you descend</h1>
        <p className="mb-[1.7rem] mt-4 max-w-[660px] text-[0.95rem] leading-[1.7] text-[#adc9c5]">A broken relic waits below the turning water. Restore it before the sea takes your time—and your lives.</p>
        <ol className="mb-[1.8rem] grid list-none grid-cols-1 border-t border-[#a4e1d824] p-0 md:grid-cols-2">
          {instructions.map((instruction, index) => (
            <li
              className={`grid grid-cols-[2.1rem_1fr] gap-[0.85rem] border-b border-[#a4e1d81f] py-[0.85rem] pr-4 ${index % 2 === 0 ? 'md:border-r' : 'md:pl-4'
                }`}
              key={instruction}
            >
              <span className="font-mono text-[0.72rem] font-medium leading-[1.7] text-[#e7c16c]">{String(index + 1).padStart(2, '0')}</span>
              <p className="m-0 text-[0.77rem] leading-[1.55] text-[#d2e2df]">{instruction}</p>
            </li>
          ))}
        </ol>
        <button type="button" className={PRIMARY_BUTTON_CLASS} onClick={onStart}>
          Start game <Waves className="w-[19px]" aria-hidden="true" />
        </button>
      </article>
    </section>
  )
}

function OceanScreen({ globalSeconds, lives, infoOpen, onInfo, onEnter }) {
  return (
    <section
      className={`${SCREEN_CLASS} bg-cover bg-center`}
      style={{ backgroundImage: `url(${pregameImage})` }}
    >
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(1,9,17,0.2),transparent_38%,rgba(0,7,12,0.38)),radial-gradient(circle_at_50%_64%,transparent_0_12%,rgba(1,10,18,0.08)_24%,rgba(1,8,15,0.3)_72%)]" />
      <GameHud globalSeconds={globalSeconds} lives={lives} infoOpen={infoOpen} onInfo={onInfo} />
      {infoOpen && <InfoPanel onClose={onInfo} />}
      <div className="absolute left-1/2 top-[17%] z-10 w-[min(850px,88vw)] -translate-x-1/2 text-center drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
        <p className={EYEBROW_CLASS}>THE WATER IS WAITING</p>
        <h1 className="mb-0 mt-[0.65rem] font-serif text-[clamp(2rem,5vw,4.8rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-[#f2fffc]">The drowned relic lies beneath.</h1>
      </div>
      <button
        type="button"
        className="absolute bottom-[clamp(1.8rem,6vh,4.5rem)] left-1/2 z-20 flex h-[clamp(96px,10vw,126px)] w-[clamp(96px,10vw,126px)] -translate-x-1/2 cursor-pointer flex-col items-center justify-center rounded-full border border-[#c7f9f180] bg-[radial-gradient(circle,rgba(63,170,162,0.52),rgba(1,15,25,0.84)_64%)] text-[#e8fffb] shadow-[0_0_0_12px_rgba(157,232,221,0.035),0_0_45px_rgba(102,222,208,0.3)] transition duration-300 hover:scale-105 motion-safe:animate-pulse"
        onClick={onEnter}
      >
        <span className="font-serif text-[clamp(1.45rem,3vw,2.25rem)] font-semibold leading-none tracking-[0.1em]">IN</span>
        <small className="mt-[0.4rem] text-[0.57rem] uppercase tracking-[0.18em] text-[#9ed8d2]">descend</small>
      </button>
      <div className="pointer-events-none absolute bottom-[clamp(0.3rem,2vh,1rem)] left-1/2 z-10 aspect-[1.9] w-[clamp(240px,38vw,520px)] -translate-x-1/2" aria-hidden="true">
        {[0, 1, 2].map((ripple) => (
          <i
            className="absolute inset-0 rounded-full border border-[#aaf4e938] motion-safe:animate-ping"
            key={ripple}
            style={{ animationDelay: `${ripple * 0.8}s`, animationDuration: '2.6s' }}
          />
        ))}
      </div>
    </section>
  )
}

function LocalTimer({ seconds }) {
  const ratio = Math.max(0, seconds / ROUND_SECONDS)
  // Thirds of the round, matching the two marks on the bar.
  const stage = ratio > 2 / 3 ? 'green' : ratio > 1 / 3 ? 'yellow' : 'red'
  const fillClass = {
    green: 'bg-[linear-gradient(to_top,#249760,#66e5a1)] shadow-[0_0_18px_rgba(76,225,143,0.42)]',
    yellow: 'bg-[linear-gradient(to_top,#c9921b,#f1d65c)] shadow-[0_0_18px_rgba(236,197,60,0.42)]',
    red: 'bg-[linear-gradient(to_top,#8c2633,#f05a63)] shadow-[0_0_20px_rgba(234,70,82,0.5)]',
  }[stage]

  return (
    <aside className="flex h-[min(48svh,330px)] flex-col items-center gap-[0.7rem] rounded-full border border-[#bfeee633] bg-[#01101894] px-[0.55rem] py-4 backdrop-blur-xl sm:h-[min(55svh,430px)] sm:px-[0.85rem]">
      <span className="block font-sans text-[0.52rem] font-semibold leading-[1.1] tracking-[0.2em] text-[#79bab5]">ROUND</span>
      <div className="relative w-[22px] flex-1 overflow-hidden rounded-full border border-[#dcfff940] bg-[#030e15cc]">
        <div
          className={`absolute inset-x-0 bottom-0 rounded-[inherit] transition-[height,background,box-shadow] duration-500 ${fillClass}`}
          style={{ height: (ratio * 100) + '%' }}
        />
        <span className="absolute bottom-1/3 left-[-5px] z-10 w-[30px] border-t border-white/40" />
        <span className="absolute bottom-2/3 left-[-5px] z-10 w-[30px] border-t border-white/40" />
      </div>
      <strong className="min-w-[2ch] font-mono text-[1.05rem] font-medium text-[#e9fffb]">{Math.ceil(seconds)}</strong>
    </aside>
  )
}

/** A fresh scramble: the four rings start a fixed spread apart from a random base. */
function scrambledRings() {
  const base = Math.random() * ARTWORK_PERIOD
  return [0, 57, 143, 238].map((offset) => base + offset)
}

// `ringsRef` (owned by M4B) holds the four ring angles, so they survive the
// puzzle unmounting when the player surfaces; null means "scramble on mount".
function FlowerPuzzle({ ringsRef, onRingsChange, onSolved }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    const size = 400
    const center = 200
    const artworkSize = 414
    const artwork = new Image()
    if (!ringsRef.current) ringsRef.current = scrambledRings()
    const angles = ringsRef.current
    let selected = -1
    let dragging = false
    let lastAngle = 0
    let solved = false
    let solveTimer = null

    const drawArtwork = () => {
      if (!artwork.complete || !artwork.naturalWidth) return
      context.drawImage(artwork, -artworkSize / 2, -artworkSize / 2, artworkSize, artworkSize)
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
        drawArtwork()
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
      ((((a - b + ARTWORK_PERIOD / 2) % ARTWORK_PERIOD) + ARTWORK_PERIOD) % ARTWORK_PERIOD)
      - ARTWORK_PERIOD / 2,
    )

    const finish = (event) => {
      if (!dragging) return
      dragging = false
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
      onRingsChange()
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
    artwork.addEventListener('load', resize)
    artwork.src = gameCircleImage
    resize()

    return () => {
      if (solveTimer) window.clearTimeout(solveTimer)
      canvas.removeEventListener('pointerdown', pointerDown)
      canvas.removeEventListener('pointermove', pointerMove)
      canvas.removeEventListener('pointerup', finish)
      canvas.removeEventListener('pointercancel', finish)
      window.removeEventListener('resize', resize)
      artwork.removeEventListener('load', resize)
    }
  }, [ringsRef, onRingsChange, onSolved])

  return (
    <canvas
      ref={canvasRef}
      className="relative z-10 h-[91%] w-[91%] cursor-grab touch-none pointer-events-auto active:cursor-grabbing"
      aria-label="Four rotatable rings containing one scattered circular relic"
    />
  )
}

function GameScreen({
  globalSeconds,
  lives,
  localSeconds,
  infoOpen,
  onInfo,
  onExit,
  onSolved,
  ringsRef,
  onRingsChange,
}) {
  const danger = 1 - localSeconds / ROUND_SECONDS
  const blur = Math.max(0, danger - 0.18) * 3.8
  const wobble = Math.sin(localSeconds * 5.5) * danger * 0.5
  return (
    <section
      className={`${SCREEN_CLASS} grid place-items-center bg-cover bg-center`}
      style={{ backgroundImage: `url(${gameBackgroundImage})` }}
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(37,126,139,0.16),transparent_44%),linear-gradient(180deg,rgba(1,14,20,0.2),rgba(1,8,12,0.55))]" aria-hidden="true" />
      <div className="pointer-events-none absolute -inset-[20%] -z-10 bg-[linear-gradient(112deg,transparent_35%,rgba(157,238,226,0.07)_45%,transparent_54%)] opacity-80 motion-safe:animate-pulse" aria-hidden="true" />
      <GameHud globalSeconds={globalSeconds} lives={lives} infoOpen={infoOpen} onInfo={onInfo} />
      {infoOpen && <InfoPanel onClose={onInfo} />}
      <div className="relative z-10 grid w-[min(94vw,580px)] grid-cols-[minmax(250px,1fr)_62px] items-center justify-center gap-[0.7rem] pb-[5.5rem] pt-[6.2rem] sm:w-[min(880px,90vw)] sm:grid-cols-[minmax(300px,620px)_88px] sm:gap-[clamp(1.5rem,5vw,4.5rem)]">
        <div
          className="relative m-auto grid aspect-square w-[min(68svh,100%)] place-items-center rounded-full border border-[#b6f2e929] bg-[#010e17b8] shadow-[inset_0_0_70px_rgba(65,179,166,0.12),0_30px_90px_rgba(0,0,0,0.42)] transition-[filter,transform] duration-200"
          style={{
            filter: `blur(${blur}px) saturate(${1 - danger * 0.22})`,
            transform: `rotate(${wobble}deg) scale(${1 + danger * 0.014})`,
          }}
        >
          <div className="pointer-events-none absolute -inset-[4.5%] rounded-full border border-dashed border-[#9aebe026] motion-safe:animate-[spin_22s_linear_infinite]" aria-hidden="true" />
          <FlowerPuzzle ringsRef={ringsRef} onRingsChange={onRingsChange} onSolved={onSolved} />
        </div>
        <LocalTimer seconds={localSeconds} />
      </div>
      <button
        type="button"
        className="absolute bottom-[clamp(1rem,3vw,2rem)] left-1/2 z-20 min-w-[180px] -translate-x-1/2 cursor-pointer rounded-full border border-[#bcede551] bg-[#041822ad] px-[1.2rem] py-3 font-extrabold tracking-[0.12em] text-[#e8fffb] backdrop-blur-md transition hover:border-[#d9fff7] hover:bg-[#0a3340cc]"
        onClick={onExit}
      >
        OUT
        <span className="ml-[0.55rem] text-[0.55rem] font-semibold uppercase tracking-[0.1em] text-[#7eaaa6]">return to surface</span>
      </button>
    </section>
  )
}

function EndScreen({ win, onContinue }) {
  return (
    <section
      className={`${SCREEN_CLASS} flex flex-col items-center p-8 text-center ${win
          ? 'justify-end bg-cover bg-center pb-[clamp(2rem,7vh,5rem)]'
          : 'justify-center bg-[radial-gradient(circle_at_50%_45%,rgba(122,35,47,0.2),transparent_36%),#0c060a]'
        }`}
      style={win ? { backgroundImage: `url(${foundClueImage})` } : undefined}
    >
      {win && <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_45%,rgba(2,8,10,0.82)_100%)]" aria-hidden="true" />}
      {!win && (
        <div className="absolute -z-10 aspect-square w-[min(70vw,700px)]" aria-hidden="true">
          {[0, 1, 2].map((ring) => (
            <i
              className="absolute rounded-full border border-[#79dacf21] motion-safe:animate-pulse"
              key={ring}
              style={{ inset: `${ring * 15}%`, animationDelay: `${ring * -1}s`, animationDuration: '4s' }}
            />
          ))}
        </div>
      )}
      <div className={win ? 'rounded-[4px_24px_4px_24px] border border-[#f5d99d59] bg-[#07100fc2] px-[clamp(1.4rem,5vw,3.5rem)] py-5 shadow-[0_20px_70px_rgba(0,0,0,0.45)] backdrop-blur-md' : ''}>
        <p className={EYEBROW_CLASS}>{win ? 'THE CLUE HAS BEEN FOUND' : 'THE SEA HAS CLOSED'}</p>
        <h1 className={`mb-[0.7rem] mt-[0.55rem] font-serif font-semibold leading-[0.98] tracking-[-0.035em] text-[#f2fffc] ${win ? 'text-[clamp(3rem,8vw,6rem)]' : 'text-[clamp(4rem,12vw,9rem)]'
          }`}>{win ? 'You Win' : 'Game Over'}</h1>
        <p className="mb-8 mt-0 text-[#d6ddd5]">{win ? 'The circular clue is whole again.' : 'The relic remains beneath the turning water.'}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {onContinue && (
            <button
              type="button"
              className={PRIMARY_BUTTON_CLASS}
              onClick={onContinue}
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

function SceneMotion({ transition, children }) {
  const [settled, setSettled] = useState(() => !transition?.endsWith('-reveal'))
  const revealing = transition?.endsWith('-reveal')
  const mode = transition?.startsWith('surface') ? 'surface' : 'dive'

  useEffect(() => {
    if (!revealing) return undefined

    let secondFrame
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setSettled(true))
    })
    return () => {
      window.cancelAnimationFrame(firstFrame)
      if (secondFrame) window.cancelAnimationFrame(secondFrame)
    }
  }, [revealing])

  let motion = {
    transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)',
    filter: 'blur(0px) brightness(1) saturate(1)',
    opacity: 1,
  }

  if (transition?.endsWith('-cover')) {
    motion = mode === 'dive'
      ? {
        transform: 'translate3d(0, -2vh, 0) scale(1.18) rotate(-1deg)',
        filter: 'blur(6px) brightness(0.86) saturate(1.08)',
        opacity: 0.76,
      }
      : {
        transform: 'translate3d(0, 3vh, 0) scale(0.9) rotate(1deg)',
        filter: 'blur(6px) brightness(1.08) saturate(0.92)',
        opacity: 0.76,
      }
  } else if (revealing && !settled) {
    motion = mode === 'dive'
      ? {
        transform: 'translate3d(0, 3vh, 0) scale(0.92) rotate(1deg)',
        filter: 'blur(6px) brightness(0.86) saturate(1.08)',
        opacity: 0.76,
      }
      : {
        transform: 'translate3d(0, -3vh, 0) scale(1.12) rotate(-1deg)',
        filter: 'blur(6px) brightness(1.08) saturate(0.92)',
        opacity: 0.76,
      }
  }

  return (
    <div
      className={`min-h-svh origin-center will-change-[transform,filter,opacity] ${transition ? 'pointer-events-none' : ''}`}
      style={{
        ...motion,
        transformOrigin: mode === 'dive' ? '50% 55%' : '50% 45%',
        transitionProperty: 'transform, filter, opacity',
        transitionDuration: '500ms',
        transitionTimingFunction: revealing
          ? 'cubic-bezier(0.22, 1, 0.36, 1)'
          : 'cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {children}
    </div>
  )
}

function TransitionLayer({ type }) {
  const [engaged, setEngaged] = useState(false)
  const mode = type?.startsWith('surface') ? 'surface' : 'dive'
  const revealing = type?.endsWith('reveal')

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setEngaged(Boolean(type) && !revealing))
    return () => window.cancelAnimationFrame(frame)
  }, [type, revealing])

  if (!type) return null

  return (
    <div
      className={`pointer-events-auto fixed inset-0 z-[100] overflow-hidden bg-transparent transition-[opacity,backdrop-filter] will-change-[opacity,backdrop-filter] ${engaged ? 'opacity-100 backdrop-blur-[3px]' : 'opacity-0 backdrop-blur-none'
        }`}
      style={{
        transitionDuration: '500ms',
        transitionTimingFunction: revealing ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_20%,rgba(0,10,16,0.08)_58%,rgba(0,4,9,0.38)_100%)]" />
      <div
        className={`absolute left-1/2 top-1/2 aspect-square w-[min(105vw,105vh)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#c5f5ed3d] bg-[repeating-radial-gradient(circle,transparent_0_48px,rgba(198,244,237,0.09)_51px_53px,transparent_56px_82px)] transition-[transform,opacity] will-change-transform ${mode === 'dive'
            ? engaged ? 'scale-[0.42] rotate-[42deg] opacity-90' : 'scale-[1.35] rotate-0 opacity-0'
            : engaged
              ? 'scale-[1.35] rotate-[-42deg] opacity-90'
              : 'scale-[0.42] rotate-0 opacity-0'
          }`}
        style={{
          transitionDuration: '500ms',
          transitionTimingFunction: revealing ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />
      <div
        className="absolute left-[-15%] h-[24%] w-[130%] bg-[linear-gradient(to_bottom,transparent,rgba(191,245,236,0.13),rgba(229,255,250,0.2),rgba(191,245,236,0.08),transparent)] blur-xl transition-transform will-change-transform"
        style={{
          top: mode === 'dive' ? '-28%' : '104%',
          transform: engaged
            ? `translate3d(0, ${mode === 'dive' ? '132vh' : '-132vh'}, 0)`
            : 'translate3d(0, 0, 0)',
          transitionDuration: '700ms',
          transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />
    </div>
  )
}

function M4B({ onComplete, session, onSessionUpdate }) {
  const minigameId = session?.minigameId || MINIGAME_ID
  const [screen, setScreen] = useState('instructions')
  const [transition, setTransition] = useState(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [globalSeconds, setGlobalSeconds] = useState(GAME_SECONDS)
  const [timerDuration, setTimerDuration] = useState(GAME_SECONDS)
  const [localSeconds, setLocalSeconds] = useState(ROUND_SECONDS)
  const [lives, setLives] = useState(3)
  const [retries, setRetries] = useState(0)
  const livesRef = useRef(lives)
  const retriesRef = useRef(retries)
  useEffect(() => {
    livesRef.current = lives
    retriesRef.current = retries
  }, [lives, retries])

  const sessionInitRef = useRef(false)
  const handleLoseRef = useRef(false)
  const outcome = useMemo(() => {
    if (screen === 'win') return { won: true }
    if (screen === 'gameover') return { won: false }
    return null
  }, [screen])

  useMinigameOutcome(outcome, onComplete)

  const handleContinue = (didWin) => {
    if (onComplete) onComplete(didWin)
    else window.location.href = '/m4c'
  }

  // Ring angles live here (not in FlowerPuzzle) so surfacing keeps them; they're
  // saved with the screen so a reload keeps them too. null = scramble next dive.
  const ringsRef = useRef(null)
  const persist = useCallback((nextScreen) => {
    saveLocalSession({ screen: nextScreen, rings: ringsRef.current })
  }, [])
  const handleRingsChange = useCallback(() => persist('game'), [persist])

  const globalDeadline = useRef(null)
  const localDeadline = useRef(null)
  const transitionTimer = useRef(null)
  const localExpired = useRef(false)

  // ── Mount: sync server session (StrictMode-safe) ──────────────────────
  useEffect(() => {
    if (sessionInitRef.current) return
    sessionInitRef.current = true

    async function syncSession() {
      try {
        const { data } = await api.get(`/minigames/status/${minigameId}`)
        if (!data?.game) return
        const game = data.game
        const rules = data.rules
        const duration = game.timerSeconds || rules?.timerSeconds || GAME_SECONDS
        setTimerDuration(duration)
        if (game.retries !== undefined) setRetries(game.retries)
        if (game.livesLeft !== undefined) setLives(game.livesLeft)

        if (game.completed) {
          clearLocalSession()
          handleLoseRef.current = !game.won
          if (game.won) setScreen('win')
          else setScreen('gameover')
          return
        }

        const saved = loadLocalSession()
        // MinigameLoader creates the session before mounting us, so a startedAt
        // alone doesn't mean the player pressed Start: stay on the instructions
        // and let Start begin the clock (see beginMinigame).
        if (game.startedAt && !game.begunAt && !saved) {
          setGlobalSeconds(duration)
          return
        }

        if (game.startedAt) {
          const elapsed = Math.max(0, Math.floor((Date.now() - new Date(game.startedAt).getTime()) / 1000))
          const remaining = Math.max(0, duration - elapsed)
          if (remaining <= 0) {
            clearLocalSession()
            handleLoseRef.current = true
            setScreen('gameover')
            return
          }
          // Restore in-progress game
          globalDeadline.current = Date.now() + remaining * 1000
          setGlobalSeconds(remaining)
          setLives(game.livesLeft ?? 3)
          if (Array.isArray(saved?.rings) && saved.rings.length === 4) ringsRef.current = saved.rings
          if (saved?.screen === 'ocean' || saved?.screen === 'game') {
            setScreen('ocean')
          }
        }
      } catch (err) {
        console.warn('Could not sync M4B session:', err)
      }
    }

    syncSession()
  }, [minigameId])

  // ── Loss handler (global: fire once) ──────────────────────────────────
  useEffect(() => {
    if (screen !== 'gameover' || handleLoseRef.current) return
    handleLoseRef.current = true
    clearLocalSession()
    api.post('/minigames/complete', { minigameId, won: false }).catch((err) =>
      console.warn('Loss record failed:', err),
    )
  }, [screen, minigameId])

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimer.current) window.clearTimeout(transitionTimer.current)
    transitionTimer.current = null
  }, [])

  const runTransition = useCallback((mode, onCovered) => {
    clearTransitionTimer()
    setTransition(mode + '-cover')
    transitionTimer.current = window.setTimeout(() => {
      onCovered()
      setTransition(mode + '-reveal')
      transitionTimer.current = window.setTimeout(() => {
        setTransition(null)
        transitionTimer.current = null
      }, 500)
    }, 500)
  }, [clearTransitionTimer])

  // ── Start game ────────────────────────────────────────────────────────
  const startGame = async () => {
    clearTransitionTimer()
    handleLoseRef.current = false
    let duration = timerDuration
    // The server's lives/retries are authoritative: never reset them locally,
    // or a new tab would hand out fresh lives.
    const game = await beginMinigame(minigameId)
    if (game) {
      if (game.timerSeconds) duration = game.timerSeconds
      if (game.retries !== undefined) setRetries(game.retries)
      if (game.livesLeft !== undefined) setLives(game.livesLeft)
      onSessionUpdate?.(game)
    }
    // Count down from the server's startedAt, which it scores against.
    const startedAtMs = game?.startedAt ? new Date(game.startedAt).getTime() : Date.now()
    const remaining = Math.max(0, startedAtMs / 1000 + duration - Date.now() / 1000)
    setTimerDuration(duration)
    globalDeadline.current = Date.now() + remaining * 1000
    localDeadline.current = null
    localExpired.current = false
    setGlobalSeconds(remaining)
    setLocalSeconds(ROUND_SECONDS)
    setInfoOpen(false)
    setTransition(null)
    persist('ocean')
    setScreen('ocean')
  }

  const enterWater = () => {
    if (transition) return
    setInfoOpen(false)
    runTransition('dive', () => {
      localDeadline.current = Date.now() + ROUND_SECONDS * 1000
      localExpired.current = false
      setLocalSeconds(ROUND_SECONDS)
      persist('game')
      setScreen('game')
    })
  }

  const returnToSurface = () => {
    if (transition) return
    setInfoOpen(false)
    localDeadline.current = null
    runTransition('surface', () => {
      localExpired.current = false
      setLocalSeconds(ROUND_SECONDS)
      persist('ocean') // rings are kept: surfacing for air isn't a penalty
      setScreen('ocean')
    })
  }

  const solveGame = useCallback(async () => {
    clearTransitionTimer()
    globalDeadline.current = null
    localDeadline.current = null
    localExpired.current = true
    handleLoseRef.current = true
    setInfoOpen(false)
    setTransition(null)
    clearLocalSession()
    setScreen('win')
    try {
      await api.post('/minigames/complete', { minigameId, won: true })
    } catch (err) {
      console.warn('Win record failed:', err)
    }
  }, [clearTransitionTimer, minigameId])

  // ── Global countdown ──────────────────────────────────────────────────
  useEffect(() => {
    if (screen !== 'ocean' && screen !== 'game') return undefined
    if (globalDeadline.current == null) return undefined

    const tick = () => {
      if (globalDeadline.current == null) return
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

  // ── Local (round) countdown ───────────────────────────────────────────
  useEffect(() => {
    if (screen !== 'game' || transition || !localDeadline.current) return undefined

    const tick = async () => {
      const remaining = Math.max(0, (localDeadline.current - Date.now()) / 1000)
      setLocalSeconds(remaining)
      if (remaining <= 0 && !localExpired.current) {
        localExpired.current = true
        localDeadline.current = null
        const nextLives = livesRef.current - 1
        const nextRetries = retriesRef.current + 1
        let livesLeft = nextLives
        setLives(nextLives)
        setRetries(nextRetries)
        // Drowning reshuffles the relic on the next dive (unlike surfacing).
        ringsRef.current = null

        // Record life loss server-side; the server's count decides game over.
        try {
          const { data } = await api.post('/minigames/retry-reset', { minigameId, deductLife: true })
          if (data?.livesLeft !== undefined) {
            livesLeft = data.livesLeft
            setLives(data.livesLeft)
          }
          if (data?.retries !== undefined) setRetries(data.retries)
          onSessionUpdate?.({ livesLeft, retries: data?.retries ?? nextRetries })
        } catch (err) {
          console.warn('Retry record failed:', err)
        }

        if (livesLeft <= 0) {
          clearTransitionTimer()
          globalDeadline.current = null
          setInfoOpen(false)
          setTransition(null)
          setScreen('gameover')
          return
        }
        setInfoOpen(false)
        runTransition('surface', () => {
          setLocalSeconds(ROUND_SECONDS)
          persist('ocean')
          setScreen('ocean')
          localExpired.current = false
        })
      }
    }

    tick()
    const timer = window.setInterval(tick, 200)
    return () => window.clearInterval(timer)
  }, [screen, transition, minigameId, clearTransitionTimer, runTransition, onSessionUpdate, persist])

  useEffect(() => () => clearTransitionTimer(), [clearTransitionTimer])

  return (
    <div className="min-h-svh w-full overflow-hidden bg-[#020c14] text-[#edfdf9]">
      <SceneMotion key={screen} transition={transition}>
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
            ringsRef={ringsRef}
            onRingsChange={handleRingsChange}
          />
        )}
        {screen === 'gameover' && <EndScreen win={false} onContinue={() => handleContinue(false)} />}
        {screen === 'win' && <EndScreen win onContinue={() => handleContinue(true)} />}
      </SceneMotion>
      <TransitionLayer type={transition} />
    </div>
  )
}

export default M4B
