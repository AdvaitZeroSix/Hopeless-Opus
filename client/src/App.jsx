import M1A from './minigames/M1A.jsx'
import M5 from './minigames/M5.jsx'

function App() {
  const selectedGame = new URLSearchParams(window.location.search).get('game')?.toUpperCase()

  if (selectedGame === 'M1A') return <M1A />
  if (selectedGame === 'M5') return <M5 />
}

export default App
