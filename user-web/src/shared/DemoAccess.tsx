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
        <h1>Log in to continue</h1>
        <p>Please log in with your phone number.</p>
        <Link className="button primary" to={`/${role}/login`}>Log in</Link>
      </Page>
    )
  }
  return <Outlet />
}
