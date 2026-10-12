import { Link } from 'react-router'
import { ArrowLeft, Waves } from 'lucide-react'
import type { ReactNode } from 'react'
import type { UserRole } from '../features/auth/roles'

export default function Page({ children, role, backTo }: {
  children: ReactNode
  role?: UserRole
  backTo?: string
}) {
  return (
    <div className={`page ${role ?? ''}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="page-header">
        {backTo && <Link className="icon-button" to={backTo} aria-label="Back"><ArrowLeft aria-hidden="true" /></Link>}
        <Link className="brand" to="/" aria-label="RescuFlow role selection">
          <Waves aria-hidden="true" /> <span>RescuFlow</span>
        </Link>
        {role && <span className="role-label">{role === 'citizen' ? 'Citizen' : 'Volunteer'}</span>}
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  )
}
