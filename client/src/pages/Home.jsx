import backgroundVideo from '../assets/home-page-bg.mp4'
import { useRef, useState } from 'react'

function Home() {
  const videoRef = useRef(null)
  const [muted, setMuted] = useState(true)

  const toggleSound = () => {
    const video = videoRef.current
    if (!video) return

    const next = !muted
    video.muted = next
    video.volume = 1

    if (!next) void video.play()

    setMuted(next)
  }

  return (
    <main
      className="relative isolate min-h-screen w-full overflow-hidden bg-[#17100b] text-left text-[#fff7e8] [font-family:Georgia,'Times_New_Roman',serif]"
      id="home"
    >
      <video
        ref={videoRef}
        className="absolute inset-0 z-[-3] h-full w-full object-cover object-center"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      >
        <source src={backgroundVideo} type="video/mp4" />
      </video>

      <button
        type="button"
        className="absolute bottom-4 right-4 z-[1] border-2 border-[#965d19] bg-[linear-gradient(135deg,#1d0f06,#5b3211_48%,#170b04)] px-[15px] py-[9px] text-[15px] text-[#e8b65c] shadow-[inset_0_0_0_2px_#ab6d22,0_2px_8px_#160901] [outline:1px_solid_#351b08] [font-family:Georgia,'Times_New_Roman',serif] [text-shadow:1px_1px_#1b0b03] transition-[filter] duration-200 hover:brightness-[1.18] focus-visible:brightness-[1.18] focus-visible:[outline:1px_solid_#e5ad4c]"
        onClick={toggleSound}
        aria-pressed={!muted}
      >
        {muted ? '🔇 Sound off' : '🔊 Sound on'}
      </button>

      <div
        className="pointer-events-none absolute inset-0 z-[-2] h-full w-full bg-[linear-gradient(90deg,rgba(17,9,5,0.56)_0%,rgba(28,15,7,0.11)_48%,rgba(14,8,4,0.38)_100%),linear-gradient(0deg,rgba(19,10,5,0.28),transparent_38%)]"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute inset-[2px] z-[-1] border border-[#bb8736]/[0.78] shadow-[inset_0_0_0_3px_rgba(38,19,8,0.48),inset_0_0_0_4px_rgba(205,153,67,0.35)]"
        aria-hidden="true"
      />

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

      <section
        className="absolute left-[clamp(42px,5.2vw,63px)] top-[45.4%] w-[min(760px,calc(100%-86px))] -translate-y-1/2 max-[780px]:left-[27px] max-[780px]:top-[51%] max-[780px]:w-[calc(100%-54px)]"
        aria-labelledby="home-title"
      >
        <h1
          className="m-0 mb-9 text-[clamp(45px,5.25vw,70px)] font-medium leading-[0.95] tracking-[0.018em] text-[#fff4de] uppercase [font-family:Georgia,'Times_New_Roman',serif] [text-shadow:2px_3px_5px_rgba(45,20,7,0.5)] max-[780px]:mb-6"
          id="home-title"
        >
          Hopeless Opus
        </h1>

        <div className="box-border w-[min(700px,100%)] bg-[linear-gradient(90deg,rgba(47,25,13,0.76),rgba(94,61,33,0.62))] px-[29px] py-[38px] shadow-[inset_0_0_24px_rgba(220,173,103,0.14)] backdrop-blur-[2px] max-[780px]:px-[18px] max-[780px]:py-[22px]">
          <p className="m-0 text-[clamp(16px,1.54vw,21px)] font-medium uppercase leading-[2.08] text-[#fff0db] [text-shadow:1px_1px_2px_#301608] max-[780px]:leading-[1.8]">
            Descend into the depths of consciousness where ancient archetypes
            awaken in the shadows of your mind. Navigate the labyrinth of
            dreams and face the inevitable darkness that lies within.
          </p>
        </div>
      </section>
    </main>
  )
}

export default Home