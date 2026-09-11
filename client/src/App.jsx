import M1A from './minigames/M1A.jsx'
import M1b from './minigames/M1b.jsx'
import M3 from './minigames/M3.jsx'
import M4A from './minigames/M4A.jsx'
import M4c from './minigames/M4c.jsx'
import M5 from './minigames/M5.jsx'
import WhirlpoolGame from './minigames/WhirlpoolGame.jsx'
import Leaderboard from './pages/Leaderboard.jsx'
import Home from './pages/Home.jsx'
import ContactUs from './pages/contactus.jsx'
import Rules from './pages/Rules.jsx'

function App() {
  const path = window.location.pathname.toLowerCase()
  const selectedGameRaw = new URLSearchParams(window.location.search).get('game')
  const selectedGameLower = selectedGameRaw?.toLowerCase()
  const selectedGameUpper = selectedGameRaw?.toUpperCase()

  if (path === '/m1a') return <M1A />
  if (path === '/m1b') return <M1b />
  if (path === '/m3') return <M3 />
  if (path === '/m4a' || path === '/sanctuary') return <M4A />
  if (path === '/m4c') return <M4c />
  if (path === '/m5') return <M5 />
  if (path === '/whirlpool') return <WhirlpoolGame />
  if (path === '/leaderboard') return <Leaderboard />
  if (path === '/contactus') return <ContactUs />
  if (path === '/rules') return <Rules />

  if (selectedGameUpper === 'M1A') return <M1A />
  if (selectedGameUpper === 'M1B') return <M1b />
  if (selectedGameUpper === 'M3') return <M3 />
  if (selectedGameUpper === 'M4A') return <M4A />
  if (selectedGameUpper === 'M4C') return <M4c />
  if (selectedGameUpper === 'M5') return <M5 />
  if (selectedGameLower === 'leaderboard') return <Leaderboard />
  if (selectedGameLower === 'sanctuary') return <M4A />
  if (selectedGameLower === 'whirlpool') return <WhirlpoolGame />

  return <Home />
}

export default App