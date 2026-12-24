import { createRoot } from 'react-dom/client'
import './lib/fonts'
import './index.css'
import { App } from './App'
import { init } from './store'

init()
createRoot(document.getElementById('root')!).render(<App />)
