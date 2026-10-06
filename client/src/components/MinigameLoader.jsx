import { Suspense, useEffect, useState } from 'react'
import { Loader2, Sparkles, ShieldAlert, Cpu } from 'lucide-react'
import { minigameFor } from '../minigames/registry.js'
import { preloadMinigameAssets } from '../minigames/minigameAssets.js'

const TITLE_MAP = {
  MG1A: "The Locked Volume",
  MG1B: "Restricted Archive",
  MG1BD: "Restricted Archive",
  MG2: "Fragment Assembly",
  MG3: "Bridge Network",
  MG4A: "Vishnu Sanctuary",
  MG4B: "The Drowned Bloom",
  MG4C: "Temple Shape Grid",
  MG5: "The Lighthouse Signal",
  MG6: "Sequence Lock",
  MG8: "The Cipher Wheel",
  MG7: "Labyrinth of Lights",
  MG12: "The Stepwell Maze",
  MG11: "The Celestial Compass",
  MG9C: "The Merchant's Web",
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
  MG11: 'Align the stars and chart your celestial navigation.',
  MG9C: 'Trade wisely with the merchants to acquire the relic.',
}

function LoadingScreen({ puzzleTitle, keyId, progress }) {
  const description = DESCRIPTIONS[keyId] || 'Decrypting challenge data...'

  const getStatusText = (pct) => {
    if (pct < 30) return 'Connecting to Cloudinary CDN edge...'
    if (pct < 65) return 'Downloading high-resolution artifacts...'
    if (pct < 95) return 'Decoding image buffers & textures...'
    return 'Assets synchronized. Entering realm...'
  }

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-center bg-[#06090e] text-[#f1f5f9] select-none overflow-hidden px-4">
      {/* Background atmospheric ambient glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Cyber-occult subtle grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 flex flex-col items-center max-w-lg w-full p-8 md:p-10 rounded-3xl border border-cyan-500/20 bg-slate-950/70 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.7)] text-center animate-fade-in">
        {/* Animated Sigil / Spinner Ring */}
        <div className="relative mb-6 flex items-center justify-center">
          {/* Outer glowing pulsing ring */}
          <div className="w-20 h-20 rounded-full border border-cyan-500/30 border-t-cyan-400 animate-spin" />
          {/* Inner counter-rotating ring */}
          <div
            className="absolute w-14 h-14 rounded-full border border-dashed border-indigo-400/40 border-b-indigo-300"
            style={{ animation: 'spin 3s linear infinite reverse' }}
          />
          {/* Center icon */}
          <div className="absolute flex items-center justify-center w-8 h-8 rounded-full bg-cyan-950/80 border border-cyan-400/50 shadow-[0_0_15px_rgba(6,182,212,0.4)]">
            <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
          </div>
        </div>

        {/* Challenge Header Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-3 rounded-full border border-cyan-500/30 bg-cyan-950/40 text-[11px] font-mono tracking-widest text-cyan-300 uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
          <span>INITIALIZING PROTOCOL &bull; {keyId}</span>
        </div>

        {/* Puzzle Title */}
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100 mb-2 font-serif drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
          {puzzleTitle}
        </h2>

        {/* Subtitle / Flavor */}
        <p className="text-xs md:text-sm text-slate-400 mb-8 max-w-xs leading-relaxed font-sans">
          {description}
        </p>

        {/* Progress Bar Container */}
        <div className="w-full space-y-2">
          <div className="flex justify-between items-center text-xs font-mono">
            <span className="text-slate-400 tracking-wider">
              {getStatusText(progress)}
            </span>
            <span className="text-cyan-400 font-bold tracking-widest">
              {progress}%
            </span>
          </div>

          <div className="w-full h-2 bg-slate-900/90 rounded-full overflow-hidden p-[1px] border border-cyan-500/20">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-indigo-500 transition-all duration-300 ease-out shadow-[0_0_12px_rgba(6,182,212,0.6)]"
              style={{ width: `${Math.max(5, progress)}%` }}
            />
          </div>
        </div>

        {/* Bottom subtle note */}
        <div className="mt-6 flex items-center gap-2 text-[10px] text-slate-500 font-mono tracking-wider uppercase">
          <Cpu className="w-3 h-3 text-cyan-500/70" />
          <span>Cloudinary Optimized Assets</span>
        </div>
      </div>
    </div>
  )
}

/**
 * Mounts the game for an MG* story node with zero-latency preloading.
 * Preloads and off-thread decodes all Cloudinary image assets before revealing the game.
 */
export default function MinigameLoader({ id, onComplete }) {
  const key = (id || '').toUpperCase()
  const game = minigameFor(key)
  const Component = game?.Component
  const puzzleTitle = TITLE_MAP[key] || key

  const [assetsLoaded, setAssetsLoaded] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let isCancelled = false
    setAssetsLoaded(false)
    setProgress(10)

    const startTime = Date.now()

    preloadMinigameAssets(key, (pct) => {
      if (!isCancelled) {
        setProgress(Math.max(10, pct))
      }
    }).then(() => {
      if (isCancelled) return
      setProgress(100)

      // Ensure minimal display time so UI feels smooth, then mount
      const elapsed = Date.now() - startTime
      const remainingWait = Math.max(0, 350 - elapsed)

      setTimeout(() => {
        if (!isCancelled) {
          setAssetsLoaded(true)
        }
      }, remainingWait + 120)
    })

    return () => {
      isCancelled = true
    }
  }, [key])

  if (!Component) {
    return (
      <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-center bg-[#06090e] text-slate-300 font-mono p-6">
        <div className="flex flex-col items-center max-w-sm p-8 bg-red-950/20 border border-red-500/30 rounded-2xl text-center">
          <ShieldAlert className="w-8 h-8 text-red-400 mb-3" />
          <h3 className="text-sm font-bold text-red-300 uppercase tracking-widest mb-1">
            Challenge Unavailable
          </h3>
          <p className="text-xs text-red-400/80 mb-4">
            No minigame registered for ID: {key}
          </p>
          {onComplete && (
            <button
              onClick={() => onComplete(true)}
              className="px-4 py-2 bg-red-900/40 hover:bg-red-900/60 border border-red-500/40 text-red-200 text-xs rounded-lg transition"
            >
              Skip Challenge
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">
      {!assetsLoaded ? (
        <LoadingScreen
          puzzleTitle={puzzleTitle}
          keyId={key}
          progress={progress}
        />
      ) : (
        <Suspense
          fallback={
            <LoadingScreen
              puzzleTitle={puzzleTitle}
              keyId={key}
              progress={100}
            />
          }
        >
          <div className="w-full h-full animate-fade-in">
            {/* key: a fresh mount per node, so MG1B and MG1Bd never share state */}
            <Component key={key} onComplete={onComplete} />
          </div>
        </Suspense>
      )}
    </div>
  )
}
