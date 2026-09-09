import backgroundVideo from '../assets/home-page-bg.mp4'
import { useRef, useState } from 'react'

function Home() {
  const videoRef = useRef(null)
  const [muted, setMuted] = useState(true)

  // ponytail: browsers block audio until a user gesture — this button is that gesture
  const toggleSound = () => {
    const video = videoRef.current
    if (!video) return
    const next = !muted
    video.muted = next
    video.volume = 1
    if (!next) void video.play()
    setMuted(next)
  }

  return <main className="home-page" id="home">
    <style>{`
      #root { width: 100%; max-width: none; min-height: 100svh; margin: 0; border: 0; }
      .home-page { position: relative; isolation: isolate; width: 100%; min-height: 100svh; overflow: hidden; box-sizing: border-box; color: #fff7e8; font-family: Georgia, 'Times New Roman', serif; text-align: left; background: #17100b; }
      .home-page__video, .home-page__shade { position: absolute; inset: 0; width: 100%; height: 100%; }
      .home-page__video { z-index: -3; object-fit: cover; object-position: center; }
      .home-page__shade { z-index: -2; pointer-events: none; background: linear-gradient(90deg, rgba(17, 9, 5, .56) 0%, rgba(28, 15, 7, .11) 48%, rgba(14, 8, 4, .38) 100%), linear-gradient(0deg, rgba(19, 10, 5, .28), transparent 38%); }
      .home-page__frame { position: absolute; z-index: -1; inset: 2px; pointer-events: none; border: 1px solid rgba(187, 135, 54, .78); box-shadow: inset 0 0 0 3px rgba(38, 19, 8, .48), inset 0 0 0 4px rgba(205, 153, 67, .35); }
      .home-page__nav { display: flex; align-items: center; gap: 20px; padding: 10px 22px 0; min-height: 63px; box-sizing: border-box; text-transform: uppercase; }
      .home-page__mark { position: relative; display: block; width: 58px; height: 52px; color: #bc7d25; font-weight: 700; font-size: 45px; line-height: 43px; text-decoration: none; text-shadow: 2px 2px 0 #2b1607, 0 0 6px #f4ba4b66; }
      .home-page__mark span { position: relative; z-index: 1; }
      .home-page__mark i { position: absolute; top: 5px; left: 26px; color: #8b5618; font-size: 37px; font-style: normal; transform: rotate(-21deg); }
      .home-page__links { display: flex; align-items: center; width: min(47vw, 600px); justify-content: space-between; gap: clamp(5px, .8vw, 13px); white-space: nowrap; }
      .home-page__links a { color: #fff9ee; font-size: clamp(12px, 1.25vw, 18px); line-height: 1; text-decoration: none; text-shadow: 1px 2px 3px #281408; transition: color .18s ease; }
      .home-page__links a:hover, .home-page__links a:focus-visible { color: #e7ba67; outline: none; }
      .home-page__links b { color: #ae7125; font-size: 9px; text-shadow: 0 0 5px #ffd47499; }
      .home-page__login { margin-left: auto; min-width: 143px; box-sizing: border-box; padding: 10px 18px 12px; border: 2px solid #965d19; outline: 1px solid #351b08; background: linear-gradient(135deg, #1d0f06, #5b3211 48%, #170b04); box-shadow: inset 0 0 0 2px #ab6d22, inset 0 0 14px #050201, 0 2px 8px #160901; color: #e8b65c; font-size: 22px; line-height: 1; text-align: center; text-decoration: none; text-shadow: 1px 2px #1b0b03; transition: filter .18s ease, transform .18s ease; }
      .home-page__login:hover, .home-page__login:focus-visible { filter: brightness(1.18); transform: translateY(-1px); outline: 1px solid #e5ad4c; }
      .home-page__sound { position: absolute; right: 16px; bottom: 16px; z-index: 1; padding: 9px 15px; border: 2px solid #965d19; outline: 1px solid #351b08; background: linear-gradient(135deg, #1d0f06, #5b3211 48%, #170b04); box-shadow: inset 0 0 0 2px #ab6d22, 0 2px 8px #160901; color: #e8b65c; font-family: inherit; font-size: 15px; cursor: pointer; text-shadow: 1px 1px #1b0b03; transition: filter .18s ease; }
      .home-page__sound:hover, .home-page__sound:focus-visible { filter: brightness(1.18); outline: 1px solid #e5ad4c; }
      .home-page__hero { position: absolute; left: clamp(42px, 5.2vw, 63px); top: 45.4%; width: min(760px, calc(100% - 86px)); transform: translateY(-50%); }
      .home-page__hero h1 { margin: 0 0 36px; color: #fff4de; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(45px, 5.25vw, 70px); font-weight: 500; line-height: .95; letter-spacing: .018em; text-transform: uppercase; text-shadow: 2px 3px 5px rgba(45, 20, 7, .5); }
      .home-page__copy { width: min(700px, 100%); box-sizing: border-box; padding: 38px 29px; background: linear-gradient(90deg, rgba(47, 25, 13, .76), rgba(94, 61, 33, .62)); box-shadow: inset 0 0 24px rgba(220, 173, 103, .14); backdrop-filter: blur(2px); }
      .home-page__copy p { margin: 0; color: #fff0db; font-size: clamp(16px, 1.54vw, 21px); font-weight: 500; line-height: 2.08; text-transform: uppercase; text-shadow: 1px 1px 2px #301608; }
      @media (max-width: 780px) { .home-page__nav { gap: 10px; padding: 8px 13px 0; } .home-page__mark { width: 46px; height: 47px; font-size: 40px; line-height: 40px; } .home-page__mark i { left: 23px; font-size: 32px; } .home-page__links { gap: 7px; overflow: hidden; } .home-page__links b { display: none; } .home-page__links a { font-size: 13px; } .home-page__login { min-width: 76px; padding: 8px 8px; font-size: 14px; } .home-page__hero { top: 51%; left: 27px; width: calc(100% - 54px); } .home-page__hero h1 { margin-bottom: 24px; } .home-page__copy { padding: 22px 18px; } .home-page__copy p { line-height: 1.8; } }
    `}</style>
    <video ref={videoRef} className="home-page__video" autoPlay muted loop playsInline aria-hidden="true">
      <source src={backgroundVideo} type="video/mp4" />
    </video>
    <button type="button" className="home-page__sound" onClick={toggleSound} aria-pressed={!muted}>
      {muted ? '🔇 Sound off' : '🔊 Sound on'}
    </button>
    <div className="home-page__shade" aria-hidden="true" />
    <div className="home-page__frame" aria-hidden="true" />

    <nav className="home-page__nav" aria-label="Primary navigation">
      <a className="home-page__mark" href="#home" aria-label="Hopeless Opus home"><span>H</span><i>O</i></a>
      <div className="home-page__links">
        <a href="#home">Home</a><b>✦</b><a href="#about">About</a><b>✦</b><a href="#rules">Rules</a><b>✦</b><a href="#contact">Contact Us</a><b>✦</b><a href="#leaderboard">Leaderboard</a>
      </div>
      <a className="home-page__login" href="#login">Login</a>
    </nav>

    <section className="home-page__hero" aria-labelledby="home-title">
      <h1 id="home-title">Hopeless Opus</h1>
      <div className="home-page__copy">
        <p>Descend into the depths of consciousness where ancient archetypes awaken in the shadows of your mind. Navigate the labyrinth of dreams and face the inevitable darkness that lies within.</p>
      </div>
    </section>
  </main>
}

export default Home
