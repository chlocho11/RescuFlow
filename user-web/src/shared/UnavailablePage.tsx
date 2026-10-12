import { Link } from 'react-router'
import { Map, ClipboardList, UserRound } from 'lucide-react'
import Page from './Page'
import BottomNav from './BottomNav'
import DemoNotice from './DemoNotice'
import type { UserRole } from '../features/auth/roles'

export default function UnavailablePage({ role, title }: { role: UserRole; title: string }) {
  const Icon = title.startsWith('Map') ? Map : title.startsWith('Mission') ? ClipboardList : UserRound

  return (
    <Page role={role} layout="detail" navigation={<BottomNav role={role} />}>
      <h1>{title}</h1>
      <section className="unavailable-panel">
        <Icon aria-hidden="true" />
        <h2>Not connected yet</h2>
        <p>This destination is outside the current increment. Use Home to explore the implemented preview.</p>
        <Link className="button primary" to={`/${role}/home`}>Return home</Link>
      </section>
      <DemoNotice>No live data or service is connected.</DemoNotice>
    </Page>
  )
}
