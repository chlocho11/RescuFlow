import { Link } from 'react-router'
import { ClipboardCheck, MapPin } from 'lucide-react'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import DemoNotice from '../../shared/DemoNotice'
import type { DemoApproval } from './demoApproval'

export default function VolunteerHome({ status, onScenarioChange }: {
  status: DemoApproval
  onScenarioChange: (status: DemoApproval) => void
}) {
  return (
    <Page role="volunteer" navigation={<BottomNav role="volunteer" />}>
      <h1>Ready to support your community.</h1>
      <p>Volunteer access follows application review and approval.</p>
      <DemoNotice>No real approval or mission access is granted. The selector below changes a local preview only.</DemoNotice>
      <div className="field scenario-selector">
        <label htmlFor="approval-scenario">Demo approval scenario</label>
        <select id="approval-scenario" value={status} onChange={(event) => onScenarioChange(event.target.value as DemoApproval)}>
          <option value="not-submitted">Application not submitted</option>
          <option value="pending">Pending review</option>
          <option value="approved">Approved example</option>
          <option value="rejected">Rejected / restricted example</option>
        </select>
      </div>
      {status !== 'approved' ? (
        <section className="surface" aria-live="polite">
          <ClipboardCheck className="page-symbol" aria-hidden="true" />
          <h2>{status === 'pending' ? 'Application awaiting review' : status === 'rejected' ? 'Application not approved' : 'Complete your application'}</h2>
          <p>{status === 'pending' ? 'In the full service, an administrator reviews your details and documents before you can access missions.' : status === 'rejected' ? 'This restricted example has no mission access. A real rejection would include the administrator’s reason and permitted next steps.' : 'Provide your profile information, email, IC and certificates after phone verification.'}</p>
          <p className="field-help">Phone authentication alone does not establish volunteer eligibility. Real operations require a Firebase UID linked to an approved profile.</p>
          {status === 'not-submitted' && <Link className="button primary full-width" to="/volunteer/apply">Preview application</Link>}
        </section>
      ) : (
        <>
          <section className="approval-summary" aria-live="polite">
            <h2>Approved example</h2>
            <p>Volunteer ID: DEMO-V001. Business identifier only — never a login credential.</p>
          </section>
          <section className="section-gap">
            <h2>Sample available missions</h2>
            <p className="field-help">Illustrative cases. No live data, priority score or mission acceptance is connected.</p>
            <ul className="mission-list">
              <li><h3>Household needs evacuation</h3><p><MapPin aria-hidden="true" />Sample area: Subang Jaya</p><p>3 people · older adult present</p><span className="status-badge">Demo case</span></li>
              <li><h3>Family stranded by floodwater</h3><p><MapPin aria-hidden="true" />Sample area: Shah Alam</p><p>4 people · children present</p><span className="status-badge">Demo case</span></li>
            </ul>
          </section>
        </>
      )}
      <section className="section-gap">
        <h2>Flood and location information</h2>
        <p>No live observations or volunteer location are available in this demo.</p>
      </section>
    </Page>
  )
}
