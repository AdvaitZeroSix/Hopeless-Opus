import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SectionHeading from './SectionHeading.jsx'
import { brassButton, gilded } from './ui.js'

const AUTOPLAY_MS = 4800
// Above this many slides the dot row would overflow a phone; show a counter
const MAX_DOTS = 10

// Shortest signed distance on a ring of `count`, so the first slide sits next
// to the last one
function wrap(offset, count) {
  const half = count / 2
  return ((((offset + half) % count) + count) % count) - half
}

// Coverflow pose for a slide `offset` places away from the front
function pose(offset, spacing) {
  const abs = Math.abs(offset)
  const sign = Math.sign(offset)
  const near = Math.min(abs, 1)
  const far = Math.max(abs - 1, 0)
  return {
    x: sign * (near * spacing + far * spacing * 0.55),
    z: -abs * 240,
    rotationY: -sign * near * 42,
    opacity: abs > 3.2 ? 0 : 1 - Math.max(0, abs - 2) * 0.75,
    filter: `brightness(${1 - Math.min(abs, 3) * 0.2}) saturate(${1 - Math.min(abs, 2) * 0.25})`,
  }
}

/**
 * 3D coverflow carousel shared by the team and realm sections.
 *
 * items       [{ title, line, ambient? }] — caption shown under the stage;
 *             `ambient` is an optional small image URL that tints the section
 * renderMedia (item, index) => the slide's picture
 * slideClass  Tailwind width classes for one slide (literal strings)
 * stageClass  Tailwind height classes for the stage, sized to fit the slide
 * frameClass  Tailwind aspect class for the slide frame
 * spread      [desktop, compact] slide spacing as a multiple of slide width
 */
export default function Coverflow({ items, kicker, title, intro, label, noun, renderMedia, slideClass, stageClass, frameClass, spread }) {
  const count = items.length
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const slidesRef = useRef([])
  const dragRef = useRef(null)
  const [active, setActive] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [inView, setInView] = useState(false)
  const [width, setWidth] = useState(0)
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  const go = useCallback((step) => setActive((current) => (((current + step) % count) + count) % count), [count])
  const autoplay = inView && !hovered && !dragging && !reducedMotion
  const [spreadWide, spreadCompact] = spread

  // Slide widths come from Tailwind clamp() classes; spacing follows them
  const slides = useCallback(() => slidesRef.current.slice(0, count).filter(Boolean), [count])

  const spacing = useCallback(() => {
    const first = slides()[0]
    return first ? first.offsetWidth * (window.innerWidth < 700 ? spreadCompact : spreadWide) : 0
  }, [slides, spreadWide, spreadCompact])

  const layout = useCallback((position, duration) => {
    const gap = spacing()
    slides().forEach((slide, index) => {
      const offset = wrap(index - position, count)
      const abs = Math.abs(offset)
      gsap.set(slide, { zIndex: 100 - Math.round(abs * 10), pointerEvents: abs > 3 ? 'none' : 'auto' })
      gsap.to(slide, { ...pose(offset, gap), duration, ease: 'expo.out', overwrite: true })
    })
  }, [slides, spacing, count])

  useLayoutEffect(() => {
    layout(active, reducedMotion || !width ? 0 : 0.8)
  }, [active, width, layout, reducedMotion])

  useEffect(() => {
    const stage = stageRef.current
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    const visibility = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 })
    resize.observe(stage)
    visibility.observe(stage)
    return () => {
      resize.disconnect()
      visibility.disconnect()
    }
  }, [])

  // Restarting on `active` gives manual navigation a full interval too
  useEffect(() => {
    if (!autoplay) return
    const id = setTimeout(() => go(1), AUTOPLAY_MS)
    return () => clearTimeout(id)
  }, [autoplay, active, go])

  // Caption, light sweep on the front slide, and the autoplay dot fill
  useLayoutEffect(() => {
    const section = sectionRef.current
    const fill = section.querySelector('.about-dot-fill')
    if (reducedMotion) {
      gsap.set(fill, { scaleX: 1 })
      return
    }
    const ctx = gsap.context(() => {
      gsap.fromTo('.about-caption', { opacity: 0, y: 18, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, ease: 'expo.out' })
      // GSAP owns the shine's whole transform (skew included) so nothing clashes
      const shine = slides()[active]?.querySelector('.about-slide-shine')
      if (shine) {
        gsap.fromTo(shine, { xPercent: -120, skewX: -18, opacity: 1 }, {
          xPercent: 420, duration: 1.6, ease: 'power2.inOut', delay: 0.4, repeat: -1, repeatDelay: 2,
        })
      }
      if (autoplay) gsap.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: AUTOPLAY_MS / 1000, ease: 'none' })
      else gsap.set(fill, { scaleX: 1 })
    }, section)
    return () => ctx.revert()
  }, [active, autoplay, reducedMotion, slides])

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    dragRef.current = {
      startX: event.clientX,
      index: event.target.closest('[data-index]')?.dataset.index,
      offset: 0,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  // Dragging moves slides directly; React state only changes on release
  const onPointerMove = (event) => {
    const state = dragRef.current
    if (!state) return
    const dx = event.clientX - state.startX
    if (!state.moved && Math.abs(dx) > 6) {
      state.moved = true
      setDragging(true)
    }
    if (!state.moved) return
    state.offset = -dx / spacing()
    layout(active + state.offset, 0)
  }

  const onPointerUp = () => {
    const state = dragRef.current
    dragRef.current = null
    if (!state) return
    if (!state.moved) {
      // A tap on a side slide brings it to the front
      if (state.index !== undefined) {
        const offset = wrap(Number(state.index) - active, count)
        if (offset) go(offset)
      }
      return
    }
    setDragging(false)
    const step = Math.abs(state.offset) < 0.5 ? Math.sign(state.offset) : Math.round(state.offset)
    if (step) go(step)
    else layout(active, 0.6)
  }

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') go(1)
    else if (event.key === 'ArrowLeft') go(-1)
    else return
    event.preventDefault()
  }

  const current = items[active]

  return (
    <section ref={sectionRef} className="relative overflow-hidden py-28 max-[620px]:py-16" aria-roledescription="carousel" aria-label={label}>
      {/* Ambient wash of the focused slide behind the whole section */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {items.map((item, index) => item.ambient && (
          <img
            key={item.title}
            src={item.ambient}
            alt=""
            loading="lazy"
            className={`absolute inset-0 h-full w-full scale-125 object-cover blur-[60px] transition-opacity duration-[1400ms] ${index === active ? 'opacity-35' : 'opacity-0'}`}
          />
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#2b1708,transparent_30%,transparent_70%,#2b1708)]" />
      </div>

      <div className="px-10 max-[620px]:px-4">
        <SectionHeading kicker={kicker} title={title}>{intro}</SectionHeading>
      </div>

      <div
        ref={stageRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`relative mx-auto w-full cursor-grab touch-pan-y select-none outline-none [perspective:1400px] [perspective-origin:50%_40%] active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-[#d6ae67]/50 ${stageClass}`}
      >
        {items.map((item, index) => (
          <div
            key={item.title}
            ref={(element) => { slidesRef.current[index] = element }}
            data-index={index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}: ${item.title}`}
            aria-hidden={index !== active}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d] will-change-transform ${slideClass}`}
          >
            <div className={`relative overflow-hidden rounded-[6px] border border-[#965d19] bg-[#170b04] shadow-[0_30px_70px_rgb(0_0_0/0.6)] [-webkit-box-reflect:below_8px_linear-gradient(transparent_72%,rgb(0_0_0/0.22))] ${frameClass}`}>
              {renderMedia(item, index)}
              <div className="pointer-events-none absolute inset-2.5 border border-[#d6ae67]/35" />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(13_7_3/0.55),transparent_40%)]" />
              <div className="about-slide-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 opacity-0 bg-[linear-gradient(90deg,transparent,rgb(255_236_200/0.22),transparent)]" />
              <span className="absolute right-4 top-3 font-cinzel text-[13px] tracking-[.3em] text-[#f4ddbe]/80">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col items-center px-6 text-center">
        <div className="about-caption" aria-live={autoplay ? 'off' : 'polite'}>
          <h3 className={`${gilded} m-0 font-cinzel text-[clamp(26px,3.6vw,48px)] font-bold tracking-[.06em]`}>{current.title}</h3>
          <p className="mx-auto mb-0 mt-2 max-w-[560px] text-[clamp(14px,1.4vw,19px)] italic text-[#c9aa7c]">{current.line}</p>
        </div>

        <div className="mt-8 flex items-center gap-6 max-[620px]:gap-3">
          <button type="button" onClick={() => go(-1)} aria-label={`Previous ${noun}`} className={`${brassButton} grid h-12 w-12 place-items-center rounded-full max-[620px]:h-10 max-[620px]:w-10`}>
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          {count > MAX_DOTS ? (
            <div className="flex min-w-[120px] flex-col items-center gap-2">
              <span className="font-cinzel text-[15px] tracking-[.3em] text-[#d6ae67]" aria-live="off">
                {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
              <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-[#d6ae67]/25" aria-hidden="true">
                <span className="about-dot-fill absolute inset-0 origin-left bg-[#f5cf6e]" />
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 max-[620px]:gap-1.5">
              {items.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => go(wrap(index - active, count))}
                  aria-label={`Show ${item.title}`}
                  aria-current={index === active}
                  className={`relative h-2 cursor-pointer overflow-hidden rounded-full border-0 p-0 transition-[width,background-color] duration-500 ${index === active ? 'w-12 bg-[#d6ae67]/25 max-[620px]:w-8' : 'w-2 bg-[#d6ae67]/40 hover:bg-[#d6ae67]'}`}
                >
                  {/* Fills over one autoplay interval; solid while paused */}
                  {index === active && <span className="about-dot-fill absolute inset-0 origin-left bg-[#f5cf6e]" />}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={() => go(1)} aria-label={`Next ${noun}`} className={`${brassButton} grid h-12 w-12 place-items-center rounded-full max-[620px]:h-10 max-[620px]:w-10`}>
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}
