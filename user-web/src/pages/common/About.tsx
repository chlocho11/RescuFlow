import { useLocation } from "react-router";
import { ShieldCheck } from "lucide-react";
import { MobilePage } from "../../app/layouts/MobilePage";

export function About() {
  const volunteer = useLocation().pathname.startsWith("/volunteer/");
  return <MobilePage title="About RescuFlow" back={volunteer ? "/volunteer/home" : "/"}>
    <div className="ios-about-identity"><ShieldCheck size={42}/><h2>RescuFlow</h2><p>Flood awareness and rescue coordination for Selangor and Kuala Lumpur.</p></div>
    <h2 className="ios-section-caption">Understand, request, coordinate</h2>
    <div className="ios-inset-group ios-about-copy"><p>Local flood information, structured SOS reporting and human-reviewed rescue coordination in one place.</p><p>Firebase Authentication and Supabase connect sign-in, saved SOS requests, Admin review and approved Volunteer missions.</p></div>
    <h2 className="ios-section-caption">Current implementation</h2>
    <div className="ios-inset-group ios-about-copy"><p>AI-assisted analysis is not connected. Administrators review the original reports; rescue decisions remain human-led.</p></div>
    <h2 className="ios-section-caption">Data and device support</h2>
    <div className="ios-inset-group ios-about-copy"><p>River levels, measured rainfall and shelters use manual updates with source timestamps. Forecasts, radar and official weather warnings are shown separately.</p><p>Browser notifications depend on permission and device support. Browser location is foreground only. Google Maps navigation does not guarantee a flood-safe route.</p></div>
  </MobilePage>;
}
