import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Navbar from '../components/Navbar.jsx'

gsap.registerPlugin(ScrollTrigger)

const challenges = [
  { icon: '♟', title: 'Strategy Games', text: 'Plan. Predict. Outthink your opponents.' },
  { icon: '🧩', title: 'Puzzle Solving', text: 'Solve. Decode. Break the pattern.' },
  { icon: '▱', title: 'Interactive Stories', text: 'Read. Decide. Shape the outcome.' },
]

const stats = [
  { display: '24K+', count: 24, suffix: 'K+', label: 'PRIZE POOL' },
  { display: '1000+', count: 1000, suffix: '+', label: 'PARTICIPANTS' },
  { display: '3', count: 3, suffix: '', label: 'PHASES' },
  { display: '40', count: 40, suffix: '', label: 'ORGANIZERS' },
]

const teamSlots = Array.from({ length: 8 }, (_, index) => index + 1)

function ScrollPanel({ title, children, reverse = false }) {
  return (
    <section data-from={reverse ? 'right' : 'left'} className="about-panel grid items-center max-[620px]:grid-cols-1 grid-cols-[26%_74%] data-[from=right]:grid-cols-[74%_26%]">
      <div
        className={`about-side min-h-[354px] bg-[#403022] bg-[repeating-linear-gradient(135deg,rgba(20,12,7,0.22)_0px,rgba(20,12,7,0.22)_1px,transparent_1px,transparent_8px)] ${reverse ? 'order-2 max-[620px]:order-none' : ''}`}
      />
      <div className="about-card relative min-h-[354px] bg-[linear-gradient(90deg,#c28b46,#f5dda0_8%,#f8e6af_50%,#f1d38c_92%,#b67937)] px-[90px] py-[88px] text-[#171008] shadow-[0_4px_9px_rgba(0,0,0,0.35)] max-[620px]:min-h-[250px] max-[620px]:px-8 max-[620px]:py-12">
        <span aria-hidden="true" className={`absolute -bottom-4 -top-4 z-10 w-[66px] rounded-[45%] bg-[linear-gradient(90deg,#5d280a,#b66f2c_20%,#e1ad61_52%,#914814_82%,#542006)] shadow-[inset_4px_0_5px_rgba(47,16,3,.65),inset_-4px_0_5px_rgba(47,16,3,.65),0_4px_5px_rgba(0,0,0,.4)] ${reverse ? 'left-[-21px]' : 'right-[-21px]'}`} />
        <h2 className="relative m-0 mb-7 text-center text-[42px] leading-none font-medium max-[620px]:text-[25px]">{title}</h2>
        <div className="relative text-[20px] leading-[1.55] max-[620px]:text-[12px]">{children}</div>
      </div>
    </section>
  )
}

export default function AboutUs() {
  const rootRef = useRef(null)

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      // Hero entrance timeline: title rises, then tagline settles
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      heroTl
        .from('.about-kicker', { y: 18, opacity: 0, duration: 0.6 })
        .from('.about-hero', { y: 56, opacity: 0, duration: 1 }, '-=0.3')
        .from('.about-rule', { scaleX: 0, duration: 0.7, ease: 'power2.inOut' }, '-=0.5')

      // Hero gently drifts away on scroll for a storybook feel
      gsap.to('.about-hero-wrap', {
        yPercent: -12,
        opacity: 0.25,
        ease: 'none',
        scrollTrigger: { trigger: '.about-hero-wrap', start: 'top 12%', end: 'bottom 30%', scrub: 1 },
      })

      // Scroll panels enter from alternating sides
      gsap.utils.toArray('.about-panel').forEach((panel) => {
        const fromSide = panel.dataset.from === 'right' ? 90 : -90
        gsap.from(panel.querySelector('.about-card'), {
          x: fromSide,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: panel, start: 'top 86%' },
        })
        // Subtle parallax on the dark tapestry side while scrolling past
        gsap.fromTo(panel.querySelector('.about-side'), { yPercent: -6 }, {
          yPercent: 6,
          ease: 'none',
          scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: 1 },
        })
      })

      // Challenges pop in as a staggered trio
      ScrollTrigger.batch('.about-challenge', {
        start: 'top 90%',
        onEnter: (cards) => gsap.from(cards, {
          y: 48, opacity: 0, scale: 0.94, duration: 0.7,
          stagger: 0.1, ease: 'back.out(1.5)', overwrite: true,
        }),
      })

      // Stats: card entrance + count-up numbers
      gsap.utils.toArray('.about-stat').forEach((stat, index) => {
        gsap.from(stat, {
          y: 32, opacity: 0, duration: 0.6, delay: (index % 4) * 0.06,
          ease: 'power2.out',
          scrollTrigger: { trigger: stat, start: 'top 92%' },
        })
        const num = stat.querySelector('.about-stat-num')
        if (!num) return
        const target = parseFloat(num.dataset.count || '0')
        const suffix = num.dataset.suffix || ''
        const counter = { value: 0 }
        gsap.to(counter, {
          value: target, duration: 1.5, ease: 'power2.out',
          scrollTrigger: { trigger: stat, start: 'top 92%', once: true },
          onUpdate: () => {
            num.textContent = `${Math.round(counter.value).toLocaleString('en-IN')}${suffix}`
          },
        })
      })

      // Team cards cascade in
      ScrollTrigger.batch('.about-team', {
        start: 'top 94%',
        onEnter: (cards) => gsap.from(cards, {
          y: 40, opacity: 0, duration: 0.6,
          stagger: 0.07, ease: 'power3.out', overwrite: true,
        }),
      })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={rootRef} className="min-h-screen bg-[#301a08] font-serif text-[#f4ddbe]">
      <Navbar />
      <main className="px-10 pb-20 pt-10 max-[620px]:px-4 max-[620px]:pt-6">
        <div className="mx-auto max-w-[1380px]">
          <div className="about-hero-wrap mb-20 text-center max-[620px]:mb-8">
            <p className="about-kicker m-0 mb-4 text-[15px] uppercase tracking-[.34em] text-[#d6ae67] max-[620px]:text-[11px]">Techtatva 2026 · Acumen</p>
            <h1 className="about-hero m-0 text-[68px] font-normal leading-none max-[620px]:text-[31px]">About Us</h1>
            <div className="about-rule mx-auto mt-6 h-px w-40 origin-center bg-[#d6ae67]/70" aria-hidden="true" />
          </div>

          <div className="space-y-20 max-[620px]:space-y-10">
            <ScrollPanel title="WHAT IS ACUMEN?">
              Techtatva 2026 Acumen where Strategy, Puzzles, and Possibilities Unite! Step into Techtatva 2025&apos;s most exhilarating challenge: Acumen. A clash of intellect and strategy, featuring two thrilling journeys — Tesseract and Hopeless Opus.
            </ScrollPanel>

            <ScrollPanel title="WHAT IS HOPELESS OPUS?" reverse>
              Hopeless Opus is back and more thrilling than ever! Step into an immersive online experience where every decision shapes your story! In this interactive storytelling event, your choices hold the power to unlock new paths and outcomes as you tackle mini-games at stops.
            </ScrollPanel>
          </div>

          <section className="about-panel mx-auto mt-24 max-w-[1260px] rounded-[28px] border border-[#725b3d] bg-[#403020] px-[90px] py-[72px] text-center shadow-[inset_0_0_25px_rgba(236,192,105,.06)] max-[620px]:mt-12 max-[620px]:rounded-[18px] max-[620px]:px-6 max-[620px]:py-8">
            <h2 className="m-0 text-[55px] font-normal leading-none max-[620px]:text-[26px]">Our Challenges</h2>
            <p className="mx-auto mb-14 mt-8 max-w-[800px] text-[26px] leading-[1.18] text-[#ead6b9] max-[620px]:mb-7 max-[620px]:mt-3 max-[620px]:text-[14px]">
              Experience diverse challenges that test different aspects of intellectual prowess, strategic thinking, and problem-solving abilities.
            </p>

            <div className="grid grid-cols-3 gap-4 max-[620px]:gap-2">
              {challenges.map((challenge, index) => (
                <div key={challenge.title} className="about-challenge relative">
                  <div className="mx-auto flex h-[170px] w-[170px] items-center justify-center rounded-full border-2 border-[#f7d56b] text-[82px] text-[#f8d770] transition-transform duration-300 hover:scale-105 max-[620px]:h-16 max-[620px]:w-16 max-[620px]:border max-[620px]:text-[32px]">
                    {challenge.icon}
                  </div>
                  {index < challenges.length - 1 && <span aria-hidden="true" className="absolute right-[-42px] top-[85px] hidden w-[84px] border-t border-dashed border-[#f7d56b] min-[621px]:block" />}
                  <h3 className="mb-4 mt-9 text-[34px] font-normal text-[#e4c495] max-[620px]:mb-2 max-[620px]:mt-4 max-[620px]:text-[14px]">{challenge.title}</h3>
                  <p className="m-0 text-[21px] leading-[1.15] text-[#c9aa7c] max-[620px]:text-[10px]">{challenge.text}</p>
                </div>
              ))}
            </div>

            <div className="my-14 border-t border-[#735b3d] max-[620px]:my-5" />
            <div className="grid grid-cols-4 gap-16 max-[620px]:gap-2">
              {stats.map((stat) => (
                <div key={stat.label} className="about-stat rounded-[9px] border-2 border-[#160d05] bg-[#f2debf] px-2 py-10 text-[#171008] shadow-[0_2px_3px_rgba(0,0,0,.35)] max-[620px]:rounded-[5px] max-[620px]:border max-[620px]:py-3">
                  <strong className="about-stat-num block text-[52px] leading-none max-[620px]:text-[20px]" data-count={stat.count} data-suffix={stat.suffix}>{stat.display}</strong>
                  <span className="mt-3 block text-[16px] max-[620px]:mt-1 max-[620px]:text-[7px]">{stat.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-24 pb-12 text-center max-[620px]:mt-16">
            <div className="relative mx-auto flex h-[108px] w-[700px] max-w-full items-center justify-center bg-[linear-gradient(90deg,#c18a45,#f2d78f_10%,#f8e4a5_50%,#f2d78f_90%,#c18a45)] text-[#161008] shadow-[0_3px_6px_rgba(0,0,0,.4)] [clip-path:polygon(4%_0,96%_0,100%_15%,96%_100%,4%_100%,0_85%)] max-[620px]:h-[54px] max-[620px]:w-[340px]">
              <span aria-hidden="true" className="absolute inset-y-0 left-2 w-[6px] rounded-full bg-[#7c4319]" />
              <span aria-hidden="true" className="absolute inset-y-0 right-2 w-[6px] rounded-full bg-[#7c4319]" />
              <h2 className="m-0 text-[48px] font-medium max-[620px]:text-[21px]">MEET OUR CORE TEAM</h2>
            </div>
            <p className="mx-auto mb-16 mt-12 max-w-[700px] text-[26px] leading-[1.15] text-[#e8d6bd] max-[620px]:mb-8 max-[620px]:mt-7 max-[620px]:max-w-[390px] max-[620px]:text-[15px]">
              Our dedicated team works tirelessly to create unforgettable experiences and challenging adventures for all participants.
            </p>
            <div className="grid grid-cols-4 gap-x-[105px] gap-y-[82px] px-7 max-[620px]:gap-x-5 max-[620px]:gap-y-10 max-[620px]:px-0 max-[430px]:grid-cols-2">
              {teamSlots.map((slot) => (
                <div key={slot} className="about-team flex aspect-[.94] items-center justify-center rounded-[9px] bg-[#acd0f5] text-[18px] text-[#18293a] transition-transform duration-300 hover:-translate-y-1 max-[620px]:rounded-[6px] max-[620px]:text-[11px]">
                  {slot}
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
