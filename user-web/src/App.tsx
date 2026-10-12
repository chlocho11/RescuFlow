import { useEffect } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import RoleSelection from './features/auth/RoleSelection'
import { roleLabels } from './features/auth/roles'
import type { UserRole } from './features/auth/roles'
import Page from './shared/Page'

function AuthenticationPlaceholder({ role }: { role: UserRole }) {
  return (
    <Page role={role} backTo="/">
      <h1>{roleLabels[role]} authentication</h1>
      <p>Phone authentication will be added in the next increment.</p>
    </Page>
  )
}

export default function App() {
  const location = useLocation()

  useEffect(() => {
    document.title = 'RescuFlow'
    document.querySelector<HTMLElement>('#main')?.focus()
    window.scrollTo?.(0, 0)
  }, [location.pathname])

  return (
    <Routes>
      <Route path="/" element={<RoleSelection />} />
      <Route path="/citizen/login" element={<AuthenticationPlaceholder role="citizen" />} />
      <Route path="/volunteer/login" element={<AuthenticationPlaceholder role="volunteer" />} />
      <Route path="*" element={<Page><h1>Page not found</h1><p>This page is not available.</p><Link className="button primary" to="/">Choose your role</Link></Page>} />
    </Routes>
  )
}
