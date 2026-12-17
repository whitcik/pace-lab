import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/index.css'
import 'leaflet/dist/leaflet.css'
import './styles/base.css'
import './styles/planner.css'
import './styles/course.css'
import './styles/splits.css'
import './styles/dialogs.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
