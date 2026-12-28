import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { applyPrefs, readPrefs } from './lib/prefs'

// Set language, direction and theme before the first paint, so a reload in
// English/light never flashes Arabic/dark first.
document.documentElement.dataset.app = 'carpoint'
applyPrefs(readPrefs())

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
