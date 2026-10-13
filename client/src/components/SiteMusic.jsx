import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Volume2, VolumeX } from 'lucide-react'
import backgroundAudio from '../assets/bahubali_epic.mp3'

// Site-wide background music, mounted by the Navbar so it plays on every page
// that has one (home, about, rules, contact, leaderboard, profile).
//
// There is no client-side router: every link is a full page load, which stops
// any audio. To feel continuous, the track resumes from the position saved by
// the previous page, and the on/off choice is remembered. Browsers block audio
// with sound until the user interacts with the page, so when autoplay is
// refused the music starts on the first click, tap or key press instead.
// Music is off by default: it only plays once the visitor turns it on.

const PREF_KEY = 'ho-music'        // localStorage: 'on' | 'off' (missing = off)
const TIME_KEY = 'ho-music-time'   // sessionStorage: seconds into the track

function readPref() {
  try {
    return localStorage.getItem(PREF_KEY) === 'on'
  } catch {
    return false
  }
}

function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, value)
  } catch {
    // Private mode or blocked storage: music still works, it just won't resume
  }
}

export default function SiteMusic() {
  const audioRef = useRef(null)
  const buttonRef = useRef(null)
  const wantsMusic = useRef(readPref())
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    const unlockEvents = ['pointerdown', 'keydown']

    // Saving waits until the previous page's position has been restored;
    // otherwise this page's first timeupdate (at 0s) overwrites it
    let restored = false
    const saveTime = () => {
      if (restored) writeStorage(sessionStorage, TIME_KEY, String(audio.currentTime))
    }
    const restoreTime = () => {
      try {
        const saved = Number(sessionStorage.getItem(TIME_KEY))
        if (saved && audio.duration) audio.currentTime = saved % audio.duration
      } catch {
        // Nothing saved yet
      }
      restored = true
    }

    // First interaction anywhere (except the toggle itself) starts the music
    const unlock = (event) => {
      if (buttonRef.current?.contains(event.target)) return
      removeUnlock()
      if (wantsMusic.current) audio.play().catch(() => {})
    }
    const removeUnlock = () => unlockEvents.forEach((type) => document.removeEventListener(type, unlock))

    const start = () => {
      if (!wantsMusic.current) return
      audio.play().catch(() => unlockEvents.forEach((type) => document.addEventListener(type, unlock)))
    }

    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)

    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('timeupdate', saveTime)
    window.addEventListener('pagehide', saveTime)
    if (audio.readyState >= 1) restoreTime()
    else audio.addEventListener('loadedmetadata', restoreTime, { once: true })
    start()

    return () => {
      saveTime()
      removeUnlock()
      audio.pause()
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('timeupdate', saveTime)
      audio.removeEventListener('loadedmetadata', restoreTime)
      window.removeEventListener('pagehide', saveTime)
    }
  }, [])

  // Equalizer bars bounce while the music plays
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(buttonRef)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (!playing) return
      gsap.utils.toArray('.site-music-bar').forEach((bar, index) => {
        gsap.fromTo(bar, { scaleY: 0.25 }, { scaleY: 1, duration: 0.35 + index * 0.12, ease: 'sine.inOut', repeat: -1, yoyo: true, transformOrigin: '50% 100%' })
      })
    })
    return () => mm.revert()
  }, [playing])

  const toggle = () => {
    const audio = audioRef.current
    if (playing) {
      wantsMusic.current = false
      writeStorage(localStorage, PREF_KEY, 'off')
      audio.pause()
    } else {
      wantsMusic.current = true
      writeStorage(localStorage, PREF_KEY, 'on')
      audio.play().catch(() => {})
    }
  }

  return (
    <>
      <audio ref={audioRef} src={backgroundAudio} loop preload="auto" aria-hidden="true" />
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-pressed={playing}
        aria-label={playing ? 'Turn music off' : 'Turn music on'}
        className="fixed bottom-4 right-4 z-[80] flex cursor-pointer items-center gap-2.5 rounded-[6px] border border-[#d6ae67]/45 bg-[#0d0703]/60 px-4 py-2.5 font-cinzel text-[13px] font-bold uppercase tracking-[.14em] text-[#ecd08a] shadow-[0_6px_18px_rgb(0_0_0/0.4)] backdrop-blur-[3px] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)] transition-[background-color,border-color,translate] duration-200 hover:-translate-y-px hover:border-[#e8c877] hover:bg-[#0d0703]/80 focus-visible:border-[#e8c877] max-[620px]:bottom-3 max-[620px]:right-3 max-[620px]:px-3 max-[620px]:py-2 max-[620px]:text-[11px]"
      >
        {playing ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
        <span className="flex h-3.5 items-end gap-[3px]" aria-hidden="true">
          {[0, 1, 2, 3].map((bar) => (
            <span key={bar} className={`site-music-bar block w-[3px] bg-[#ecd08a] ${playing ? 'h-full' : 'h-1 opacity-60'}`} />
          ))}
        </span>
        <span>{playing ? 'Sound on' : 'Sound off'}</span>
      </button>
    </>
  )
}
