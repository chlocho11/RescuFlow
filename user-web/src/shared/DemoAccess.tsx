import { Link } from 'react-router'
import type { ReactNode } from 'react'
import Page from './Page'
import type { UserRole } from '../features/auth/roles'

export default function DemoAccess({ role, activeRole, children }: {
  role: UserRole
  activeRole: UserRole | null
  children: ReactNode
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
  return children
}
