import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Navbar from '../../components/Navbar.jsx'
import EmberField from './EmberField.jsx'
import { Ornament } from './SectionHeading.jsx'
import { hero } from './aboutContent.js'
import { gilded, gildedChar } from './ui.js'

gsap.registerPlugin(ScrollTrigger, SplitText)

const corners = [
  'left-4 top-4 border-l-2 border-t-2',
  'right-4 top-4 border-r-2 border-t-2',
  'bottom-4 left-4 border-b-2 border-l-2',
  'bottom-4 right-4 border-b-2 border-r-2',
]

export default function AboutHero() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const root = rootRef.current
      const title = root.querySelector('.about-hero-title')
      const split = SplitText.create(title, { type: 'chars', charsClass: gildedChar })

      // Entrance: frame corners close in, then the title rises char by char.
      // The split is reverted afterwards so the gilded sheen takes over.
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from('.about-hero-corner', { scale: 0, opacity: 0, duration: 1.2, stagger: 0.08 })
        .from('.about-hero-kicker', { opacity: 0, letterSpacing: '1.2em', duration: 1.4 }, 0.2)
        .from(split.chars, {
          yPercent: 115,
          rotateX: -95,
          opacity: 0,
          transformOrigin: '50% 100%',
          duration: 1.3,
          stagger: 0.07,
          onComplete: () => split.revert(),
        }, 0.35)
        .from('.about-ornament', { scaleX: 0, opacity: 0, duration: 1.1, transformOrigin: '50% 50%' }, '-=0.8')
        .fromTo('.about-hero-tagline', { opacity: 0, y: 24, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2 }, '-=0.8')
        .from('.about-hero-cue', { opacity: 0, y: -12, duration: 0.8 }, '-=0.5')

      // Scroll cue: a gold line keeps dropping down its track
      gsap.timeline({ repeat: -1 })
        .fromTo('.about-hero-cue-line', { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 1.3, ease: 'power2.inOut', transformOrigin: '50% 0%' })
        .to('.about-hero-cue-line', { opacity: 0, duration: 0.9 })

      // Pointer parallax: the copy drifts gently with the cursor
      const contentX = gsap.quickTo('.about-hero-content', 'x', { duration: 0.9, ease: 'power3.out' })
      const contentY = gsap.quickTo('.about-hero-content', 'y', { duration: 0.9, ease: 'power3.out' })
      const onMove = (event) => {
        const nx = event.clientX / window.innerWidth - 0.5
        const ny = event.clientY / window.innerHeight - 0.5
        contentX(nx * 18)
        contentY(ny * 12)
      }
      root.addEventListener('pointermove', onMove)

      // Scrolling away: the title sinks into the dark
      const leave = { trigger: root, start: 'top top', end: 'bottom top', scrub: true }
      gsap.to('.about-hero-stack', { yPercent: 35, scale: 0.9, opacity: 0, ease: 'none', scrollTrigger: leave })

      return () => root.removeEventListener('pointermove', onMove)
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={rootRef} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_50%_45%,rgb(150_93_25/0.35),transparent_60%),radial-gradient(ellipse_at_center,#2b1708_20%,#0d0703_85%),linear-gradient(0deg,#2b1708,transparent_45%)]" aria-hidden="true" />
      <EmberField className="-z-10" density={1.2} />

      {corners.map((position) => (
        <span key={position} aria-hidden="true" className={`about-hero-corner pointer-events-none absolute z-10 h-16 w-16 border-[#d6ae67]/70 max-[620px]:h-9 max-[620px]:w-9 ${position}`} />
      ))}

      <div className="relative z-20">
        <Navbar />
      </div>

      <div className="about-hero-content flex flex-1 items-center justify-center px-6 pb-24 text-center">
        <div className="about-hero-stack">
          <p className="about-hero-kicker m-0 mb-6 text-[14px] uppercase tracking-[.5em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.32em]">
            {hero.kicker}
          </p>
          <div className="[perspective:900px]">
            <h1 className={`about-hero-title ${gilded} m-0 font-cinzel text-[clamp(56px,11vw,168px)] font-bold leading-[0.95] tracking-[.03em]`}>
              {hero.title}
            </h1>
          </div>
          <Ornament className="mx-auto" />
          <p className="about-hero-tagline mx-auto mb-0 mt-6 max-w-[620px] text-[clamp(16px,1.8vw,23px)] italic leading-[1.5] text-[#f4ddbe]/90">
            {hero.tagline}
          </p>
        </div>
      </div>

      <div className="about-hero-cue absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-[11px] uppercase tracking-[.4em] text-[#d6ae67]/80" aria-hidden="true">
        Descend
        <span className="block h-14 w-px overflow-hidden bg-[#d6ae67]/20">
          <span className="about-hero-cue-line block h-full w-full bg-[#f5cf6e]" />
        </span>
      </div>
    </section>
  )
}
