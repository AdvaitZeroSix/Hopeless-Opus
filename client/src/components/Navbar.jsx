import { useState } from 'react'
import assetMap from '../story/cloudinaryAssetMap.json'
import { logout } from '../lib/api'

const logoImage = assetMap['assets/HO logo Background Removed.png']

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

  async function handleLogout() {
    await logout()
    setUser(null)
    window.location.href = '/'
  }

  const initial = (user?.teamLeader?.name || user?.teamId || 'U').trim().charAt(0).toUpperCase()


  return (
    <nav
      className="relative z-0 flex min-h-[63px] items-center gap-5 box-border px-[22px] pt-[10px] uppercase max-[780px]:gap-[10px] max-[780px]:px-[13px] max-[780px]:pt-2"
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

      <div className="flex w-[min(47vw,600px)] items-center justify-between gap-[clamp(5px,0.8vw,13px)] whitespace-nowrap max-[780px]:gap-[7px] max-[780px]:overflow-hidden">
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
          className="border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-[14px] pb-[7px] pt-[6px] text-[clamp(12px,1.25vw,18px)] leading-none text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,transform] duration-200 hover:brightness-[1.18] hover:-translate-y-px focus-visible:brightness-[1.18] focus-visible:-translate-y-px focus-visible:[outline:1px_solid_#e5ad4c] max-[780px]:px-2 max-[780px]:py-[6px] max-[780px]:text-[13px]"
          href={user ? '/play' : '/login'}
          aria-label={user ? 'Play — resume the story where you left off' : 'Play — log in to start the story'}
        >
          Play
        </a>
      </div>

      {user ? (
      /* PROFILE with dropdown */
      <div className="relative ml-auto">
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
          className="ml-auto min-w-[143px] border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-[18px] pb-3 pt-[10px] text-center text-[22px] leading-none text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,transform] duration-200 hover:brightness-[1.18] hover:-translate-y-px focus-visible:brightness-[1.18] focus-visible:-translate-y-px focus-visible:[outline:1px_solid_#e5ad4c] max-[780px]:min-w-[76px] max-[780px]:px-2 max-[780px]:py-2 max-[780px]:text-[14px]"
          href="/login"
        >
          Login
        </a>
      )}
    </nav>
  )
}

export default Navbar
