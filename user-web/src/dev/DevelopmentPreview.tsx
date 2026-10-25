import { Link, useParams } from "react-router";
import { Account } from "../pages/auth/Account";
export default function DevelopmentPreview() {
  const { screen } = useParams();
  return <div className="rf-preview-root">
    <aside className="rf-preview-notice">Development preview · No real submissions <Link to="/dev/preview">Screens</Link><Link to="/">Exit</Link></aside>
    {screen === "profile" ? <Account preview /> : screen === "volunteer-profile" ? <Account preview volunteer /> : <section className="access-page">
      <header><h1>Screen previews</h1><p>Browse without signing in. No account is created.</p></header>
      <div className="access-form"><Link className="access-google" to="/dev/preview/profile">Citizen profile</Link><Link className="access-google" to="/dev/preview/volunteer-profile">Volunteer application</Link></div>
    </section>}
  </div>;
}
