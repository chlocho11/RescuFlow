import { Link } from 'react-router'
import { LifeBuoy, MapPin, CloudRain, ClipboardList } from 'lucide-react'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import DemoNotice from '../../shared/DemoNotice'

export default function CitizenHome({ hasRequest }: { hasRequest: boolean }) {
  return (
    <Page role="citizen" navigation={<BottomNav role="citizen" />}>
      <h1>Flood support, close at hand.</h1>
      <p>Request help or check the progress of your rescue request.</p>
      <DemoNotice>No live flood data, GPS or rescue service is connected. Requests in this preview stay in this browser session.</DemoNotice>
      <section className="rescue-section">
        <h2>Need help getting to safety?</h2>
        <p>Describe your situation in a rescue request. In the full service, an administrator reviews it before a volunteer can respond.</p>
        <Link className="button primary full-width" to="/citizen/sos"><LifeBuoy aria-hidden="true" />Request rescue</Link>
      </section>
      {hasRequest && (
        <section className="surface">
          <h2>Your local request preview</h2>
          <p>No request has been received by a backend or rescue team.</p>
          <Link className="button secondary full-width" to="/citizen/request"><ClipboardList aria-hidden="true" />View request preview</Link>
        </section>
      )}
      <section className="section-gap" aria-labelledby="conditions-title">
        <h2 id="conditions-title">Flood and location information</h2>
        <dl className="info-list">
          <div><dt><MapPin aria-hidden="true" />Your location</dt><dd>Not connected — no location permission requested</dd></div>
          <div><dt><CloudRain aria-hidden="true" />Flood conditions</dt><dd>Unavailable in this demo</dd></div>
          <div><dt>Last updated</dt><dd>No live observations</dd></div>
        </dl>
      </section>
    </Page>
  )
}
