import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { citizenPushConfigured, citizenPushEnabled, disableCitizenPush, enableCitizenPush, supportsCitizenPush } from "../../lib/citizenPush";

export function CitizenPushSettings({ uid }: { uid?: string }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const supported = supportsCitizenPush();
  useEffect(() => {
    if (!uid) return;
    let active = true;
    void citizenPushEnabled(uid).then(value => { if (active) setEnabled(value); }).catch(() => {});
    return () => { active = false; };
  }, [uid]);

  async function toggle() {
    if (!uid || busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (enabled) await disableCitizenPush(uid);
      else await enableCitizenPush(uid);
      setEnabled(!enabled);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Notification settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="ios-inset-group">
      <div className="ios-settings-row">
        <span className="ios-settings-icon red"><Bell size={20} aria-hidden="true" /></span>
        <span>SOS &amp; weather notifications</span>
        <button type="button" className="rf-button" disabled={!uid || !supported || (!citizenPushConfigured && !enabled) || busy}
          onClick={() => void toggle()}>{busy ? "Saving…" : enabled ? "Turn off" : "Turn on"}</button>
      </div>
    </div>
    <p className="ios-footer-copy" role="status">
      {message || (!uid ? "Sign in as a Citizen to enable notifications." : !supported ? "This browser does not support notifications for this app." :
        enabled ? "Notifications are on for this browser." : !citizenPushConfigured ? "Notifications are unavailable right now." :
        "Get SOS updates and official weather warnings for your selected town, even when the tab is closed. Delivery depends on browser and device support.")}
    </p>
  </>;
}
