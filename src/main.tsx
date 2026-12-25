import { createRoot } from 'react-dom/client'
import './lib/fonts'
import './index.css'
import { App } from './App'
import { init } from './store'

init()
createRoot(document.getElementById('root')!).render(<App />)

// A handle for automated checks, in development only
if (import.meta.env.DEV) import('./store').then((m) => { (window as unknown as { __store: unknown }).__store = { get: m.get, set: m.set } })
