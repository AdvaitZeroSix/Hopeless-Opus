import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Hourglass } from 'lucide-react'
import SectionHeading from './SectionHeading.jsx'
import { img, phases } from './aboutContent.js'
import { gilded, parchment, roller } from './ui.js'

gsap.registerPlugin(ScrollTrigger)

// Desktop: vertical scroll drives a pinned horizontal track. Mobile and
// reduced motion: a native swipe row with scroll snapping.
export default function PhaseJourney() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const track = rootRef.current.querySelector('.about-journey-track')
      const distance = () => track.scrollWidth - window.innerWidth
      const scrollTrigger = {
        trigger: '.about-journey-pin',
        start: 'top top',
        end: () => `+=${distance()}`,
        scrub: 1,
        invalidateOnRefresh: true,
      }
      const slide = gsap.to(track, { x: () => -distance(), ease: 'none', scrollTrigger: { ...scrollTrigger, pin: true } })
      // Nodes light from the same progress that fills the thread
      const nodes = gsap.utils.toArray('.about-journey-node')
      gsap.fromTo('.about-journey-progress', { scaleX: 0 }, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          ...scrollTrigger,
          onUpdate: ({ progress }) => nodes.forEach((node, index) => {
            node.classList.toggle('is-lit', progress >= index / (nodes.length - 1) - 0.02)
          }),
        },
      })

      gsap.utils.toArray('.about-phase').forEach((card) => {
        const inTrack = { trigger: card, containerAnimation: slide }
        const art = card.querySelector('.about-phase-img')
        if (art) {
          gsap.fromTo(art, { xPercent: -9 }, {
            xPercent: 9, ease: 'none', scrollTrigger: { ...inTrack, start: 'left right', end: 'right left', scrub: true },
          })
        }
        gsap.from(card.querySelectorAll('.about-phase-copy > *'), {
          y: 50, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'expo.out',
          scrollTrigger: { ...inTrack, start: 'left 70%' },
        })
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={rootRef} className="relative overflow-hidden">
      <div className="about-journey-pin relative flex flex-col justify-center py-24 max-[620px]:py-16 motion-safe:lg:h-svh motion-safe:lg:py-0">
        <div className="px-10 max-[620px]:px-4">
          <SectionHeading kicker="The Journey" title="Three Phases, One Fate" />
        </div>

        <div className="about-journey-track flex snap-x snap-mandatory gap-10 overflow-x-auto px-10 pb-4 [scrollbar-width:none] max-[620px]:gap-4 max-[620px]:px-4 motion-safe:lg:w-max motion-safe:lg:overflow-visible motion-safe:lg:pr-[12vw]">
          {phases.map((phase) => (
            <article
              key={phase.title}
              className="about-phase relative h-[min(66svh,520px)] w-[82vw] shrink-0 snap-center overflow-hidden rounded-[6px] border border-[#965d19] bg-[#170b04] shadow-[0_30px_60px_rgb(0_0_0/0.5)] lg:aspect-[16/10] lg:h-[min(58svh,540px)] lg:w-auto"
            >
              <img src={img(phase.image, 1300)} alt="" loading="lazy" className="about-phase-img absolute inset-y-0 -left-[10%] h-full w-[120%] max-w-none object-cover" />
              <div className="absolute inset-0 bg-[linear-gradient(0deg,rgb(13_7_3/0.92)_0%,rgb(13_7_3/0.35)_45%,transparent_70%)]" aria-hidden="true" />
              <div className="pointer-events-none absolute inset-3 border border-[#d6ae67]/35" aria-hidden="true" />
              <span className="absolute right-8 top-4 font-cinzel text-[clamp(80px,10vw,160px)] font-bold leading-none text-[#f5cf6e]/20" aria-hidden="true">
                {phase.numeral}
              </span>
              <div className="about-phase-copy absolute inset-x-0 bottom-0 p-10 max-[620px]:p-6">
                <p className="m-0 mb-2 text-[12px] uppercase tracking-[.45em] text-[#d6ae67]">Phase {phase.numeral}</p>
                <h3 className={`${gilded} m-0 mb-3 font-cinzel text-[clamp(26px,3.2vw,46px)] font-bold leading-[1.05]`}>{phase.title}</h3>
                <p className="m-0 max-w-[520px] text-[clamp(14px,1.35vw,19px)] leading-[1.55] text-[#f4ddbe]/90">{phase.text}</p>
              </div>
            </article>
          ))}

          <article className={`about-phase ${parchment} relative flex h-[min(66svh,520px)] w-[70vw] shrink-0 snap-center flex-col items-center justify-center rounded-[6px] px-10 text-center shadow-[0_30px_60px_rgb(0_0_0/0.5)] lg:h-[min(58svh,540px)] lg:w-[min(30vw,420px)]`}>
            <span aria-hidden="true" className={`${roller} absolute -top-4 left-[-4%] h-9 w-[108%] rounded-[45%]`} />
            <span aria-hidden="true" className={`${roller} absolute -bottom-4 left-[-4%] h-9 w-[108%] rounded-[45%]`} />
            <div className="about-phase-copy">
              <Hourglass className="mx-auto mb-5 h-12 w-12 animate-pulse text-[#965d19] motion-reduce:animate-none" strokeWidth={1.3} aria-hidden="true" />
              <h3 className="m-0 mb-3 font-cinzel text-[clamp(24px,2.4vw,34px)] font-bold">To be continued…</h3>
              <p className="m-0 text-[clamp(14px,1.2vw,17px)] italic leading-[1.5]">The rest of the story is yours to write.</p>
            </div>
          </article>
        </div>

        <div className="relative mx-auto mt-12 hidden w-[min(560px,70vw)] items-center justify-between motion-safe:lg:flex" aria-hidden="true">
          <span className="absolute inset-x-0 top-1/2 h-px bg-[#d6ae67]/20" />
          <span className="about-journey-progress absolute inset-x-0 top-1/2 h-px origin-left bg-[#f5cf6e]" />
          {phases.map((phase) => (
            <span key={phase.title} className="about-journey-node relative h-3 w-3 rotate-45 border border-[#f5cf6e] bg-[#170b04] transition-[background-color,box-shadow,scale] duration-500 [&.is-lit]:scale-140 [&.is-lit]:bg-[#f5cf6e] [&.is-lit]:shadow-[0_0_18px_#ff9a3d]" />
          ))}
        </div>
      </div>
    </section>
  )
}
