import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Sparkles, ShieldAlert, Cpu } from 'lucide-react'
import { minigameFor } from '../minigames/registry.js'
import { preloadMinigameAssets } from '../minigames/minigameAssets.js'
import loadingBg from '../assets/loading/loading_bg.jpg'
import gearLeft from '../assets/loading/gear_left.png'
import gearRight from '../assets/loading/gear_right.png'
import { api } from '../lib/api.js'

const sessionStartRequests = new Map()

function getSessionCacheKey(minigameId) {
  if (minigameId !== 'MG1A') return null
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const identity = user._id || user.id || user.teamId || 'current-user'
    return `minigame-session:${identity}:${minigameId}`
  } catch {
    return `minigame-session:current-user:${minigameId}`
  }
}

function readCachedSession(minigameId) {
  const cacheKey = getSessionCacheKey(minigameId)
  if (!cacheKey) return null
  try {
    const session = JSON.parse(localStorage.getItem(cacheKey) || 'null')
    return session?.minigameId === minigameId && session?.startedAt ? session : null
  } catch {
    return null
  }
}

function writeCachedSession(minigameId, session) {
  const cacheKey = getSessionCacheKey(minigameId)
  if (cacheKey && session) localStorage.setItem(cacheKey, JSON.stringify(session))
}

function clearCachedSession(minigameId) {
  const cacheKey = getSessionCacheKey(minigameId)
  if (cacheKey) localStorage.removeItem(cacheKey)
}

function startMinigameSession(minigameId) {
  let request = sessionStartRequests.get(minigameId)
  if (!request) {
    request = api.post('/minigames/start', { minigameId }).finally(() => {
      sessionStartRequests.delete(minigameId)
    })
    sessionStartRequests.set(minigameId, request)
  }
  return request
}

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
  M9A: "The Cardinal Principles",
  MG9A: "The Cardinal Principles",
  MG9B: "The Elder Path",
  MG9C: "The Merchant's Web",
  MG9D: "The River Crossing",
  MG9E: "The Investigator's Board",
  MG9F: "Tower of Vessels",
  MG10: "The Celestial Scale",
  MG11: "The Celestial Compass",
  MG12: "The Stepwell Maze",
  MG13: "The Bridge of Knots",
  MG14: "The Alchemist's Duel",
  MG15: "Sacred Box Restoration",
  MG16: "The Wall Shifter",
  MG17A: "The Lotus Trial",
  MG17B: "Sacred Tile Match",
  MG18: "The Summation Wheel",
  MG19: "The Clock & Radio Vault",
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
  MG13: 'Untangle and cross the sacred bridges of knots.',
  MG14: 'Outsmart the rival alchemist and claim the true apparatus.',
  MG15: 'Slide the sacred symbols into their rightful places before time runs out.',
  MG16: 'Shift the walls to complete every square before your moves run out.',
  MG17A: 'Conquer the sacred lotus trial and prove your mastery.',
  MG17B: 'Match the ancient sacred tiles to awaken the sanctuary.',
  MG18: 'Align the rotating concentric rings to unlock the ancient mechanism.',
  MG19: 'Tune the frequencies and deduce the dial symbols to unlock the vault.',
}

function LoadingScreen({ puzzleTitle, keyId, progress }) {
  const description = DESCRIPTIONS[keyId] || 'Reconstructing relic archives...'

  const getStatusText = (pct) => {
    if (pct < 30) return 'Engaging celestial mechanism...'
    if (pct < 65) return 'Aligning relic harmonics...'
    if (pct < 95) return 'Synchronizing memory chamber...'
    return 'The circle awakens...'
  }

  return (
    <div className="relative w-full h-full min-h-screen flex flex-col items-center justify-center bg-[#0d0703] text-[#f7e6c4] select-none overflow-hidden px-2 sm:px-4 font-serif">
      <style>{`
        @keyframes gear-cw {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes gear-ccw {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(-360deg); }
        }
      `}</style>

      {/* Atmospheric blurred ambient halo */}
      <div
        className="absolute inset-0 bg-cover bg-center filter blur-2xl scale-110 opacity-35 pointer-events-none"
        style={{ backgroundImage: `url(${loadingBg})` }}
      />
      <div className="absolute inset-0 bg-radial-gradient from-transparent via-[#0d070388] to-[#0a0502fa] pointer-events-none" />

      {/* Main Astrolabe Gear Apparatus Container */}
      <div className="relative w-full max-w-[1000px] aspect-[1024/563] max-h-[88vh] rounded-xl border border-[#b4873b40] shadow-[0_25px_80px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col justify-between p-4 sm:p-6 md:p-8 animate-fade-in">
        {/* Background Parchment with Astrolabe Markings */}
        <img
          src={loadingBg}
          alt=""
          className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
          draggable={false}
        />

        {/* Left Gear (12 teeth, rotates Clockwise) */}
        <img
          src={gearLeft}
          alt="Left Gear"
          className="absolute pointer-events-none select-none drop-shadow-[0_12px_28px_rgba(0,0,0,0.7)]"
          draggable={false}
          style={{
            left: '41.21%',
            top: '45.47%',
            width: '33.2%',
            animation: 'gear-cw 12s linear infinite',
            transformOrigin: 'center center',
          }}
        />

        {/* Right Gear (10 teeth, rotates Counter-Clockwise, exactly ratio 1.2 meshing) */}
        <img
          src={gearRight}
          alt="Right Gear"
          className="absolute pointer-events-none select-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
          draggable={false}
          style={{
            left: '63.18%',
            top: '57.37%',
            width: '25.39%',
            animation: 'gear-ccw 10s linear infinite',
            transformOrigin: 'center center',
          }}
        />

        {/* Top Header Information */}
        <header className="relative z-10 text-center pointer-events-none">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#d7b96844] bg-[#160d05cc] backdrop-blur-sm text-[#eac775] text-[10px] md:text-xs font-mono uppercase tracking-[0.25em] shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#f6d88b] animate-ping" />
            <span>RECONSTRUCTING ARCHIVES • {keyId}</span>
          </div>
          <h2 className="mt-1.5 md:mt-2.5 text-xl md:text-3xl font-semibold tracking-wide text-[#ffedd0] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
            {puzzleTitle}
          </h2>
          <p className="hidden sm:block mt-1 text-[11px] md:text-xs text-[#c4a670] max-w-sm mx-auto font-sans opacity-85 leading-tight">
            {description}
          </p>
        </header>

        {/* Bottom Status & Antique Meter Bar */}
        <footer className="relative z-10 w-full max-w-md mx-auto text-center pointer-events-none">
          <div className="flex justify-between items-center text-[10px] md:text-xs text-[#d8c39e] mb-1.5 font-mono px-0.5">
            <span className="tracking-wider italic font-serif text-[#ebd4a8] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              {getStatusText(progress)}
            </span>
            <span className="font-bold text-[#f5cd6c] tracking-widest drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
              {progress}%
            </span>
          </div>

          {/* Antique Brass Meter Progress Bar */}
          <div className="w-full h-2 md:h-2.5 rounded-full p-[1.5px] border border-[#d7b96877] bg-[#120a05e6] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#945821] via-[#d69838] to-[#ffecb2] transition-all duration-300 ease-out shadow-[0_0_14px_rgba(245,205,108,0.7)]"
              style={{ width: `${Math.max(5, progress)}%` }}
            />
          </div>

          <p className="mt-1.5 text-[9px] md:text-[10px] text-[#caa46e] tracking-widest uppercase opacity-75 font-mono">
            Clockwork alignment in progress...
          </p>
        </footer>
      </div>
    </div>
  )
}

/**
 * Mounts the game for an MG* story node with zero-latency preloading.
 * Preloads and off-thread decodes all Cloudinary image assets before revealing the game.
 */
export default function MinigameLoader({ id, onComplete }) {
  const rawKey = (id || '').toUpperCase()
  const key = rawKey.replace(/^[23]_/, '')
  const game = minigameFor(key)
  const Component = game?.Component
  const puzzleTitle = TITLE_MAP[key] || key

  const [assetsLoaded, setAssetsLoaded] = useState(false)
  const [progress, setProgress] = useState(0)
  const [session, setSession] = useState(null)
  const [sessionError, setSessionError] = useState('')
  const completionReported = useRef(false)

  useEffect(() => {
    let cancelled = false
    setSession(null)
    setSessionError('')
    completionReported.current = false
    const cachedSession = readCachedSession(key)
    if (cachedSession) {
      setSession(cachedSession)
      return () => { cancelled = true }
    }
    startMinigameSession(key)
      .then(({ data }) => {
        if (!cancelled) {
          setSession(data.game)
          writeCachedSession(key, data.game)
        }
      })
      .catch((error) => {
        if (!cancelled) setSessionError(error.response?.data?.message || 'Could not start this minigame session.')
      })
    return () => { cancelled = true }
  }, [key])

  const updateSession = useCallback((updates) => {
    setSession((current) => {
      if (!current) return current
      const updated = { ...current, ...updates }
      if (typeof updates.retries === 'number') {
        updated.retries = Math.max(current.retries || 0, updates.retries)
      }
      if (typeof updates.hintsUsed === 'number') {
        updated.hintsUsed = Math.max(current.hintsUsed || 0, updates.hintsUsed)
      }
      if (typeof updates.livesLeft === 'number') {
        updated.livesLeft = Math.min(current.livesLeft ?? updates.livesLeft, updates.livesLeft)
      }
      writeCachedSession(key, updated)
      return updated
    })
  }, [key])

  const reportComplete = useCallback((outcome) => {
    if (!onComplete || completionReported.current) return
    completionReported.current = true
    clearCachedSession(key)
    const payload = typeof outcome === 'object' && outcome !== null
      ? { ...outcome }
      : { success: Boolean(outcome) }
    const elapsed = session?.startedAt
      ? Math.max(1, Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
      : undefined
    if (elapsed !== undefined) payload.timeTakenSeconds = elapsed
    payload.retries ??= session?.retries ?? 0
    payload.hintsUsed ??= session?.hintsUsed ?? 0
    onComplete(payload)
  }, [key, onComplete, session])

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

  if (sessionError) {
    return <div className="min-h-screen flex items-center justify-center bg-[#06090e] p-6 text-center text-red-200">{sessionError}</div>
  }

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center">
      {!assetsLoaded || !session ? (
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
          <Component
            key={key}
            onComplete={reportComplete}
            session={session}
            onSessionUpdate={updateSession}
          />
          </div>
        </Suspense>
      )}
    </div>
  )
}
