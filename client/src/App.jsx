import M1A from './minigames/M1A.jsx'
import M1b from './minigames/M1b.jsx'
import M3 from './minigames/M3.jsx'
import M4A from './minigames/M4A.jsx'
import M4c from './minigames/M4c.jsx'
import M5 from './minigames/M5.jsx'
import M13 from './minigames/M13.jsx'
import WhirlpoolGame from './minigames/M4B.jsx'

import Home from './pages/Home.jsx'
import ContactUs from './pages/contactus.jsx'
import Rules from './pages/Rules.jsx'
import M17B from './minigames/M17B.jsx'

function App() {
  // Get the current URL
  const path = window.location.pathname
    .replace(/\/+$/, '')
    .toLowerCase()

  console.log('Current path:', path)

  // =====================================================
  // MINIGAMES
  // =====================================================

  if (path === '/m1a') {
    return <M1A />
  }

  if (path === '/m1b') {
    return <M1b />
  }

  if (path === '/m3') {
    return <M3 />
  }

  if (path === '/m4a') {
    return <M4A />
  }

  if (path === '/m4c') {
    return <M4c />
  }

  if (path === '/m5') {
    return <M5 />
  }

  if (path === '/m13') {
    return <M13 />
  }

  if (path === '/m17b') {
    return <M17B />
  }

  if (path === '/whirlpool') {
    return <WhirlpoolGame />
  }


  // =====================================================
  // OTHER PAGES
  // =====================================================

  if (path === '/contact') {
    return <ContactUs />
  }

  if (path === '/rules') {
    return <Rules />
  }

  // =====================================================
  // DEFAULT HOME PAGE
  // =====================================================

  return <Home />
}

export default App