import { Bell,MapPin } from "lucide-react";
import { useLocation } from "react-router";
import { useScenario,useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";

export function Settings() {
  const s = useScenario();
  const { run } = useSession();
  const volunteer = useLocation().pathname.startsWith("/volunteer");
  return (
    <MobilePage title="Settings" large back={volunteer?"/volunteer/more":"/"} backLabel={volunteer?"More":"Home"}>
      <h2 className="ios-section-caption">Notifications</h2>
      <div className="ios-inset-group">
        <label className="ios-settings-row">
          <span className="ios-settings-icon red"><Bell size={20}/></span>
          <span>In-app updates</span>
          <span className="rf-toggle">
          <input
            aria-label="In-app update preference"
            type="checkbox"
            checked={s.settings.inApp}
            onChange={(e) =>
              run({ type: "settings", ...s.settings, inApp: e.target.checked })
            }
          />
          </span>
        </label>
      </div>
      <p className="ios-footer-copy">Critical rescue status remains visible in Track. Web push is not connected; device support and permission will be handled during integration.</p>
      <h2 className="ios-section-caption">Location</h2>
      <div className="ios-inset-group">
        <label className="ios-settings-row">
          <span className="ios-settings-icon blue"><MapPin size={20}/></span>
          <span>Foreground location</span>
          <span className="rf-toggle">
          <input
            aria-label="Foreground location preference"
            type="checkbox"
            checked={s.settings.location}
            onChange={(e) =>
              run({
                type: "settings",
                ...s.settings,
                location: e.target.checked,
              })
            }
          />
          </span>
        </label>
      </div>
      <p className="ios-footer-copy">Permission is requested when you choose a location action. This preference does not grant browser permission or enable continuous background tracking.</p>
    </MobilePage>
  );
}
