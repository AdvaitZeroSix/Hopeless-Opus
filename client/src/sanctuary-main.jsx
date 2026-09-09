import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import VishnuSanctuaryPage from './pages/VishnuSanctuary/VishnuSanctuaryPage.jsx'

createRoot(document.getElementById('sanctuary-root')).render(
  <StrictMode>
    <VishnuSanctuaryPage />
  </StrictMode>,
)
