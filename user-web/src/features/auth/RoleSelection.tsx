import { Link } from 'react-router'
import { HandHelping, LifeBuoy, Waves } from 'lucide-react'
import Page from '../../shared/Page'

export default function RoleSelection() {
  return (
    <Page layout="welcome">
      <div className="welcome-mark" aria-hidden="true"><Waves /></div>
      <div className="intro">
        <h1>How will you use RescuFlow?</h1>
        <p>Flood information and rescue coordination for your community.</p>
      </div>
      <div className="role-options">
        <div className="citizen">
          <Link className="button primary" to="/citizen/login"><LifeBuoy aria-hidden="true" />Continue as Citizen</Link>
          <p className="role-description">Stay informed and request rescue.</p>
        </div>
        <div className="volunteer">
          <Link className="button primary" to="/volunteer/login"><HandHelping aria-hidden="true" />Continue as Volunteer</Link>
          <p className="role-description">Apply to help with validated rescue missions.</p>
        </div>
      </div>
      <p className="quiet-note">Role selection does not create an account or grant access.</p>
    </Page>
  )
}
