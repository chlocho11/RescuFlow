import { Link } from 'react-router'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import DemoNotice from '../../shared/DemoNotice'
import type { SosPreview } from './sosPreview'

export default function RequestPreview({ request }: { request: SosPreview | null }) {
  return (
    <Page role="citizen" layout="detail" navigation={<BottomNav role="citizen" />}>
      <h1>{request ? 'Request preview created' : 'No request preview yet'}</h1>
      <DemoNotice>No rescue request was sent or persisted. No administrator or volunteer has received it.</DemoNotice>
      {request ? (
        <>
          <section className="surface request-details">
            <span className="status-badge">Local preview</span>
            <h2>Your entered details</h2>
            <dl className="info-list">
              <div><dt>Emergency</dt><dd>{request.emergency}</dd></div>
              <div><dt>People affected</dt><dd>{request.people}</dd></div>
              <div><dt>Reported urgency</dt><dd>{request.urgency} — not a priority score</dd></div>
              <div><dt>Water level</dt><dd>{request.waterLevel}</dd></div>
              <div><dt>Additional support</dt><dd>{request.vulnerabilities.join(', ') || 'Not specified'}</dd></div>
              <div><dt>Location</dt><dd>Not captured</dd></div>
              <div><dt>Photos</dt><dd>{request.photoNames.join(', ') || 'None selected'} — no uploads</dd></div>
            </dl>
            <p className="description-text">{request.description}</p>
          </section>
          <section className="surface timeline-panel">
            <h2>What happens next in the full service</h2>
            <ol className="timeline">
              <li><strong>Backend receipt</strong><span>Not performed in this demo.</span></li>
              <li><strong>Processing and admin review</strong><span>Not started. Receipt and approval are separate.</span></li>
              <li><strong>Volunteer acceptance</strong><span>No mission or rescue assignment exists.</span></li>
            </ol>
          </section>
          <p className="quiet-note">This local preview disappears when the page is refreshed.</p>
        </>
      ) : <p>Create a local SOS preview to explore the form. Real tracking is not connected.</p>}
      <Link className="button secondary full-width" to="/citizen/home">Return home</Link>
    </Page>
  )
}
