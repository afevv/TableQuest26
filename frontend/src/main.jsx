import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.jsx'
import GameConfigProvider from './components/GameConfigProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <GameConfigProvider>
        <App />
      </GameConfigProvider>
    </BrowserRouter>
  </StrictMode>,
)
