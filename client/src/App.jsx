import { Suspense } from 'react'
import { minigames } from './minigames'

const LockedVolumeGame = minigames.M02.component

function App() {
  return (
    <Suspense fallback={<main className="game-loading">Loading The Locked Volume…</main>}>
      <LockedVolumeGame />
    </Suspense>
  )
}

export default App
