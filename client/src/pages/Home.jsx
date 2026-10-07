import Navbar from '../components/Navbar.jsx'
import { useRef, useState } from 'react'
import assetMap from '../story/cloudinaryAssetMap.json'
import localBackgroundVideo from '../assets/homefinal.mp4'

const backgroundVideo = assetMap['assets/homefinal.mp4'] || assetMap['homefinal.mp4'] || assetMap['assets/home-page-bg.mp4'] || localBackgroundVideo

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

      <Navbar />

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