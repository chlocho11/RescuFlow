import { Link } from 'react-router'
import { ClipboardCheck, Map, ClipboardList, CircleAlert } from 'lucide-react'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import DemoNotice from '../../shared/DemoNotice'
import FloodOverview from '../../shared/FloodOverview'
import type { DemoApproval } from './demoApproval'

export default function VolunteerHome({ status, onScenarioChange }: {
  status: DemoApproval
  onScenarioChange: (status: DemoApproval) => void
}) {
  return (
    <Page role="volunteer" layout="home" navigation={<BottomNav role="volunteer" />}>
      <h1 className="sr-only">Volunteer Home</h1>
      <FloodOverview />
      {status !== 'approved' ? (
        <section className="approval-card home-section" aria-live="polite">
          <ClipboardCheck aria-hidden="true" />
          <h2>{status === 'pending' ? 'Application awaiting review' : status === 'rejected' ? 'Application not approved' : 'Complete your application'}</h2>
          <p>{status === 'pending' ? 'Your details and documents must be reviewed before you can access missions.' : status === 'rejected' ? 'This restricted example has no mission access. A real rejection would explain the administrator’s decision.' : 'Provide your profile information, email, IC and certificates to apply.'}</p>
          {status === 'not-submitted' && <Link className="button primary full-width" to="/volunteer/apply">Preview application</Link>}
          <p className="field-help">Phone authentication alone does not grant Volunteer access.</p>
        </section>
      ) : (
        <>
          <section className="volunteer-summary home-section">
            <div><strong>Approved example</strong><span className="status-badge">Demo approval</span></div>
            <p>Volunteer ID: DEMO-V001</p>
            <small>Business identifier only — never a login credential.</small>
            <Link className="button primary full-width" to="/volunteer/map"><Map aria-hidden="true" />View map preview</Link>
          </section>
          <section className="quick-actions">
            <h2 className="section-title">Quick actions</h2>
            <div className="action-grid">
              <Link className="quick-action" to="/volunteer/missions"><ClipboardList aria-hidden="true" /><strong>My missions</strong></Link>
              <Link className="quick-action" to="/volunteer/map"><Map aria-hidden="true" /><strong>Mission map</strong></Link>
            </div>
          </section>
          <section className="home-section">
            <h2 className="section-title">Sample available missions</h2>
            <ul className="mission-list">
              <li><CircleAlert aria-hidden="true" /><div><h3>Household needs evacuation</h3><p>Sample area: Subang Jaya</p><small>3 people · older adult present</small></div><span className="status-badge">Demo</span></li>
              <li><CircleAlert aria-hidden="true" /><div><h3>Family stranded by floodwater</h3><p>Sample area: Shah Alam</p><small>4 people · children present</small></div><span className="status-badge">Demo</span></li>
            </ul>
          </section>
        </>
      )}
      <div className="field scenario-selector home-section">
        <label htmlFor="approval-scenario">Demo approval scenario</label>
        <select id="approval-scenario" value={status} onChange={(event) => onScenarioChange(event.target.value as DemoApproval)}>
          <option value="not-submitted">Application not submitted</option>
          <option value="pending">Pending review</option>
          <option value="approved">Approved example</option>
          <option value="rejected">Rejected / restricted example</option>
        </select>
      </div>
      <DemoNotice>No real approval or mission access is granted. The selector changes a local preview only. All conditions and cases are illustrative.</DemoNotice>
    </Page>
  )
}
