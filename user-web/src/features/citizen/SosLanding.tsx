import { Link } from 'react-router'
import { Phone } from 'lucide-react'
import Page from '../../shared/Page'
import BottomNav from '../../shared/BottomNav'
import './SosLanding.css'

export default function SosLanding() {
  return (
    <Page role="citizen" layout="detail" navigation={<BottomNav role="citizen" />}>
      <div className="sos-landing">
        <h1>Emergency help needed?</h1>
        <p>Tell us where you are and what help you need.</p>
        <Link className="sos-start" to="/citizen/sos/request" aria-label="SOS — open rescue request form">SOS</Link>
        <aside className="sos-use-note">
          <h2>Emergency use only</h2>
          <p>Use SOS for flood emergencies. You’ll review your details before submitting a request.</p>
        </aside>
        <section className="sos-hotline" aria-labelledby="hotline-title">
          <h2 id="hotline-title">Emergency hotline</h2>
          <a href="tel:999" aria-label="Call Malaysia emergency services on 999"><span><strong>Malaysia emergency services</strong><small>999</small></span><Phone aria-hidden="true" /></a>
        </section>
      </div>
    </Page>
  )
}
