import M1A from './minigames/M1A.jsx'
import M5 from './minigames/M5.jsx'
import WhirlpoolGame from './minigames/WhirlpoolGame.jsx'
import VishnuSanctuaryPage from './minigames/VishnuSanctuaryPage.jsx'
import Leaderboard from './pages/Leaderboard.jsx'

function App() {
  const selectedGameRaw = new URLSearchParams(window.location.search).get('game')
  const selectedGameLower = selectedGameRaw?.toLowerCase()
  const selectedGameUpper = selectedGameRaw?.toUpperCase()

  if (selectedGameUpper === 'M1A') return <M1A />
  if (selectedGameUpper === 'M5') return <M5 />
  if (selectedGameLower === 'sanctuary') return <VishnuSanctuaryPage />
  if (selectedGameLower === 'leaderboard') return <Leaderboard />

  return <WhirlpoolGame />
}

export default App
