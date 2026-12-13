import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.jsx'
import { initCursor } from './cursor.js'

initCursor()

createRoot(document.getElementById('root')).render(<App />)
