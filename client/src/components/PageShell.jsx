import Navbar from './Navbar.jsx'
import assetMap from '../story/cloudinaryAssetMap.json'

const backgroundVideo = assetMap['assets/home-page-bg.mp4']

// Same antique gold as the home page title (solid, carved shadow, black outline)
const goldTextOutlined = 'text-[#e8c877] [text-shadow:0_2px_0_rgb(0_0_0/0.55),0_0_36px_rgb(255_154_61/0.22)] [-webkit-text-stroke:2px_black] [paint-order:stroke_fill]'

// Brass frame corners, matching the home hero
const corners = [
  'left-1.5 top-1.5 border-l-2 border-t-2 max-[780px]:left-1 max-[780px]:top-1',
  'right-1.5 top-1.5 border-r-2 border-t-2 max-[780px]:right-1 max-[780px]:top-1',
  'bottom-1.5 left-1.5 border-b-2 border-l-2 max-[780px]:bottom-1 max-[780px]:left-1',
  'bottom-1.5 right-1.5 border-b-2 border-r-2 max-[780px]:bottom-1 max-[780px]:right-1',
]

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

// Translucent dark box with a thin gold border (same as the home page boxes)
export const glassBox = 'rounded-[6px] border border-[#d6ae67]/45 bg-[#0d0703]/55 shadow-[0_8px_24px_rgb(0_0_0/0.35)] backdrop-blur-[3px]'

/**
 * Page frame shared by the Rules and Contact pages: looping video, brass corners,
 * navbar and a home-style title block (kicker, big gold title, ornament, intro).
 */
export default function PageShell({ kicker, title, intro, compact = false, children }) {
  return (
    <div className="relative isolate min-h-screen w-full overflow-hidden bg-[#17100b] font-cinzel">
      <video
        className="absolute inset-0 z-[-3] h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src={backgroundVideo} type="video/mp4" />
      </video>
      <div
        className="pointer-events-none absolute inset-0 z-[-2] h-full w-full bg-[linear-gradient(90deg,rgba(17,9,5,0.56)_0%,rgba(28,15,7,0.18)_48%,rgba(14,8,4,0.45)_100%),linear-gradient(0deg,rgba(19,10,5,0.35),transparent_38%)]"
        aria-hidden="true"
      />
      {corners.map((position) => (
        <span key={position} aria-hidden="true" className={`pointer-events-none absolute z-10 h-16 w-16 border-[#d6ae67]/70 max-[620px]:h-9 max-[620px]:w-9 ${position}`} />
      ))}

      <div className="relative z-20">
        <Navbar />
      </div>

      <main className={`relative z-10 mx-auto w-full max-w-[1200px] px-[clamp(24px,5vw,72px)] ${compact ? 'pb-6 pt-4' : 'pb-24 pt-10'}`}>
        <header className={`rounded-[6px] bg-black/45 shadow-[0_0_60px_rgb(0_0_0/0.35)] backdrop-blur-[2px] max-[780px]:text-center ${compact ? 'px-[clamp(24px,3vw,44px)] py-5' : 'px-[clamp(28px,4vw,64px)] py-[clamp(26px,3.4vw,52px)]'}`}>
          {kicker && <p className={`m-0 text-[13px] uppercase tracking-[.42em] text-[#d6ae67] max-[620px]:text-[10px] max-[620px]:tracking-[.3em] ${compact ? 'mb-2' : 'mb-4'}`}>{kicker}</p>}
          <h1 className={`${goldTextOutlined} m-0 font-bold leading-[0.95] tracking-[.02em] ${compact ? 'text-[clamp(32px,4vw,54px)]' : 'text-[clamp(44px,6.8vw,104px)]'}`}>{title}</h1>
          <Ornament className={`max-[780px]:mx-auto ${compact ? '!mt-3' : ''}`} />
          {intro && (
            <p className={`m-0 max-w-[760px] text-[clamp(14px,1.2vw,18px)] ${compact ? 'mt-3 leading-[1.6]' : 'mt-7 leading-[1.8]'} text-[#f4ead8] [text-shadow:0_1px_2px_rgb(0_0_0),0_2px_16px_rgb(0_0_0/0.9)] max-[780px]:mx-auto`}>
              {intro}
            </p>
          )}
        </header>

        {children}
      </main>
    </div>
  )
}
