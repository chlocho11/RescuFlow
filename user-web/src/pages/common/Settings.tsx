// UI component for Settings.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { ChevronRight } from "lucide-react";
import { useSession } from "../../app/context";
import { TownPreferences } from "./TownPreferences";
import { MobilePage } from "../../app/layouts/MobilePage";
import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import { CitizenPushSettings } from "./CitizenPushSettings";
import { useWeatherBannerPreference } from "./weatherBannerPreference";
import "./Settings.css";

// Handles Settings for this feature.
export function Settings({
  previewRole,
}: {
  previewRole?: "citizen" | "volunteer";
}) {
  const { session } = useSession();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash === "#town-preferences")
      document.getElementById("town-preferences")?.focus();
  }, [hash]);
  const volunteer = previewRole
    ? previewRole === "volunteer"
    : pathname.startsWith("/volunteer");
  const uid = previewRole ? `preview-settings-${previewRole}` : session?.uid;
  const home = volunteer ? "/volunteer/home" : "/";
  const banners = useWeatherBannerPreference(uid, volunteer);
  const [error, setError] = useState("");
  // Handles row for this feature.
  function row(
    to: string,
    label: string,
    icon: "checklist" | "preparedness" | "favourite",
  ) {
    return (
      <Link className="settings-item" to={to}>
        <QuickAccessIcon name={icon} />
        <span>{label}</span>
        <ChevronRight size={17} aria-hidden="true" />
      </Link>
    );
  }
  return (
    <MobilePage title="Settings" large back={home} backLabel="Home">
      <div className="role-settings">
        {uid && (
          <section>
            <h2>Account</h2>
            <div className="settings-group">
              {row(
                volunteer ? "/volunteer/profile" : "/profile",
                "Profile information",
                "checklist",
              )}
            </div>
          </section>
        )}
        <section>
          <h2>Notifications</h2>
          <div className="settings-group">
            <div className="settings-item">
              <QuickAccessIcon name="alarm" />
              <span>In-app weather warnings</span>
              <button
                className="notification-switch"
                type="button"
                role="switch"
                aria-label="In-app weather warnings"
                aria-checked={banners.enabled}
                disabled={!uid}
                onClick={() => {
                  try {
                    banners.save(!banners.enabled);
                    setError("");
                  } catch {
                    setError("Could not save this setting on this device.");
                  }
                }}
              >
                <span aria-hidden="true" />
                {banners.enabled ? "On" : "Off"}
              </button>
            </div>
            <CitizenPushSettings
              key={`${uid}:${volunteer}`}
              uid={previewRole ? undefined : uid}
              role={volunteer ? "volunteer" : "citizen"}
            />
          </div>
          {error && <p role="alert">{error}</p>}
        </section>
        {hash === "#town-preferences" && <TownPreferences uid={uid} />}
        <section>
          <h2>Location</h2>
          <div className="settings-group">
            {row(home + "?favourites", "Favourite places", "favourite")}
          </div>
        </section>
        <section>
          <h2>Help</h2>
          <div className="settings-group">
            {row(
              previewRole
                ? `/dev/preview/${previewRole}-home?guide=replay`
                : home + "?guide=replay",
              "Replay guide",
              "preparedness",
            )}
          </div>
        </section>
      </div>
    </MobilePage>
  );
}
