import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import AboutHero from '../features/about/AboutHero.jsx'
import RuneRibbon from '../features/about/RuneRibbon.jsx'
import ChapterScroll from '../features/about/ChapterScroll.jsx'
import RealmCarousel from '../features/about/RealmCarousel.jsx'
import PhaseJourney from '../features/about/PhaseJourney.jsx'
import TeamCarousel from '../features/about/TeamCarousel.jsx'

gsap.registerPlugin(ScrollTrigger)

export default function AboutUs() {
  const rootRef = useRef(null)

  // Sections own their animations; this effect runs after theirs (parents
  // commit last) and adds the progress thread, heading reveals and sheen.
  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // GSAP owns the thread's scale; a Tailwind scale-x class would set the
      // separate CSS `scale` property and stack with this transform.
      gsap.fromTo('.about-progress', { scaleX: 0 }, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: rootRef.current, start: 'top top', end: 'bottom bottom', scrub: 0.3 },
      })

      gsap.utils.toArray('.about-reveal').forEach((block) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: block, start: 'top 85%' } })
          .from(block.children, { y: 46, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out' })
        const rules = block.querySelectorAll('.about-draw')
        if (rules.length) tl.from(rules, { scaleX: 0, transformOrigin: '50% 50%', duration: 1, ease: 'power2.inOut' }, 0.2)
      })

      // Slow light sweep across every gilded heading
      gsap.fromTo('.about-gilded', { backgroundPosition: '100% 0%' }, { backgroundPosition: '-150% 0%', duration: 7, ease: 'none', repeat: -1 })
    })

    // Web fonts change heading heights; re-measure the pinned sections once
    // they land so pin spacing and trigger points line up.
    let cancelled = false
    document.fonts?.ready.then(() => {
      if (cancelled) return
      ScrollTrigger.sort()
      ScrollTrigger.refresh()
    })

    return () => {
      cancelled = true
      mm.revert()
    }
  }, [])

  return (
    <div ref={rootRef} className="min-h-screen overflow-x-clip bg-[#2b1708] bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgb(150_93_25/0.18),transparent_70%)] font-serif text-[#f4ddbe]">
      {/* Static film grain; fixed so it never repaints on scroll */}
      <svg className="pointer-events-none fixed inset-0 z-[60] h-full w-full opacity-[0.09] mix-blend-overlay" aria-hidden="true">
        <filter id="about-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#about-grain)" />
      </svg>
      <div className="fixed inset-x-0 top-0 z-[70] h-[3px] bg-[#170b04]/40 motion-reduce:hidden" aria-hidden="true">
        <div className="about-progress h-full origin-left bg-[linear-gradient(90deg,#965d19,#f5cf6e,#ff9a3d)] shadow-[0_0_10px_#ff9a3d]" />
      </div>

      <AboutHero />
      <main>
        <RuneRibbon />
        <ChapterScroll />
        <TeamCarousel />
        <RealmCarousel />
        <PhaseJourney />
      </main>
    </div>
  )
}
