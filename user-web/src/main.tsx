import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import UserApp from './experience/UserApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter><UserApp /></BrowserRouter>
  </StrictMode>,
)
