import M1A from './minigames/M1A.jsx'
import M5 from './minigames/M5.jsx'
import WhirlpoolGame from './minigames/WhirlpoolGame.jsx'
import M4A from './minigames/M4A.jsx'
import Home from './pages/Home.jsx'

function App() {
  const selectedGameRaw = new URLSearchParams(window.location.search).get('game')
  const selectedGameLower = selectedGameRaw?.toLowerCase()
  const selectedGameUpper = selectedGameRaw?.toUpperCase()

  if (selectedGameUpper === 'M1A') return <M1A />
  if (selectedGameUpper === 'M5') return <M5 />
  if (selectedGameUpper === 'M4A') return <M4A />
  if (selectedGameLower === 'whirlpool') return <WhirlpoolGame />

  return <Home />
}

export default App
