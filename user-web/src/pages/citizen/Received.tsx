// UI component for Received.
import { ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router";
import { MobilePage } from "../../app/layouts/MobilePage";

// Handles Received for this feature.
export function Received() {
  const { id } = useParams();
  return (
    <MobilePage title="Request received" back="/track" backLabel="Track">
      <div className="ios-received">
        <span className="ios-received-symbol">
          <ShieldCheck size={36} />
        </span>
        <h2>Request received locally</h2>
        <p className="ios-received-id">{id}</p>
        <div className="ios-inset-group">
          <h3>Awaiting review</h3>
          <p>
            Your details are saved in this scenario. Receipt is separate from
            approval and Volunteer assignment.
          </p>
        </div>
        <p className="ios-footer-copy">No real rescue request was sent.</p>
        <Link to={`/requests/${id}`} className="rf-button primary">
          Track request
        </Link>
      </div>
    </MobilePage>
  );
}
