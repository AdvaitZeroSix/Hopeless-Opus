import { useState } from 'react'
import VishnuSanctuaryPage from './pages/VishnuSanctuaryPage.jsx'

export default function App() {
  const [gameStarted, setGameStarted] = useState(false)

  if (gameStarted) return <VishnuSanctuaryPage />

  return <button type="button" onClick={() => setGameStarted(true)}>Start game</button>
}
