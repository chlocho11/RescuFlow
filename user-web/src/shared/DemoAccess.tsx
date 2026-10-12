import { Link, Outlet } from 'react-router'
import Page from './Page'
import type { UserRole } from '../features/auth/roles'

// This local gate demonstrates navigation only. It is not authentication.
export default function DemoAccess({ role, activeRole }: {
  role: UserRole
  activeRole: UserRole | null
}) {
  if (activeRole !== role) {
    return (
      <Page role={role} backTo="/">
        <h1>Start with the phone preview</h1>
        <p>No demo session exists for this role. Real access will be enforced by Firebase and approved profiles.</p>
        <Link className="button primary" to={`/${role}/login`}>Start phone preview</Link>
      </Page>
    )
  }
  return <Outlet />
}
