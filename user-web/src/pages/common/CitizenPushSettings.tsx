import { QuickAccessIcon } from "../../components/navigation/QuickAccessIcon";
import { useEffect, useState } from "react";
import { citizenPushConfigured, citizenPushEnabled, disableCitizenPush, enableCitizenPush, supportsCitizenPush } from "../../lib/citizenPush";
import { retryWeatherPreferenceSync, useWeatherSyncState } from "../../lib/weatherPreferenceSyncState";
import { useSelectedForecastArea } from "../citizen/selectedForecastArea";
import "./NotificationSwitch.css";

export function CitizenPushSettings({ uid }: { uid?: string }) {
  const [enabled, setEnabled] = useState(false);
  const [checkedUid, setCheckedUid] = useState<string>();
  const checking = Boolean(uid && checkedUid !== uid);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const supported = supportsCitizenPush();
  const area = useSelectedForecastArea();
  const weatherSync = useWeatherSyncState(uid, area);
  useEffect(() => {
    if (!uid) return;
    let active = true;
    void citizenPushEnabled(uid).then(value => { if (active) setEnabled(value); }).catch(() => {
      if (active) setMessage("Could not check this browser’s notification setting.");
    }).finally(() => { if (active) setCheckedUid(uid); });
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
      if (enabled) window.dispatchEvent(new CustomEvent('rescuflow:push-disabled', { detail: { uid } }));
      else retryWeatherPreferenceSync();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Notification settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="ios-inset-group">
      <div className="ios-settings-row">
        <span className="ios-settings-icon blue"><QuickAccessIcon name="sos" /></span>
        <span>SOS &amp; weather notifications</span>
        <button type="button" role="switch" aria-label="SOS and weather notifications" aria-checked={enabled} aria-busy={busy || checking} className="notification-switch" disabled={!uid || !supported || (!citizenPushConfigured && !enabled) || busy || checking}
          onClick={() => void toggle()}><span aria-hidden="true" />{busy ? "Saving…" : checking ? "Checking…" : enabled ? "On" : "Off"}</button>
      </div>
    </div>
    <p className="ios-footer-copy" role="status">
      {message || (!uid ? "Sign in as a Citizen to enable notifications." : !supported ? "This browser does not support notifications for this app." :
        enabled ? "Notifications are on for this browser." : !citizenPushConfigured ? "Notifications are unavailable right now." :
        "Get SOS updates and official weather warnings for your selected town, even when the tab is closed. Delivery depends on browser and device support.")}
    </p>
    {uid && <div className="ios-footer-copy">
      <p>Selected town: {area}.</p>
      <p role="status">{weatherSync?.status === "saving" ? `Saving notification town: ${area}…` :
        weatherSync?.status === "saved" ? `Notification town confirmed: ${area}.` :
        weatherSync?.status === "failed" ? "Notification town could not be saved. Your local selection is unchanged." :
        weatherSync?.status === "disabled" ? "Weather notifications are off for this browser." :
        "Notification town has not been confirmed for this browser."}
        {weatherSync?.confirmedArea && weatherSync.status !== "saved" ? ` Last confirmed town: ${weatherSync.confirmedArea}.` : ""}
      </p>
      {weatherSync?.status === "failed" && <button type="button" className="rf-button" onClick={retryWeatherPreferenceSync}>Retry notification town</button>}
    </div>}
  </>;
}
