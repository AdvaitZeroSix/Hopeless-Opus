import { gilded } from './ui.js'

// Kicker + gilded title + ornament rule. The `about-reveal` children are
// animated by the page-level scroll reveal in AboutUs.jsx.
export default function SectionHeading({ kicker, title, children, align = 'center' }) {
  const centered = align === 'center'
  return (
    <header className={`about-reveal mb-14 max-[620px]:mb-9 ${centered ? 'text-center' : ''}`}>
      {kicker && (
        <p className="m-0 mb-4 text-[13px] uppercase tracking-[.42em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.3em]">
          {kicker}
        </p>
      )}
      <h2 className={`${gilded} m-0 font-cinzel text-[clamp(32px,5vw,64px)] font-bold leading-[1.05] tracking-[.04em]`}>
        {title}
      </h2>
      <Ornament className={centered ? 'mx-auto' : ''} />
      {children && (
        <p className={`mb-0 mt-6 max-w-[760px] text-[clamp(15px,1.6vw,22px)] leading-[1.5] text-[#c9aa7c] ${centered ? 'mx-auto' : ''}`}>
          {children}
        </p>
      )}
    </header>
  )
}

export function Ornament({ className = '' }) {
  return (
    <svg viewBox="0 0 240 24" className={`about-ornament mt-5 block h-6 w-[240px] max-w-full text-[#d6ae67] ${className}`} aria-hidden="true">
      <path className="about-draw" d="M4 12 H96" fill="none" stroke="currentColor" strokeWidth="1" />
      <path className="about-draw" d="M144 12 H236" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M120 2 L130 12 L120 22 L110 12 Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="120" cy="12" r="2.6" fill="currentColor" />
      <circle cx="102" cy="12" r="1.6" fill="currentColor" />
      <circle cx="138" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}
