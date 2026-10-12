import { Clock3 } from 'lucide-react'
import { Link } from 'react-router'
import Page from '../../shared/Page'
import type { DemoApproval } from './demoApproval'

export default function ApplicationStatus({ status }: { status: DemoApproval }) {
  return (
    <Page role="volunteer" layout="auth" backTo="/">
      <div className="auth-content application-status auth-reveal">
        <div className="submission-check"><Clock3 aria-hidden="true" /></div>
        <h1>{status === 'rejected' ? 'Application not approved' : 'Application awaiting approval'}</h1>
        <p>{status === 'rejected' ? 'Your application has not been approved. Volunteer missions are unavailable.' : 'We’re reviewing your application. Once approved, you’ll receive an email with your unique Volunteer ID.'}</p>
        <p>Mission access becomes available after approval.</p>
        <Link className="button secondary full-width" to="/">Back to role selection</Link>
      </div>
    </Page>
  )
}
