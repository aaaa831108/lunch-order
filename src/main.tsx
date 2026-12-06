import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// 舊版曾把 Anthropic API 金鑰存在本機，現在不再使用，順手清掉
localStorage.removeItem('lunch-order-anthropic-key')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
