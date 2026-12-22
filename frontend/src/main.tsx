import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Hidden page for testing note detection: open the app with ?mic-check
const isMicCheck = new URLSearchParams(window.location.search).has('mic-check')
const Page = isMicCheck ? (await import('./components/MicCheck.tsx')).default : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
