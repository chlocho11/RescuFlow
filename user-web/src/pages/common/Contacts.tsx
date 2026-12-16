// UI component for Contacts.
import { ChevronRight, Phone } from "lucide-react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { MobilePage } from "../../app/layouts/MobilePage";

// Handles Contacts for this feature.
export function Contacts() {
  const location = useLocation();
  const volunteer = location.pathname.startsWith("/volunteer/");
  return (
    <MobilePage
      title="Emergency contacts"
      back={volunteer ? "/volunteer/home" : "/"}
      backLabel="Home"
    >
      <div className="ios-contacts-intro">
        <span className="ios-contacts-symbol">
          <Phone size={30} />
        </span>
        <h2>Need immediate help?</h2>
        <p>
          For immediate danger or a life-threatening emergency, contact
          emergency services.
        </p>
      </div>
      <h2 className="ios-section-caption">Malaysia emergency services</h2>
      <a className="ios-contact-dial ios-inset-group" href="tel:999">
        <span>
          <strong>Emergency services</strong>
          <small>Police, fire and ambulance</small>
        </span>
        <span className="ios-contact-number">
          <Phone size={18} />
          999
        </span>
      </a>
      <p className="ios-footer-copy">
        Opens your phone dialer. RescuFlow does not directly dispatch government
        services. Contact details require release verification.
      </p>
      <Link
        className="ios-prepared-contact"
        to="/sos"
        state={navigationOrigin(location)}
      >
        Request rescue through RescuFlow
        <ChevronRight size={18} />
      </Link>
    </MobilePage>
  );
}
