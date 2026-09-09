import WhirlpoolGame from './WhirlpoolGame.jsx'
import VishnuSanctuaryPage from './pages/VishnuSanctuaryPage.jsx'

function App() {
  const selectedGame = new URLSearchParams(window.location.search).get('game')?.toLowerCase()

  if (selectedGame === 'sanctuary') return <VishnuSanctuaryPage />

  return <WhirlpoolGame />
}

export default App
