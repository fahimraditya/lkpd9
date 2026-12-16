import { createRoot } from 'react-dom/client'
import { App } from './App'
import { LangProvider } from './lib/lang'
import './style.css'

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <LangProvider>
    <App />
  </LangProvider>,
)