function Navbar() {
  return (
    <nav
      className="relative z-0 flex min-h-[63px] items-center gap-5 box-border px-[22px] pt-[10px] uppercase max-[780px]:gap-[10px] max-[780px]:px-[13px] max-[780px]:pt-2"
      aria-label="Primary navigation"
    >
      {/* Logo */}
      <a
        className="relative block h-[52px] w-[58px] shrink-0 text-[45px] font-bold leading-[43px] text-[#bc7d25] no-underline [text-shadow:2px_2px_0_#2b1607,_0_0_6px_#f4ba4b66] max-[780px]:h-[47px] max-[780px]:w-[46px] max-[780px]:text-[40px] max-[780px]:leading-10"
        href="/"
        aria-label="Hopeless Opus home"
      >
        <span className="relative z-[1]">H</span>
        <i className="absolute left-[26px] top-[5px] text-[37px] not-italic text-[#8b5618] [transform:rotate(-21deg)] max-[780px]:left-[23px] max-[780px]:text-[32px]">
          O
        </i>
      </a>

      <div className="flex w-[min(47vw,600px)] items-center justify-between gap-[clamp(5px,0.8vw,13px)] whitespace-nowrap max-[780px]:gap-[7px] max-[780px]:overflow-hidden">
        {/* HOME */}
        <a
          className="text-[clamp(12px,1.25vw,18px)] leading-none text-[#fff9ee] no-underline [text-shadow:1px_2px_3px_#281408] transition-colors duration-200 hover:text-[#e7ba67] focus-visible:text-[#e7ba67] focus-visible:outline-none max-[780px]:text-[13px]"
          href="/"
        >
          Home
        </a>

        <b className="text-[9px] text-[#ae7125] [text-shadow:0_0_5px_#ffd47499] max-[780px]:hidden">
          ✦
        </b>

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
      </div>

      {/* LOGIN */}
      <a
        className="ml-auto min-w-[143px] border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-[18px] pb-3 pt-[10px] text-center text-[22px] leading-none text-[#e8b65c] no-underline [outline:1px_solid_#351b08] [text-shadow:1px_2px_#1b0b03] shadow-[inset_0_0_0_2px_#ab6d22,inset_0_0_14px_#050201,0_2px_8px_#160901] transition-[filter,transform] duration-200 hover:brightness-[1.18] hover:-translate-y-px focus-visible:brightness-[1.18] focus-visible:-translate-y-px focus-visible:[outline:1px_solid_#e5ad4c] max-[780px]:min-w-[76px] max-[780px]:px-2 max-[780px]:py-2 max-[780px]:text-[14px]"
        href="/login"
      >
        Login
      </a>
    </nav>
  )
}

export default Navbar
