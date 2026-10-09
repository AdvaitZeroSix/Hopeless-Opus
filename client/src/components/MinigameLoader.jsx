import { Suspense, useEffect, useRef, useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { minigameFor } from '../minigames/registry.js'
import { preloadMinigameAssets } from '../minigames/minigameAssets.js'
import portalVideo from '../assets/loading/portal_gateway.mp4'

const TITLE_MAP = {
  MG1A: 'The Locked Volume',
  MG1B: 'Restricted Archive',
  MG1BD: 'Restricted Archive',
  MG2: 'Fragment Assembly',
  MG3: 'Bridge Network',
  MG4A: 'Vishnu Sanctuary',
  MG4B: 'The Drowned Bloom',
  MG4C: 'Temple Shape Grid',
  MG5: 'The Lighthouse Signal',
  MG6: 'Sequence Lock',
  MG8: 'The Cipher Wheel',
  MG7: 'Labyrinth of Lights',
  M9A: 'The Cardinal Principles',
  MG9A: 'The Cardinal Principles',
  MG9B: 'The Elder Path',
  MG9C: "The Merchant's Web",
  MG9D: 'The River Crossing',
  MG9E: "The Investigator's Board",
  MG9F: 'Tower of Vessels',
  MG10: 'The Celestial Scale',
  MG11: 'The Celestial Compass',
  MG12: 'The Stepwell Maze',
  MG13: 'The Distillation Chamber',
  MG14: 'The Alchemical Vessels',
  MG16: 'The Wall Shifter',
  MG17A: 'The Lotus Trial',
  MG17B: 'Sacred Tile Match',
  MG18: 'The Summation Wheel',
  MG19: "The Keeper's Study",
}

const DESCRIPTIONS = {
  MG1A: 'Align cosmic runes and unlock the ancient tome.',
  MG1B: 'Bypass the restricted archive mathematical wards.',
  MG1BD: 'Bypass the restricted archive mathematical wards.',
  MG2: 'Restore the fractured parchment verses into true order.',
  MG3: 'Navigate the guarded bridge network across celestial waters.',
  MG4A: 'Restore divine mudras to honor the sanctuary guardian.',
  MG4B: 'Dive beneath turbulent ocean whirlpools to recover relics.',
  MG4C: 'Decrypt the shifting geometric matrix before stability collapses.',
  MG5: 'Align the prism mirrors to illuminate the beacon.',
  MG6: 'Crack the chronological frequency sequence.',
  MG7: 'Chart the path through the blinding maze of light.',
  MG8: 'Decipher the rotating cipher mechanism of the stepwell.',
  M9A: 'Understand the cardinal principles and ancient philosophies.',
  MG9A: 'Understand the cardinal principles and ancient philosophies.',
  MG9B: 'Walk the sacred path and seek counsel of the elders.',
  MG9C: 'Trade wisely with the merchants to acquire the relic.',
  MG9D: 'Cross the turbulent river safely with the priests.',
  MG9E: 'Connect the clues on the board to identify the relic thief.',
  MG9F: 'Stack and arrange the sacred vessels into harmony.',
  MG10: 'Balance the weights upon the celestial scales.',
  MG11: 'Align the stars and chart your celestial navigation.',
  MG12: 'Guide the floodwaters through the labyrinthine stepwell maze.',
  MG13: 'Purify the sacred elixirs in the distillation chamber.',
  MG14: 'Balance the essences within the alchemical vessels.',
  MG16: 'Shift the walls to complete every square before your moves run out.',
  MG17A: 'Conquer the sacred lotus trial and prove your mastery.',
  MG17B: 'Match the ancient sacred tiles to awaken the sanctuary.',
  MG18: 'Align the rotating concentric rings to unlock the ancient mechanism.',
  MG19: "Investigate the keeper's study and decipher the final frequency.",
}

function LoadingScreen({ puzzleTitle, keyId, progress }) {
  const [doorEntered, setDoorEntered] = useState(false)
  const videoRef = useRef(null)

  const description =
    DESCRIPTIONS[keyId] || 'Unlocking the ancient celestial sanctum...'

  // Frame-accurate door breach detection via RAF for stutter-free timing
  useEffect(() => {
    let rafId
    const checkDoorFrame = () => {
      const v = videoRef.current
      if (v) {
        // High-precision threshold when camera breaches the golden door
        if (v.currentTime >= 1.05) {
          setDoorEntered(true)
          return
        }
      }
      rafId = requestAnimationFrame(checkDoorFrame)
    }

    rafId = requestAnimationFrame(checkDoorFrame)
    // Fallback trigger in case autoplay is paused or slow-loading
    const fallback = setTimeout(() => setDoorEntered(true), 1350)

    return () => {
      cancelAnimationFrame(rafId)
      clearTimeout(fallback)
    }
  }, [])

  const safeProgress = Math.max(8, Math.min(progress, 100))

  return (
    <main className="relative flex min-h-screen w-full select-none flex-col justify-between overflow-hidden bg-[#050302] font-serif text-[#f7ead1]">
      <style>{`
        @keyframes gold-shimmer {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        @keyframes opus-ember-drift {
          0% { transform: translate3d(0, 0, 0) scale(0.85); opacity: 0; }
          20% { opacity: 0.9; }
          100% { transform: translate3d(18px, -140px, 0) scale(1.2); opacity: 0; }
        }

        .shimmer-gold-text {
          background-size: 200% auto;
          animation: gold-shimmer 6s ease-in-out infinite;
        }

        .opus-ember {
          animation: opus-ember-drift 4.8s cubic-bezier(0.25, 0.46, 0.45, 0.94) infinite;
        }
      `}</style>

      {/* Fullscreen Video Background: Native hardware frame pacing, zero CSS scaling jitter */}
      <div className="absolute inset-0 overflow-hidden bg-[#050302]">
        <video
          ref={videoRef}
          src={portalVideo}
          autoPlay
          muted
          playsInline
          preload="auto"
          onEnded={() => {
            if (videoRef.current) videoRef.current.pause()
          }}
          className="h-full w-full object-cover filter contrast-[1.03] brightness-[1.02]"
        />
      </div>

      {/* Cinematic Vignette & Deep Contrast Gradients */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_36%,rgba(5,3,1,0.85)_95%)]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050302]/95 via-transparent to-[#050302]/80" />

      {/* Radiant Golden Doorway Bloom: Silky hardware-accelerated expansion */}
      <div
        className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-out ${
          doorEntered ? 'opacity-85 scale-125' : 'opacity-0 scale-75'
        }`}
      >
        <div className="h-[650px] w-[650px] rounded-full bg-[radial-gradient(circle,#fff6db_0%,#f5be4f_32%,#b87418_62%,transparent_78%)] blur-3xl will-change-transform" />
      </div>

      {/* Ambient Floating Gold Embers */}
      <span className="opus-ember pointer-events-none absolute left-[45%] top-[78%] h-1 w-1 rounded-full bg-[#f7ca75] shadow-[0_0_10px_#f4b84e]" />
      <span className="opus-ember pointer-events-none absolute left-[62%] top-[82%] h-1.5 w-1.5 rounded-full bg-[#eab654] shadow-[0_0_12px_#eab654] [animation-delay:1.1s]" />
      <span className="opus-ember pointer-events-none absolute left-[80%] top-[72%] h-1 w-1 rounded-full bg-[#f4d48f] shadow-[0_0_10px_#f4b84e] [animation-delay:2.4s]" />
      <span className="opus-ember pointer-events-none absolute left-[22%] top-[80%] h-1 w-1 rounded-full bg-[#f7ca75] shadow-[0_0_10px_#f4b84e] [animation-delay:1.8s]" />

      {/* Top Header Bar */}
      <header className="relative z-20 flex w-full items-center justify-between px-8 py-6 sm:px-12">
        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.35em] text-[#d6b270]">
          <span className="h-px w-8 bg-[#c99a50]" />
          <span>Hopeless Opus</span>
          <span className="h-1 w-1 rounded-full bg-[#f3cb79]" />
        </div>
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#b89558]">
          Celestial Sanctum
        </div>
      </header>

      {/* Center Stage: Organic Crossfade from Threshold to Minigame Reveal */}
      <div className="relative z-20 flex flex-1 flex-col items-center justify-center px-6 text-center">
        {/* Prelude text before entering portal */}
        <div
          className={`absolute flex flex-col items-center transition-all duration-700 ease-out ${
            doorEntered
              ? 'pointer-events-none -translate-y-5 opacity-0'
              : 'translate-y-0 opacity-85'
          }`}
        >
          <p className="text-xs uppercase tracking-[0.4em] text-[#e0bd7b] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            Breaching Sanctum Threshold...
          </p>
        </div>

        {/* Minigame Title Reveal (Smooth GPU scale & opacity, NO layout-thrashing letter-spacing) */}
        <div
          className={`flex max-w-4xl flex-col items-center transition-all duration-1000 cubic-bezier(0.16, 1, 0.3, 1) ${
            doorEntered
              ? 'translate-y-0 scale-100 opacity-100'
              : 'pointer-events-none translate-y-7 scale-95 opacity-0'
          }`}
        >
          {/* Top celestial crest */}
          <div className="mb-4 flex items-center gap-3 text-xs uppercase tracking-[0.32em] text-[#d3aa61] opacity-90">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#d3aa61] sm:w-20" />
            <span className="text-[#f5cb73]">✦</span>
            <span>Sanctum Trial</span>
            <span className="text-[#f5cb73]">✦</span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#d3aa61] sm:w-20" />
          </div>

          {/* Minigame Name with Liquid Gold Shimmer */}
          <h1 className="shimmer-gold-text bg-gradient-to-r from-[#fffbf0] via-[#f7d692] via-[#ffe8b3] to-[#c7913b] bg-clip-text text-4xl font-bold tracking-[0.16em] text-transparent uppercase drop-shadow-[0_4px_35px_rgba(245,158,11,0.7)] sm:text-6xl md:text-7xl">
            {puzzleTitle}
          </h1>

          {/* Ornamental divider */}
          <div className="mt-5 flex items-center gap-4 text-[#e0bd7b]">
            <span className="h-px w-20 bg-gradient-to-r from-transparent via-[#d4a04d] to-transparent sm:w-36" />
            <span className="text-xs text-[#f7ca75]">❖</span>
            <span className="h-px w-20 bg-gradient-to-r from-transparent via-[#d4a04d] to-transparent sm:w-36" />
          </div>

          {/* Description */}
          <p className="mt-5 max-w-xl font-sans text-sm font-light leading-relaxed tracking-wide text-[#e8d5b5] drop-shadow-[0_2px_14px_rgba(0,0,0,0.95)] sm:text-base">
            {description}
          </p>
        </div>
      </div>

      {/* Bottom Bar: Progress & Status */}
      <footer className="relative z-20 flex w-full flex-col items-center px-8 pb-8 pt-4">
        <div className="w-full max-w-md">
          <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-[#d6b270]">
            <span className="font-light italic tracking-wide">
              {doorEntered ? 'Sanctum realm aligned...' : 'Unsealing gateway...'}
            </span>
            <span className="font-mono text-[#f5cb73]">{safeProgress}%</span>
          </div>

          <div className="relative h-1.5 w-full overflow-hidden rounded-full border border-[#d0a55c80] bg-[#1a0e06]/80 p-[1px] shadow-[0_0_15px_rgba(0,0,0,0.8)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#945119] via-[#d49334] to-[#ffdf9e] shadow-[0_0_12px_rgba(245,158,11,0.9)] transition-all duration-700 ease-out"
              style={{ width: `${safeProgress}%` }}
            />
          </div>

          <p className="mt-2.5 text-center text-[10px] uppercase tracking-[0.26em] text-[#b89558]">
            {doorEntered
              ? '✦ Gateway Unsealed • Initializing Trial ✦'
              : 'Aligning celestial frequency...'}
          </p>
        </div>
      </footer>
    </main>
  )
}

/**
 * Mounts the game for an MG* story node with zero-latency preloading and cinematic dissolution.
 */
export default function MinigameLoader({ id, onComplete }) {
  const rawKey = (id || '').toUpperCase()
  const key = rawKey.replace(/^[23]_/, '')
  const game = minigameFor(key)
  const Component = game?.Component
  const puzzleTitle = TITLE_MAP[key] || (game ? 'The Ancient Trial' : key)

  // 'loading' -> 'dissolving' (smooth 600ms crossfade) -> 'ready'
  const [phase, setPhase] = useState('loading')
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let isCancelled = false
    setPhase('loading')
    setProgress(12)

    const startTime = Date.now()

    preloadMinigameAssets(key, (pct) => {
      if (!isCancelled) {
        setProgress(Math.max(12, pct))
      }
    }).then(() => {
      if (isCancelled) return
      setProgress(100)

      // Ensure player experiences the cinematic doorway push and title reveal (~2.5s)
      const elapsed = Date.now() - startTime
      const remainingWait = Math.max(0, 2400 - elapsed)

      setTimeout(() => {
        if (!isCancelled) {
          setPhase('dissolving') // Begin seamless fade-out into minigame
          setTimeout(() => {
            if (!isCancelled) {
              setPhase('ready') // Unmount loader completely
            }
          }, 600)
        }
      }, remainingWait + 400)
    })

    return () => {
      isCancelled = true
    }
  }, [key])

  if (!Component) {
    return (
      <div className="relative flex h-full min-h-screen w-full flex-col items-center justify-center bg-[#06090e] p-6 font-mono text-slate-300">
        <div className="flex max-w-sm flex-col items-center rounded-2xl border border-red-500/30 bg-red-950/20 p-8 text-center">
          <ShieldAlert className="mb-3 h-8 w-8 text-red-400" />
          <h3 className="mb-1 text-sm font-bold uppercase tracking-widest text-red-300">
            Challenge Unavailable
          </h3>
          <p className="mb-4 text-xs text-red-400/80">
            No minigame registered for ID: {key}
          </p>
          {onComplete && (
            <button
              onClick={() => onComplete(true)}
              className="rounded-lg border border-red-500/40 bg-red-900/40 px-4 py-2 text-xs text-red-200 transition hover:bg-red-900/60"
            >
              Skip Challenge
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden">
      {/* Minigame mounts during dissolving phase so the transition is seamless */}
      {phase !== 'loading' && (
        <Suspense fallback={null}>
          <div className="h-full w-full animate-fade-in">
            {/* key: a fresh mount per node, so MG1B and MG1Bd never share state */}
            <Component key={key} onComplete={onComplete} />
          </div>
        </Suspense>
      )}

      {/* Cinematic Loading Overlay with buttery-smooth exit dissolution */}
      {phase !== 'ready' && (
        <div
          className={`fixed inset-0 z-50 transition-opacity duration-600 ease-in-out ${
            phase === 'dissolving' ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
        >
          <LoadingScreen
            puzzleTitle={puzzleTitle}
            keyId={key}
            progress={progress}
          />
        </div>
      )}
    </div>
  )
}

