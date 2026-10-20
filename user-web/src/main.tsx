import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router"
import UserApp from "./app/UserApp"





createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter><UserApp /></BrowserRouter>
  </StrictMode>,
)

import "./styles/user.css"
