import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { marqueeWords } from './aboutContent.js'
import { parchment } from './ui.js'

gsap.registerPlugin(ScrollTrigger)

function Band({ reverse, tone }) {
  // Two copies of the words so a -50% shift loops seamlessly
  const words = [...marqueeWords, ...marqueeWords]
  return (
    <div className={`about-band relative flex overflow-hidden border-y border-[#965d19]/80 py-4 shadow-[0_10px_30px_rgb(0_0_0/0.45)] max-[620px]:py-2.5 ${tone}`}>
      <div className="about-band-track flex shrink-0 items-center whitespace-nowrap will-change-transform" data-reverse={reverse}>
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {words.map((word, index) => (
              <span key={`${word}-${index}`} className="flex items-center font-cinzel text-[clamp(18px,2.6vw,34px)] font-bold uppercase tracking-[.18em]">
                <span className="px-8 max-[620px]:px-4">{word}</span>
                <span className="text-[0.6em] opacity-70">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function RuneRibbon() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const loops = gsap.utils.toArray('.about-band-track').map((track) => {
        const reverse = track.dataset.reverse === 'true'
        const loop = gsap.fromTo(track, { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, duration: 40, ease: 'none', repeat: -1 })
        // Start deep into the repeat so a negative timeScale has room to run
        return loop.totalTime(loop.duration() * 200)
      })

      // Scroll velocity kicks the bands forward (or backward), then they coast
      // back to cruising speed.
      let direction = 1
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          direction = self.direction
          const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 220, 10)
          loops.forEach((loop) => gsap.to(loop, { timeScale: boost * direction, duration: 0.2, overwrite: true }))
          gsap.to(loops, { timeScale: direction, duration: 1.4, delay: 0.2, ease: 'power2.out', overwrite: false })
        },
      })

      gsap.from('.about-band', {
        scaleX: 0.6,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.12,
        scrollTrigger: { trigger: rootRef.current, start: 'top 85%' },
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <div ref={rootRef} className="relative z-10 -my-6 overflow-hidden py-16 max-[620px]:py-10" aria-label={marqueeWords.join(', ')} role="img">
      <div className="-rotate-[3deg] scale-x-[1.05]">
        <Band tone={parchment} reverse={false} />
      </div>
      <div className="-mt-3 rotate-[2deg] scale-x-[1.05]">
        <Band tone="bg-[#170b04] text-[#d6ae67]" reverse />
      </div>
    </div>
  )
}
