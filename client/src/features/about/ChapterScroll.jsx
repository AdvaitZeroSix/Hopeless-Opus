import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { chapters, img } from './aboutContent.js'
import { parchment, roller } from './ui.js'

gsap.registerPlugin(ScrollTrigger)

// Desktop: the stage pins and each chapter's art wipes up over the last one
// while the parchment copy swaps. Mobile / reduced motion: chapters stack.
export default function ChapterScroll() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    const mm = gsap.matchMedia(rootRef)

    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const articles = gsap.utils.toArray('.about-chapter')
      const part = (article, cls) => article.querySelector(cls)
      const later = articles.slice(1)
      gsap.set(later.map((a) => part(a, '.about-chapter-figure')), { clipPath: 'inset(100% 0% 0% 0%)' })
      gsap.set(later.map((a) => part(a, '.about-chapter-copy')), { autoAlpha: 0, y: 90 })

      // First chapter arrives before the pin engages. It animates the outer
      // `-enter` wrapper so it never shares a property with the scrubbed swap
      // below; otherwise the swap can record the text mid-entrance as hidden
      // and leave chapter I blank (e.g. after a reload partway down the page).
      gsap.timeline({ scrollTrigger: { trigger: '.about-chapter-stage', start: 'top 80%' } })
        .fromTo(part(articles[0], '.about-chapter-figure'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' })
        .from(part(articles[0], '.about-chapter-enter'), { x: 80, autoAlpha: 0, duration: 1.1, ease: 'expo.out' }, '-=0.7')

      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: '.about-chapter-stage',
          start: 'top top',
          end: `+=${articles.length * 100}%`,
          pin: true,
          scrub: 1,
        },
      })
      later.forEach((article, index) => {
        const prev = articles[index]
        // Explicit from-values so the swap never inherits a mid-animation state
        tl.fromTo(part(prev, '.about-chapter-copy'), { autoAlpha: 1, y: 0, rotate: 0 }, { autoAlpha: 0, y: -90, rotate: -2, duration: 1, immediateRender: false })
          // Explicit start: GSAP can't interpolate from the computed `filter: none`
          .fromTo(part(prev, '.about-chapter-img'), { filter: 'brightness(1) sepia(0)' }, { scale: 1.25, filter: 'brightness(0.35) sepia(0.6)', duration: 1.6 }, '<')
          .to(part(article, '.about-chapter-figure'), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6 }, '<')
          .fromTo(part(article, '.about-chapter-img'), { scale: 1.35 }, { scale: 1, duration: 1.6 }, '<')
          .fromTo(part(article, '.about-chapter-copy'), { autoAlpha: 0, y: 90 }, { autoAlpha: 1, y: 0, duration: 1, immediateRender: false }, '<0.6')
      })
      tl.to({}, { duration: 0.5 })
      tl.fromTo('.about-chapter-progress', { scaleY: 1 / articles.length }, { scaleY: 1, ease: 'none', duration: tl.duration() }, 0)
    })

    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray('.about-chapter').forEach((article) => {
        gsap.timeline({ scrollTrigger: { trigger: article, start: 'top 82%' } })
          .fromTo(article.querySelector('.about-chapter-figure'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut' })
          .from(article.querySelector('.about-chapter-img'), { scale: 1.3, duration: 1.6, ease: 'expo.out' }, '<')
          .from(article.querySelector('.about-chapter-enter'), { y: 50, autoAlpha: 0, duration: 0.9, ease: 'expo.out' }, '-=0.8')
      })
    })

    return () => mm.revert()
  }, [])

  return (
    <section ref={rootRef} className="relative px-10 max-[620px]:px-4">
      <div className="about-chapter-stage relative mx-auto max-w-[1320px] motion-safe:lg:h-svh">
        <div className="absolute -left-2 top-1/2 hidden h-56 w-px -translate-y-1/2 bg-[#d6ae67]/20 motion-safe:lg:block" aria-hidden="true">
          <span className="about-chapter-progress block h-full w-full origin-top bg-[#f5cf6e] shadow-[0_0_12px_#ff9a3d]" />
        </div>

        {/* Absolute siblings stack in DOM order, so later chapters sit on top */}
        {chapters.map((chapter) => (
          <article
            key={chapter.title}
            className="about-chapter grid items-center gap-14 py-14 max-[620px]:gap-8 max-[620px]:py-8 lg:grid-cols-[1.1fr_1fr] motion-safe:lg:absolute motion-safe:lg:inset-0 motion-safe:lg:py-0"
          >
            <figure className="about-chapter-figure relative m-0 aspect-[4/3] overflow-hidden rounded-[4px] border border-[#965d19] bg-[#170b04] shadow-[0_30px_60px_rgb(0_0_0/0.55)]">
              <img src={img(chapter.image)} alt={chapter.imageAlt} loading="lazy" className="about-chapter-img h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-3 border border-[#d6ae67]/40" aria-hidden="true" />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(13_7_3/0.7),transparent_45%)]" aria-hidden="true" />
              <span className="absolute bottom-5 left-7 font-cinzel text-[clamp(56px,7vw,110px)] font-bold leading-none text-[#f5cf6e]/85 [text-shadow:0_4px_30px_rgb(0_0_0/0.8)]" aria-hidden="true">
                {chapter.numeral}
              </span>
            </figure>

            <div className="about-chapter-enter">
              <div className={`about-chapter-copy ${parchment} relative rounded-[3px] px-14 py-14 shadow-[0_20px_40px_rgb(0_0_0/0.5)] max-[620px]:px-7 max-[620px]:py-9`}>
                <span aria-hidden="true" className={`${roller} absolute -bottom-4 -left-5 -top-4 w-[44px] rounded-[45%] max-[620px]:-left-3 max-[620px]:w-7`} />
                <p className="m-0 mb-3 text-[12px] uppercase tracking-[.4em] text-[#965d19]">Chapter {chapter.numeral}</p>
                <h3 className="m-0 mb-6 font-cinzel text-[clamp(26px,3vw,42px)] font-bold leading-[1.1]">{chapter.title}</h3>
                <p className="m-0 text-[clamp(15px,1.45vw,20px)] leading-[1.65]">{chapter.body}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
