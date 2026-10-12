import { useEffect, useState } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import RoleSelection from './features/auth/RoleSelection'
import PhoneAuth from './features/auth/PhoneAuth'
import type { UserRole } from './features/auth/roles'
import Page from './shared/Page'
import DemoAccess from './shared/DemoAccess'

export default function App() {
  const location = useLocation()
  const [demoRole, setDemoRole] = useState<UserRole | null>(null)

  useEffect(() => {
    document.title = 'RescuFlow'
    document.querySelector<HTMLElement>('#main')?.focus()
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <Routes>
      <Route path="/" element={<RoleSelection />} />
      <Route path="/citizen/login" element={<PhoneAuth key="citizen" role="citizen" onVerified={setDemoRole} />} />
      <Route path="/volunteer/login" element={<PhoneAuth key="volunteer" role="volunteer" onVerified={setDemoRole} />} />
      <Route path="/citizen/home" element={<DemoAccess role="citizen" activeRole={demoRole}><Page role="citizen" backTo="/"><h1>Citizen application preview</h1><p>No real authentication took place. Operational screens follow in the next increment.</p></Page></DemoAccess>} />
      <Route path="/volunteer/apply" element={<DemoAccess role="volunteer" activeRole={demoRole}><Page role="volunteer" backTo="/"><h1>Volunteer application preview</h1><p>Next: profile details, email and identification documents. Phone sign-in does not grant operational access.</p></Page></DemoAccess>} />
      <Route path="*" element={<Page><h1>Page not found</h1><p>This page is not available.</p><Link className="button primary" to="/">Choose your role</Link></Page>} />
    </Routes>
  )
}
