import { Link } from 'react-router'
import { ArrowLeft, Bell, MapPin, Waves } from 'lucide-react'
import type { ReactNode } from 'react'
import type { UserRole } from '../features/auth/roles'

export default function Page({ children, role, backTo, navigation, layout = 'standard' }: {
  children: ReactNode
  role?: UserRole
  backTo?: string
  navigation?: ReactNode
  layout?: 'standard' | 'auth' | 'welcome' | 'home' | 'citizen-home' | 'form' | 'detail'
}) {
  const home = layout === 'home' || layout === 'citizen-home'

  return (
    <div className={`page ${role ?? ''} ${navigation ? 'operational' : ''} layout-${layout}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="page-header">
        {backTo && (
          <Link className="icon-button back-button" to={backTo} aria-label="Back">
            <ArrowLeft aria-hidden="true" />
          </Link>
        )}
        {home ? (
          <>
            <Link className="location-header" to="/" aria-label="RescuFlow role selection">
              <MapPin aria-hidden="true" />
              <span><small>Example location</small><strong>Subang Jaya, Selangor</strong></span>
            </Link>
            <span className="role-label">{role === 'citizen' ? 'Citizen' : 'Volunteer'} mode</span>
            {layout === 'citizen-home' && <a href="#updates" className="icon-button" aria-label="View flood updates"><Bell aria-hidden="true" /></a>}
          </>
        ) : (
          <Link className="brand" to="/" aria-label="RescuFlow role selection">
            <Waves aria-hidden="true" /><span>RescuFlow</span>
          </Link>
        )}
        {!home && role && <span className="role-label">{role === 'citizen' ? 'Citizen' : 'Volunteer'}</span>}
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      {navigation}
    </div>
  )
}
