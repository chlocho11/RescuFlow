import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import RoleSelection from './features/auth/RoleSelection'
import PhoneAuth from './features/auth/PhoneAuth'
import type { UserRole } from './features/auth/roles'
import CitizenHome from './features/citizen/CitizenHome'
import CitizenMap from './features/citizen/CitizenMap'
import SosForm from './features/citizen/SosForm'
import SosLanding from './features/citizen/SosLanding'
import RequestPreview from './features/citizen/RequestPreview'
import type { SosPreview } from './features/citizen/sosPreview'
import VolunteerHome from './features/volunteer/VolunteerHome'
import VolunteerApplication from './features/volunteer/VolunteerApplication'
import ApplicationStatus from './features/volunteer/ApplicationStatus'
import type { DemoApproval } from './features/volunteer/demoApproval'
import Page from './shared/Page'
import DemoAccess from './shared/DemoAccess'
import UnavailablePage from './shared/UnavailablePage'

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const [demoRole, setDemoRole] = useState<UserRole | null>(null)
  const [request, setRequest] = useState<SosPreview | null>(null)
  const [approval, setApproval] = useState<DemoApproval>('not-submitted')

  useEffect(() => {
    document.title = 'RescuFlow'
    document.querySelector<HTMLElement>('#main')?.focus()
    window.scrollTo(0, 0)
  }, [location.pathname])

  function previewRequest(value: SosPreview) {
    setRequest(value)
    navigate('/citizen/request')
  }

  function previewApplication() {
    setApproval('pending')
    setDemoRole(null)
    navigate('/volunteer/login')
  }

  // UI preview only: login represents an approved user; signup starts a new application.
  function previewVolunteerLogin(role: UserRole, mode: 'login' | 'signup') {
    setDemoRole(role)
    setApproval(mode === 'login' ? 'approved' : 'not-submitted')
  }

  return (
    <Routes>
      <Route path="/" element={<RoleSelection />} />
      <Route path="/citizen/login" element={<PhoneAuth key="citizen" role="citizen" onVerified={setDemoRole} />} />
      <Route path="/volunteer/login" element={<PhoneAuth key="volunteer" role="volunteer" volunteerStatus={approval} assumeApprovedLogin onVerified={previewVolunteerLogin} />} />
      <Route element={<DemoAccess role="citizen" activeRole={demoRole} />}>
        <Route path="/citizen/home" element={<CitizenHome hasRequest={request !== null} />} />
        <Route path="/citizen/sos" element={<SosLanding />} />
        <Route path="/citizen/sos/request" element={<SosForm onPreview={previewRequest} />} />
        <Route path="/citizen/request" element={<RequestPreview request={request} />} />
        <Route path="/citizen/map" element={<CitizenMap />} />
        <Route path="/citizen/account" element={<UnavailablePage role="citizen" title="Account preview unavailable" />} />
      </Route>
      <Route element={<DemoAccess role="volunteer" activeRole={demoRole} />}>
        <Route path="/volunteer/application-status" element={approval === 'approved' ? <Navigate to="/volunteer/home" replace /> : approval === 'not-submitted' ? <Navigate to="/volunteer/apply" replace /> : <ApplicationStatus status={approval} />} />
        <Route path="/volunteer/apply" element={approval === 'pending' || approval === 'rejected' ? <Navigate to="/volunteer/application-status" replace /> : <VolunteerApplication onPreview={previewApplication} />} />
        <Route element={approval === 'approved' ? <Outlet /> : <Navigate to="/volunteer/application-status" replace />}>
        <Route path="/volunteer/home" element={<VolunteerHome status={approval} onScenarioChange={setApproval} />} />
        <Route path="/volunteer/map" element={<UnavailablePage role="volunteer" title="Map preview unavailable" />} />
        <Route path="/volunteer/missions" element={<UnavailablePage role="volunteer" title="Mission operations unavailable" />} />
        <Route path="/volunteer/account" element={<UnavailablePage role="volunteer" title="Account preview unavailable" />} />
        </Route>
      </Route>
      <Route path="*" element={<Page><h1>Page not found</h1><p>This page is not available.</p><Link className="button primary" to="/">Choose your role</Link></Page>} />
    </Routes>
  )
}
