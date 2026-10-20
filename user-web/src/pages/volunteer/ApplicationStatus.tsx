import { ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import { useScenario } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import {
Badge
} from "../../components/ui";

export function ApplicationStatus() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  return <MobilePage title="Application status" back="/volunteer/more" backLabel="More">
    <div className="ios-application-status"><span className={`ios-application-emblem ${v.status.toLowerCase()}`}><ShieldCheck size={36}/></span><Badge>{v.status}</Badge><h2>{v.status==="Pending"?"Awaiting review":v.status==="Rejected"?"Application not approved":"Volunteer access"}</h2><p>{v.name}</p></div>
    <div className="ios-inset-group ios-application-explanation"><p>{v.status==="Approved"?`Operational Volunteer ID: ${v.id}. This is not a login credential.`:"Your identity and credentials must be reviewed before mission access is available."}</p>{v.note&&<p>{v.note}</p>}</div>
    <div className="ios-application-action">{v.status==="Approved"?<Link className="rf-button primary" to="/volunteer/home">Open Volunteer Home</Link>:v.status==="Rejected"||v.status==="New"?<Link className="rf-button secondary" to="/volunteer/apply">Review and resubmit application</Link>:<p className="ios-footer-copy">Check back here after the Admin review.</p>}</div>
  </MobilePage>;
}
