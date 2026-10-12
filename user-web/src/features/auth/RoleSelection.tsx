import { Link } from 'react-router'
import { ArrowRight, HandHelping, LifeBuoy } from 'lucide-react'
import Page from '../../shared/Page'

export default function RoleSelection() {
  return (
    <Page>
      <div className="intro">
        <h1>How will you use RescuFlow?</h1>
        <p>Find flood information and request help, or support your community as a volunteer.</p>
      </div>
      <div className="role-options">
        <section className="role-option citizen">
          <LifeBuoy className="role-icon" aria-hidden="true" />
          <h2>I’m a Citizen</h2>
          <p>Stay informed about floods and request rescue when you need help.</p>
          <Link className="button primary" to="/citizen/login">Continue as Citizen <ArrowRight aria-hidden="true" /></Link>
        </section>
        <section className="role-option volunteer">
          <HandHelping className="role-icon" aria-hidden="true" />
          <h2>I’m a Volunteer</h2>
          <p>Apply to volunteer and respond to validated rescue missions after approval.</p>
          <Link className="button primary" to="/volunteer/login">Continue as Volunteer <ArrowRight aria-hidden="true" /></Link>
        </section>
      </div>
      <p className="quiet-note">Role selection does not create an account or grant access.</p>
    </Page>
  )
}
