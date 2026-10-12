import { Link } from 'react-router'
import { LifeBuoy, ClipboardList, Map, ChevronRight } from 'lucide-react'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import DemoNotice from '../../shared/DemoNotice'
import FloodOverview from '../../shared/FloodOverview'

export default function CitizenHome({ hasRequest }: { hasRequest: boolean }) {
  return (
    <Page role="citizen" layout="home" navigation={<BottomNav role="citizen" />}>
      <h1 className="sr-only">Citizen Home</h1>
      <FloodOverview />
      <section className="quick-actions">
        <h2 className="section-title">Quick actions</h2>
        <div className="action-grid">
          <Link className="quick-action rescue-action" to="/citizen/sos"><LifeBuoy aria-hidden="true" /><strong>Request rescue</strong></Link>
          <Link className="quick-action" to="/citizen/request"><ClipboardList aria-hidden="true" /><strong>Track request</strong></Link>
        </div>
      </section>
      <section className="home-section">
        <div className="section-heading"><h2 className="section-title">Your rescue request</h2></div>
        <Link className="summary-row" to="/citizen/request">
          <ClipboardList aria-hidden="true" />
          <span><strong>{hasRequest ? 'View your local preview' : 'No request preview yet'}</strong><small>{hasRequest ? 'Nothing has been sent to a rescue team' : 'Create a preview using Request rescue'}</small></span>
          <ChevronRight aria-hidden="true" />
        </Link>
      </section>
      <section className="home-section">
        <h2 className="section-title">Flood information</h2>
        <Link className="summary-row" to="/citizen/map"><Map aria-hidden="true" /><span><strong>Flood map</strong><small>Map services are not connected in this demo</small></span><ChevronRight aria-hidden="true" /></Link>
      </section>
      <DemoNotice>No live flood data, GPS or rescue service is connected. Requests stay in this browser session.</DemoNotice>
    </Page>
  )
}
