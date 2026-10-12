import { Link } from 'react-router'
import Page from './Page'
import BottomNav from './BottomNav'
import DemoNotice from './DemoNotice'
import type { UserRole } from '../features/auth/roles'

export default function UnavailablePage({ role, title }: { role: UserRole; title: string }) {
  return (
    <Page role={role} navigation={<BottomNav role={role} />}>
      <h1>{title}</h1>
      <DemoNotice>This destination is outside the current increment. No live data or service is connected.</DemoNotice>
      <p>Use Home to explore the implemented application preview.</p>
      <Link className="button secondary" to={`/${role}/home`}>Return home</Link>
    </Page>
  )
}
