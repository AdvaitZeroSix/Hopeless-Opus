import WhirlpoolGame from './minigames/WhirlpoolGame.jsx'
import VishnuSanctuaryPage from './minigames/VishnuSanctuaryPage.jsx'

function App() {
  const selectedGame = new URLSearchParams(window.location.search).get('game')?.toLowerCase()

  if (selectedGame === 'sanctuary') return <VishnuSanctuaryPage />

  return <WhirlpoolGame />
}

export default App
