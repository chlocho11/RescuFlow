import { Link } from 'react-router'
import Page from '../../shared/Page'

export default function RoleSelection() {
  return (
    <Page layout="welcome">
      <div className="welcome-content">
        <div className="welcome-art" aria-hidden="true">
          <img className="rescue-illustration" src="/rescue-welcome.png" width="504" height="514" alt="" />
          <img className="art-notification art-notification-warning" src="/rescue-welcome.png" alt="" />
          <img className="art-notification art-notification-team" src="/rescue-welcome.png" alt="" />
          <img className="art-notification art-notification-support" src="/rescue-welcome.png" alt="" />
          <span className="art-pin-pulse" />
        </div>
        <h1>Welcome to RescuFlow</h1>
        <p>Flood updates and rescue support, together.</p>
      </div>
      <div className="role-options">
        <div className="volunteer">
          <Link className="button primary" to="/volunteer/login">Continue as Volunteer</Link>
        </div>
        <div className="citizen">
          <Link className="button primary" to="/citizen/login">Continue as Citizen</Link>
        </div>
      </div>
    </Page>
  )
}
