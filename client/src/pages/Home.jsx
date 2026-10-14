import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react'
import Navbar from '../components/Navbar.jsx'
import assetMap from '../story/cloudinaryAssetMap.json'
import useAuth from '../context/useAuth.jsx'
import backgroundVideo from '../assets/homefinal.mp4'
import mitManipalLogo from '../assets/sponsors/mit-manipal.png'
import partnerLogos from '../assets/sponsors/partners.jpg'

gsap.registerPlugin(ScrollTrigger, SplitText)

// The landing page in one file, top to bottom:
//   content -> shared class strings -> building blocks -> sections -> page.
// The background video is fixed behind the whole page and never changes;
// the hero and the FAQ scroll up over it. Background music is site-wide
// (SiteMusic, mounted by the Navbar). Every animation is GSAP inside
// gsap.matchMedia() and respects prefers-reduced-motion. Styling is Tailwind
// utility classes only.

// ----------------------------------------------------------------------
// Content
// ----------------------------------------------------------------------

const content = {
  // Two lines, as on the original landing page
  title: ['Hopeless', 'Opus'],
  copy: 'Descend into the depths of consciousness where ancient archetypes awaken in the shadows of your mind. Navigate the labyrinth of dreams and face the inevitable darkness that lies within. Explore the shadows that shape your psyche and confront the enigmatic mysteries hidden in the corners of your consciousness. Do you trust yourself in the unknown?',
  play: 'Play',
  runes: ['Strategy', 'Puzzles', 'Possibilities', 'Choices', 'Consequences', 'Mythos', 'Mystery'],

  // The event starts on 14 Oct 2026 at 12:00 PM IST. Once it passes, the
  // section switches to `started`.
  countdown: {
    kicker: 'The Countdown',
    label: 'The Opus Begins In',
    startsAt: '2026-10-14T12:00:00+05:30',
    started: { title: 'The Opus Has Begun', text: 'The story is open. Step in.' },
  },

  footer: {
    tagline: 'An Acumen event at Techtatva 2026',
    links: [
      { label: 'Play', href: '/play' },
      { label: 'About', href: '/about' },
      { label: 'Rules', href: '/rules' },
      { label: 'Leaderboard', href: '/leaderboard' },
      { label: 'Contact', href: '/contact' },
    ],
    // Add real profiles here, e.g. { label: 'Instagram', href: 'https://instagram.com/...' }.
    // The "Follow" column only appears once this has entries.
    socials: [],
  },

  // FAQ content displayed by the carousel
  faq: [
    { q: 'Can I play on my phone?', a: 'No. Hopeless Opus is built for a laptop or desktop: its puzzles need a keyboard, a mouse and a full-size screen, so phones and tablets are shown a notice instead.' },
    { q: 'How many people can be on a team?', a: 'A team can have either 1 or 2 players.' },
    { q: 'When does each phase open?', a: 'Phase 1 opens on 14 October from 12 PM to 12 AM.\nPhase 2 opens on 15 October from 12 PM to 12 AM.\nPhase 3 opens on 17 October from 12 PM to 6 PM' },
    { q: 'What happens if I fail a minigame?', a: "If you fail a minigame, you don't get the points." },
    { q: 'How is the leaderboard decided?', a: 'The leaderboard is based on the points you accumulate from games.' },
    { q: 'What should I do if the game shows Forbidden Access?', a: 'Refresh the page once.' },
  ],
}

// ----------------------------------------------------------------------
// Shared Tailwind class strings
// ----------------------------------------------------------------------

// Solid antique gold with a carved shadow (no gradients)
const goldText = 'text-[#e8c877] [text-shadow:0_2px_0_rgb(0_0_0/0.55),0_0_36px_rgb(255_154_61/0.22)]'

// Same as goldText, plus a black outline (for the hero title)
const goldTextOutlined = `${goldText} [-webkit-text-stroke:2px_black] [paint-order:stroke_fill]`

// Plain translucent box: flat see-through dark fill and a thin gold border
const glassBox = 'rounded-[6px] border border-[#d6ae67]/45 bg-[#0d0703]/55 shadow-[0_8px_24px_rgb(0_0_0/0.35)]'
// Buttons blur a little of the video behind them and brighten on hover
const glassButton = `${glassBox} inline-flex cursor-pointer items-center justify-center font-cinzel font-bold uppercase text-[#ecd08a] no-underline backdrop-blur-[3px] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)] transition-[background-color,border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-[#e8c877] hover:bg-[#0d0703]/75 focus-visible:border-[#e8c877]`

// Brass frame corners sit close to the viewport edge so the top ones clear
// the navbar's logo and login/profile button (navbar starts 8-10px down)
const corners = [
  'left-1.5 top-1.5 border-l-2 border-t-2 max-[780px]:left-1 max-[780px]:top-1',
  'right-1.5 top-1.5 border-r-2 border-t-2 max-[780px]:right-1 max-[780px]:top-1',
  'bottom-1.5 left-1.5 border-b-2 border-l-2 max-[780px]:bottom-1 max-[780px]:left-1',
  'bottom-1.5 right-1.5 border-b-2 border-r-2 max-[780px]:bottom-1 max-[780px]:right-1',
]

// Ember glow used by the particle canvas (canvas needs a raw color)
const EMBER = '#ff9a3d'

// ----------------------------------------------------------------------
// Building blocks
// ----------------------------------------------------------------------

// Resolves once the title's face (Cinzel 700) has actually loaded, or after
// `timeout` ms so a slow font never holds the page. document.fonts.ready and
// fonts.load() are not enough: both resolve straight away while Google's
// stylesheet has not registered the @font-face yet. Splitting the title in
// the fallback font makes every letter jump when Cinzel arrives.
function whenTitleFontReady(timeout) {
  const loaded = () => [...document.fonts].some((face) => face.family.replace(/["']/g, '') === 'Cinzel' && face.weight === '700' && face.status === 'loaded')
  return new Promise((resolve) => {
    if (loaded()) return resolve()
    const finish = () => {
      document.fonts.removeEventListener('loadingdone', check)
      clearTimeout(timer)
      resolve()
    }
    const check = () => { if (loaded()) finish() }
    const timer = setTimeout(finish, timeout)
    document.fonts.addEventListener('loadingdone', check)
  })
}

// Decrypt a line of text: characters left of the reveal point are real, the
// rest churn as random letters. Spaces stay spaces so word shapes hold, which
// GSAP's ScrambleText plugin does not do.
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
function decryptTween(element, duration) {
  const text = element.textContent
  const state = { progress: 0 }
  return gsap.to(state, {
    progress: 1,
    duration,
    ease: 'none',
    onUpdate: () => {
      const shown = Math.floor(state.progress * text.length)
      element.textContent = text.slice(0, shown) + text.slice(shown).replace(/\S/g, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)])
    },
    onComplete: () => { element.textContent = text },
  })
}

// Drifting embers on a canvas. Density scales with area, the loop only runs
// while the canvas is on screen, and nothing draws under reduced motion.
function EmberField({ density = 1, className = '' }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    let width = 0
    let height = 0
    let embers = []
    let frame = 0
    let visible = false

    const spawn = (anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 10,
      r: 0.6 + Math.random() * 2.2,
      vy: 0.25 + Math.random() * 0.9,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.004 + Math.random() * 0.012,
      life: 0.4 + Math.random() * 0.6,
    })

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(90, Math.round((width * height) / 16000 * density))
      embers = Array.from({ length: count }, () => spawn(true))
    }

    const tick = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'lighter'
      for (const e of embers) {
        e.y -= e.vy
        e.sway += e.swaySpeed
        e.x += Math.sin(e.sway) * 0.35
        const fade = Math.max(0, Math.min(1, e.y / height)) * e.life
        const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4)
        glow.addColorStop(0, EMBER)
        glow.addColorStop(1, 'transparent')
        ctx.globalAlpha = fade * (0.6 + Math.sin(e.sway * 3) * 0.4)
        ctx.fillStyle = glow
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2)
        ctx.fill()
        if (e.y < -10) Object.assign(e, spawn(false))
      }
      ctx.globalAlpha = 1
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) frame = requestAnimationFrame(tick)
    })
    visibilityObserver.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [density])

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />
}

function Ornament({ className = '' }) {
  return (
    <svg viewBox="0 0 240 24" className={`mt-5 block h-6 w-[240px] max-w-full text-[#d6ae67] [filter:drop-shadow(0_1px_1px_rgb(0_0_0/0.8))] ${className}`} aria-hidden="true">
      <path d="M4 12 H96" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M144 12 H236" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M120 2 L130 12 L120 22 L110 12 Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="120" cy="12" r="2.6" fill="currentColor" />
      <circle cx="102" cy="12" r="1.6" fill="currentColor" />
      <circle cx="138" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}

// Small translucent icon button (FAQ arrows)
function BoxButton({ onClick, label, children }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`${glassButton} h-12 w-12 p-0 max-[620px]:h-10 max-[620px]:w-10`}>
      {children}
    </button>
  )
}

// The three chevrons from the original landing page's PLAY button, in SVG
// user units: [front, middle, back], front being the right-most
const chevronPoints = [
  '39.58,4.46 44.11,0 66,21.5 44.11,43 39.58,38.54 56.94,21.5',
  '19.79,4.46 24.32,0 46.21,21.5 24.32,43 19.79,38.54 37.15,21.5',
  '0,4.46 4.53,0 26.42,21.5 4.53,43 0,38.54 17.36,21.5',
]

// Translucent PLAY box. On hover the chevrons slide out from behind the back
// one and pulse front to back, while a gold outline ripples outward.
function PlayButton({ href, label }) {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)
    mm.add('(hover: hover) and (prefers-reduced-motion: no-preference)', () => {
      const button = rootRef.current
      const [front, middle, back] = gsap.utils.toArray('.play-chevron')
      // At rest the front two chevrons hide behind the back one
      gsap.set(front, { x: -39.58 })
      gsap.set(middle, { x: -19.79 })

      const slide = gsap.timeline({ paused: true })
        .to(middle, { x: 0, duration: 0.4, ease: 'power3.out' })
        .to(front, { x: 0, duration: 0.45, ease: 'power3.out' }, 0.05)
      const pulse = gsap.timeline({ paused: true, repeat: -1 })
        .to([back, middle, front], { opacity: 0.2, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 1, stagger: 0.2 })
      const ripple = gsap.timeline({ paused: true, repeat: -1 })
        .fromTo('.play-ripple', { scale: 1, opacity: 0.5 }, { scale: 1.22, opacity: 0, duration: 1.1, ease: 'power2.out' })

      const enter = () => {
        slide.play()
        pulse.restart()
        ripple.restart()
      }
      const leave = () => {
        slide.reverse()
        pulse.pause(0)
        ripple.pause(0)
        gsap.set('.play-ripple', { opacity: 0 })
      }
      const events = [['pointerenter', enter], ['pointerleave', leave], ['focus', enter], ['blur', leave]]
      events.forEach(([type, handler]) => button.addEventListener(type, handler))
      return () => events.forEach(([type, handler]) => button.removeEventListener(type, handler))
    })
    return () => mm.revert()
  }, [])

  return (
    <a ref={rootRef} href={href} className={`home-cta ${glassButton} relative gap-5 px-12 py-4 text-[clamp(17px,1.6vw,22px)] tracking-[.35em] max-[620px]:px-10 max-[620px]:py-3.5`}>
      <span className="play-ripple pointer-events-none absolute inset-0 rounded-[6px] border-2 border-[#e8c877] opacity-0" aria-hidden="true" />
      <span>{label}</span>
      <svg viewBox="0 0 66 43" className="h-[0.75em] w-auto overflow-visible fill-current" aria-hidden="true">
        {chevronPoints.map((points) => <polygon key={points} className="play-chevron" points={points} />)}
      </svg>
    </a>
  )
}

// Thin band of rune words; two copies loop seamlessly. Sits between the hero
// and the FAQ.
function RuneStrip() {
  const words = [...content.runes, ...content.runes]
  return (
    <div className="relative z-10 overflow-hidden border-y border-[#965d19]/60 bg-[#0d0703]/85 py-3 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-hidden="true">
      <div className="home-rune-track flex w-max">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {words.map((word, index) => (
              <span key={`${word}-${index}`} className="flex items-center font-cinzel text-[14px] font-bold uppercase tracking-[.35em] text-[#d6ae67]/85 max-[620px]:text-[11px]">
                <span className="px-7 max-[620px]:px-4">{word}</span>
                <span className="text-[0.7em] text-[#e8c877]/70">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

// ----------------------------------------------------------------------
// Hero
// ----------------------------------------------------------------------

function Hero({ token }) {
  return (
    <section className="home-hero relative flex min-h-[100svh] w-full flex-col overflow-hidden" aria-labelledby="home-title">
      {corners.map((position) => (
        <span key={position} aria-hidden="true" className={`home-corner pointer-events-none absolute z-10 h-16 w-16 border-[#d6ae67]/70 max-[620px]:h-9 max-[620px]:w-9 ${position}`} />
      ))}

      <div className="relative z-20">
        <Navbar />
      </div>

      <div className="home-content flex flex-1 items-center px-[clamp(28px,5.2vw,72px)] pb-28 pt-6 max-[780px]:justify-center max-[780px]:text-center">
        <div className="w-[min(880px,100%)]">
          {/* Translucent black tint behind the title and description */}
          <div className="w-fit max-w-full rounded-[6px] bg-black/45 px-[clamp(28px,4vw,64px)] py-[clamp(26px,3.4vw,52px)] max-[780px]:mx-auto shadow-[0_0_60px_rgb(0_0_0/0.35)] backdrop-blur-[2px]">
            {/* w-fit: the heading sets the width and the description matches it */}
            <div className="w-fit max-w-full max-[780px]:mx-auto">
            <div className="[perspective:900px]">
              <h1
                id="home-title"
                className={`home-title ${goldTextOutlined} m-0 font-cinzel text-[clamp(44px,6.8vw,104px)] font-bold leading-[0.95] tracking-[.02em]`}
              >
                {content.title.map((line) => <span key={line} className="block">{line}</span>)}
              </h1>
            </div>
            <Ornament className="home-hero-ornament max-[780px]:mx-auto" />

            <p className="home-copy m-0 mt-7 w-0 min-w-full font-cinzel text-[clamp(14px,1.2vw,18px)] leading-[1.8] text-[#f4ead8] [text-shadow:0_1px_2px_rgb(0_0_0),0_2px_16px_rgb(0_0_0/0.9)] max-[780px]:mx-auto max-[780px]:leading-[1.7]">
              {content.copy}
            </p>
            </div>
          </div>

          <div className="mt-10 flex max-[780px]:justify-center max-[620px]:mt-8">
            <PlayButton href={token ? '/play' : '/login'} label={content.play} />
          </div>
        </div>
      </div>

      <div className="home-cue absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center" aria-hidden="true">
        <span className="block h-12 w-px overflow-hidden bg-[#d6ae67]/30">
          <span className="home-cue-line block h-full w-full bg-[#e8c877]" />
        </span>
      </div>
    </section>
  )
}

// ----------------------------------------------------------------------
// Countdown
// ----------------------------------------------------------------------

function remainingParts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return [
    { label: 'Days', value: Math.floor(total / 86400) },
    { label: 'Hours', value: Math.floor((total % 86400) / 3600) },
    { label: 'Min', value: Math.floor((total % 3600) / 60) },
    { label: 'Sec', value: total % 60 },
  ]
}

// One number; it rolls down into place whenever its value changes
function CountdownUnit({ value, label }) {
  const numberRef = useRef(null)
  const firstRef = useRef(true)

  useLayoutEffect(() => {
    if (firstRef.current) {
      firstRef.current = false
      return
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    gsap.fromTo(numberRef.current, { yPercent: -45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'power3.out' })
  }, [value])

  return (
    <div className={`${glassBox} flex w-[clamp(130px,17vw,230px)] flex-col items-center px-4 py-8 backdrop-blur-[3px] max-[620px]:w-full max-[620px]:py-6`}>
      <span className="block overflow-hidden">
        <span ref={numberRef} className="block font-cinzel text-[clamp(56px,8.5vw,130px)] font-bold leading-none text-[#ecd08a] [font-variant-numeric:tabular-nums] [text-shadow:0_2px_0_rgb(0_0_0/0.55),0_0_36px_rgb(255_154_61/0.22)]">
          {String(value).padStart(2, '0')}
        </span>
      </span>
      <span className="mt-4 text-[clamp(11px,1vw,14px)] uppercase tracking-[.35em] text-[#c9b48f]">{label}</span>
    </div>
  )
}

// Full-width countdown section below the hero
function CountdownSection({ token }) {
  const { kicker, label, startsAt, started } = content.countdown
  const target = new Date(startsAt).getTime()
  const [now, setNow] = useState(() => Date.now())
  const remaining = target - now
  const done = remaining <= 0

  // Tick once a second until the start time, then stop
  useEffect(() => {
    if (done) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [done])

  const when = new Date(startsAt).toLocaleString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
  const parts = remainingParts(remaining)

  return (
    <section className="relative bg-[#0d0703]/60 px-6 pb-28 pt-24 text-center max-[620px]:px-4 max-[620px]:pb-20 max-[620px]:pt-16" aria-labelledby="home-countdown-title">
      <header className="home-reveal mb-14 max-[620px]:mb-9">
        <p className="m-0 mb-4 text-[13px] uppercase tracking-[.42em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.3em]">{kicker}</p>
        <h2 id="home-countdown-title" className={`${goldText} m-0 font-cinzel text-[clamp(32px,5vw,60px)] font-bold leading-[1.05] tracking-[.04em]`}>
          {done ? started.title : label}
        </h2>
        <Ornament className="mx-auto" />
      </header>

      {!done ? (
        <div className="home-reveal">
          <div
            className="flex items-center justify-center gap-5 max-[900px]:gap-3 max-[620px]:mx-auto max-[620px]:grid max-[620px]:max-w-[340px] max-[620px]:grid-cols-2"
            role="timer"
            aria-label={`${parts.map((part) => `${part.value} ${part.label}`).join(', ')} remaining`}
          >
            {parts.map((part, index) => (
              <div key={part.label} className="flex items-center gap-5 max-[900px]:gap-3 max-[620px]:block">
                {index > 0 && <span className="font-cinzel text-[clamp(40px,5vw,72px)] leading-none text-[#d6ae67]/45 max-[620px]:hidden" aria-hidden="true">:</span>}
                <CountdownUnit value={part.value} label={part.label} />
              </div>
            ))}
          </div>
          <p className="mb-0 mt-10 text-[clamp(15px,1.4vw,19px)] tracking-[.06em] text-[#ece2d1] [text-shadow:0_1px_2px_rgb(0_0_0/0.8)]">{when} IST</p>
        </div>
      ) : (
        <div className="home-reveal">
          <p className="m-0 text-[clamp(16px,1.5vw,20px)] text-[#ece2d1]">{started.text}</p>
          <div className="mt-9 flex justify-center">
            <PlayButton href={token ? '/play' : '/login'} label={content.play} />
          </div>
        </div>
      )}
    </section>
  )
}

// ----------------------------------------------------------------------
// FAQ carousel: one translucent card per question
// ----------------------------------------------------------------------

function FaqCarousel() {
  const items = content.faq
  const count = items.length
  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const cardsRef = useRef([])
  const dragRef = useRef(null)
  const placedRef = useRef(false)
  const [active, setActive] = useState(0)
  const [width, setWidth] = useState(0)

  const go = (index) => setActive(((index % count) + count) % count)

  useEffect(() => {
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    resize.observe(viewportRef.current)
    return () => resize.disconnect()
  }, [])

  // Slide the track so the active tablet sits in the middle; neighbours recede
  useLayoutEffect(() => {
    const card = cardsRef.current[active]
    if (!card || !width) return
    const instant = !placedRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    placedRef.current = true
    const duration = instant ? 0 : 0.8
    gsap.to(trackRef.current, { x: width / 2 - (card.offsetLeft + card.offsetWidth / 2), duration, ease: 'expo.out', overwrite: true })
    cardsRef.current.forEach((el, index) => {
      gsap.to(el, { scale: index === active ? 1 : 0.86, opacity: index === active ? 1 : 0.45, duration, ease: 'expo.out', overwrite: true })
    })
  }, [active, width])

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    dragRef.current = { x: event.clientX, index: event.target.closest('[data-index]')?.dataset.index }
  }
  const onPointerUp = (event) => {
    const start = dragRef.current
    dragRef.current = null
    if (!start) return
    const dx = event.clientX - start.x
    if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1))
    else if (start.index !== undefined && Number(start.index) !== active) go(Number(start.index))
  }
  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') go(active + 1)
    else if (event.key === 'ArrowLeft') go(active - 1)
    else return
    event.preventDefault()
  }

  return (
    <section className="relative bg-[#0d0703]/70 px-0 pb-32 pt-24 max-[620px]:pb-24 max-[620px]:pt-16" aria-roledescription="carousel" aria-label="Frequently asked questions">
      <header className="home-reveal mb-14 px-6 text-center max-[620px]:mb-9">
        <p className="m-0 mb-4 text-[13px] uppercase tracking-[.42em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.3em]">Questions</p>
        <h2 className={`${goldText} m-0 font-cinzel text-[clamp(32px,5vw,60px)] font-bold leading-[1.05] tracking-[.04em]`}>Frequently Asked</h2>
        <Ornament className="mx-auto" />
      </header>

      <div
        ref={viewportRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        className="home-reveal relative w-full cursor-grab touch-pan-y select-none overflow-hidden py-6 outline-none active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-[#d6ae67]/50"
      >
        <ol ref={trackRef} className="relative m-0 flex w-max list-none items-center gap-8 p-0 max-[620px]:gap-4">
          {items.map((item, index) => (
            <li
              key={item.q}
              ref={(element) => { cardsRef.current[index] = element }}
              data-index={index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={index !== active}
              className="w-[clamp(280px,44vw,600px)] shrink-0 max-[620px]:w-[80vw]"
            >
              <div className={`${glassBox} flex min-h-[300px] flex-col px-11 py-10 max-[620px]:min-h-[280px] max-[620px]:px-7 max-[620px]:py-8`}>
                <p className="m-0 font-cinzel text-[13px] font-bold tracking-[.4em] text-[#c9b48f]">
                  Q · {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="m-0 mt-4 font-cinzel text-[clamp(20px,2.2vw,30px)] font-bold leading-[1.2] text-[#ecd08a]">{item.q}</h3>
                <span className="my-6 block h-px w-24 bg-[#d6ae67]/50" aria-hidden="true" />
                <p className="m-0 whitespace-pre-line text-[clamp(15px,1.4vw,19px)] leading-[1.65] text-[#ece2d1]">{item.a}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-10 flex items-center justify-center gap-6 px-6 max-[620px]:gap-4">
        <BoxButton onClick={() => go(active - 1)} label="Previous question">
          <ChevronLeft size={22} aria-hidden="true" />
        </BoxButton>
        <span className="min-w-[90px] text-center font-cinzel text-[15px] font-bold tracking-[.3em] text-[#e2c48a]" aria-live="polite">
          {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
        <BoxButton onClick={() => go(active + 1)} label="Next question">
          <ChevronRight size={22} aria-hidden="true" />
        </BoxButton>
      </div>

      <p className="mb-0 mt-12 px-6 text-center text-[clamp(15px,1.4vw,18px)] italic text-[#d9c7a6]">
        Still curious? <a href="/contact" className="text-[#e8c877] underline decoration-[#d6ae67]/50 underline-offset-4 hover:decoration-[#e8c877]">Contact us</a>
      </p>
    </section>
  )
}

// ----------------------------------------------------------------------
// Footer
// ----------------------------------------------------------------------

const footerLink = 'text-[15px] text-[#ece2d1] no-underline transition-colors hover:text-[#ecd08a] focus-visible:text-[#ecd08a]'

function Footer() {
  const { tagline, links, socials } = content.footer
  const toTop = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return (
    <footer className="relative border-t border-[#d6ae67]/40 bg-[#0d0703]/90 px-[clamp(28px,5.2vw,72px)] pb-24 pt-14 max-[620px]:pb-24 max-[620px]:pt-10">
      <div className="mx-auto grid max-w-[1200px] grid-cols-[1.4fr_1fr_1fr] gap-10 max-[780px]:grid-cols-1 max-[780px]:gap-8 max-[780px]:text-center">
        <div>
          <div className="flex items-center gap-4 max-[780px]:justify-center">
            <img src={assetMap['assets/HO logo Background Removed.png']} alt="" className="h-14 w-14 object-contain" />
            <p className={`${goldText} m-0 font-cinzel text-[26px] font-bold uppercase leading-none`}>Hopeless Opus</p>
          </div>
          <p className="mb-0 mt-4 text-[15px] italic text-[#d9c7a6]">{tagline}</p>
        </div>

        <nav aria-label="Footer">
          <p className="m-0 mb-4 text-[12px] uppercase tracking-[.4em] text-[#d6ae67]">Explore</p>
          <ul className="m-0 grid list-none gap-2.5 p-0">
            {links.map((link) => <li key={link.href}><a href={link.href} className={footerLink}>{link.label}</a></li>)}
          </ul>
        </nav>

        <div>
          <p className="m-0 mb-4 text-[12px] uppercase tracking-[.4em] text-[#d6ae67]">Questions?</p>
          <a href="/contact" className={footerLink}>Get in touch</a>
          {socials.length > 0 && (
            <>
              <p className="mb-4 mt-7 text-[12px] uppercase tracking-[.4em] text-[#d6ae67]">Follow</p>
              <ul className="m-0 grid list-none gap-2.5 p-0">
                {socials.map((social) => <li key={social.href}><a href={social.href} target="_blank" rel="noreferrer" className={footerLink}>{social.label}</a></li>)}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-[1200px] flex-col items-center gap-4 border-t border-[#d6ae67]/20 pt-8">
        <img src={mitManipalLogo} alt="Manipal Institute of Technology" className="h-10 w-auto object-contain" />
        <img src={partnerLogos} alt="Event partners and sponsors" className="h-12 w-auto object-contain" />
      </div>

      <div className="mx-auto mt-6 flex max-w-[1200px] items-center justify-between gap-4 border-t border-[#d6ae67]/20 pt-6 max-[780px]:flex-col">
        <p className="m-0 text-[13px] text-[#c9b48f]">© 2026 Hopeless Opus · Acumen, Techtatva</p>
        <button type="button" onClick={toTop} className={`${glassButton} gap-2 px-4 py-2 text-[12px] tracking-[.2em]`}>
          <ArrowUp size={14} aria-hidden="true" /> Back to top
        </button>
      </div>
    </footer>
  )
}

// ----------------------------------------------------------------------
// Page
// ----------------------------------------------------------------------

function Home() {
  const rootRef = useRef(null)
  const { token } = useAuth()

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)

    mm.add('(prefers-reduced-motion: no-preference)', (context) => {
      const title = rootRef.current.querySelector('.home-title')

      // ---- Hero entrance ----
      gsap.fromTo('.home-video', { opacity: 0 }, { opacity: 1, duration: 1.6, ease: 'power2.out' })
      gsap.from('.home-corner', { scale: 0, opacity: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' })

      // The copy waits (hidden) for Cinzel so the title splits in its real font
      gsap.set(['.home-content', '.home-cue'], { autoAlpha: 0 })

      // Registered on the matchMedia context so it is reverted with everything else
      context.add('intro', () => {
        gsap.set('.home-content', { autoAlpha: 1 })
        // Desktop: each line decrypts from random characters (as on the old
        // landing page); lines stay unwrapped while their characters churn.
        // Smaller screens: lines simply rise into place. The title uses the
        // same animation as the copy text below it, just quicker.
        const decrypt = window.matchMedia('(min-width: 1024px)').matches
        const titleSplit = SplitText.create(title, decrypt ? { type: 'lines', linesClass: 'whitespace-nowrap' } : { type: 'lines', mask: 'lines' })
        const titleIn = gsap.timeline({ onComplete: () => titleSplit.revert() })
        titleSplit.lines.forEach((line, index) => {
          if (decrypt) {
            titleIn
              .from(line, { opacity: 0, duration: 0.15 }, index * 0.16)
              .add(decryptTween(line, 0.6), index * 0.16)
          } else {
            titleIn.from(line, { yPercent: 105, duration: 0.5, ease: 'expo.out' }, index * 0.1)
          }
        })

        const copySplit = SplitText.create('.home-copy', decrypt ? { type: 'lines', linesClass: 'whitespace-nowrap' } : { type: 'lines', mask: 'lines' })
        const copyIn = gsap.timeline({ onComplete: () => copySplit.revert() })
        copySplit.lines.forEach((line, index) => {
          if (decrypt) {
            copyIn
              .from(line, { opacity: 0, duration: 0.25 }, index * 0.32)
              .add(decryptTween(line, 1.3), index * 0.32)
          } else {
            copyIn.from(line, { yPercent: 105, duration: 1, ease: 'expo.out' }, index * 0.1)
          }
        })

        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .add(titleIn, 0.15)
          .from('.home-hero-ornament', { scaleX: 0, opacity: 0, duration: 1.1, transformOrigin: '0% 50%' }, '-=0.8')
          .add(copyIn, '-=0.8')
          .from('.home-cta', { y: 24, opacity: 0, duration: 0.9, stagger: 0.12 }, '-=0.6')
          .fromTo('.home-cue', { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 0.8 }, '-=0.4')
      })
      let cancelled = false
      whenTitleFontReady(1500).then(() => { if (!cancelled) context.intro() })

      // Scroll cue: a gold line keeps dropping down its track
      gsap.timeline({ repeat: -1 })
        .fromTo('.home-cue-line', { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 1.3, ease: 'power2.inOut', transformOrigin: '50% 0%' })
        .to('.home-cue-line', { opacity: 0, duration: 0.9 })

      // ---- Page-wide ----
      gsap.fromTo('.home-rune-track', { xPercent: 0 }, { xPercent: -50, duration: 45, ease: 'none', repeat: -1 })
      gsap.utils.toArray('.home-reveal').forEach((block) => {
        gsap.from(block, { y: 50, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: block, start: 'top 85%' } })
      })

      return () => { cancelled = true }
    })

    // Pointer effects only where there is a real hover pointer
    mm.add('(hover: hover) and (prefers-reduced-motion: no-preference)', () => {
      const hero = rootRef.current.querySelector('.home-hero')
      const textX = gsap.quickTo('.home-content', 'x', { duration: 1, ease: 'power3.out' })
      const textY = gsap.quickTo('.home-content', 'y', { duration: 1, ease: 'power3.out' })
      const onMove = (event) => {
        textX((event.clientX / window.innerWidth - 0.5) * 14)
        textY((event.clientY / window.innerHeight - 0.5) * 10)
      }
      hero.addEventListener('pointermove', onMove)
      return () => hero.removeEventListener('pointermove', onMove)
    })

    return () => mm.revert()
  }, [])

  return (
    <div ref={rootRef} id="home" className="relative isolate min-h-screen overflow-x-clip bg-[#17100b] font-serif text-[#fff7e8]">
      {/* Fixed backdrop: the video stays put at viewport size, never scaled or
          moved; everything else scrolls up over it */}
      <div className="fixed inset-0 -z-10" aria-hidden="true">
        <video className="home-video h-full w-full object-cover object-center" autoPlay muted loop playsInline>
          <source src={backgroundVideo} type="video/mp4" />
        </video>
        <EmberField density={1.1} />
      </div>

      <Hero token={token} />
      <RuneStrip />
      <main>
        <CountdownSection token={token} />
        <FaqCarousel />
      </main>
      <Footer />
    </div>
  )
}

export default Home
