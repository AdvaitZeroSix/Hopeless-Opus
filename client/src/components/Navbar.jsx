import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import assetMap from '../story/cloudinaryAssetMap.json'
import { logout } from '../lib/api'
import SiteMusic from './SiteMusic.jsx'
import loginBtn from '../assets/website/login-button.webp'
import playBtn from '../assets/website/play-button.webp'

const logoImage = assetMap['assets/HO logo Background Removed.png']
const NAVBAR_SCROLL_THRESHOLD = 126

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function Navbar() {
  const [user,setUser] = useState(() => {
    try {
      return localStorage.getItem('token') ? readStoredUser() : null
    } catch {
      return null
    }
  })

  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(() => window.scrollY > NAVBAR_SCROLL_THRESHOLD)
  const navSlotRef = useRef(null)
  const navRef = useRef(null)

  useLayoutEffect(() => {
    const slot = navSlotRef.current
    const nav = navRef.current
    if (!slot || !nav) return

    nav.style.fontFamily = window.getComputedStyle(slot).fontFamily

    const updatePinnedState = () => {
      const top = slot.getBoundingClientRect().top
      nav.style.top = `${Math.max(0, top)}px`
      setIsScrolled(window.scrollY > NAVBAR_SCROLL_THRESHOLD)
    }

    updatePinnedState()
    document.addEventListener('scroll', updatePinnedState, { passive: true, capture: true })
    window.addEventListener('resize', updatePinnedState)
    return () => {
      document.removeEventListener('scroll', updatePinnedState, true)
      window.removeEventListener('resize', updatePinnedState)
    }
  }, [])

  async function handleLogout() {
    await logout()
    setUser(null)
    window.location.href = '/'
  }

  const initial = (user?.teamLeader?.name || user?.teamId || 'U').trim().charAt(0).toUpperCase()


  const navElement = (
    <nav
      ref={navRef}
      className={`pointer-events-auto fixed inset-x-0 top-0 z-[100] flex min-h-[63px] items-center gap-5 box-border px-[22px] pt-[10px] uppercase transition-[background-color,backdrop-filter] duration-300 ease-in-out ${isScrolled ? 'bg-[#1b0d04]/35 backdrop-blur-[3px]' : ''} max-[900px]:gap-[10px] max-[900px]:px-[13px] max-[900px]:pt-2 max-[420px]:px-2`}
      aria-label="Primary navigation"
    >
      {/* Logo */}
      <a
        className="relative block h-[52px] w-[58px] shrink-0 overflow-hidden rounded-[6px] no-underline max-[780px]:h-[47px] max-[780px]:w-[46px]"
        href="/"
        aria-label="Hopeless Opus home"
      >
        <img
          src={logoImage}
          alt="Hopeless Opus logo"
          className="h-full w-full object-contain"
        />
      </a>

      <div className="hidden w-[min(55vw,700px)] items-center justify-between gap-[clamp(5px,0.8vw,13px)] whitespace-nowrap min-[901px]:flex">
        {/* ABOUT */}
        <a
          className="text-[clamp(12px,1.25vw,18px)] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors duration-200 hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none max-[780px]:text-[13px]"
          href="/about"
        >
          About
        </a>

        <b className="text-[9px] text-[#ae7125] [text-shadow:0_0_5px_#ffd47499] max-[780px]:hidden">
          ✦
        </b>

        {/* RULES */}
        <a
          className="text-[clamp(12px,1.25vw,18px)] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors duration-200 hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none max-[780px]:text-[13px]"
          href="/rules"
        >
          Rules
        </a>

        <b className="text-[9px] text-[#ae7125] [text-shadow:0_0_5px_#ffd47499] max-[780px]:hidden">
          ✦
        </b>

        {/* CONTACT */}
        <a
          className="text-[clamp(12px,1.25vw,18px)] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors duration-200 hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none max-[780px]:text-[13px]"
          href="/contact"
        >
          Contact Us
        </a>

        <b className="text-[9px] text-[#ae7125] [text-shadow:0_0_5px_#ffd47499] max-[780px]:hidden">
          ✦
        </b>

        {/* LEADERBOARD */}
        <a
          className="text-[clamp(12px,1.25vw,18px)] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors duration-200 hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none max-[780px]:text-[13px]"
          href="/leaderboard"
        >
          Leaderboard
        </a>

        <b className="text-[9px] text-[#ae7125] [text-shadow:0_0_5px_#ffd47499] max-[780px]:hidden">
          ✦
        </b>

        {/* PLAY */}
        <a
          className="block shrink-0 transition-[filter,transform] duration-200 hover:brightness-[1.15] hover:-translate-y-px focus-visible:brightness-[1.15] focus-visible:-translate-y-px focus-visible:outline-none"
          href={user ? '/play' : '/login'}
          aria-label={user ? 'Play — resume the story where you left off' : 'Play — log in to start the story'}
        >
          <img
            src={playBtn}
            alt=""
            draggable={false}
            className="h-[36px] w-auto object-contain max-[780px]:h-[26px]"
          />
        </a>
      </div>

      <div className="ml-auto flex items-center gap-2">
      <button
        type="button"
        onClick={() => {
          setMobileMenuOpen((open) => !open)
          setShowProfileMenu(false)
        }}
        className="hidden h-10 w-10 shrink-0 cursor-pointer place-items-center border-0 bg-transparent text-[#fff9ee] [text-shadow:1px_2px_3px_#281408] transition-colors hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none max-[900px]:grid max-[420px]:h-9 max-[420px]:w-9"
        aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={mobileMenuOpen}
        aria-controls="mobile-primary-navigation"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {mobileMenuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>

      {user ? (
      /* PROFILE with dropdown */
      <div className="relative">
        <button
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] text-[22px] font-bold leading-none text-[#e8b65c] [outline:1px_solid_#351b08] [text-shadow:1px_2px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,transform] duration-200 hover:brightness-[1.18] hover:-translate-y-px focus-visible:brightness-[1.18] focus-visible:-translate-y-px focus-visible:[outline:1px_solid_#e5ad4c] max-[780px]:h-[42px] max-[780px]:w-[42px] max-[780px]:text-[16px] cursor-pointer"
          aria-label="Profile menu"
        >
          {initial}
        </button>
        
        {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-[#351d0f] border-2 border-[#965d19] shadow-[0_8px_24px_rgba(0,0,0,0.4)] rounded-[6px] overflow-hidden z-50">
                <a
                  href="/profile"
                  className="block px-4 py-3 text-[#f4dfc2] hover:bg-[#5b3211] transition-colors duration-150 no-underline"
                >
                  View Profile
                </a>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-[#f4dfc2] hover:bg-[#5b3211] transition-colors duration-150 border-0 bg-transparent cursor-pointer"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (

        /* LOGIN */
        <a
          className="ml-auto block shrink-0 transition-[filter,transform] duration-200 hover:brightness-[1.15] hover:-translate-y-px focus-visible:brightness-[1.15] focus-visible:-translate-y-px focus-visible:outline-none"
          href="/login"
          aria-label="Login"
        >
          <img
            src={loginBtn}
            alt=""
            draggable={false}
            className="h-[40px] w-auto object-contain max-[780px]:h-[28px]"
          />
        </a>
      )}
      </div>

      <div
        id="mobile-primary-navigation"
        className={`${mobileMenuOpen ? 'flex' : 'hidden'} absolute right-2 top-full z-50 max-h-[calc(100svh-63px)] w-[min(240px,calc(100vw-16px))] flex-col items-center gap-4 overflow-y-auto px-5 py-4 transition-[background-color,backdrop-filter] duration-300 ease-in-out ${isScrolled ? 'bg-[#1b0d04]/75 backdrop-blur-[3px]' : ''} max-[420px]:right-1 min-[901px]:hidden`}
      >
        <a className="text-[14px] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none" href="/about" onClick={() => setMobileMenuOpen(false)}>About</a>
        <a className="text-[14px] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none" href="/rules" onClick={() => setMobileMenuOpen(false)}>Rules</a>
        <a className="text-[14px] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none" href="/contact" onClick={() => setMobileMenuOpen(false)}>Contact Us</a>
        <a className="text-[14px] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none" href="/leaderboard" onClick={() => setMobileMenuOpen(false)}>Leaderboard</a>
        <a className="text-[14px] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none" href={user ? '/play' : '/login'} aria-label={user ? 'Play — resume the story where you left off' : 'Play — log in to start the story'} onClick={() => setMobileMenuOpen(false)}>Play</a>
      </div>
    </nav>
  )

  return (
    <>
    <div ref={navSlotRef} className="pointer-events-none relative h-[63px] w-full" aria-hidden="true" />
    {createPortal(navElement, document.body)}
    {/* Background music lives with the navbar so every page that has one plays it */}
    <SiteMusic />
    </>
  )
}

export default Navbar
