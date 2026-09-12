import React from 'react'
import GameSlide from './components/GameSlide.jsx'
import M1A from './minigames/M1A.jsx'
import M1b from './minigames/M1b.jsx'
import M3 from './minigames/M3.jsx'
import M4c from './minigames/M4c.jsx'
import M5 from './minigames/M5.jsx'
import WhirlpoolGame from './minigames/WhirlpoolGame.jsx'
import M4A from './minigames/M4A.jsx'
import Home from './pages/Home.jsx'
import ContactUs from './pages/contactus.jsx'
import Rules from './pages/Rules.jsx'

function App() {
  const path = window.location.pathname.toLowerCase()
  const selectedGameRaw = new URLSearchParams(window.location.search).get('game')
  const selectedGameUpper = selectedGameRaw?.toUpperCase()
  const selectedGameLower = selectedGameRaw?.toLowerCase()

  // Visual Novel Play Route (Accessible via /play or /story)
  if (path === '/play' || path === '/story') return <GameSlide />

  // Minigame preview routes (both path & query param)
  if (path === '/m1a' || selectedGameUpper === 'M1A') return <M1A />
  if (path === '/m1b' || selectedGameUpper === 'M1B') return <M1b />
  if (path === '/m3' || selectedGameUpper === 'M3') return <M3 />
  if (path === '/m4a' || path === '/sanctuary' || selectedGameUpper === 'M4A') return <M4A />
  if (path === '/m4c' || selectedGameUpper === 'M4C') return <M4c />
  if (path === '/m5' || selectedGameUpper === 'M5') return <M5 />
  if (path === '/whirlpool' || selectedGameLower === 'whirlpool') return <WhirlpoolGame />

  // Static pages
  if (path === '/rules') return <Rules />
  if (path === '/contact') return <ContactUs />

  return <Home />
}

export default App