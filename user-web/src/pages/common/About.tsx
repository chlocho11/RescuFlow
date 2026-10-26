import { useLocation } from "react-router";
import { ShieldCheck } from "lucide-react";
import { MobilePage } from "../../app/layouts/MobilePage";

export function About() {
  const volunteer = useLocation().pathname.startsWith("/volunteer/");
  return <MobilePage title="About RescuFlow" back={volunteer ? "/volunteer/home" : "/"}>
    <div className="ios-about-identity"><ShieldCheck size={42}/><h2>RescuFlow</h2><p>Flood awareness and rescue coordination for Selangor.</p></div>
    <h2 className="ios-section-caption">Understand, request, coordinate</h2>
    <div className="ios-inset-group ios-about-copy"><p>Local flood information, structured SOS reporting and human-reviewed rescue coordination in one place.</p><p>AI assists interpretation. Administrators review requests and approved Volunteers accept missions.</p></div>
    <h2 className="ios-section-caption">Design-validation build</h2>
    <div className="ios-inset-group ios-about-copy"><p>All flood values, identities, documents, source health and rescue operations are synthetic. Real authentication, backend authorization, mission locking and rescue dispatch are not connected.</p></div>
    <h2 className="ios-section-caption">Planned services</h2>
    <div className="ios-inset-group ios-about-copy"><p>React, Firebase, Cloud Functions, FastAPI, Gemini and Google Maps.</p><p>Browser location is foreground only. External navigation is not flood-safe routing.</p></div>
  </MobilePage>;
}
